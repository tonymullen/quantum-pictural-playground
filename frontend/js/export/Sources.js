/**
 * Sources — what can be exported, each as
 *
 *   { kind, title, filename,
 *     size(): { w, h }                       its natural size, in canvas pixels
 *     draw(ctx, theme)                       draw it at that size (on a canvas, or a TikzContext)
 *     latexKinds: ['tikz'] | ['quantikz', 'tikz'] | ['amsmath', 'tikz']
 *     latex?(kind, { width }) → string       for the kinds that are not drawn (Quantikz, amsmath) }
 *
 * A theme is how the page looks: THEMES.white (dark lines on white — for
 * papers), THEMES.transparent, THEMES.dark (as on screen).
 */
import { withInk, LIGHT_INK, DARK_INK } from '../editors/DiagramEditor/Ink.js';
import { drawSigma } from '../editors/DiagramEditor/DiagramCanvas.js';
import { orient } from '../core/FlowDirection.js';
import { GATES, CONTROL, ANTI_CONTROL, SWAP, MEASURE, IDENTITY, wireKinds, readoutOf, readoutOutcome, registerHeading, percentText, gateText as gateTextOf } from '../core/CircuitGates.js';
import { niceMatrix, niceComplex, nicePhase, phaseDegrees, percent as pct } from '../core/NiceNumbers.js';
import { basisLabels } from '../core/DensityMatrix.js';
import C from '../core/Complex.js';
import { textToLatex } from '../../core/js/export/TikzContext.js';
import { palette, textOn } from '../core/Palette.js';
import { phaseColour as phaseColourOf, drawPhaseWheel, MIXED_GREY } from '../core/PhaseColour.js';
import { qsphereLayout } from '../core/QSphere.js';
import { projector, drawQSphere } from '../ui/SphereView.js';

export const THEMES = {
  white: { key: 'white', bg: '#ffffff', ink: LIGHT_INK, text: '#1a1a1a', faint: '#777777', track: '#e6e6e6', rim: '#555555' },
  transparent: { key: 'transparent', bg: null, ink: LIGHT_INK, text: '#1a1a1a', faint: '#777777', track: '#e6e6e6', rim: '#555555' },
  dark: { key: 'dark', bg: '#1e1e1e', ink: DARK_INK, text: '#e8e8e8', faint: '#9a9a9a', track: '#2a2a2a', rim: '#9a9a9a' },
};

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = n => String(n).split('').map(d => SUB[+d]).join('');
const slug = s => (String(s || 'export').normalize('NFKD').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'export').toLowerCase();
const phaseColour = z => phaseColourOf(z, 50);        // a little darker than on screen, for paper (PhaseColour.js)

/* ------------------------------------------------------------------ */
/* Diagrams                                                            */
/* ------------------------------------------------------------------ */

/** A diagram's extent in the given orientation: { x0, y0, x1, y1 } (world units). */
function diagramBounds(doc, o) {
  doc.refreshLegs();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of doc.nodes.values()) {
    const b = n.bounds ? n.bounds() : { x0: n.x - 20, y0: n.y - 20, x1: n.x + 20, y1: n.y + 20 };
    for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) {
      const p = orient(o, x, y);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
  }
  if (!isFinite(x0)) return { x0: 0, y0: 0, x1: 100, y1: 60 };
  return { x0, y0, x1, y1 };
}

const PAD = 18;

/** Draw a diagram with its top-left corner (of its padded extent) at (x, y), at scale 1. phaseArcs: false leaves spiders' phase arcs off. */
function drawDiagramAt(ctx, doc, o, x, y, { phaseArcs = true } = {}) {
  const b = diagramBounds(doc, o);
  const sums = doc.sumIndices || [];
  const sx = sums.length ? 34 : 0;
  ctx.save();
  ctx.translate(x + PAD + sx - b.x0, y + PAD - b.y0);
  ctx.transform(o.a, o.b, o.c, o.d, 0, 0);
  ctx.__orient = o; ctx.__phaseArcs = phaseArcs;
  for (const w of doc.wires) { const s = w.selected; w.selected = false; w.draw(ctx, doc.nodes); w.selected = s; }
  for (const n of doc.nodes.values()) { const s = n.selected; n.selected = false; n.draw(ctx); n.selected = s; }
  ctx.restore();
  ctx.__phaseArcs = undefined;
  if (sums.length) drawSigma(ctx, x + PAD + sx - 4, y + PAD + (b.y1 - b.y0) / 2, sums, Math.min(40, Math.max(22, (b.y1 - b.y0) * 0.5)));
  return diagramSize(doc, o);
}
function diagramSize(doc, o) {
  const b = diagramBounds(doc, o);
  return { w: b.x1 - b.x0 + 2 * PAD + ((doc.sumIndices || []).length ? 34 : 0), h: b.y1 - b.y0 + 2 * PAD };
}

const ORIENT_ID = { a: 1, b: 0, c: 0, d: 1 };

/** A diagram, as on its canvas (in its view orientation; phaseArcs as its ◔ toggle). */
export function diagramSource(doc, orientation, owner, { phaseArcs = true } = {}) {
  const o = orientation || ORIENT_ID;
  return {
    kind: 'diagram', owner, title: `Diagram “${doc.name}”`, filename: slug(doc.name),
    size: () => diagramSize(doc, o),
    draw: (ctx, theme) => withInk(theme.ink, () => drawDiagramAt(ctx, doc, o, 0, 0, { phaseArcs })),
    latexKinds: ['tikz'],
  };
}

/** A proof: its steps side by side, with = / ≈ between them and the rule above each. */
export function proofSource(proof, orientation, owner) {
  const o = orientation || ORIENT_ID;
  const GAP = 64, NOTE = 16, LABEL = 18;
  const layout = () => {
    const sizes = proof.steps.map(s => diagramSize(s.diagram, o));
    const h = Math.max(60, ...sizes.map(s => s.h));
    let x = 0;
    const at = sizes.map((s, i) => { const p = x + (i ? GAP : 0); x = p + s.w; return p; });
    return { sizes, at, w: Math.max(80, x), h: h + NOTE + LABEL };
  };
  return {
    kind: 'proof', owner, title: `Proof “${proof.name}”`, filename: slug(proof.name),
    size: () => { const l = layout(); return { w: l.w, h: l.h }; },
    draw: (ctx, theme) => withInk(theme.ink, () => {
      const l = layout(), top = NOTE, mid = NOTE + (l.h - NOTE - LABEL) / 2;
      proof.steps.forEach((s, i) => {
        const sz = l.sizes[i];
        drawDiagramAt(ctx, s.diagram, o, l.at[i], top + (l.h - NOTE - LABEL - sz.h) / 2);
        ctx.fillStyle = theme.faint; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(`D${sub(i + 1)}`, l.at[i] + sz.w / 2, l.h - 3);
        if (i > 0) {
          const cx = l.at[i] - GAP / 2;
          ctx.fillStyle = theme.text; ctx.font = '26px serif'; ctx.textBaseline = 'middle';
          ctx.fillText(s.relation || '=', cx, mid);
          if (s.note) { ctx.fillStyle = theme.faint; ctx.font = '11px sans-serif'; ctx.fillText(s.note.length > 18 ? s.note.slice(0, 17) + '…' : s.note, cx, mid - 24); }
        }
      });
    }),
    latexKinds: ['tikz'],
  };
}

/* ------------------------------------------------------------------ */
/* Circuits                                                            */
/* ------------------------------------------------------------------ */

// gate colors follow the palette (core/Palette.js), read when a picture is drawn
const familyColour = f => { const p = palette(); return { h: p.h, x: p.x, z: p.z, y: '#7a6aa8', id: '#6b6b6b', box: '#5b7eaa' }[f]; };
const gateFamily = cell => {
  const g = GATES[cell.gate];
  if (cell.gate === IDENTITY) return 'id';
  if (g && g.zx.named) return 'box';
  return cell.gate === 'H' ? 'h' : g && g.zx && g.zx.spider === 'x' ? 'x' : g && g.zx && g.zx.spider === 'z' ? 'z' : 'y';
};
const gateText = cell => (cell.gate === IDENTITY ? 'I' : gateTextOf(cell));
const STATE_TEXT = { 0: '|0⟩', 1: '|1⟩', '+': '|+⟩', '-': '|−⟩', '+i': '|+i⟩', '-i': '|−i⟩', T: '|T⟩' };
const EFFECT_TEXT = { 0: '⟨0|', 1: '⟨1|', '+': '⟨+|', '-': '⟨−|', discard: '⏚' };

/**
 * A circuit, as the Circuit Editor draws it (its view, its collapsed groups, its registers and slices, and —
 * optionally — its readouts), without the editing furniture (pickers become text, no bookmarks). Layout: as
 * on screen (wrapped where the editor wraps it now), on one line, or rows of so many steps (the qubit labels
 * again on each row, a dashed rule and arrowheads where the wires carry on).
 */
export function circuitSource(editor) {
  const doc = editor.doc;
  // the rows as the editor shows them now, when Export is clicked (opening Export Options may narrow
  // the editor's panel and wrap it again: the export keeps the rows the reader saw)
  const screen = editor._geom();
  const breaksAt = screen.slots.filter((sl, k) => k > 0 && sl.band !== screen.slots[k - 1].band).map(sl => sl.t0);
  const firstRow = screen.slots.filter(sl => sl.band === 0 && !sl.empty).length;
  const marks = doc.registers.length + doc.slices.length > 0;
  const geomFor = (o = {}) => {
    const readout = o.readout === 'on';
    if (o.layout === 'wrap') return editor._geom({ steps: Math.max(1, Math.round(o.steps) || 1), readout });
    if (o.layout === 'line') return editor._geom({ wrap: false, readout });
    return editor._geom({ wrap: false, breaksAt, readout });     // as on screen (when Export was clicked)
  };
  return {
    kind: 'circuit', owner: editor, title: `Circuit “${doc.name}”`, filename: slug(doc.name),
    options: [
      { key: 'layout', label: 'Layout', choices: [['shown', 'As on screen', 'Wrapped where the Circuit Editor wrapped it when you clicked Export'],
        ['line', 'One line', 'The whole circuit on one line'], ['wrap', 'Rows of…', 'Rows of so many steps, one under the other']],
        value: 'shown' },
      { key: 'steps', label: 'Steps per row', type: 'number', min: 1, value: Math.max(1, firstRow || 8), showIf: o => o.layout === 'wrap',
        note: 'a collapsed group counts as one step' },
      { key: 'readout', label: 'Readout', choices: [['on', 'Show', 'The chance of 1 at the end of each wire, and each register’s values'], ['off', 'Hide']],
        value: editor.showReadout ? 'on' : 'off' },
      ...(marks ? [{ key: 'marks', label: 'Registers, slices', choices: [['on', 'Show', 'The boxes round registers and the highlighted slices'], ['off', 'Hide']], value: 'on' }] : []),
    ],
    size: o => { const G = geomFor(o); return { w: G.W, h: G.H }; },
    draw: (ctx, theme, o = {}) => drawCircuit(ctx, editor, theme, geomFor(o), { readout: o.readout === 'on', marks: o.marks !== 'off' }),
    latexKinds: ['quantikz', 'tikz'],
    latex: (kind, o = {}) => {
      if (kind !== 'quantikz') return null;
      const G = geomFor(o);
      const real = G.slots.filter(sl => !sl.empty);
      const breaks = real.map((sl, k) => (k > 0 && sl.band !== real[k - 1].band ? k : -1)).filter(k => k > 0);
      return quantikz(doc, o.width, breaks, { readout: o.readout === 'on', marks: o.marks !== 'off' });
    },
  };
}

function drawCircuit(ctx, editor, theme, G, { readout = false, marks = true } = {}) {
  const doc = editor.doc;
  const GATE = 38, LEFT = 112;
  const X = (cx, w = 0) => G.X(cx, w);
  const line = (x1, y1, x2, y2, w = 2, colour = theme.ink.wire, dash = null) => {
    ctx.save(); if (dash) ctx.setLineDash(dash);
    ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X(x1), y1); ctx.lineTo(X(x2), y2); ctx.stroke();
    ctx.restore();
  };
  const { measuredAt, classicalBefore } = wireKinds(doc);
  const wireStart = LEFT - 4, wireEnd = G.end + 4;
  const text = (s, cx, cy, colour, font = 'bold 13px sans-serif') => {
    ctx.fillStyle = colour; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, X(cx), cy);
  };
  const DQ = G.DQ;
  const dark = theme.key === 'dark';
  const roundBox = (x0, y0, x1, y1, fill, stroke, dash = null, w = 1.2) => {
    ctx.save(); if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.rect(X(x0, x1 - x0), y0, x1 - x0, y1 - y0);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); }
    ctx.restore();
  };
  const REG = dark ? '#4ec9b0' : '#2a8c7a', SLICE = dark ? '#dcb450' : '#b08a20';
  if (marks) {
    // registers: a box round their wires in every row, the name at its top left
    for (const r of doc.registers) {
      for (let b = 0; b < G.bands; b++) {
        const last = b === G.bands - 1;
        const x0 = b === 0 ? 4 : LEFT - 30, x1 = last ? wireEnd + (readout ? G.readoutX + G.readoutW + 4 : 46) : G.bandEnd(b) + 14;
        const y0 = G.wireY(r.q0, undefined, b) - DQ / 2 + 3, y1 = G.wireY(r.q1, undefined, b) + DQ / 2 - 3;
        roundBox(x0, y0, x1, y1, 'rgba(78, 201, 176, 0.10)', REG);
        if (b === 0) {   // left-aligned just inside the box's top left corner (centered, a long name ran off the edge)
          ctx.fillStyle = REG; ctx.font = 'italic bold 13px serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(r.label, X(x0 + 6), y0 + 4);
        }
      }
    }
    // slices: a dashed band over their steps, the name under it
    for (const x of doc.slices) {
      editor._sliceParts(G, x).forEach((p, i) => {
        roundBox(p.x0 + 2, G.bandY(p.band) + 6, p.x1 - 2, G.bandY(p.band) + G.BAND_H - 24, 'rgba(220, 180, 80, 0.12)', SLICE, [5, 3]);
        if (i === 0) text(x.label, (p.x0 + p.x1) / 2, G.bandY(p.band) + G.BAND_H - 13, SLICE, 'bold 11px monospace');
      });
    }
  }
  // rows after the first carry the circuit on: a dashed rule between them
  for (let b = 1; b < G.bands; b++) {
    const y = G.bandY(b) - G.GAP / 2;
    line(8, y, G.W - 8, y, 1, theme.faint, [6, 4]);
  }
  const chevron = (x, y) => {
    const d = G.alg ? -1 : 1;
    ctx.strokeStyle = theme.ink.wire; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(X(x - 5 * d), y - 5); ctx.lineTo(X(x), y); ctx.lineTo(X(x - 5 * d), y + 5); ctx.stroke();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  };
  for (let b = 0; b < G.bands; b++) {
    const last = b === G.bands - 1;
    const x0 = b === 0 ? wireStart : LEFT - 14, x1 = last ? wireEnd : G.bandEnd(b) + 6;
    for (let q = 0; q < G.n; q++) {
      const y = G.wireY(q, undefined, b), m = measuredAt[q];
      const mb = m >= 0 ? G.bandOf(m) : Infinity;
      if (mb > b) line(x0, y, x1, y);
      else if (mb < b) { line(x0, y - 2.5, x1, y - 2.5, 1.5); line(x0, y + 2.5, x1, y + 2.5, 1.5); }
      else { line(x0, y, G.colX(m), y); line(G.colX(m), y - 2.5, x1, y - 2.5, 1.5); line(G.colX(m), y + 2.5, x1, y + 2.5, 1.5); }
      if (!last) chevron(x1 + 6, y);
      if (b > 0) chevron(x0 + 6, y);
      text(`q${q}`, b === 0 ? 88 : 72, y, theme.faint, b === 0 ? '12px sans-serif' : 'italic 12px sans-serif');
    }
  }
  // links between a step's controls / swaps and its gates
  doc.columns.forEach((col, t) => {
    const qs = col.map((c, q) => (c && c.gate !== MEASURE && c.gate !== IDENTITY ? q : -1)).filter(q => q >= 0);
    const linked = col.some(c => c && (c.gate === CONTROL || c.gate === ANTI_CONTROL || c.gate === SWAP));
    if (!linked || qs.length < 2 || G.hidden(t)) return;
    const x = G.colX(t), y0 = G.wireY(Math.min(...qs), t), y1 = G.wireY(Math.max(...qs), t);
    if (qs.some(q => classicalBefore[t].has(q))) { line(x - 2.5, y0, x - 2.5, y1, 1.5, theme.ink.line); line(x + 2.5, y0, x + 2.5, y1, 1.5, theme.ink.line); }
    else line(x, y0, x, y1, 2, theme.ink.line);
  });
  // collapsed groups' control links
  for (const sl of G.slots) {
    if (!sl.group) continue;
    for (const q of sl.ctl) {
      const edge = q < sl.group.q0 ? G.wireY(sl.group.q0, sl.t0) - GATE / 2 : G.wireY(sl.group.q1, sl.t0) + GATE / 2;
      line(sl.cx, G.wireY(q, sl.t0), sl.cx, edge, 2, theme.ink.line);
    }
  }
  const box = (cx, cy, w, h, fill, stroke) => {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.rect(X(cx - w / 2, w), cy - h / 2, w, h); ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  };
  const dot = (cx, cy, anti) => {
    ctx.beginPath(); ctx.arc(X(cx), cy, anti ? 5 : 6, 0, Math.PI * 2);
    if (anti) { ctx.fillStyle = theme.bg || '#ffffff'; ctx.fill(); ctx.strokeStyle = theme.ink.line; ctx.lineWidth = 2; ctx.stroke(); }
    else { ctx.fillStyle = theme.ink.line; ctx.fill(); }
  };
  // cells
  doc.columns.forEach((col, t) => col.forEach((cell, q) => {
    if (!cell || G.hidden(t, q)) return;
    const cx = G.cellX(t, q), cy = G.wireY(q, t);
    if (cell.gate === CONTROL || cell.gate === ANTI_CONTROL) { dot(cx, cy, cell.gate === ANTI_CONTROL); return; }
    if (cell.gate === SWAP) { text('×', cx, cy, theme.ink.line, '22px sans-serif'); return; }
    if (cell.gate === MEASURE) {
      box(cx, cy, GATE, GATE, '#e8e8e8', theme.key === 'dark' ? null : '#999999');
      ctx.strokeStyle = '#1e1e1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(X(cx), cy + 7, 11, Math.PI, 2 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(cx), cy + 7); ctx.lineTo(X(cx + (G.alg ? -1 : 1) * 7), cy - 7); ctx.stroke();
      return;
    }
    if (cell.gate === IDENTITY) {               // a placeholder: a dashed outline, as on screen
      ctx.save(); ctx.setLineDash([4, 3]);
      box(cx, cy, GATE, GATE, theme.key === 'dark' ? '#2d2d2d' : '#f4f4f4', '#8a8a8a');
      ctx.restore();
      text('I', cx, cy, theme.text);
      return;
    }
    const label = gateText(cell);
    const w = Math.max(GATE, 12 + 7.5 * label.length);
    const fill = familyColour(gateFamily(cell));
    box(cx, cy, w, GATE, fill);
    text(label, cx, cy, textOn(fill));
  }));
  // collapsed groups and their controls
  for (const sl of G.slots) {
    if (!sl.group) continue;
    const g = sl.group;
    const top = G.wireY(g.q0, sl.t0) - GATE / 2, h = G.wireY(g.q1, sl.t0) - G.wireY(g.q0, sl.t0) + GATE;
    box(sl.cx, top + h / 2, sl.w - 12, h, '#2f3b4a', '#8fb4d9');
    text(g.label, sl.cx, top + h / 2, '#e8f1fa');
    for (const { q, anti } of doc.groupControls(g)) dot(sl.cx, G.wireY(q, sl.t0), anti);
  }
  // wire ends: input states (first row), output effects (last row)
  for (let q = 0; q < G.n; q++) {
    const inp = STATE_TEXT[doc.inputs[q]];
    if (inp) text(inp, 52, G.wireY(q, undefined, 0), theme.text, '15px serif');
    const out = measuredAt[q] >= 0 ? ({ 0: '0', 1: '1', discard: '⏚' })[doc.outputs[q]] : EFFECT_TEXT[doc.outputs[q]];
    if (out) text(out, wireEnd + 22, G.wireY(q, undefined, G.bands - 1), theme.text, '15px serif');
  }
  if (readout) drawReadout(ctx, doc, G, theme, X, text, wireEnd);
}

/** The readouts past the wire ends, as the Circuit Editor shows them. */
function drawReadout(ctx, doc, G, theme, X, text, wireEnd) {
  const r = readoutOf(doc), last = G.bands - 1, DQ = G.DQ;
  const x0 = wireEnd + G.readoutX, W = G.readoutW, cx = x0 + W / 2;
  const frame = (y0, h, colour) => {
    ctx.save(); ctx.beginPath(); ctx.rect(X(x0, W), y0, W, h);
    ctx.strokeStyle = colour; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  };
  const fillBox = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.rect(X(x, w), y, w, h); ctx.fill(); };
  const mono = '11px monospace';
  const left = (s, x, y, colour, font) => { ctx.fillStyle = colour; ctx.font = font; ctx.textAlign = G.alg ? 'right' : 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, X(x), y); };
  for (let q = 0; q < doc.nQubits; q++) {
    if (doc.registerOf(q)) continue;
    const y = G.wireY(q, undefined, last), w = (r.wires || []).find(v => v.q === q);
    frame(y - 15, 30, theme.faint);
    if (!w) { text('—', cx, y, theme.faint, '13px sans-serif'); continue; }
    left(`${readoutOutcome(w)} ${percentText(w.p)}`, x0 + 6, y - 5, theme.text, mono);
    fillBox(x0 + 6, y + 5, W - 12, 5, theme.track);
    fillBox(x0 + 6, y + 5, (W - 12) * Math.max(0, Math.min(1, w.p)), 5, '#4fc1ff');
  }
  for (const reg of doc.registers) {
    const top = G.wireY(reg.q0, undefined, last) - DQ / 2 + 8, bottom = G.wireY(reg.q1, undefined, last) + DQ / 2 - 8;
    const h = Math.max(30, bottom - top), y0 = (top + bottom) / 2 - h / 2;
    frame(y0, h, theme.key === 'dark' ? '#4ec9b0' : '#2a8c7a');
    const rr = (r.registers || []).find(v => v.reg.id === reg.id);
    if (!rr) { text('—', cx, y0 + h / 2, theme.faint, '13px sans-serif'); continue; }
    // the heading as on screen: "a = 5" / "62%", a line too long for the box wrapped at its spaces
    const font = '10px monospace';
    ctx.font = font;
    const lines = [];
    const fits = s => ctx.measureText(s).width <= W - 10;
    for (const part of registerHeading(rr).split(' · ').flatMap(p => (fits(p) ? [p] : p.split(/(?<=:) /)))) {   // break after "name:" first
      let cur = '';
      for (const word of part.split(' ')) {
        const next = cur ? `${cur} ${word}` : word;
        if (cur && !fits(next)) { lines.push(cur); cur = word; } else cur = next;
      }
      lines.push(cur);
    }
    lines.forEach((s, i) => left(s, x0 + 5, y0 + 9 + i * 12, theme.text, font));
    const below = 6 + lines.length * 12;
    if (rr.k <= 5) {
      const n = rr.p.length, axis = rr.k <= 3 ? 11 : 0;
      const hx0 = x0 + 6, hw = W - 12, hy1 = y0 + h - 5 - axis, hh = Math.max(6, hy1 - (y0 + below));
      const bw = hw / n;
      rr.p.forEach((pv, v) => {
        const bh = Math.max(pv > 1e-9 ? 2 : 0, pv * hh);
        fillBox(hx0 + v * bw + 0.5, hy1 - bh, Math.max(1, bw - 1), bh, rr.ties.includes(v) ? '#4ec9b0' : 'rgba(78, 201, 176, 0.55)');
        if (axis) text(String(v), hx0 + (v + 0.5) * bw, hy1 + 6, theme.faint, '9px monospace');
      });
      ctx.save(); ctx.strokeStyle = theme.faint; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(hx0), hy1); ctx.lineTo(X(hx0 + hw), hy1); ctx.stroke(); ctx.restore();
    } else {
      const best = rr.p.map((pv, v) => [v, pv]).filter(([, pv]) => pv > 1e-9).sort((a, b) => b[1] - a[1]).slice(0, 4);
      best.forEach(([v, pv], i) => left(`${v}: ${percentText(pv)}`, x0 + 6, y0 + below + 6 + i * 12, theme.faint, '10px monospace'));
    }
  }
}

/**
 * The circuit in Quantikz (time to the right), its collapsed groups as one
 * gate each. `breaks`: where new rows start (indices of steps, a collapsed
 * group counting as one) — each row its own quantikz, all scaled together,
 * the wires ending and starting again with ⋯.
 */
export function quantikz(doc, width, breaks = [], { readout = false, marks = true } = {}) {
  const n = doc.nQubits;
  const { measuredAt, classicalBefore } = wireKinds(doc);
  const L = t => textToLatex(t).replace(/^\$|\$$/g, '');
  const cols = [];                          // one per step (a collapsed group is one): cells[q]
  const measuredIn = Array(n).fill(-1);     // the column each qubit is measured in
  const pendingClassical = new Set();
  const vert = cls => (cls ? '[vertical wire=c]' : '');
  const pushCol = cells => {
    const c = Array.from({ length: n }, (_, q) => cells[q] || '');
    for (const q of pendingClassical) c[q] = `${c[q]} \\setwiretype{c}`.trim();
    pendingClassical.clear();
    cols.push(c);
  };
  const len = doc.columns.length;
  const stepCol = [];                       // the column each step is drawn in
  for (let t = 0; t < len;) {
    const g = doc.groupAt(t);
    if (g && g.collapsed && g.start === t) {
      for (let k = g.start; k <= g.end; k++) stepCol[k] = cols.length;
      const cells = [];
      cells[g.q0] = `\\gate[${g.q1 - g.q0 + 1}]{${L(g.label)}}`;
      for (const { q, anti } of doc.groupControls(g)) {
        const d = q < g.q0 ? g.q0 - q : g.q1 - q;
        cells[q] = `\\${anti ? 'octrl' : 'ctrl'}${vert(classicalBefore[g.start].has(q))}{${d}}`;
      }
      for (const { t: bt, q } of doc.groupBeside(g)) if (!cells[q]) cells[q] = cellLatex(doc.columns[bt][q], false, null, L);
      pushCol(cells);
      t = g.end + 1; continue;
    }
    stepCol[t] = cols.length;
    const col = doc.columns[t];
    const parts = col.map((c, q) => (c && c.gate !== MEASURE && c.gate !== IDENTITY ? q : -1)).filter(q => q >= 0);
    const linked = col.some(c => c && (c.gate === CONTROL || c.gate === ANTI_CONTROL || c.gate === SWAP));
    const cells = [], measured = [];
    col.forEach((c, q) => {
      if (!c) return;
      if (c.gate === MEASURE) { cells[q] = '\\meter{}'; measured.push(q); return; }
      const k = parts.indexOf(q), next = linked && k >= 0 && k < parts.length - 1 ? parts[k + 1] - q : null;
      cells[q] = cellLatex(c, linked, next, L, classicalBefore[t].has(q));
    });
    pushCol(cells);
    for (const q of measured) { pendingClassical.add(q); measuredIn[q] = cols.length - 1; }   // classical from the next cell on
    t++;
  }
  const outs = [];
  for (let q = 0; q < n; q++) {
    const o = doc.outputs[q];
    outs[q] = o === 'discard' ? '\\ground{}' : o === 'open' ? '' : measuredAt[q] >= 0 ? `\\rstick{$${o}$}` : `\\rstick{$${L(EFFECT_TEXT[o])}$}`;
  }
  // the readouts: after each wire's output (a register's spans its wires); none on a discarded wire
  const ro = readout ? readoutOf(doc) : null;
  if (ro && !ro.why) {
    const pc = p => percentText(p).replace('%', '\\%');
    for (const w of ro.wires) {
      if (doc.outputs[w.q] === 'discard') continue;
      const txt = w.bra ? pc(w.p) : `$${readoutOutcome(w, true)}$ ${pc(w.p)}`;   // an effect is already written as the output
      outs[w.q] = outs[w.q] ? outs[w.q].replace(/\}$/, ` \\quad ${txt}}`) : `\\rstick{${txt}}`;
    }
    for (const r of ro.registers) {
      if ([...Array(r.k).keys()].some(i => doc.outputs[r.reg.q0 + i] !== 'open')) continue;   // its wires' own outputs come first
      const name = L(r.reg.label), each = r.ties.length > 1 ? ' each' : '';
      const what = r.ties.length === 1 ? `$${name} = ${r.ties[0]}$, ${pc(r.top)}`
        : r.ties.length <= 3 ? `$${name} \\in \\{${r.ties.join(', ')}\\}$, ${pc(r.top)}${each}` : `$${name}$: ${r.ties.length} values, ${pc(r.top)}${each}`;
      outs[r.reg.q0] = `\\rstick[${r.k}]{${what}}`;
    }
  }
  pushCol(outs);                            // (a meter in the last step switches its wire to classical here)
  const outCol = cols.pop();
  // registers and slices: \gategroup boxes, in each row they reach (on the row's first cell, or the slice's)
  const groups = [];
  if (marks) {
    for (const r of doc.registers) groups.push({ reg: r });
    for (const x of doc.slices) groups.push({ slice: x });
  }
  // the rows
  const starts = [0, ...breaks.filter(k => k > 0 && k < cols.length).sort((a, b) => a - b)];
  const rows = starts.map((a, r) => {
    const b = r + 1 < starts.length ? starts[r + 1] : cols.length;
    const last = r === starts.length - 1;
    const lines = [];
    const extra = Array.from({ length: n }, () => Array(b - a).fill(''));     // \gategroup commands, by wire and column
    for (const gp of groups) {
      if (gp.reg) {
        const r = gp.reg;
        extra[r.q0][0] += `\\gategroup[wires=${r.q1 - r.q0 + 1},steps=${b - a},style={rounded corners,draw=teal!70!black,fill=teal!8,inner xsep=6pt},background,label style={label position=north west,anchor=south west}]{$${L(r.label)}$}`;
      } else {
        const x = gp.slice, c0 = Math.max(a, stepCol[x.start]), c1 = Math.min(b - 1, stepCol[x.end]);
        if (c0 > c1) continue;
        extra[0][c0 - a] += `\\gategroup[wires=${n},steps=${c1 - c0 + 1},style={dashed,rounded corners,draw=orange!70!black,fill=yellow!12,inner xsep=2pt},background,label style={label position=below,anchor=north,yshift=-0.2cm}]{\\texttt{${x.label.replace(/[_%#&$]/g, m => '\\' + m)}}}`;  // (no font= key: quantikz expands its label options, and font commands break there)
      }
    }
    for (let q = 0; q < n; q++) {
      const cells = cols.slice(a, b).map((c, i) => `${c[q]}${extra[q][i] ? ` ${extra[q][i]}` : ''}`.trim());
      // a wire measured in an earlier row is classical from this row's start
      if (r > 0 && measuredIn[q] >= 0 && measuredIn[q] < a && cells.length && !/setwiretype/.test(cells[0])) cells[0] = `\\setwiretype{c} ${cells[0]}`.trim();
      const left = r === 0 ? (doc.inputs[q] === 'open' ? `\\lstick{$q_{${q}}$}` : `\\lstick{$${L(STATE_TEXT[doc.inputs[q]])}$}`) : '\\lstick{$\\cdots$}';
      const right = last ? outCol[q] : '\\rstick{$\\cdots$}';
      lines.push('  ' + [left, ...cells, right].join(' & '));
    }
    return ['\\begin{quantikz}', lines.join(' \\\\\n'), '\\end{quantikz}'].join('\n');
  });
  const head = '% Exported from the Quantum Pictural Playground. Needs \\usepackage{quantikz} (version 1.0 or later, for \\setwiretype).';
  if (rows.length === 1) return [head, `\\resizebox{${width}}{!}{%`, rows[0] + '%', '}'].join('\n');
  // rows one under the other, all scaled together (so a short last row keeps the same size)
  return [head, `\\resizebox{${width}}{!}{\\vbox{%`, rows.map(r => `\\hbox{${r}}`).join('\n\\vskip 2.5ex\n') + '%', '}}'].join('\n');
}

/** One cell in Quantikz: `next` is how many rows down this step's link goes on (null: it ends here). */
function cellLatex(c, linked, next, L, classical = false) {
  const v = next !== null && next !== undefined;
  const cw = classical ? '[vertical wire=c]' : '';
  if (c.gate === CONTROL) return v ? `\\ctrl${cw}{${next}}` : '\\control{}';
  if (c.gate === ANTI_CONTROL) return v ? `\\octrl${cw}{${next}}` : '\\ocontrol{}';
  if (c.gate === SWAP) return v ? `\\swap{${next}}` : '\\targX{}';
  if (c.gate === 'X' && linked) return v ? `\\targ{}\\vqw{${next}}` : '\\targ{}';
  const g = `\\gate{${L(gateText(c))}}`;
  return v ? `${g}\\vqw{${next}}` : g;
}

/* ------------------------------------------------------------------ */
/* States: circle notation and the amplitude list                      */
/* ------------------------------------------------------------------ */

/** A state in circle notation, laid out cols × rows (as the Amplitude Viewer shows it). */
export function circlesSource(state, cols, title, owner) {
  const N = state.amps.length, CELL = 80, LAB = 0.3;
  const c = Math.max(1, Math.min(N, cols || Math.min(N, 8))), r = Math.ceil(N / c);
  const names = basisLabels(state.n);
  return {
    kind: 'circles', owner, title: `Circle notation · ${title}`, filename: slug(`circles ${title}`),
    size: () => ({ w: c * CELL, h: r * CELL * (1 + LAB) }),
    draw: (ctx, theme) => {
      const R = CELL * 0.41;
      state.amps.forEach((z, i) => {
        const cx = (i % c) * CELL + CELL / 2, cy = Math.floor(i / c) * CELL * (1 + LAB) + CELL / 2;
        const m = Math.sqrt(C.abs2(z));
        if (m > 1e-9) {
          ctx.fillStyle = state.mixed ? '#8a8a8a' : phaseColour(z);
          ctx.beginPath(); ctx.arc(cx, cy, R * m, 0, Math.PI * 2); ctx.fill();
          if (!state.mixed) {
            const a = phaseDegrees(z) * Math.PI / 180;
            ctx.strokeStyle = theme.key === 'dark' ? '#f2f2f2' : '#111111'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(a), cy - R * Math.sin(a)); ctx.stroke();
          }
        }
        ctx.strokeStyle = theme.rim; ctx.lineWidth = 1.5; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = theme.faint; ctx.font = '13px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(names[i], cx, cy + R + CELL * LAB * 0.55);
      });
    },
    latexKinds: ['tikz'],
  };
}

/** The Color wheel option of a state's export (only a state with phases has one): shown in a corner, or not. */
const WHEEL_OPTION = () => ({ key: 'wheel', label: 'Color wheel', value: 'yes',
  choices: [['yes', 'Shown', 'The phase colors on the complex unit circle, in a corner: a key to the colors'], ['no', 'None', 'No key']] });
const wheelOn = (state, o) => !state.mixed && (o ? o.wheel : 'yes') !== 'no';
const WHEEL_R = 34;                       // the exported wheel's radius; with its labels it takes about 110 × 110

/** A state on the Q-sphere, seen from where the panel was turned to: a dot per basis state, area the probability, color the phase. */
export function qsphereSource(state, view, title, owner) {
  const S = 440;
  return {
    kind: 'qsphere', owner, title: `Q-sphere · ${title}`, filename: slug(`qsphere ${title}`),
    options: state.mixed ? [] : [WHEEL_OPTION()],
    size: () => ({ w: S, h: S }),
    draw: (ctx, theme, o) => {
      const geom = { S, R: S * 0.36, cx: S / 2, cy: S / 2 + 2 };
      drawQSphere(ctx, projector({ ...view }, geom), geom, { layout: qsphereLayout(basisLabels(state.n)), amps: state.amps, mixed: state.mixed, theme, light: 50 });
      if (wheelOn(state, o)) drawPhaseWheel(ctx, S - 56, S - 56, WHEEL_R, { ink: theme.faint, light: 50 });   // the corner the sphere leaves free
    },
    latexKinds: ['tikz'],
  };
}

/** A state as a list: a row per basis state — amplitude, probability bar (colored by phase), probability, phase. */
export function ampListSource(state, title, owner) {
  const names = basisLabels(state.n);
  const rows = state.amps.map((z, i) => ({ z, i, p: C.abs2(z), amp: C.abs2(z) < 1e-12 ? '0' : niceComplex(z), ph: C.abs2(z) < 1e-12 ? '' : nicePhase(z) }))
    .filter(r => state.amps.length <= 32 || r.p > 1e-12);
  // the columns, as wide as what is in them (14px monospace: about 8.5px a character), so a long amplitude such
  // as 1/(4√2) + i/(4√2) never runs into its label
  const CH = 8.5, GAP = 18, ROW = 24, HEAD = 22;
  const longest = (list, min = 0) => Math.max(min, ...list.map(t => [...String(t)].length));
  const label = 8 + longest(rows.map(r => names[r.i])) * CH;
  const amp = state.mixed ? label : label + GAP + longest(rows.map(r => r.amp), 9) * CH;
  const bar = amp + GAP, barW = 220;
  const p = bar + barW + GAP + 6 * CH;
  const ph = state.mixed ? p : p + GAP + longest(rows.map(r => r.ph), 5) * CH;
  const W = Math.ceil(ph + 16), WHEEL_W = 120;
  return {
    kind: 'amplist', owner, title: `Amplitudes · ${title}`, filename: slug(`amplitudes ${title}`),
    options: state.mixed ? [] : [WHEEL_OPTION()],
    // with the wheel: a column for it on the right, and at least its height
    size: o => (wheelOn(state, o) ? { w: W + WHEEL_W, h: Math.max(HEAD + rows.length * ROW + 6, 120) } : { w: W, h: HEAD + rows.length * ROW + 6 }),
    draw: (ctx, theme, o) => {
      if (wheelOn(state, o)) drawPhaseWheel(ctx, W + WHEEL_W / 2, 60, WHEEL_R, { ink: theme.faint, light: 50 });
      ctx.font = '11px sans-serif'; ctx.fillStyle = theme.faint; ctx.textBaseline = 'middle';
      ctx.textAlign = 'right'; if (!state.mixed) ctx.fillText('amplitude', amp, HEAD / 2);
      ctx.textAlign = 'left'; ctx.fillText('probability', bar, HEAD / 2);
      ctx.textAlign = 'right'; if (!state.mixed) ctx.fillText('phase', ph, HEAD / 2);
      rows.forEach((r, k) => {
        const y = HEAD + k * ROW + ROW / 2, zero = r.p < 1e-12;
        ctx.font = '14px monospace'; ctx.textAlign = 'right';
        ctx.fillStyle = theme.faint; ctx.fillText(names[r.i], label, y);
        ctx.fillStyle = zero ? theme.faint : theme.text;
        if (!state.mixed) ctx.fillText(r.amp, amp, y);
        ctx.fillStyle = theme.track; ctx.fillRect(bar, y - 6, barW, 12);
        if (!zero) { ctx.fillStyle = state.mixed ? MIXED_GREY : phaseColour(r.z); ctx.fillRect(bar, y - 6, barW * Math.min(1, r.p), 12); }
        ctx.fillStyle = zero ? theme.faint : theme.text; ctx.fillText(pct(r.p), p, y);
        if (!state.mixed && !zero) { ctx.fillStyle = theme.faint; ctx.fillText(r.ph, ph, y); }
      });
    },
    latexKinds: ['tikz'],
  };
}

/**
 * Several state panels one under another, each under its caption (an outcome
 * of the measured wires, or why a part has no amplitudes).
 */
export function stackedSource(items, title, kind, owner) {
  const CAP = 30;
  // the panels' own options (the color wheel), offered once for them all: the first one with any
  const options = (items.find(it => (it.source.options || []).length) || { source: {} }).source.options || [];
  const sizesOf = o => items.map(it => it.source.size(o));
  return {
    kind, owner, title, filename: slug(title), options,
    size: o => { const sizes = sizesOf(o); return { w: Math.max(320, ...sizes.map(z => z.w)), h: sizes.reduce((a, z) => a + z.h + CAP, 0) }; },
    draw: (ctx, theme, opts) => {
      const sizes = sizesOf(opts);
      let y = 0;
      items.forEach((it, k) => {
        ctx.fillStyle = theme.text; ctx.font = '14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(it.caption || '', 4, y + CAP / 2);
        ctx.save(); ctx.translate(0, y + CAP); it.source.draw(ctx, theme, opts); ctx.restore();
        y += CAP + sizes[k].h;
      });
    },
    latexKinds: ['tikz'],
  };
}

/* ------------------------------------------------------------------ */
/* Matrices and vectors                                                */
/* ------------------------------------------------------------------ */

/** A number as the Numbers Editor writes it (1/√2, −i/2, 1/2 + i/2) in LaTeX. */
export function niceToLatex(t) {
  const term = s => {
    const neg = s.startsWith('−') || s.startsWith('-');
    let b = neg ? s.slice(1) : s;
    const conv = x => x.replace(/√(\d+)/g, '\\sqrt{$1}').replace(/^\((.*)\)$/, '$1');
    const k = b.indexOf('/');
    if (k >= 0) { const nume = b.slice(0, k) || '1', den = b.slice(k + 1); b = `\\frac{${conv(nume)}}{${conv(den)}}`; }
    else b = conv(b);
    return (neg ? '-' : '') + b;
  };
  const m = /^(.*?) ([+−]) (.*)$/.exec(t);
  if (m) return `${term(m[1])} ${m[2] === '−' ? '-' : '+'} ${term(m[3])}`;
  return term(t);
}

/**
 * A matrix or vector from the Numbers Editor: written out (a common factor
 * in front, rows and columns labeled by basis states) or as its color map.
 */
export function matrixSource(M, rowLabels, colLabels, { title = 'Matrix', view = 'numbers', owner } = {}) {
  const nice = niceMatrix(M);
  const colour = view === 'colour';
  const measure = (() => {
    const el = typeof document !== 'undefined' && document.createElement ? document.createElement('canvas') : null;
    const cv = el && typeof el.getContext === 'function' ? el.getContext('2d') : null;
    return (s, font) => { if (!cv) return s.length * 8; cv.font = font; return cv.measureText(s).width; };
  })();
  const FONT = '15px serif', LFONT = '11px monospace';
  const cellW = colour ? 26 : Math.max(36, ...nice.cells.flat().map(s => measure(s, FONT) + 18));
  const cellH = colour ? 26 : 28;
  const showCols = M.cols > 1, showRows = M.rows > 1;
  const labW = showRows ? Math.max(...rowLabels.map(l => measure(l, LFONT))) + 10 : 0;
  const factorW = !colour && nice.factor ? measure(`${nice.factor} ·`, FONT) + 10 : 0;
  const headH = showCols ? 18 : 0;
  const w = factorW + labW + M.cols * cellW + 16, h = headH + M.rows * cellH + 8;
  const max = Math.max(1e-12, ...M.d.map(z => C.abs(z)));
  return {
    kind: 'matrix', owner, title, filename: slug(title.replace(/[|⟩⟨ψρ=]/g, ' ')),
    size: () => ({ w, h }),
    draw: (ctx, theme) => {
      const x0 = factorW + labW + 6, y0 = headH + 4;
      ctx.textBaseline = 'middle';
      if (factorW) { ctx.fillStyle = theme.text; ctx.font = FONT; ctx.textAlign = 'left'; ctx.fillText(`${nice.factor} ·`, 0, y0 + M.rows * cellH / 2); }
      ctx.font = LFONT; ctx.fillStyle = theme.faint;
      if (showCols) { ctx.textAlign = 'center'; colLabels.forEach((l, j) => ctx.fillText(l, x0 + j * cellW + cellW / 2, headH / 2)); }
      if (showRows) { ctx.textAlign = 'right'; rowLabels.forEach((l, i) => ctx.fillText(l, factorW + labW, y0 + i * cellH + cellH / 2)); }
      for (let i = 0; i < M.rows; i++) for (let j = 0; j < M.cols; j++) {
        const z = M.get(i, j), cx = x0 + j * cellW + cellW / 2, cy = y0 + i * cellH + cellH / 2;
        if (colour) {
          const m = C.abs(z) / max;
          const hue = phaseDegrees(z).toFixed(0);
          ctx.fillStyle = m < 1e-9 ? theme.track : `hsl(${hue}, 80%, ${(theme.key === 'dark' ? 12 + 48 * Math.sqrt(m) : 92 - 47 * Math.sqrt(m)).toFixed(0)}%)`;
          ctx.fillRect(x0 + j * cellW + 1, y0 + i * cellH + 1, cellW - 2, cellH - 2);
        } else {
          ctx.font = FONT; ctx.textAlign = 'center';
          ctx.fillStyle = C.abs(z) < 1e-9 ? theme.faint : theme.text;
          ctx.fillText(nice.cells[i][j], cx, cy);
        }
      }
      if (!colour) {
        // brackets
        const bx0 = x0 - 2, bx1 = x0 + M.cols * cellW + 2, by0 = y0, by1 = y0 + M.rows * cellH, tick = 5;
        ctx.strokeStyle = theme.text; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx0 + tick, by0); ctx.lineTo(bx0, by0); ctx.lineTo(bx0, by1); ctx.lineTo(bx0 + tick, by1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx1 - tick, by0); ctx.lineTo(bx1, by0); ctx.lineTo(bx1, by1); ctx.lineTo(bx1 - tick, by1); ctx.stroke();
      }
    },
    latexKinds: colour ? ['tikz'] : ['amsmath', 'tikz'],
    latex: kind => {
      if (kind !== 'amsmath') return null;
      const body = nice.cells.map(r => r.map(niceToLatex).join(' & ')).join(' \\\\\n  ');
      const f = nice.factor ? `${niceToLatex(nice.factor)} ` : '';
      return ['% Exported from the Quantum Pictural Playground. Needs \\usepackage{amsmath}.', '\\[', `${f}\\begin{pmatrix}`, `  ${body}`, '\\end{pmatrix}', '\\]'].join('\n');
    },
  };
}

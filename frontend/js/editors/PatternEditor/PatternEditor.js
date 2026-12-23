/**
 * PatternEditor — measurement patterns, as Picturing Quantum Software ch. 9
 * draws them: an open graph whose non-output vertices are measured, each in
 * the XY plane or, chosen in the inspector, the XZ or YZ plane (PQS §9.5;
 * js/core/Pattern.js).
 *
 * Double-click the canvas for a vertex; drag a vertex to move it; drag from a
 * selected vertex's handle to another vertex to join them (or unjoin them);
 * 🗑 deletes the selected vertex. The inspector sets a vertex's role (input,
 * output, measured), its angle and its plane. The editor shows whether the
 * pattern is deterministic — a gflow (3-plane gflow, PQS Def. 9.5.2, once a
 * vertex is not XY), and the order it measures in, layer by layer (PQS §9.2) —
 * and makes the pattern a ZX-diagram (the graph state, each
 * measurement a phase) or, with a gflow, a circuit (PQS §9.4).
 *
 * The pattern is kept in the panel's state, so it is saved with the workbook.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import CircuitDocument from '../CircuitEditor/CircuitDocument.js';
import DiagramNode, { NODE_TYPES } from '../DiagramEditor/DiagramNode.js';
import DiagramWire from '../DiagramEditor/DiagramWire.js';
import { gflow, asGraph, angleProblem, qubitOrder, planeOf, PLANES } from '../../core/Pattern.js';
import { circuitFromGraph, gatesToColumns } from '../../core/ZXOptimise.js';
import Phase from '../../core/Phase.js';
import { latexToUnicode } from '../../core/LatexSymbols.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const R = 14;                                   // a vertex's radius
const LAYER_COLOURS = ['#4fc1ff', '#8fcf74', '#e0b040', '#e07070', '#c586c0', '#4ec9b0', '#d7ba7d'];

/**
 * A 2D cluster state, PQS §9.1.1: a rows × cols grid, the left column the inputs, the right column the outputs, every
 * other vertex measured at angle 0. keep(r, c) carves it: the vertices it drops are gone. In PQS they are measured
 * away in the YZ plane; set to YZ at angle 0 here, the grid gives the same map, but those are Pauli measurements and
 * the grid then has no 3-plane gflow (it needs the Pauli flow of PQS's notes to ch. 9). ends: which rows have an input
 * and an output (default: all).
 */
function cluster(name, rows, cols, keep = () => true, ends = null) {
  const vertices = [], at = {}, edges = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!keep(r, c)) continue;
    at[`${r},${c}`] = vertices.length;
    const isIn = c === 0 && (!ends || ends.in === r), isOut = c === cols - 1 && (!ends || ends.out === r);
    vertices.push({ x: 70 + c * 85, y: 70 + r * 85, ...(isIn ? { input: true } : {}), ...(isOut ? { output: true } : { angle: '0' }) });
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = at[`${r},${c}`];
    if (a === undefined) continue;
    for (const b of [at[`${r},${c + 1}`], at[`${r + 1},${c}`]]) if (b !== undefined) edges.push([a, b]);
  }
  return { name, vertices, edges };
}

const EXAMPLES = {
  line: { name: 'A line: J(α) gates in a row', vertices: [{ x: 80, y: 120, input: true, angle: 'π/4' }, { x: 190, y: 120, angle: 'π/2' }, { x: 300, y: 120, angle: '0' }, { x: 410, y: 120, output: true }], edges: [[0, 1], [1, 2], [2, 3]] },
  cz: { name: 'Two lines and a rung: a CZ', vertices: [{ x: 100, y: 90, input: true, angle: '0' }, { x: 260, y: 90, output: true }, { x: 100, y: 200, input: true, angle: '0' }, { x: 260, y: 200, output: true }], edges: [[0, 1], [2, 3], [1, 3]] },
  cluster: cluster('A cluster state: a 3 × 5 grid (PQS §9.1.1)', 3, 5),
  carved: cluster('A cluster state, carved: one bent wire', 3, 5, (r, c) => (r === 0 && c <= 2) || c === 2 || (r === 2 && c >= 2), { in: 0, out: 2 }),
  empty: { name: 'Empty', vertices: [], edges: [] },
};
export { EXAMPLES as PATTERN_EXAMPLES };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const svg = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const clone = p => JSON.parse(JSON.stringify(p));

export default class PatternEditor {
  static get typeName() { return 'Pattern Editor'; }
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.pattern = st.pattern ? clone(st.pattern) : (({ name, ...p }) => clone(p))(EXAMPLES.line);
    this.sel = null;
    this.el = el('div', 'pattern-editor');
    containerEl.appendChild(this.el);

    // the bar: examples, new vertex, delete, to a diagram or a circuit
    const bar = el('div', 'pattern-bar');
    const ex = el('select', 'editor-type-select');
    const o0 = el('option', '', 'Examples…'); o0.value = ''; ex.appendChild(o0);
    for (const [k, v] of Object.entries(EXAMPLES)) { const o = el('option', '', v.name); o.value = k; ex.appendChild(o); }
    ex.addEventListener('change', () => { const e = EXAMPLES[ex.value]; ex.value = ''; if (!e) return; const { name, ...p } = e; this._edit(() => { this.pattern = clone(p); this.sel = null; }); });
    const btn = (text, title, fn) => { const b = el('button', 'pattern-btn', text); b.title = title; b.addEventListener('click', fn); return b; };
    this.delBtn = btn('🗑', 'Delete the selected vertex (Delete)', () => this._delete());
    bar.append(ex,
      btn('＋ Vertex', 'Add a vertex (or double-click the canvas)', () => this._addVertex(60 + 40 * (this.pattern.vertices.length % 8), 60 + 30 * Math.floor(this.pattern.vertices.length / 8))),
      this.delBtn,
      btn('◇ As a diagram', 'The pattern as a ZX-diagram: the graph state (Z spiders joined by Hadamards), each measured vertex with phase α, as in PQS (the branch where every outcome is 0)', () => this._asDiagram()),
      btn('▭ As a circuit', 'With a gflow, the circuit the pattern computes, extracted from its diagram (PQS §9.4, and §9.5 for XZ and YZ vertices)', () => this._asCircuit()));
    this.el.appendChild(bar);

    // the inspector: the selected vertex's role and angle
    this.inspEl = el('div', 'pattern-insp');
    this.el.appendChild(this.inspEl);

    // the canvas
    this.svgEl = svg('svg', { class: 'pattern-canvas' });
    this.el.appendChild(this.svgEl);
    this.statusEl = el('div', 'pattern-status');
    this.el.appendChild(this.statusEl);
    this.svgEl.addEventListener('dblclick', e => { if (e.target === this.svgEl) { const p = this._pt(e); this._addVertex(p.x, p.y); } });
    this.svgEl.addEventListener('pointerdown', e => { if (e.target === this.svgEl) { this.sel = null; this.render(); } });
    // Delete removes the selected vertex — only while this panel has the keyboard
    this.el.tabIndex = -1;
    this.el.addEventListener('pointerdown', () => { if (!this.el.contains(document.activeElement)) this.el.focus({ preventScroll: true }); });
    this.el.addEventListener('keydown', e => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.sel !== null && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); this._delete(); }
    });
    this.render();
  }

  getState() { return { pattern: clone(this.pattern) }; }

  _edit(fn) { fn(); this.render(); }
  _pt(e) { const r = this.svgEl.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  _addVertex(x, y) {
    this._edit(() => { this.pattern.vertices.push({ x, y, angle: '0' }); this.sel = this.pattern.vertices.length - 1; });
  }

  _delete() {
    if (this.sel === null) return;
    const k = this.sel;
    this._edit(() => {
      this.pattern.vertices.splice(k, 1);
      this.pattern.edges = this.pattern.edges.filter(([a, b]) => a !== k && b !== k).map(([a, b]) => [a > k ? a - 1 : a, b > k ? b - 1 : b]);
      this.sel = null;
    });
  }

  _toggleEdge(a, b) {
    if (a === b) return;
    const i = this.pattern.edges.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
    this._edit(() => { if (i >= 0) this.pattern.edges.splice(i, 1); else this.pattern.edges.push([a, b]); });
  }

  render() {
    const p = this.pattern, f = gflow(p);
    this._renderInspector();
    this.delBtn.disabled = this.sel === null;
    // the canvas
    const s = this.svgEl;
    while (s.firstChild) s.removeChild(s.firstChild);
    for (const [a, b] of p.edges) {
      const A = p.vertices[a], B = p.vertices[b];
      if (A && B) s.appendChild(svg('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'pattern-edge' }));
    }
    p.vertices.forEach((v, i) => {
      const g = svg('g', { class: `pattern-vertex${i === this.sel ? ' sel' : ''}` });
      const layer = f.layerOf ? f.layerOf[i] : -1;
      if (v.input) g.appendChild(svg('line', { x1: v.x - 34, y1: v.y, x2: v.x - R, y2: v.y, class: 'pattern-io' }));
      if (v.output) g.appendChild(svg('line', { x1: v.x + R, y1: v.y, x2: v.x + 34, y2: v.y, class: 'pattern-io' }));
      const c = svg('circle', { cx: v.x, cy: v.y, r: R, class: v.output ? 'out' : 'meas' });
      if (layer > 0) c.setAttribute('stroke', LAYER_COLOURS[(layer - 1) % LAYER_COLOURS.length]);
      g.appendChild(c);
      const label = svg('text', { x: v.x, y: v.y + 4, class: 'pattern-label' });
      label.textContent = v.output ? '' : (v.angle || '0');
      g.appendChild(label);
      if (!v.output && planeOf(v) !== 'XY') { const t = svg('text', { x: v.x, y: v.y + R + 11, class: 'pattern-plane' }); t.textContent = planeOf(v); g.appendChild(t); }
      if (layer > 0) { const t = svg('text', { x: v.x + R + 2, y: v.y - R + 2, class: 'pattern-layer' }); t.textContent = String(f.depth - layer + 1); g.appendChild(t); }
      const tip = svg('title');
      tip.textContent = `${v.input ? 'input, ' : ''}${v.output ? 'output' : `measured in the ${planeOf(v)} plane at ${v.angle || '0'}`}${f.g && f.g.has(i) ? ` · corrected by {${f.g.get(i).join(', ')}}` : ''}`;
      g.appendChild(tip);
      g.addEventListener('pointerdown', e => this._drag(e, i));
      s.appendChild(g);
    });
    // the selected vertex's handle: drag it to another vertex to join (or unjoin) them
    if (this.sel !== null && p.vertices[this.sel]) {
      const v = p.vertices[this.sel];
      const h = svg('circle', { cx: v.x, cy: v.y - R - 9, r: 5, class: 'pattern-handle' });
      h.appendChild(Object.assign(svg('title'), { textContent: 'Drag to another vertex to join them (or unjoin them)' }));
      h.addEventListener('pointerdown', e => this._wire(e, this.sel));
      s.appendChild(h);
    }
    // the status: is it deterministic?
    if (!p.vertices.length) this.statusEl.textContent = 'Double-click to add a vertex; drag from a selected vertex’s handle to another to join them.';
    else if (f.why) this.statusEl.textContent = `Not deterministic: ${f.why.replace(/^no gflow: /, 'no gflow — ')}`;
    else this.statusEl.textContent = `Deterministic: it has a ${p.vertices.some(v => !v.output && planeOf(v) !== 'XY') ? '3-plane gflow (PQS Def. 9.5.2)' : 'gflow (PQS §9.2)'}. Measure in ${f.depth} round${f.depth === 1 ? '' : 's'} — the small number by each vertex; vertices with the same number can be measured together. Hover a vertex for its correction set.`;
  }

  _renderInspector() {
    this.inspEl.innerHTML = '';
    const v = this.sel !== null ? this.pattern.vertices[this.sel] : null;
    if (!v) { this.inspEl.appendChild(el('span', 'pattern-dim', `${this.pattern.vertices.length} vertices, ${this.pattern.edges.length} edges · select a vertex to set its role, angle and plane`)); return; }
    const role = el('select', 'editor-type-select');
    for (const [k, t] of [['m', 'Measured'], ['im', 'Input, measured'], ['o', 'Output'], ['io', 'Input and output']]) { const o = el('option', '', t); o.value = k; role.appendChild(o); }
    role.value = v.input ? (v.output ? 'io' : 'im') : v.output ? 'o' : 'm';
    role.addEventListener('change', () => this._edit(() => { v.input = role.value.includes('i'); v.output = role.value.includes('o'); }));
    this.inspEl.append(el('span', 'pattern-dim', `Vertex ${this.sel}:`), role);
    if (!v.output) {
      const lab = el('label', 'pattern-dim', 'angle α ');
      const a = el('input', 'pattern-input'); a.type = 'text'; a.value = v.angle || '0'; a.spellcheck = false;
      a.title = 'The measurement angle in its plane: a multiple of π (π/4, −π/2, …)';
      a.addEventListener('change', () => { const t = latexToUnicode(a.value.trim()) || '0'; this._edit(() => { v.angle = t; }); });
      lab.appendChild(a); this.inspEl.appendChild(lab);
      // the measurement plane (PQS §9.5): XY a Z(α) effect, YZ an X(α) effect, XZ Z(π/2) then X(α)
      const pl = el('select', 'editor-type-select');
      pl.title = 'The measurement plane (PQS §9.5): XY is a Z(α) effect, YZ an X(α) effect, XZ a Z(π/2) phase then an X(α) effect';
      for (const k of PLANES) { const o = el('option', '', `${k} plane`); o.value = k; pl.appendChild(o); }
      pl.value = planeOf(v);
      pl.addEventListener('change', () => this._edit(() => { if (pl.value === 'XY') delete v.plane; else v.plane = pl.value; }));
      this.inspEl.appendChild(pl);
    }
  }

  /** Move a vertex (and select it). */
  _drag(e, i) {
    e.stopPropagation();
    this.sel = i; this.render();
    const v = this.pattern.vertices[i], start = this._pt(e), x0 = v.x, y0 = v.y;
    const move = ev => { const q = this._pt(ev); v.x = Math.round(x0 + q.x - start.x); v.y = Math.round(y0 + q.y - start.y); this.render(); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }

  /** Drag from a vertex's handle to another vertex: join (or unjoin) them. */
  _wire(e, i) {
    e.stopPropagation();
    const v = this.pattern.vertices[i];
    const line = svg('line', { x1: v.x, y1: v.y, x2: v.x, y2: v.y, class: 'pattern-edge drafting' });
    this.svgEl.appendChild(line);
    const move = ev => { const q = this._pt(ev); line.setAttribute('x2', q.x); line.setAttribute('y2', q.y); };
    const up = ev => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      const q = this._pt(ev);
      const j = this.pattern.vertices.findIndex(w => Math.hypot(w.x - q.x, w.y - q.y) <= R + 4);
      line.remove();
      if (j >= 0 && j !== i) this._toggleEdge(i, j); else this.render();
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }

  /** The qubits' order: inputs and outputs top to bottom. */
  _order() { return qubitOrder(this.pattern); }

  _say(text) { this.statusEl.textContent = text; }

  /** The pattern's ZX-diagram, as a diagram of the workbook: time up (PQP), the pattern's left at the bottom. */
  _asDiagram() {
    const p = this.pattern;
    if (!p.vertices.length) { this._say('Add some vertices first'); return; }
    const d = DocumentStore.create('diagram', `Pattern (${p.vertices.length} vertices)`);
    const maxX = Math.max(...p.vertices.map(v => v.x));
    const at = v => ({ x: 80 + v.y * 1.2, y: 80 + (maxX - v.x) * 1.2 });   // the pattern's x is time: up the page
    const other = v => !v.output && planeOf(v) !== 'XY';               // XZ, YZ: its effect is an X spider on a leg of its own
    const ins = p.vertices.map(v => (v.input ? 1 : 0)), outs = p.vertices.map(v => (v.output || other(v) ? 1 : 0));
    const dir = p.edges.map(([a, b]) => (p.vertices[a].x <= p.vertices[b].x ? [a, b] : [b, a]));   // each edge from earlier to later
    for (const [a, b] of dir) { outs[a]++; ins[b]++; }
    const nodes = p.vertices.map((v, i) => {
      const n = new DiagramNode(NODE_TYPES.Z_SPIDER, at(v).x, at(v).y);
      n.inputs = ins[i]; n.outputs = outs[i];
      const ph = v.output ? Phase.ZERO : (Phase.parse(v.angle ?? '') || null);
      const m = ph && ph.mod2(), signed = m && (m.num / m.den > 1 ? m.sub(new Phase(2)) : m);   // α, in (−π, π]
      const alpha = ph ? (ph.isZero() ? '' : signed.toString()) : v.angle;
      n.label = v.output ? '' : other(v) ? (planeOf(v) === 'XZ' ? 'π/2' : '') : alpha;
      d.nodes.set(n.id, n);
      if (other(v)) {                                                  // PQS (9.31): the X(α) effect on the measurement leg
        const e = new DiagramNode(NODE_TYPES.X_SPIDER, n.x + 34, n.y - 46);
        e.inputs = 1; e.outputs = 0; e.label = alpha;
        d.nodes.set(e.id, e);
        d.wires.push(new DiagramWire(n.id, 0, e.id, 0));
      }
      return n;
    });
    const nextIn = p.vertices.map(v => (v.input ? 1 : 0)), nextOut = p.vertices.map(v => (v.output || other(v) ? 1 : 0));
    for (const [a, b] of dir) {
      const A = nodes[a], B = nodes[b];
      const h = new DiagramNode(NODE_TYPES.HADAMARD, (A.x + B.x) / 2, (A.y + B.y) / 2);
      d.nodes.set(h.id, h);
      d.wires.push(new DiagramWire(A.id, nextOut[a]++, h.id, 0), new DiagramWire(h.id, 0, B.id, nextIn[b]++));
    }
    d._undoStack = [];
    d.notify && d.notify();
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Diagram Editor', docId: d.id, owner: this } }));
    this._say(`Made a ZX-diagram of the pattern: the branch where every outcome is 0 (with a gflow, every branch can be corrected to it)${p.vertices.some(other) ? '. A YZ vertex has an X(α) effect on a leg of its own, and an XZ vertex a π/2 phase as well (PQS (9.31))' : ''}.`);
  }

  /** With a gflow, the circuit the pattern computes. */
  _asCircuit() {
    const p = this.pattern, f = gflow(p);
    if (f.why) { this._say(`No circuit: ${f.why}`); return; }
    const bad = angleProblem(p);
    if (bad) { this._say(`No circuit: ${bad}`); return; }
    const ex = circuitFromGraph(asGraph(p, this._order()));
    if (ex.why) { this._say(`No circuit: ${ex.why}`); return; }
    const n = p.vertices.filter(v => v.input).length;
    const c = DocumentStore.add(CircuitDocument.fresh(`From a pattern (${p.vertices.length} vertices)`, n));
    c._edit(() => { c.columns = gatesToColumns(ex.gates, n); });
    c._undoStack = [];
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
    const gadgets = p.vertices.some(v => !v.output && planeOf(v) !== 'XY');
    this._say(`Extracted a circuit on ${n} qubit${n === 1 ? '' : 's'} (up to a global phase): inputs and outputs top to bottom.${gadgets ? ' Each XZ or YZ vertex was read as a phase gadget (PQS (9.33)).' : ''}`);
  }

  onResize() {}
  destroy() { this.el.remove(); }
}

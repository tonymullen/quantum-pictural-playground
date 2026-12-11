/**
 * Rewrites — PQP's diagrammatic rules, applied to a selection.
 *
 *   spider fusion        two connected spiders of one colour → one; phases add   (PQP Thm 8.34, 9.15)
 *   identity             a phase-free spider with one input and one output → a wire
 *   identity box         a Wire node (the identity process 1_A drawn as a box) → a plain wire  (PQP 3.4)
 *   identity (selection) any selection that equals plain wires on its legs (checked, under the proof's
 *                        assumptions: V ∘ V† for a unitary V, H ∘ H, …) → those wires
 *   H–H                  two Hadamards in a row → a wire (H is self-inverse)
 *   colour change        Z(α) ↔ X(α) with H on every leg  (and back)            (PQP (9.125))
 *   π-copy               X(π) through Z(α): Z(−α) with X(π) on every other leg  (PQP Prop. 9.116)
 *   state copy           a basis state through a phase-free spider: copied      (PQP (8.21), Prop. 9.68)
 *   complementarity      a Z and an X spider joined by two wires: disconnected  (PQP (9.30), Hopf)
 *   basis copy           a computational basis state or effect (0, 1, or a summed index i) through a
 *                        phase-free Z spider: copied                            (PQP (8.21))
 *   ⏚ into a spider      ⏚ on a leg of a quantum spider (a thick Z spider) or a white dot: one white
 *                        dot, without that leg — a bastard spider               (PQP (8.70), Thm 8.72)
 *   ⏚ as a sum           ⏚ = Σᵢ doubled ⟨i| over a basis, and back              (PQP (6.37))
 *   strong complementarity  a phase-free Z and X spider joined by one wire: a complete
 *                        bipartite graph of X and Z spiders, one for each of their other legs
 *                                                     (PQP Thm 9.70, (9.74); PQS (sc), §3.2.4)
 *   Euler decomposition  H = Z(π/2) X(π/2) Z(π/2) up to a number, and back   (PQP (9.120); PQS (eu), §3.2.5)
 *
 * Every rewrite is checked with the proof checker before it is kept, so a
 * rule can only ever give an equal diagram. Scalars are exact where they can
 * be: if both sides are numbers, the factor a rule introduces is added as a
 * scalar node (the step is =); with symbols the step is ≈ (equal up to a
 * non-zero scalar), which the checker confirms the same way.
 *
 *   rulesFor(doc, ids)              → [{ id, name, ref, ctx }]   (what applies to this selection)
 *   applyRewrite(doc, rule, ctx)    → { ok, relation, scalar?, why?, nodes }   (edits doc; caller records undo)
 *
 * A proof step's diagram is checked under its proof's assumptions ("V unitary",
 * PQP's "for causal Φ"): a rule may use them, and the check after it does.
 */
import DiagramNode, { NODE_TYPES } from './DiagramNode.js';
import DiagramWire from './DiagramWire.js';
import DiagramDocument from './DiagramDocument.js';
import Phase from '../../core/Phase.js';
import Tensor from '../../core/Tensor.js';
import C from '../../core/Complex.js';
import { checkStep, parsePhaseExpr } from '../../core/ProofCheck.js';
import { evaluateDiagram } from '../../core/ProcessDirac.js';
import { scalarLabel } from '../../core/CircuitToIR.js';
import { parseScalarLabel } from '../../core/ScalarLabel.js';
import { copyFragment, pasteFragment, regionBoundary, replaceRegion } from './Fragment.js';

/** What the proof a diagram is a step of assumes about its symbols (e.g. { V: 'unitary' }); none elsewhere. */
let proofLookup = () => null;
/** How rewrites find a step's proof (set by the proof editor; keeps this module free of the document store). */
export function setProofLookup(fn) { proofLookup = fn; }
const assumptionsOf = doc => { const p = doc && doc.ownerProof ? proofLookup(doc.ownerProof) : null; return (p && p.assumptions) || {}; };

const SPIDERS = new Set(['z-spider', 'x-spider']);
const proofOf = doc => (doc && doc.ownerProof ? proofLookup(doc.ownerProof) : null);
/** The basis variables of a diagram: its summed indices, and its proof's "for all" variables. */
const basisVars = doc => new Set([...(doc.sumIndices || []), ...((proofOf(doc) || {}).forAll || [])]);
/** A computational basis state or effect on one leg: labelled 0, 1, or a basis variable (not a general process). */
const isBasisEnd = (doc, n) => n && (n.type.key === 'state' || n.type.key === 'effect') && !n.process && !n.tensor
  && n.inputs + n.outputs === 1 && (['0', '1'].includes((n.label || '').trim()) || basisVars(doc).has((n.label || '').trim()));
const isSpider = n => SPIDERS.has(n.type.key);
const other = key => (key === 'z-spider' ? NODE_TYPES.X_SPIDER : NODE_TYPES.Z_SPIDER);

/* ---------------- Phases as labels ---------------- */

/** A phase label as { constant: Phase, symbols: {name: {num, den}} } ('' is 0). */
function phaseOf(label) {
  if (!label || !String(label).trim()) return { constant: Phase.ZERO, symbols: {} };
  const p = Phase.parse(label);
  if (p) return { constant: p, symbols: {} };
  return parsePhaseExpr(label);           // null if not a phase expression
}
const ratStr = ({ num, den }, sym) => {
  const n = Math.abs(num);
  return `${n === 1 ? '' : n}${sym}${den === 1 ? '' : '/' + den}`;
};
/** Back to a label: e.g. "α+β", "-α+π/2", "" for 0. */
function labelOf(ph) {
  const terms = [];
  for (const [sym, r] of Object.entries(ph.symbols)) if (r.num) terms.push({ neg: r.num < 0, s: ratStr(r, sym) });
  const c = ph.constant.mod2();
  if (!c.isZero()) {
    const v = c.num / c.den > 1 ? c.sub(new Phase(2)) : c;          // −π/2 rather than 3π/2
    terms.push({ neg: v.num < 0, s: new Phase(Math.abs(v.num), v.den).toString() });
  }
  return terms.map((t, i) => (t.neg ? '-' : i ? '+' : '') + t.s).join('');
}
const addRat = (a, b) => { const num = a.num * b.den + b.num * a.den, den = a.den * b.den; const g = gcd(num, den); return { num: num / g, den: den / g }; };
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
function addPhases(a, b) {
  const s = { ...a.symbols };
  for (const [k, r] of Object.entries(b.symbols)) { s[k] = s[k] ? addRat(s[k], r) : r; if (!s[k].num) delete s[k]; }
  return { constant: a.constant.add(b.constant), symbols: s };
}
const negPhase = p => ({ constant: p.constant.neg(), symbols: Object.fromEntries(Object.entries(p.symbols).map(([k, r]) => [k, { num: -r.num, den: r.den }])) });
const isZeroPhase = p => p && p.constant.mod2().isZero() && !Object.keys(p.symbols).length;
const isPiPhase = p => p && p.constant.mod2().isPI() && !Object.keys(p.symbols).length;

/* ---------------- Graph helpers ---------------- */

/** The wires on a node, with which port of it each is on and the node at the other end. */
function legs(doc, n) {
  const out = [];
  for (const w of doc.wires) {
    if (w.fromNodeId === n.id) out.push({ w, dir: 'out', port: w.fromPort, other: doc.nodes.get(w.toNodeId), otherDir: 'in', otherPort: w.toPort });
    if (w.toNodeId === n.id) out.push({ w, dir: 'in', port: w.toPort, other: doc.nodes.get(w.fromNodeId), otherDir: 'out', otherPort: w.fromPort });
  }
  return out;
}
const wireBetween = (doc, a, b) => doc.wires.filter(w => (w.fromNodeId === a.id && w.toNodeId === b.id) || (w.fromNodeId === b.id && w.toNodeId === a.id));
const add = (doc, type, x, y, props = {}) => { const n = new DiagramNode(type, x, y); Object.assign(n, props); doc.nodes.set(n.id, n); return n; };
const connect = (doc, from, fp, to, tp) => doc.wires.push(new DiagramWire(from.id, fp, to.id, tp));
const drop = (doc, ws) => { const s = new Set(ws); doc.wires = doc.wires.filter(w => !s.has(w)); };

/**
 * Put a one-in-one-out node on a spider's leg (dir, port): between it and
 * whatever that leg is wired to, or just beyond it if the leg is open.
 */
function insertOnLeg(doc, s, dir, port, type, props) {
  const w = doc.wireOnPort(s.id, dir, port);
  const p = s.port(dir, port);
  let q;
  if (w) { const o = dir === 'out' ? doc.nodes.get(w.toNodeId) : doc.nodes.get(w.fromNodeId); q = o.port(dir === 'out' ? 'in' : 'out', dir === 'out' ? w.toPort : w.fromPort); }
  else q = { x: p.x + (p.x - s.x) * 0.6, y: p.y + (dir === 'out' ? -45 : 45) };
  const m = add(doc, type, (p.x + q.x) / 2, (p.y + q.y) / 2, props);
  if (w) drop(doc, [w]);
  if (dir === 'out') {
    connect(doc, s, port, m, 0);
    if (w) connect(doc, m, 0, doc.nodes.get(w.toNodeId), w.toPort);
  } else {
    connect(doc, m, 0, s, port);
    if (w) connect(doc, doc.nodes.get(w.fromNodeId), w.fromPort, m, 0);
  }
  return m;
}

/** Replace a one-in-one-out node by a plain wire between its neighbours (or a wire node, if a side is open). */
function bypass(doc, n) {
  const wi = doc.wireOnPort(n.id, 'in', 0), wo = doc.wireOnPort(n.id, 'out', 0);
  drop(doc, [wi, wo].filter(Boolean));
  doc.nodes.delete(n.id);
  if (wi && wo) { connect(doc, doc.nodes.get(wi.fromNodeId), wi.fromPort, doc.nodes.get(wo.toNodeId), wo.toPort); return null; }
  const id = add(doc, NODE_TYPES.IDENTITY, n.x, n.y, { thick: !!n.thick });
  if (wi) connect(doc, doc.nodes.get(wi.fromNodeId), wi.fromPort, id, 0);
  if (wo) connect(doc, id, 0, doc.nodes.get(wo.toNodeId), wo.toPort);
  return id;
}

/* ---------------- Graph-like diagrams (PQS ch. 5, 7) ---------------- */

const isZ = n => n && n.type === NODE_TYPES.Z_SPIDER && !n.thick;
const isHEdge = n => n && n.type === NODE_TYPES.HADAMARD && !n.thick && n.inputs === 1 && n.outputs === 1;
/** The far end of a wire leg of an H node: the node on its other side. */
const acrossH = (doc, h, from) => {
  for (const w of doc.wires) {
    if (w.toNodeId === h.id && w.fromNodeId !== from.id) return doc.nodes.get(w.fromNodeId);
    if (w.fromNodeId === h.id && w.toNodeId !== from.id) return doc.nodes.get(w.toNodeId);
  }
  return null;
};
/**
 * A Z spider's neighbours in the graph, when every leg of it is a Hadamard edge to
 * another (thin) Z spider, each neighbour reached once: [{ nb, h }]. Otherwise null
 * (it has a boundary or another kind of leg: not an internal spider of a graph-like diagram).
 */
function hNeighbours(doc, s) {
  const out = [];
  for (const l of legs(doc, s)) {
    if (!isHEdge(l.other)) return null;
    const nb = acrossH(doc, l.other, s);
    if (!isZ(nb) || nb === s || out.some(o => o.nb === nb)) return null;
    out.push({ nb, h: l.other });
  }
  return out.length === s.inputs + s.outputs ? out : null;
}
/** The Hadamard edges between two spiders, and whether a plain wire joins them too. */
function edgesBetween(doc, a, b) {
  const hs = legs(doc, a).filter(l => isHEdge(l.other) && acrossH(doc, l.other, a) === b).map(l => l.other);
  return { hs: [...new Set(hs)], plain: wireBetween(doc, a, b).length > 0 };
}
/** Every pair in `nodes` joined by at most one Hadamard edge and no plain wire (a simple graph there). */
function simpleAmong(doc, nodes) {
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const e = edgesBetween(doc, nodes[i], nodes[j]);
    if (e.plain || e.hs.length > 1) return false;
  }
  return true;
}
/** Remove a Hadamard edge: the H node, its two wires, and the legs they were on. */
function removeHEdge(doc, h) {
  const ends = doc.wires.filter(w => w.fromNodeId === h.id || w.toNodeId === h.id);
  for (const w of ends) {
    const s = doc.nodes.get(w.fromNodeId === h.id ? w.toNodeId : w.fromNodeId);
    const dir = w.fromNodeId === h.id ? 'in' : 'out', port = w.fromNodeId === h.id ? w.toPort : w.fromPort;
    if (s && s.isSpider()) doc.removeLeg(s, dir, port); else drop(doc, [w]);
  }
  doc.nodes.delete(h.id);
}
/** Add a Hadamard edge between two spiders: from the lower one's new output to the upper one's new input. */
function addHEdge(doc, a, b) {
  const [lo, hi] = a.y > b.y || (a.y === b.y && a.x < b.x) ? [a, b] : [b, a];
  lo.outputs++; hi.inputs++;
  if (lo.legThick && lo.legThick.out) lo.legThick.out.push(false);
  if (hi.legThick && hi.legThick.in) hi.legThick.in.push(false);
  const h = add(doc, NODE_TYPES.HADAMARD, (lo.x + hi.x) / 2 + 14, (lo.y + hi.y) / 2);
  connect(doc, lo, lo.outputs - 1, h, 0); connect(doc, h, 0, hi, hi.inputs - 1);
  return h;
}
/** Complement the edge between two spiders. */
function toggleHEdge(doc, a, b) {
  const { hs } = edgesBetween(doc, a, b);
  if (hs.length) removeHEdge(doc, hs[0]); else addHEdge(doc, a, b);
}
/** A constant phase: its multiple of π/2 (0–3), or null for anything else. */
const quarterOf = n => { const p = phaseOf(n.label); if (!p || Object.keys(p.symbols).length) return null; const c = p.constant.mod2(); const k = c.num * 2 / c.den; return Number.isInteger(k) ? k : null; };
const addToPhase = (n, ph) => { n.label = labelOf(addPhases(phaseOf(n.label) || { constant: Phase.ZERO, symbols: {} }, { constant: ph, symbols: {} })); };
/**
 * A phase gadget's leaf (PQS (7.10)): a thin Z spider with a single leg, wired to a
 * phase-free X hub whose other legs are plain wires to Z spiders. → { leaf, hub, on: Set of spiders } | null
 */
function gadgetOf(doc, leaf) {
  if (!isZ(leaf) || leaf.inputs + leaf.outputs !== 1) return null;
  const [l] = legs(doc, leaf);
  const hub = l && l.other;
  if (!hub || hub.type !== NODE_TYPES.X_SPIDER || hub.thick || !isZeroPhase(phaseOf(hub.label))) return null;
  const rest = legs(doc, hub).filter(x => x.other !== leaf);
  if (rest.length !== hub.inputs + hub.outputs - 1 || !rest.length) return null;
  const on = new Set(rest.map(x => x.other));
  if (on.size !== rest.length || ![...on].every(isZ)) return null;
  return { leaf, hub, on };
}

/* ---------------- The rules ---------------- */

/** A number node's label as a symbol λ, its inverse 1/λ (or λ⁻¹), or null for a numeral. */
const symbolOf = n => { const t = (n.label || '').trim(); return parseScalarLabel(t) ? null : t; };
const inverseOf = t => { const m = /^(?:1\/(.+)|(.+)⁻¹)$/.exec(t); return m ? (m[1] || m[2]).replace(/^\((.*)\)$/, '$1') : null; };
const isScalar = n => n && n.type.key === 'scalar' && !n.thick;

const RULES = [
  {
    // PQP (3.27): a zero process absorbs everything — here, the number 0 eats the other numbers beside it
    id: 'zero', name: 'Zero eats everything (3.27)', ref: 'the number 0 absorbs the numbers beside it: 0 · λ = 0 (PQP 3.27)',
    match(doc, sel) {
      const zero = sel.find(n => isScalar(n) && (n.label || '').trim() === '0');
      if (sel.length < 2 || !zero) return null;
      const rest = sel.filter(n => n !== zero);
      const numbers = rest.filter(isScalar), pieces = rest.filter(n => !isScalar(n));
      if (!pieces.length) return { zero, numbers, pieces, legs: null };
      // the rest becomes plain wires: it needs as many inputs as outputs, thick to thick
      const legs = regionBoundary(doc, pieces.map(n => n.id));
      if (legs.in.length !== legs.out.length || legs.in.some((l, i) => l.thick !== legs.out[i].thick)) return null;
      return { zero, numbers, pieces, legs };
    },
    apply(doc, { zero, numbers, pieces, legs }) {
      for (const n of numbers) doc.nodes.delete(n.id);
      if (pieces.length) {
        const k = legs.in.length;
        const frag = { nodes: Array.from({ length: k }, (_, i) => ({ id: `w${i}`, typeKey: 'identity', x: (i - (k - 1) / 2) * 40, y: 0, label: '', inputs: 1, outputs: 1, thick: legs.in[i].thick || undefined })),
          wires: [], inputs: Array.from({ length: k }, (_, i) => ({ node: i, port: 0, thick: legs.in[i].thick })), outputs: Array.from({ length: k }, (_, i) => ({ node: i, port: 0, thick: legs.in[i].thick })) };
        if (k) replaceRegion(doc, pieces.map(n => n.id), frag);
        else for (const n of pieces) doc.nodes.delete(n.id);
        doc.wires = doc.wires.filter(w => doc.nodes.has(w.fromNodeId) && doc.nodes.has(w.toNodeId));
      }
      return { nodes: [zero] };
    },
  },
  {
    // PQP §3.4.1: numbers side by side multiply; 1 is the empty diagram; λ · 1/λ = 1 for λ not zero
    id: 'numbers', name: 'Multiply numbers', ref: 'numbers side by side multiply; λ and 1/λ cancel for λ not zero (PQP §3.4.1)',
    match(doc, sel) {
      if (!sel.length || !sel.every(isScalar)) return null;
      const syms = sel.map(symbolOf);
      if (syms.every(x => x === null)) return sel.length >= 2 || (sel.length === 1 && (sel[0].label || '').trim() === '1') ? { sel, kind: 'concrete' } : null;
      // λ beside 1/λ (λ assumed non-zero)
      if (sel.length === 2) {
        const [a, b] = syms;
        if (a && b && (inverseOf(a) === b || inverseOf(b) === a)) {
          const lam = inverseOf(a) || inverseOf(b);
          if (assumptionsOf(doc)[lam] === 'nonzero') return { sel, kind: 'inverse', lam };
        }
      }
      return null;
    },
    apply(doc, { sel, kind }) {
      const x = sel.reduce((s, n) => s + n.x, 0) / sel.length, y = sel.reduce((s, n) => s + n.y, 0) / sel.length;
      let z = C.ONE;
      if (kind === 'concrete') for (const n of sel) z = C.mul(z, parseScalarLabel(n.label.trim()));
      for (const n of sel) doc.nodes.delete(n.id);
      if (C.eq(z, C.ONE, 1e-12)) return { nodes: [] };
      return { nodes: [add(doc, NODE_TYPES.SCALAR, x, y, { label: niceScalar(z), tensor: new Tensor(1, 1, [z]) })] };
    },
  },
  {
    // PQP Def. 3.39: f ≈ λ f for λ not zero — removing a non-zero number is ≈
    id: 'approx', name: 'Drop a non-zero number (≈)', ref: 'f ≈ λ f for λ not zero (PQP Def. 3.39)', approx: true,
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (!isScalar(n)) return null;
      const t = (n.label || '').trim(), z = parseScalarLabel(t);
      if (z ? C.isZero(z) : assumptionsOf(doc)[t] !== 'nonzero') return null;
      return { n };
    },
    apply(doc, { n }) { doc.nodes.delete(n.id); return { nodes: [] }; },
  },
  {
    // PQP Def. 4.23 / §4.2.3: a state bent round a cap is its transpose, an effect (and the other way round)
    id: 'bend', name: 'Bend round a cap (transpose)', ref: 'a state bent round a cap is its transpose, an effect; an effect bent round a cup is a state (PQP Def. 4.23)',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      const opt = n && typeof doc.slideOptions === 'function' && doc.slideOptions(n).find(o => o.bend);
      return opt ? { n, opt } : null;
    },
    apply(doc, { n, opt }) { return { nodes: [doc.slide(n, opt)] }; },
  },
  {
    id: 'fuse', name: 'Fuse spiders', ref: 'spider fusion (PQP Thm 8.34; with phases Thm 9.15)',
    match(doc, sel) {
      const pair = (a, b) => a && b && a !== b && isSpider(a) && a.type === b.type && !!a.thick === !!b.thick && wireBetween(doc, a, b).length > 0;
      if (sel.length === 2 && pair(sel[0], sel[1])) return { a: sel[0], b: sel[1] };
      if (sel.length === 1 && isSpider(sel[0])) {
        const ns = [...new Set(legs(doc, sel[0]).map(l => l.other))].filter(o => pair(sel[0], o));
        if (ns.length === 1) return { a: sel[0], b: ns[0] };
      }
      return null;
    },
    apply(doc, { a, b }) {
      const pa = phaseOf(a.label), pb = phaseOf(b.label);
      if (!pa || !pb) return { ok: false, why: 'A phase is not of the form α, 2α−π/2, …' };
      const between = new Set(wireBetween(doc, a, b));
      const s = add(doc, a.type, (a.x + b.x) / 2, (a.y + b.y) / 2, { thick: !!a.thick, label: labelOf(addPhases(pa, pb)) });
      let nin = 0, nout = 0;
      const moves = [];
      for (const n of [a, b]) for (const l of legs(doc, n)) {
        if (between.has(l.w)) continue;
        moves.push({ l, port: l.dir === 'in' ? nin++ : nout++ });
      }
      // open legs of a and b stay legs of the fused spider
      const openIn = [a, b].reduce((k, n) => k + countOpen(doc, n, 'in'), 0), openOut = [a, b].reduce((k, n) => k + countOpen(doc, n, 'out'), 0);
      s.inputs = nin + openIn; s.outputs = nout + openOut;
      drop(doc, [...between, ...moves.map(m => m.l.w)]);
      for (const { l, port } of moves) {
        if (l.dir === 'in') connect(doc, l.other, l.otherPort, s, port);
        else connect(doc, s, port, l.other, l.otherPort);
      }
      doc.nodes.delete(a.id); doc.nodes.delete(b.id);
      return { nodes: [s] };
    },
  },
  {
    id: 'identity', name: 'Remove identity', ref: 'a phase-free spider with two legs is a wire',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      return n && isSpider(n) && n.inputs === 1 && n.outputs === 1 && isZeroPhase(phaseOf(n.label)) ? { n } : null;
    },
    apply(doc, { n }) { const id = bypass(doc, n); return { nodes: id ? [id] : [] }; },
  },
  {
    // PQP (3.4) and Def. 3.8(b): an identity box connected to another box vanishes
    id: 'identity-box', name: 'Remove identity box (3.4)', ref: 'an identity box joined to other boxes vanishes (PQP 3.4, Def. 3.8(b))',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (!n || n.type.key !== 'identity') return null;
      const wi = doc.wireOnPort(n.id, 'in', 0), wo = doc.wireOnPort(n.id, 'out', 0);
      // both ends joined to something else (with an open end, the box is the diagram's own wire)
      return wi && wo && wi.fromNodeId !== n.id && wo.toNodeId !== n.id ? { n } : null;
    },
    apply(doc, { n }) { bypass(doc, n); return { nodes: [] }; },
  },
  {
    // Any selection that is the identity on its wires: V ∘ V† with V assumed unitary, an H·H, a snake…
    id: 'identity-region', name: 'Remove identity', ref: 'the selection equals plain wires on its legs (checked, under the proof\u2019s assumptions)',
    match(doc, sel) {
      if (sel.length < 2 || sel.length > 40) return null;
      const ids = sel.map(n => n.id);
      const legs = regionBoundary(doc, ids);
      const k = legs.in.length;
      if (!k || legs.out.length !== k) return null;
      if (legs.in.some((l, i) => l.thick !== legs.out[i].thick)) return null;
      // what is selected, on its own, against k plain wires (input i to output i, left to right)
      const frag = new DiagramDocument('selection');
      frag.tensorOrder = doc.tensorOrder;
      pasteFragment(frag, copyFragment(doc, ids), 0, 0);
      const wires = new DiagramDocument('identity');
      wires.tensorOrder = doc.tensorOrder;
      for (let i = 0; i < k; i++) add(wires, NODE_TYPES.IDENTITY, i * 60, 0, { thick: !!legs.in[i].thick });
      const assumptions = assumptionsOf(doc);
      let r;
      try { r = checkStep(frag.toIR(), wires.toIR(), '=', { assumptions }); } catch { return null; }
      if (r.status !== 'ok') {
        try { r = checkStep(frag.toIR(), wires.toIR(), '≈', { assumptions }); } catch { return null; }
        if (r.status !== 'ok') return null;
      }
      // say which assumptions it rests on (V unitary), for the step's note
      const labels = new Set(sel.map(n => n.label).filter(Boolean));
      const because = Object.entries(assumptions).filter(([x]) => labels.has(x)).map(([x, a]) => `${x} ${a}`);
      return { ids, k, thick: legs.in.map(l => !!l.thick), because };
    },
    apply(doc, { ids, k, thick }) {
      const frag = { nodes: thick.map((t, i) => ({ id: `w${i}`, typeKey: 'identity', x: i * 60, y: 0, label: '', inputs: 1, outputs: 1, thick: t || undefined })),
        wires: [], inputs: thick.map((t, i) => ({ node: i, port: 0, thick: t })), outputs: thick.map((t, i) => ({ node: i, port: 0, thick: t })) };
      const added = replaceRegion(doc, ids, frag);
      // a wire joined at both ends is just that wire; one with an open end stays a Wire piece (the diagram's own leg)
      const kept = [];
      for (const n of added) { const left = bypass(doc, n); if (left) kept.push(left); }
      return { nodes: kept };
    },
  },
  {
    id: 'hh', name: 'Cancel H·H', ref: 'H is self-inverse',
    match(doc, sel) {
      const isH = n => n && n.type.key === 'hadamard' && n.inputs === 1 && n.outputs === 1;
      const next = h => { const w = doc.wireOnPort(h.id, 'out', 0); return w ? doc.nodes.get(w.toNodeId) : null; };
      const prev = h => { const w = doc.wireOnPort(h.id, 'in', 0); return w ? doc.nodes.get(w.fromNodeId) : null; };
      if (sel.length === 2 && isH(sel[0]) && isH(sel[1]) && !!sel[0].thick === !!sel[1].thick) {
        if (next(sel[0]) === sel[1]) return { a: sel[0], b: sel[1] };
        if (next(sel[1]) === sel[0]) return { a: sel[1], b: sel[0] };
      }
      if (sel.length === 1 && isH(sel[0])) {
        const h = sel[0];
        if (isH(next(h)) && !!next(h).thick === !!h.thick) return { a: h, b: next(h) };
        if (isH(prev(h)) && !!prev(h).thick === !!h.thick) return { a: prev(h), b: h };
      }
      return null;
    },
    apply(doc, { a, b }) {
      const wi = doc.wireOnPort(a.id, 'in', 0), wo = doc.wireOnPort(b.id, 'out', 0), mid = doc.wireOnPort(a.id, 'out', 0);
      drop(doc, [wi, wo, mid].filter(Boolean));
      doc.nodes.delete(a.id); doc.nodes.delete(b.id);
      if (wi && wo) { connect(doc, doc.nodes.get(wi.fromNodeId), wi.fromPort, doc.nodes.get(wo.toNodeId), wo.toPort); return { nodes: [] }; }
      const id = add(doc, NODE_TYPES.IDENTITY, (a.x + b.x) / 2, (a.y + b.y) / 2, { thick: !!a.thick });
      if (wi) connect(doc, doc.nodes.get(wi.fromNodeId), wi.fromPort, id, 0);
      if (wo) connect(doc, id, 0, doc.nodes.get(wo.toNodeId), wo.toPort);
      return { nodes: [id] };
    },
  },
  {
    id: 'colour', name: 'Colour change', ref: 'colour change: Z(α) = H X(α) H on every leg (PQP (9.125))',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (!n || !isSpider(n)) return null;
      // back: every leg goes into its own H → drop them and change colour
      const ls = legs(doc, n);
      const total = n.inputs + n.outputs;
      const hs = ls.map(l => l.other).filter(o => o.type.key === 'hadamard' && o.inputs === 1 && o.outputs === 1 && !!o.thick === !!n.thick);
      const back = total > 0 && ls.length === total && hs.length === total && new Set(hs).size === total;
      return { n, back };
    },
    apply(doc, { n, back }) {
      const s = add(doc, other(n.type.key), n.x, n.y, { label: n.label, thick: !!n.thick, inputs: n.inputs, outputs: n.outputs });
      if (back) {
        // each H's far side wires straight to the new spider (same port), or the port stays open
        for (const l of legs(doc, n)) {
          const h = l.other;
          const far = l.dir === 'in' ? doc.wireOnPort(h.id, 'in', 0) : doc.wireOnPort(h.id, 'out', 0);
          drop(doc, [l.w, far].filter(Boolean));
          doc.nodes.delete(h.id);
          if (far) {
            if (l.dir === 'in') connect(doc, doc.nodes.get(far.fromNodeId), far.fromPort, s, l.port);
            else connect(doc, s, l.port, doc.nodes.get(far.toNodeId), far.toPort);
          }
        }
      } else {
        for (const l of legs(doc, n)) {
          drop(doc, [l.w]);
          if (l.dir === 'in') connect(doc, l.other, l.otherPort, s, l.port); else connect(doc, s, l.port, l.other, l.otherPort);
        }
      }
      doc.nodes.delete(n.id);
      const hs = [];
      if (!back) {
        doc.refreshLegs && doc.refreshLegs();
        for (let i = 0; i < s.inputs; i++) hs.push(insertOnLeg(doc, s, 'in', i, NODE_TYPES.HADAMARD, { thick: !!s.thick }));
        for (let i = 0; i < s.outputs; i++) hs.push(insertOnLeg(doc, s, 'out', i, NODE_TYPES.HADAMARD, { thick: !!s.thick }));
      }
      return { nodes: [s, ...hs] };
    },
  },
  {
    id: 'picopy', name: 'π-copy', ref: 'π-copy: X(π) passes through Z(α), which becomes Z(−α) (PQP Prop. 9.116)',
    match(doc, sel) {
      const isPi = (p, s) => p && isSpider(p) && p.type !== s.type && p.inputs === 1 && p.outputs === 1 && !!p.thick === !!s.thick && isPiPhase(phaseOf(p.label));
      const piOn = s => legs(doc, s).filter(l => isPi(l.other, s));
      if (sel.length === 2) for (const [s, p] of [[sel[0], sel[1]], [sel[1], sel[0]]])
        if (isSpider(s) && isPi(p, s) && wireBetween(doc, s, p).length === 1 && phaseOf(s.label)) return { s, p };
      if (sel.length === 1 && isSpider(sel[0]) && phaseOf(sel[0].label)) {
        const ps = piOn(sel[0]);
        if (ps.length === 1) return { s: sel[0], p: ps[0].other };
      }
      return null;
    },
    apply(doc, { s, p }) {
      const link = wireBetween(doc, s, p)[0];
      const sDir = link.fromNodeId === s.id ? 'out' : 'in', sPort = sDir === 'out' ? link.fromPort : link.toPort;
      // p's other leg (its far side) takes p's place on s
      const far = legs(doc, p).find(l => l.w !== link);
      drop(doc, [link, far ? far.w : null].filter(Boolean));
      doc.nodes.delete(p.id);
      // p sat on one wire: whatever was on its far side now meets s directly
      if (far) {
        if (sDir === 'in') connect(doc, far.other, far.otherPort, s, sPort);
        else connect(doc, s, sPort, far.other, far.otherPort);
      }
      s.label = labelOf(negPhase(phaseOf(s.label)));
      doc.refreshLegs && doc.refreshLegs();
      const added = [];
      const typ = p.type;
      for (let i = 0; i < s.inputs; i++) if (!(sDir === 'in' && i === sPort)) added.push(insertOnLeg(doc, s, 'in', i, typ, { label: 'π', thick: !!s.thick }));
      for (let i = 0; i < s.outputs; i++) if (!(sDir === 'out' && i === sPort)) added.push(insertOnLeg(doc, s, 'out', i, typ, { label: 'π', thick: !!s.thick }));
      return { nodes: [s, ...added] };
    },
  },
  {
    id: 'copy', name: 'Copy state', ref: 'a basis state copies through a phase-free spider (PQP (8.21), Prop. 9.68)',
    match(doc, sel) {
      // k: an other-colour spider with one leg, phase 0 or π, wired to the spider s
      const isOther = (k, s) => k && isSpider(k) && k.type !== s.type && k.inputs + k.outputs === 1 && !!k.thick === !!s.thick
        && (isZeroPhase(phaseOf(k.label)) || isPiPhase(phaseOf(k.label)));
      const ok = s => isSpider(s) && isZeroPhase(phaseOf(s.label));
      // …or a computational basis state/effect (0, 1, a summed index) on a Z spider: the Z spider copies that basis
      const zBasis = (k, s) => s.type === NODE_TYPES.Z_SPIDER && isBasisEnd(doc, k) && !!k.thick === !!s.thick;
      const basis = (k, s) => isOther(k, s) || zBasis(k, s);
      if (sel.length === 2) for (const [s, k] of [[sel[0], sel[1]], [sel[1], sel[0]]])
        if (ok(s) && basis(k, s) && wireBetween(doc, s, k).length === 1) return { s, k };
      if (sel.length === 1 && ok(sel[0])) {
        const ks = legs(doc, sel[0]).filter(l => basis(l.other, sel[0]));
        if (ks.length === 1) return { s: sel[0], k: ks[0].other };
      }
      return null;
    },
    apply(doc, { s, k }) {
      const link = wireBetween(doc, s, k)[0];
      const added = [];
      // its open legs, found before any wire is dropped (a dropped wire would leave its leg looking open)
      const open = [];
      for (const dir of ['in', 'out']) for (let i = 0; i < (dir === 'in' ? s.inputs : s.outputs); i++) if (!doc.wireOnPort(s.id, dir, i)) open.push({ dir, i });
      for (const l of legs(doc, s)) {
        if (l.w === link) continue;
        drop(doc, [l.w]);
        // the copy points the way the leg went: a state feeding what s fed, an effect taking what fed s
        const p = s.port(l.dir, l.port), q = l.other.port(l.otherDir, l.otherPort);
        const at = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
        const c = add(doc, copyType(k, l.dir), at.x, at.y, { label: k.label, thick: !!k.thick, inputs: l.dir === 'out' ? 0 : 1, outputs: l.dir === 'out' ? 1 : 0 });
        if (l.dir === 'out') connect(doc, c, 0, l.other, l.otherPort); else connect(doc, l.other, l.otherPort, c, 0);
        added.push(c);
      }
      // open legs of s get a copy each, too
      for (const { dir, i } of open) {
        const p = s.port(dir, i);
        added.push(add(doc, copyType(k, dir), p.x, p.y + (dir === 'out' ? -30 : 30), { label: k.label, thick: !!k.thick, inputs: dir === 'out' ? 0 : 1, outputs: dir === 'out' ? 1 : 0 }));
      }
      drop(doc, [link]);
      doc.nodes.delete(s.id); doc.nodes.delete(k.id);
      return { nodes: added };
    },
  },
  {
    // PQP (8.70): ⏚ is a white dot with one thick leg; Thm 8.72: fusing anything with a white dot gives a white dot.
    // So ⏚ on a leg of a quantum spider (a doubled Z spider) leaves a white dot with the other legs, thick: a
    // bastard spider (Def. 8.71). One output of the doubled copy spider discarded is decoherence (8.63).
    id: 'discard-leg', name: 'Fuse ⏚ into a spider (Thm 8.72)', ref: '⏚ is a white dot (PQP (8.70)); fused with a quantum spider or a white dot it gives a white dot without that leg (Thm 8.72)',
    match(doc, sel) {
      const spiderOk = n => n && ((n.type === NODE_TYPES.Z_SPIDER && n.thick) || n.type.key === 'dot');
      const groundOn = n => legs(doc, n).filter(l => l.dir === 'out' && l.other && l.other.type.key === 'discard').map(l => l.other);
      const feeder = g => { const w = doc.wireOnPort(g.id, 'in', 0); return w ? doc.nodes.get(w.fromNodeId) : null; };
      if (sel.length === 2) for (const [n, g] of [[sel[0], sel[1]], [sel[1], sel[0]]])
        if (spiderOk(n) && g.type.key === 'discard' && feeder(g) === n) return { n, g };
      if (sel.length === 1 && sel[0].type.key === 'discard' && spiderOk(feeder(sel[0]))) return { n: feeder(sel[0]), g: sel[0] };
      if (sel.length === 1 && spiderOk(sel[0])) { const gs = groundOn(sel[0]); if (gs.length >= 1) return { n: sel[0], g: gs[0] }; }
      return null;
    },
    apply(doc, { n, g }) {
      const link = doc.wireOnPort(g.id, 'in', 0);
      const thickOf = (dir, i) => (n.type.key === 'dot' ? n.portIsThick(dir, i) : true);
      const dot = add(doc, NODE_TYPES.DOT, n.x, n.y, { thick: false });
      const lt = { in: [], out: [] }, moves = [];
      for (const dir of ['in', 'out']) {
        for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) {
          const w = doc.wireOnPort(n.id, dir, i);
          if (w === link) continue;
          const port = lt[dir].length;
          lt[dir].push(thickOf(dir, i));
          if (w) moves.push({ w, dir, port });
        }
      }
      dot.inputs = lt.in.length; dot.outputs = lt.out.length; dot.legThick = lt;
      drop(doc, [link, ...moves.map(m => m.w)]);
      for (const { w, dir, port } of moves) {
        if (dir === 'in') connect(doc, doc.nodes.get(w.fromNodeId), w.fromPort, dot, port);
        else connect(doc, dot, port, doc.nodes.get(w.toNodeId), w.toPort);
      }
      doc.nodes.delete(n.id); doc.nodes.delete(g.id);
      return { nodes: [dot] };
    },
  },
  {
    // PQP (6.37): the discard is the sum of the doubled basis effects, ⏚ = Σᵢ ⟨i|^ (the cap, decomposed)
    id: 'discard-sum', name: 'Discard as a sum over a basis (6.37)', ref: '⏚ = Σᵢ doubled ⟨i|: discarding is the doubled basis effects added up (PQP (6.37))',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (!n) return null;
      if (n.type.key === 'discard') return { n, expand: true };
      // back: a thick effect labelled with a summed index that nothing else uses
      const t = (n.label || '').trim();
      if (n.type.key === 'effect' && n.thick && !n.process && n.inputs === 1 && (doc.sumIndices || []).includes(t)
        && [...doc.nodes.values()].filter(m => (m.label || '').includes(t)).length === 1) return { n, expand: false, index: t };
      return null;
    },
    apply(doc, { n, expand, index }) {
      const w = doc.wireOnPort(n.id, 'in', 0);
      doc.nodes.delete(n.id);
      if (w) drop(doc, [w]);
      let m;
      if (expand) {
        const used = new Set([...(doc.sumIndices || []), ...[...doc.nodes.values()].map(x => (x.label || '').trim())]);
        const i = ['i', 'j', 'k', 'l', 'm'].find(x => !used.has(x)) || `i${doc.sumIndices.length}`;
        m = add(doc, NODE_TYPES.EFFECT, n.x, n.y, { label: i, thick: true });
        doc.sumIndices = [...(doc.sumIndices || []), i];
      } else {
        m = add(doc, NODE_TYPES.DISCARD, n.x, n.y);
        doc.sumIndices = doc.sumIndices.filter(x => x !== index);
      }
      if (w) connect(doc, doc.nodes.get(w.fromNodeId), w.fromPort, m, 0);
      return { nodes: [m] };
    },
  },
  {
    // PQP Thm 9.70, (9.74) (PQS (sc)): phase-free spiders of the two colours, joined by one wire, are a
    // complete bipartite graph: an X spider for each of the Z spider's other legs, a Z spider for each of the
    // X spider's, every new X joined to every new Z. It holds up to a non-zero number (the check adds it).
    id: 'bialgebra', name: 'Strong complementarity (bialgebra)', ref: 'a Z and an X spider joined by one wire become a complete bipartite graph of X and Z spiders (PQP Thm 9.70, (9.74))',
    match(doc, sel) {
      if (sel.length >= 3) return bipartiteOf(doc, sel);       // and back: a complete bipartite graph into two spiders
      if (sel.length !== 2) return null;
      const [a, b] = sel;
      if (!isSpider(a) || !isSpider(b) || a.type === b.type || !!a.thick !== !!b.thick) return null;
      if (!isZeroPhase(phaseOf(a.label)) || !isZeroPhase(phaseOf(b.label))) return null;
      const between = wireBetween(doc, a, b);
      if (between.length !== 1) return null;
      const z = a.type === NODE_TYPES.Z_SPIDER ? a : b, x = z === a ? b : a;
      return { z, x, link: between[0] };
    },
    apply(doc, ctx) {
      if (ctx.back) return bipartiteBack(doc, ctx);
      const { z, x, link } = ctx;
      // every leg of a spider but `link`, wired or open, in port order
      const others = n => {
        const out = [];
        for (const dir of ['in', 'out']) for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) {
          const w = doc.wireOnPort(n.id, dir, i);
          if (w === link) continue;
          const other = w ? doc.nodes.get(dir === 'in' ? w.fromNodeId : w.toNodeId) : null;
          out.push({ dir, w, other, otherPort: w ? (dir === 'in' ? w.fromPort : w.toPort) : null, at: n.port(dir, i) });
        }
        return out;
      };
      const zl = others(z), xl = others(x);
      const zFirst = link.fromNodeId === z.id;              // the link runs z → x: the new X spiders feed the new Z spiders
      // each new layer spread across the line from z to x, so the bipartite graph is drawn as a grid
      const dx = x.x - z.x, dy = x.y - z.y, len = Math.hypot(dx, dy) || 1, px = -dy / len, py = dx / len;
      const make = (type, leg, at, k, i, nBip, bipIn) => {
        const legIn = leg.dir === 'in' ? 1 : 0, legOut = leg.dir === 'out' ? 1 : 0, off = (i - (k - 1) / 2) * 48;
        return add(doc, type, at.x + px * off, at.y + py * off, { thick: !!z.thick, label: '',
          inputs: legIn + (bipIn ? nBip : 0), outputs: legOut + (bipIn ? 0 : nBip) });
      };
      const xs = zl.map((leg, i) => make(NODE_TYPES.X_SPIDER, leg, z, zl.length, i, xl.length, !zFirst));
      const zs = xl.map((leg, j) => make(NODE_TYPES.Z_SPIDER, leg, x, xl.length, j, zl.length, zFirst));
      drop(doc, [link, ...zl.map(l => l.w), ...xl.map(l => l.w)].filter(Boolean));
      doc.nodes.delete(z.id); doc.nodes.delete(x.id);
      const reattach = (n, leg) => {
        if (!leg.w) {   // an open leg: a wire piece where it was keeps the diagram's boundary in its order
          const id = add(doc, NODE_TYPES.IDENTITY, leg.at.x, leg.at.y + (leg.dir === 'in' ? 20 : -20), { thick: !!z.thick });
          if (leg.dir === 'in') connect(doc, id, 0, n, 0); else connect(doc, n, 0, id, 0);
          return;
        }
        if (leg.dir === 'in') connect(doc, leg.other, leg.otherPort, n, 0); else connect(doc, n, 0, leg.other, leg.otherPort);
      };
      zl.forEach((leg, i) => reattach(xs[i], leg));
      xl.forEach((leg, j) => reattach(zs[j], leg));
      // the bipartite wires: port 0 is a spider's own leg (in its direction), the rest come after it
      xs.forEach((a, i) => zs.forEach((b, j) => {
        const aLeg = zl[i].dir, bLeg = xl[j].dir;
        if (zFirst) connect(doc, a, (aLeg === 'out' ? 1 : 0) + j, b, (bLeg === 'in' ? 1 : 0) + i);
        else connect(doc, b, (bLeg === 'out' ? 1 : 0) + i, a, (aLeg === 'in' ? 1 : 0) + j);
      }));
      return { nodes: [...xs, ...zs] };
    },
  },
  {
    // PQP (9.120), PQS (eu): the Hadamard is Z(π/2) X(π/2) Z(π/2), up to a number; and back
    id: 'euler', name: 'Euler decomposition of H', ref: 'H = Z(π/2) X(π/2) Z(π/2) up to a number (PQP (9.120)); and three such spiders back into H',
    match(doc, sel) {
      if (sel.length === 1 && sel[0].type === NODE_TYPES.HADAMARD && sel[0].inputs === 1 && sel[0].outputs === 1) return { h: sel[0] };
      if (sel.length !== 3) return null;
      // three spiders in a row, each one wire in and one out, phase π/2, colours alternating
      const half = n => isSpider(n) && n.inputs === 1 && n.outputs === 1 && phaseOf(n.label) && !Object.keys(phaseOf(n.label).symbols).length
        && phaseOf(n.label).constant.mod2().equals(new Phase(1, 2));
      if (!sel.every(half)) return null;
      const next = n => { const w = doc.wireOnPort(n.id, 'out', 0); return w ? doc.nodes.get(w.toNodeId) : null; };
      const first = sel.find(n => !sel.includes((() => { const w = doc.wireOnPort(n.id, 'in', 0); return w ? doc.nodes.get(w.fromNodeId) : null; })()));
      if (!first) return null;
      const chain = [first, next(first)]; chain.push(chain[1] && next(chain[1]));
      if (!chain.every(n => n && sel.includes(n)) || new Set(chain).size !== 3) return null;
      if (chain[0].type !== chain[2].type || chain[0].type === chain[1].type || !!chain[0].thick !== !!chain[1].thick || !!chain[1].thick !== !!chain[2].thick) return null;
      return { chain };
    },
    apply(doc, { h, chain }) {
      if (h) {
        const wi = doc.wireOnPort(h.id, 'in', 0), wo = doc.wireOnPort(h.id, 'out', 0);
        drop(doc, [wi, wo].filter(Boolean));
        doc.nodes.delete(h.id);
        const s = [NODE_TYPES.Z_SPIDER, NODE_TYPES.X_SPIDER, NODE_TYPES.Z_SPIDER]
          .map((t, k) => add(doc, t, h.x, h.y + 24 - 24 * k, { label: 'π/2', thick: !!h.thick, inputs: 1, outputs: 1 }));
        connect(doc, s[0], 0, s[1], 0); connect(doc, s[1], 0, s[2], 0);
        if (wi) connect(doc, doc.nodes.get(wi.fromNodeId), wi.fromPort, s[0], 0);
        if (wo) connect(doc, s[2], 0, doc.nodes.get(wo.toNodeId), wo.toPort);
        return { nodes: s };
      }
      const [a, b, c] = chain;
      const wi = doc.wireOnPort(a.id, 'in', 0), wo = doc.wireOnPort(c.id, 'out', 0);
      drop(doc, [wi, wo, doc.wireOnPort(a.id, 'out', 0), doc.wireOnPort(b.id, 'out', 0)].filter(Boolean));
      for (const n of chain) doc.nodes.delete(n.id);
      const hh = add(doc, NODE_TYPES.HADAMARD, b.x, b.y, { thick: !!b.thick });
      if (wi) connect(doc, doc.nodes.get(wi.fromNodeId), wi.fromPort, hh, 0);
      if (wo) connect(doc, hh, 0, doc.nodes.get(wo.toNodeId), wo.toPort);
      return { nodes: [hh] };
    },
  },
  {
    id: 'hopf', name: 'Disconnect (complementarity)', ref: 'complementarity: two wires between a Z and an X spider disconnect (PQP (9.30))',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const [a, b] = sel;
      if (!isSpider(a) || !isSpider(b) || a.type === b.type || !!a.thick !== !!b.thick) return null;
      return wireBetween(doc, a, b).length >= 2 ? { a, b } : null;
    },
    apply(doc, { a, b }) {
      const ws = wireBetween(doc, a, b).slice(0, 2);
      doc.removeWires(ws);                       // spider–spider wires are legs: the legs go too
      return { nodes: [a, b] };
    },
  },
  {
    // PQS Lemma 5.2.9 (5.10): an internal ±π/2 spider goes, its neighbourhood is complemented, its neighbours get ∓π/2
    id: 'lc-remove', group: 'graph', name: 'Remove by local complementation (5.10)',
    ref: 'an internal Z spider with phase ±π/2, joined by Hadamard edges: remove it, complement the edges among its neighbours, and give each neighbour ∓π/2 (PQS Lemma 5.2.9; up to a number, Remark 5.2.10)',
    match(doc, sel) {
      if (sel.length !== 1 || !isZ(sel[0])) return null;
      const u = sel[0], q = quarterOf(u);
      if (q !== 1 && q !== 3) return null;
      const nbs = hNeighbours(doc, u);
      if (!nbs || !nbs.length || !simpleAmong(doc, nbs.map(o => o.nb))) return null;
      return { u, nbs: nbs.map(o => o.nb), sign: q === 1 ? 1 : -1 };
    },
    apply(doc, { u, nbs, sign }) {
      for (const h of hNeighbours(doc, u).map(o => o.h)) removeHEdge(doc, h);
      doc.nodes.delete(u.id);
      for (let i = 0; i < nbs.length; i++) for (let j = i + 1; j < nbs.length; j++) toggleHEdge(doc, nbs[i], nbs[j]);
      for (const n of nbs) addToPhase(n, new Phase(-sign, 2));
      return { nodes: nbs };
    },
  },
  {
    // PQS Lemma 5.2.11: two joined internal spiders with phases 0 or π go; the three neighbour sets are complemented
    // against each other, and pick up phases (Duncan, Kissinger, Perdrix and van de Wetering 2020, Lemma 5.3)
    id: 'pivot-remove', group: 'graph', name: 'Remove by pivoting (Lemma 5.2.11)',
    ref: 'two internal Z spiders with phases 0 or π, joined by a Hadamard edge: remove both, complement the edges between their other neighbours (only u’s, only v’s, both), and give them kπ, jπ and (j+k+1)π (PQS Lemma 5.2.11; up to a number)',
    match(doc, sel) {
      if (sel.length !== 2 || !sel.every(isZ)) return null;
      const [u, v] = sel, ju = quarterOf(u), jv = quarterOf(v);
      if ((ju !== 0 && ju !== 2) || (jv !== 0 && jv !== 2)) return null;
      const nu = hNeighbours(doc, u), nv = hNeighbours(doc, v);
      if (!nu || !nv || !nu.some(o => o.nb === v)) return null;
      const Nu = nu.map(o => o.nb).filter(n => n !== v), Nv = nv.map(o => o.nb).filter(n => n !== u);
      const W = Nu.filter(n => Nv.includes(n)), U = Nu.filter(n => !W.includes(n)), V = Nv.filter(n => !W.includes(n));
      if (!simpleAmong(doc, [...U, ...V, ...W])) return null;
      return { u, v, U, V, W, j: ju / 2, k: jv / 2 };
    },
    apply(doc, { u, v, U, V, W, j, k }) {
      for (const s of [u, v]) { for (const h of (hNeighbours(doc, s) || []).map(o => o.h)) if (doc.nodes.has(h.id)) removeHEdge(doc, h); }
      doc.nodes.delete(u.id); doc.nodes.delete(v.id);
      for (const [A, B] of [[U, V], [U, W], [V, W]]) for (const a of A) for (const b of B) toggleHEdge(doc, a, b);
      for (const n of U) if (k) addToPhase(n, Phase.PI);
      for (const n of V) if (j) addToPhase(n, Phase.PI);
      for (const n of W) if ((j + k + 1) % 2) addToPhase(n, Phase.PI);
      return { nodes: [...U, ...V, ...W] };
    },
  },
  {
    // PQS (gf), §7.1.2: two phase gadgets on the same set of qubits fuse, and their phases add
    id: 'gadget-fuse', group: 'graph', name: 'Fuse phase gadgets (gf)',
    ref: 'two phase gadgets (a Z phase on a phase-free X hub) joined to the same spiders fuse into one, and their phases add (PQS (gf), §7.1.2)',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const [a, b] = sel.map(n => gadgetOf(doc, n));
      if (!a || !b || a.hub === b.hub || a.on.size !== b.on.size || ![...a.on].every(n => b.on.has(n))) return null;
      return { a, b };
    },
    apply(doc, { a, b }) {
      a.leaf.label = labelOf(addPhases(phaseOf(a.leaf.label), phaseOf(b.leaf.label)));
      doc.removeWires(doc.wires.filter(w => w.fromNodeId === b.hub.id || w.toNodeId === b.hub.id));
      doc.nodes.delete(b.hub.id); doc.nodes.delete(b.leaf.id);
      return { nodes: [a.leaf, a.hub] };
    },
  },
  {
    // PQS (7.14)–(7.16), §7.1.2: a phase gadget walks through a CNOT. Past the control (a Z spider) nothing
    // changes (7.14); past the target (an X spider) it gains a leg on the control (7.15), or loses the one it had (7.16)
    id: 'gadget-walk', group: 'graph', name: 'Walk a phase gadget through a CNOT (7.14)–(7.16)',
    ref: 'a phase gadget on a spider beside one end of a CNOT moves to its other side: past the control it is unchanged (PQS (7.14)); past the target it gains a leg on the control (7.15), or loses it if it had one (7.16)',
    match(doc, sel) {
      if (sel.length !== 2 && sel.length !== 3) return null;
      const gs = sel.map(n => gadgetOf(doc, n)).filter(Boolean);
      if (gs.length !== 1) return null;
      const g = gs[0], rest = sel.filter(n => n !== g.leaf);
      const plain = (a, b) => wireBetween(doc, a, b).length === 1;
      const three = n => isSpider(n) && !n.thick && isZeroPhase(phaseOf(n.label)) && n.inputs + n.outputs === 3 && legs(doc, n).length >= 2;
      for (const s of rest) {
        if (!three(s)) continue;
        // the gadget's spider beside s: a phase-free Z with three legs (the hub, s, one more)
        const as = [...g.on].filter(a => a !== s && plain(a, s) && three(a) && a.type === NODE_TYPES.Z_SPIDER && plain(a, g.hub));
        if (as.length !== 1) continue;
        const a = as[0];
        // the CNOT's other end: a neighbour of s of the other colour, joined by one wire (named in the selection if two could be)
        const ls = legs(doc, s).filter(l => l.other !== a);
        const partners = ls.map(l => l.other).filter(o => o && o !== g.hub && isSpider(o) && !o.thick && o.type !== s.type && plain(o, s));
        const named = rest.filter(n => n !== s);
        const p = named.length ? (partners.includes(named[0]) ? named[0] : null) : partners.length === 1 ? partners[0] : null;
        if (!p) continue;
        const cont = ls.find(l => l.other !== p) || null;      // the leg of s that a moves onto (its wire, or none if open)
        return { g, a, s, p, cont, target: s.type === NODE_TYPES.X_SPIDER };
      }
      return null;
    },
    apply(doc, { g, a, s, p, target }) {
      // a and s trade their outer legs: a's leg off the wire goes to s, and s's leg beyond goes to a
      const move = (w, from, to) => {
        const dir = w.toNodeId === from.id ? 'in' : 'out', port = dir === 'in' ? w.toPort : w.fromPort;
        const k = dir === 'in' ? to.inputs++ : to.outputs++;
        if (dir === 'in') { w.toNodeId = to.id; w.toPort = k; } else { w.fromNodeId = to.id; w.fromPort = k; }
        doc.removePort(from, dir, port);
      };
      const addOpen = (n, dir) => { if (dir === 'in') n.inputs++; else n.outputs++; };
      const dropOpen = (n, dir) => { const c = dir === 'in' ? n.inputs : n.outputs; for (let i = c - 1; i >= 0; i--) if (!doc.wireOnPort(n.id, dir, i)) { doc.removePort(n, dir, i); return; } };
      const openDir = n => { for (const dir of ['in', 'out']) for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) if (!doc.wireOnPort(n.id, dir, i)) return dir; return null; };
      const aOut = legs(doc, a).find(l => l.other !== g.hub && l.other !== s);
      const sOut = legs(doc, s).find(l => l.other !== a && l.other !== p);
      const aOpen = aOut ? null : openDir(a), sOpen = sOut ? null : openDir(s);
      if (aOut) move(aOut.w, a, s); else { dropOpen(a, aOpen); addOpen(s, aOpen); }
      if (sOut) move(sOut.w, s, a); else { dropOpen(s, sOpen); addOpen(a, sOpen); }
      [a.x, a.y, s.x, s.y] = [s.x, s.y, a.x, a.y];
      if (target) {
        const ws = wireBetween(doc, g.hub, p);
        if (ws.length) doc.removeWires([ws[0]]);
        else {
          const [lo, hi] = g.hub.y > p.y ? [g.hub, p] : [p, g.hub];
          lo.outputs++; hi.inputs++;
          connect(doc, lo, lo.outputs - 1, hi, hi.inputs - 1);
        }
      }
      return { nodes: [g.leaf, g.hub, a, s, p] };
    },
  },
];

/**
 * Strong complementarity read backwards: phase-free X spiders and Z spiders (the same thickness), each X
 * joined to each Z by exactly one wire, none joined to its own colour, each with exactly one other leg.
 * @returns {{ back: true, xs, zs }|null}
 */
function bipartiteOf(doc, sel) {
  if (!sel.every(n => isSpider(n) && isZeroPhase(phaseOf(n.label)) && !!n.thick === !!sel[0].thick)) return null;
  const xs = sel.filter(n => n.type === NODE_TYPES.X_SPIDER), zs = sel.filter(n => n.type === NODE_TYPES.Z_SPIDER);
  if (!xs.length || !zs.length) return null;
  for (const a of xs) for (const b of zs) if (wireBetween(doc, a, b).length !== 1) return null;
  for (const group of [xs, zs]) for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) if (wireBetween(doc, group[i], group[j]).length) return null;
  const others = n => (n.inputs + n.outputs) - (n.type === NODE_TYPES.X_SPIDER ? zs.length : xs.length);
  if (!sel.every(n => others(n) === 1)) return null;
  return { back: true, xs, zs };
}

/** The bipartite graph back into a Z spider (on the X spiders' other legs) and an X spider (on the Z spiders'), one wire between. */
function bipartiteBack(doc, { xs, zs }) {
  const sel = new Set([...xs, ...zs].map(n => n.id));
  // each spider's one other leg: its direction, and what it is wired to (or open)
  const leg = n => {
    for (const dir of ['in', 'out']) for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) {
      const w = doc.wireOnPort(n.id, dir, i);
      const other = w && (dir === 'in' ? w.fromNodeId : w.toNodeId);
      if (w && sel.has(other)) continue;
      return { dir, w, other: w ? doc.nodes.get(other) : null, otherPort: w ? (dir === 'in' ? w.fromPort : w.toPort) : null, at: n.port(dir, i) };
    }
    return null;
  };
  const xl = xs.map(leg), zl = zs.map(leg);
  const mean = (ns, k) => ns.reduce((t, n) => t + n[k], 0) / ns.length;
  const zFirst = mean(xs, 'y') >= mean(zs, 'y');                  // the new Z goes where the X spiders were: the link runs up from it
  const make = (type, legs, at) => add(doc, type, mean(at, 'x'), mean(at, 'y'), { thick: !!xs[0].thick, label: '',
    inputs: legs.filter(l => l.dir === 'in').length + (type === NODE_TYPES.Z_SPIDER ? (zFirst ? 0 : 1) : (zFirst ? 1 : 0)),
    outputs: legs.filter(l => l.dir === 'out').length + (type === NODE_TYPES.Z_SPIDER ? (zFirst ? 1 : 0) : (zFirst ? 0 : 1)) });
  const z = make(NODE_TYPES.Z_SPIDER, xl, xs), x = make(NODE_TYPES.X_SPIDER, zl, zs);
  // drop the old spiders and every wire on them; reattach each other leg
  doc.wires = doc.wires.filter(w => !sel.has(w.fromNodeId) && !sel.has(w.toNodeId));
  for (const n of [...xs, ...zs]) doc.nodes.delete(n.id);
  const attach = (n, legs) => {
    let i = 0, o = 0;
    for (const l of legs) {
      const port = l.dir === 'in' ? i++ : o++;
      if (!l.w) {   // an open leg: a wire piece where it was keeps the diagram's boundary in its order
        const id = add(doc, NODE_TYPES.IDENTITY, l.at.x, l.at.y + (l.dir === 'in' ? 20 : -20), { thick: !!n.thick });
        if (l.dir === 'in') connect(doc, id, 0, n, port); else connect(doc, n, port, id, 0);
        continue;
      }
      if (l.dir === 'in') connect(doc, l.other, l.otherPort, n, port); else connect(doc, n, port, l.other, l.otherPort);
    }
    return { i, o };
  };
  const zp = attach(z, xl), xp = attach(x, zl);
  if (zFirst) connect(doc, z, zp.o, x, xp.i); else connect(doc, x, xp.o, z, zp.i);
  return { nodes: [z, x] };
}

/** A copy of a one-leg node k, pointing the way leg `dir` of the spider went (a spider copies as itself). */
function copyType(k, dir) {
  if (isSpider(k)) return k.type;
  return dir === 'out' ? NODE_TYPES.STATE : NODE_TYPES.EFFECT;
}

function countOpen(doc, n, dir) {
  let k = 0;
  for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) if (!doc.wireOnPort(n.id, dir, i)) k++;
  return k;
}

/** The rules that apply to this selection (node ids), each with its match. */
export function rulesFor(doc, ids) {
  const sel = ids.map(id => doc.nodes.get(id)).filter(Boolean);
  if (!sel.length) return [];
  if (typeof doc.refreshLegs === 'function') doc.refreshLegs();
  const out = [];
  for (const r of RULES) {
    const ctx = r.match(doc, sel);
    if (!ctx) continue;
    const name = r.id === 'colour' && ctx.back ? 'Colour change (remove the H’s)'
      : r.id === 'bend' && ctx.opt.via.type.key === 'cup' ? 'Bend round a cup (transpose)'
      : r.id === 'identity-region' && ctx.because.length ? `${r.name} (${ctx.because.join(', ')})`
      : r.id === 'bialgebra' && ctx.back ? 'Strong complementarity (back to two spiders)' : r.name;
    out.push({ id: r.id, name, ref: r.ref, ctx, ...(r.group ? { group: r.group } : {}) });
  }
  return out;
}

/**
 * Apply a rule (from rulesFor) to doc, keeping the result only if it checks.
 * Adds the scalar the rule introduces when both sides are numbers (so the
 * relation is =); otherwise the relation is ≈.
 * @returns {{ ok: boolean, relation?: '='|'≈', scalar?: string, why?: string, nodes?: DiagramNode[] }}
 */
export function applyRewrite(doc, rule, ctx = rule.ctx) {
  const r = RULES.find(x => x.id === rule.id);
  if (!r) return { ok: false, why: `No rule ${rule.id}` };
  const before = DiagramDocument.copyOf(doc);
  const snapshot = doc._snapshot();
  const assumptions = assumptionsOf(doc);
  let res;
  try { res = r.apply(doc, ctx) || {}; } catch (e) { doc._restore(snapshot); return { ok: false, why: e.message }; }
  if (res.ok === false) { doc._restore(snapshot); return res; }
  // The scalar it introduces, when both sides are numeric
  let relation = '=', scalar = null;
  const tb = safeEval(before), ta = safeEval(doc);
  if (r.approx) {
    relation = '≈';
  } else if (tb && ta && tb.rows === ta.rows && tb.cols === ta.cols) {
    const lam = ratio(tb, ta);
    if (lam && !C.eq(lam, C.ONE, 1e-9)) {
      const xs = res.nodes && res.nodes.length ? res.nodes : [...doc.nodes.values()];
      const cx = Math.max(...xs.map(n => n.x)) + 60, cy = xs.reduce((s, n) => s + n.y, 0) / xs.length;
      scalar = niceScalar(lam);
      add(doc, NODE_TYPES.SCALAR, cx, cy, { label: scalar, tensor: new Tensor(1, 1, [lam]) });
    }
  } else {
    // Symbols: exact if the checker says so (fusion, colour change, …), else up to a scalar
    relation = checkStep(before.toIR(), doc.toIR(), '=', { assumptions }).status === 'ok' ? '=' : '≈';
  }
  const check = checkStep(before.toIR(), doc.toIR(), relation, { assumptions });
  if (check.status !== 'ok') {
    doc._restore(snapshot);
    return { ok: false, why: `This rewrite would change the diagram here (${check.hint || check.status}) — left as it was` };
  }
  return { ok: true, relation, scalar, nodes: res.nodes || [] };
}

/** A scalar's label: 1/2, √2, -i, e^(iπ/4), √2·e^(iπ/4), … */
export function niceScalar(z) {
  const mag = C.abs(z), arg = C.arg(z) / Math.PI;
  const m = scalarLabel([mag, 0]);
  for (const den of [1, 2, 4, 8]) {
    const num = Math.round(arg * den);
    if (Math.abs(arg * den - num) > 1e-9) continue;
    const ph = new Phase(num, den).mod2();
    if (ph.isZero()) return m;
    if (ph.isPI()) return m === '1' ? '-1' : '-' + m;
    if (ph.equals(new Phase(1, 2))) return m === '1' ? 'i' : 'i' + m;
    if (ph.equals(new Phase(3, 2))) return m === '1' ? '-i' : '-i' + m;
    const neg = ph.num / ph.den > 1, t = (neg ? ph.sub(new Phase(2)).neg() : ph).toString();
    const e = `e^(${neg ? '-' : ''}i${t})`;                // e^(-iπ/4), not e^(i-π/4) (which reads as i − π/4)
    return m === '1' ? e : `${m}·${e}`;
  }
  return scalarLabel(z);
}

function safeEval(doc) {
  try { const ir = doc.toIR(); if (!ir.isValid) return null; return evaluateDiagram(ir).tensor; } catch { return null; }
}
/** λ with before = λ · after (null if not a multiple). */
function ratio(B, A) {
  let k = -1, best = 0;
  for (let i = 0; i < A.d.length; i++) { const m = C.abs(A.d[i]); if (m > best) { best = m; k = i; } }
  if (k < 0 || best < 1e-12) return null;
  const lam = C.div(B.d[k], A.d[k]);
  for (let i = 0; i < A.d.length; i++) if (!C.eq(B.d[i], C.mul(lam, A.d[i]), 1e-8)) return null;
  return lam;
}


/**
 * Rewrites — PQP's diagrammatic rules, applied to a selection.
 *
 *   spider fusion        two connected spiders of one color → one; phases add   (PQP Thm 8.34, 9.15);
 *                        also when they are joined through a cup or cap (a bent wire)
 *   unfuse               (sp) backwards: a spider's phase onto a spider of its own, or the legs to the
 *                        selected neighbors onto a new phase-free spider (PQS §3.2.1)
 *   identity             a phase-free spider with two legs → a wire; with both legs inputs or both
 *                        outputs, a cap or a cup (PQS Remark 3.2.2: only connectivity matters)
 *   identity box         a Wire node (the identity process 1_A drawn as a box) → a plain wire  (PQP 3.4)
 *   identity (selection) any selection that equals plain wires on its legs (checked, under the proof's
 *                        assumptions: V ∘ V† for a unitary V, H ∘ H, …) → those wires
 *   H–H                  two Hadamards in a row → a wire (H is self-inverse)
 *   color change        Z(α) ↔ X(α) with H on every leg  (and back)            (PQP (9.125))
 *   π-copy               X(π) through Z(α): Z(−α) with X(π) on every other leg  (PQP Prop. 9.116);
 *                        the X(π) may have its two legs either way round (a bent one leaves a cup or cap)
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
 *   graph-like (menu)    remove by local complementation / pivoting, fuse and walk phase gadgets (PQS ch. 5, 7)
 *   H-boxes (menu)       fuse through a Hadamard (10.24), one leg ↔ Z spider (10.20), ↔ Hadamard (10.11),
 *                        ZH bialgebra (10.29), double wire and Z(π) (10.34), |1⟩ (10.25) and |0⟩ (10.30),
 *                        graphical Fourier transform into phase gadgets and back (PQS Theorem 10.2.2)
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
import { phaseWith, outcomeOf, outcomeVarsIn, assignments } from '../../core/OutcomePhases.js';

/** What the proof a diagram is a step of assumes about its symbols (e.g. { V: 'unitary' }); none elsewhere. */
let proofLookup = () => null;
/** How rewrites find a step's proof (set by the proof editor; keeps this module free of the document store). */
export function setProofLookup(fn) { proofLookup = fn; }
const assumptionsOf = doc => { const p = doc && doc.ownerProof ? proofLookup(doc.ownerProof) : null; return (p && p.assumptions) || {}; };

const SPIDERS = new Set(['z-spider', 'x-spider']);
const proofOf = doc => (doc && doc.ownerProof ? proofLookup(doc.ownerProof) : null);
/** The basis variables of a diagram: its summed indices, and its proof's "for all" variables. */
const basisVars = doc => new Set([...(doc.sumIndices || []), ...((proofOf(doc) || {}).forAll || [])]);
/** A computational basis state or effect on one leg: labeled 0, 1, or a basis variable (not a general process). */
const isBasisEnd = (doc, n) => n && (n.type.key === 'state' || n.type.key === 'effect') && !n.process && !n.tensor
  && n.inputs + n.outputs === 1 && (['0', '1'].includes((n.label || '').trim()) || basisVars(doc).has((n.label || '').trim()));
const isSpider = n => SPIDERS.has(n.type.key);
/** A white dot: PQP's classical spider, each of its legs thin or thick (§8.2–8.3). */
const isDot = n => !!n && n.type.key === 'dot';

/** Two white dots joined by wires → one, with all their other legs, each as thick as it was (PQP Thm 8.34, 8.72). */
function fuseDots(doc, a, b) {
  const between = new Set(wireBetween(doc, a, b));
  const dot = add(doc, NODE_TYPES.DOT, (a.x + b.x) / 2, (a.y + b.y) / 2, { thick: false });
  const lt = { in: [], out: [] }, moves = [];
  for (const n of [a, b]) for (const dir of ['in', 'out']) for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) {
    const w = doc.wireOnPort(n.id, dir, i);
    if (w && between.has(w)) continue;
    const port = lt[dir].length;
    lt[dir].push(n.portIsThick(dir, i));
    if (w) moves.push({ w, dir, port });
  }
  dot.inputs = lt.in.length; dot.outputs = lt.out.length; dot.legThick = lt;
  drop(doc, [...between, ...moves.map(m => m.w)]);
  for (const { w, dir, port } of moves) {
    if (dir === 'in') connect(doc, doc.nodes.get(w.fromNodeId), w.fromPort, dot, port);
    else connect(doc, dot, port, doc.nodes.get(w.toNodeId), w.toPort);
  }
  doc.nodes.delete(a.id); doc.nodes.delete(b.id);
  return dot;
}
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
/** A proof's measurement-outcome variables (its "for all" bits a ∈ {0, 1}, written aπ in phases). */
const outcomeVars = doc => ((proofOf(doc) || {}).forAll || []);
/**
 * An outcome term kaπ only matters mod 2π (a is 0 or 1), so its coefficient
 * is taken mod 2, in (−1, 1]: 2aπ is 0, and −aπ is aπ.
 */
function reduceOutcomes(p, vars) {
  if (!p || !vars.length) return p;
  const symbols = {};
  for (const [k, r] of Object.entries(p.symbols)) {
    const v = outcomeOf(k);
    if (!v || !vars.includes(v)) { symbols[k] = r; continue; }
    let num = ((r.num % (2 * r.den)) + 2 * r.den) % (2 * r.den);
    if (num > r.den) num -= 2 * r.den;
    if (num) symbols[k] = { num, den: r.den };
  }
  return { constant: p.constant, symbols };
}
/** Is the phase an outcome π, kaπ with k odd (a an outcome variable): X(aπ), as PQS writes a measured X? */
function outcomePi(p, vars) {
  if (!p || !p.constant.mod2().isZero()) return null;
  const ks = Object.entries(p.symbols);
  if (ks.length !== 1) return null;
  const [name, r] = ks[0], v = outcomeOf(name);
  return v && vars.includes(v) && r.den === 1 && Math.abs(r.num) % 2 === 1 ? name : null;
}
/** A phase that is a number plus outcome terms with whole coefficients (each its own negative, mod 2π). */
const numericBut = (p, vars) => !!p && Object.entries(p.symbols).every(([k, r]) => { const v = outcomeOf(k); return v && vars.includes(v) && r.den === 1; });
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

/** Replace a one-in-one-out node by a plain wire between its neighbors (or a wire node, if a side is open). */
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

/**
 * A two-legged node whose legs are both inputs (or both outputs) becomes a
 * cap (or a cup) on the same wires: a bent piece of wire. Returns the bend.
 */
function toBend(doc, n) {
  const cap = n.inputs === 2;
  const b = add(doc, cap ? NODE_TYPES.CAP : NODE_TYPES.CUP, n.x, n.y, { thick: !!n.thick });
  for (const l of legs(doc, n)) {
    drop(doc, [l.w]);
    if (cap) connect(doc, l.other, l.otherPort, b, l.port); else connect(doc, b, l.port, l.other, l.otherPort);
  }
  doc.nodes.delete(n.id);
  doc.fitBends && doc.fitBends();
  return b;
}
const twoLegged = n => n.inputs + n.outputs === 2;
const isBend = n => n && (n.type.key === 'cup' || n.type.key === 'cap');
/** Cups and caps joining a to b: one leg on each (a bent wire between them). */
const bendsBetween = (doc, a, b) => {
  const want = [a.id, b.id].sort().join('|');
  return [...doc.nodes.values()].filter(k => isBend(k) && legs(doc, k).length === 2
    && legs(doc, k).map(l => l.other.id).sort().join('|') === want);
};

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
 * A Z spider's neighbors in the graph, when every leg of it is a Hadamard edge to
 * another (thin) Z spider, each neighbor reached once: [{ nb, h }]. Otherwise null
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

/**
 * A complete bipartite graph in place of two nodes joined by one wire `link` (strong complementarity and
 * its ZH counterpart): a new node of type aType for each of a's other legs and one of type bType for each
 * of b's, every new aType node joined to every new bType node by a plain wire.
 */
function bipartiteFrom(doc, z, x, link, aType, bType) {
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
      const xs = zl.map((leg, i) => make(aType, leg, z, zl.length, i, xl.length, !zFirst));
      const zs = xl.map((leg, j) => make(bType, leg, x, xl.length, j, zl.length, zFirst));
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
}

/* ---------------- H-boxes (PQS §10.2) ---------------- */

const isHBox = n => n && n.type === NODE_TYPES.H_BOX && !n.thick;
/** An H-box's phase ('' is π, PQS (10.10)). */
const hPhaseOf = n => phaseOf((n.label || '').trim() || 'π');
const isPhaseFreeH = n => isHBox(n) && isPiPhase(hPhaseOf(n));
/** A phase back to an H-box label: π is written as nothing. */
const hLabelOf = ph => (isPiPhase(ph) ? '' : labelOf(ph) || '0');
/** A one-legged spider of a type and phase test (a state or effect drawn as a spider). */
const oneLegged = (n, type, test) => n && n.type === type && !n.thick && n.inputs + n.outputs === 1 && test(phaseOf(n.label));
/** A Hadamard edge between two nodes: a Hadamard box, or a phase-free H-box with one input and one output. */
const isHEdgeLike = n => n && !n.thick && n.inputs === 1 && n.outputs === 1 && (n.type === NODE_TYPES.HADAMARD || isPhaseFreeH(n));
/** Does the diagram use H-boxes at all? (rules into H-boxes are offered only then) */
const usesHBoxes = doc => [...doc.nodes.values()].some(isHBox);

/**
 * Every leg of the nodes `ns` (wired or open), except the wires in `skip`, with where it goes:
 * [{ dir, w, other, otherPort, at, from }]. A wire between two of the nodes is skipped too.
 */
function outerLegs(doc, ns, skip = new Set()) {
  const ids = new Set(ns.map(n => n.id)), out = [];
  for (const n of ns) for (const dir of ['in', 'out']) for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) {
    const w = doc.wireOnPort(n.id, dir, i);
    if (w && (skip.has(w) || ids.has(dir === 'in' ? w.fromNodeId : w.toNodeId))) continue;
    const other = w ? doc.nodes.get(dir === 'in' ? w.fromNodeId : w.toNodeId) : null;
    out.push({ dir, w, other, otherPort: w ? (dir === 'in' ? w.fromPort : w.toPort) : null, at: n.port(dir, i), from: n });
  }
  return out;
}
/** Wire a leg (from outerLegs) onto port `port` of n; an open leg gets a wire piece, keeping the boundary. */
function reattachLeg(doc, n, leg, port) {
  if (!leg.w) {
    const id = add(doc, NODE_TYPES.IDENTITY, leg.at.x, leg.at.y + (leg.dir === 'in' ? 20 : -20), { thick: false });
    if (leg.dir === 'in') connect(doc, id, 0, n, port); else connect(doc, n, port, id, 0);
    return;
  }
  if (leg.dir === 'in') connect(doc, leg.other, leg.otherPort, n, port); else connect(doc, n, port, leg.other, leg.otherPort);
}
/** Remove nodes and every wire touching them. */
function removeNodes(doc, ns) {
  const ids = new Set(ns.map(n => n.id));
  doc.wires = doc.wires.filter(w => !ids.has(w.fromNodeId) && !ids.has(w.toNodeId));
  for (const id of ids) doc.nodes.delete(id);
}
/** One new node in place of `ns`, carrying their outer legs (inputs then outputs, left to right). */
function mergeInto(doc, ns, type, props, skip) {
  const ls = outerLegs(doc, ns, skip);
  const ins = ls.filter(l => l.dir === 'in').sort((a, b) => a.at.x - b.at.x), outs = ls.filter(l => l.dir === 'out').sort((a, b) => a.at.x - b.at.x);
  const cx = ns.reduce((t, n) => t + n.x, 0) / ns.length, cy = ns.reduce((t, n) => t + n.y, 0) / ns.length;
  removeNodes(doc, ns);
  const m = add(doc, type, cx, cy, { label: '', ...props, inputs: ins.length, outputs: outs.length });
  ins.forEach((l, i) => reattachLeg(doc, m, l, i));
  outs.forEach((l, i) => reattachLeg(doc, m, l, i));
  return m;
}
/** Put a one-legged spider (a state or an effect) on the end of a leg (from outerLegs) instead of what was there. */
function capLeg(doc, leg, type, label) {
  const at = leg.w ? (leg.dir === 'in' ? leg.other.port('out', leg.otherPort) : leg.other.port('in', leg.otherPort)) : leg.at;
  // the leg's far end gets the new spider: an effect if the leg went up from it (into an input), else a state
  if (!leg.w) {
    // an open leg of the removed node: the boundary there is now a spider on a wire piece
    const n = add(doc, type, leg.at.x, leg.at.y + (leg.dir === 'in' ? 24 : -24), { label, inputs: leg.dir === 'in' ? 1 : 0, outputs: leg.dir === 'in' ? 0 : 1 });
    const id = add(doc, NODE_TYPES.IDENTITY, leg.at.x, leg.at.y + (leg.dir === 'in' ? 50 : -50));
    if (leg.dir === 'in') connect(doc, id, 0, n, 0); else connect(doc, n, 0, id, 0);
    return n;
  }
  const upward = leg.dir === 'in';     // the removed node's input: the far end feeds it, so the far end now feeds an effect
  const n = add(doc, type, (at.x + leg.at.x) / 2, (at.y + leg.at.y) / 2, { label, inputs: upward ? 1 : 0, outputs: upward ? 0 : 1 });
  if (upward) connect(doc, leg.other, leg.otherPort, n, 0); else connect(doc, n, 0, leg.other, leg.otherPort);
  return n;
}
const scalePhase = (ph, num, den) => ({
  constant: new Phase(ph.constant.num * num, ph.constant.den * den),
  symbols: Object.fromEntries(Object.entries(ph.symbols).map(([k, r]) => { const g = gcd(r.num * num, r.den * den); return [k, { num: r.num * num / g, den: r.den * den / g }]; })),
});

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
      // white dots fuse too, whatever their legs (PQP Thm 8.34, and Thm 8.72 for dots joined by a thick wire)
      const joined = (a, b) => wireBetween(doc, a, b).length > 0 || (isSpider(a) && bendsBetween(doc, a, b).length > 0);
      const pair = (a, b) => a && b && a !== b && (isSpider(a) || isDot(a)) && a.type === b.type && (isDot(a) || !!a.thick === !!b.thick) && joined(a, b);
      if (sel.length === 2 && pair(sel[0], sel[1])) return { a: sel[0], b: sel[1] };
      if (sel.length === 1 && (isSpider(sel[0]) || isDot(sel[0]))) {
        const near = legs(doc, sel[0]).flatMap(l => (isBend(l.other) ? legs(doc, l.other).map(m => m.other) : [l.other]));
        const ns = [...new Set(near)].filter(o => pair(sel[0], o));
        if (ns.length === 1) return { a: sel[0], b: ns[0] };
      }
      // a spider, a cup or cap, and the spider on its other leg
      if (sel.length === 3) {
        const k = sel.find(isBend), ab = sel.filter(n => n !== k);
        if (k && ab.length === 2 && pair(ab[0], ab[1]) && bendsBetween(doc, ab[0], ab[1]).includes(k)) return { a: ab[0], b: ab[1] };
      }
      return null;
    },
    apply(doc, { a, b }) {
      if (isDot(a)) return { nodes: [fuseDots(doc, a, b)] };
      const pa = phaseOf(a.label), pb = phaseOf(b.label);
      if (!pa || !pb) return { ok: false, why: 'A phase is not of the form α, 2α−π/2, …' };
      // the wires between them, and any cup or cap joining them (a bent wire between them goes too)
      const bends = bendsBetween(doc, a, b);
      const between = new Set([...wireBetween(doc, a, b), ...bends.flatMap(k => legs(doc, k).map(l => l.w))]);
      const s = add(doc, a.type, (a.x + b.x) / 2, (a.y + b.y) / 2, { thick: !!a.thick, label: labelOf(reduceOutcomes(addPhases(pa, pb), outcomeVars(doc))) });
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
      for (const k of bends) doc.nodes.delete(k.id);
      return { nodes: [s] };
    },
  },
  {
    // (sp) backwards (PQS §3.2.1): a spider's phase onto a one-legged spider of its own, joined by a new wire
    id: 'unfuse-phase', name: 'Unfuse the phase', ref: 'spider fusion backwards: Z(α) is a phase-free Z spider joined to a one-legged Z(α) (PQS (sp), §3.2.1)',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (!n || !isSpider(n)) return null;
      const ph = phaseOf(n.label);
      return ph && !isZeroPhase(ph) && n.inputs + n.outputs > 0 ? { n } : null;
    },
    apply(doc, { n }) {
      // the phase spider feeds the spider from before it (in PQP's frame, below)
      const t = add(doc, n.type, n.x - 26, n.y + 34, { label: n.label, thick: !!n.thick, inputs: 0, outputs: 1 });
      n.inputs += 1;
      connect(doc, t, 0, n, n.inputs - 1);
      n.label = '';
      doc.refreshLegs && doc.refreshLegs();
      return { nodes: [n, t] };
    },
  },
  {
    // (sp) backwards: the legs to the selected neighbors move onto a new phase-free spider, joined to this one
    // by a wire (one neighbor: an identity spider on that leg, (id) backwards)
    id: 'unfuse-legs', name: 'Unfuse these legs', ref: 'spider fusion backwards: the legs to the selected pieces move onto a new phase-free spider of the same color, joined by one wire (PQS (sp), §3.2.1)',
    match(doc, sel) {
      if (sel.length < 2) return null;
      const cands = sel.filter(n => isSpider(n) && sel.every(m => m === n || wireBetween(doc, n, m).length > 0));
      if (cands.length !== 1) return null;                 // which spider is unfused must be clear
      const n = cands[0];
      return { n, near: sel.filter(m => m !== n) };
    },
    apply(doc, { n, near }) {
      const nearIds = new Set(near.map(m => m.id));
      const all = legs(doc, n), moved = all.filter(l => nearIds.has(l.other.id)), kept = all.filter(l => !nearIds.has(l.other.id));
      const outMoved = moved.filter(l => l.dir === 'out').length, inMoved = moved.length - outMoved;
      const after = outMoved >= inMoved;                    // the new spider comes after this one (it takes outputs), or before
      const openIn = countOpen(doc, n, 'in'), openOut = countOpen(doc, n, 'out');
      const cx = near.reduce((t, m) => t + m.x, 0) / near.length, cy = near.reduce((t, m) => t + m.y, 0) / near.length;
      const a = add(doc, n.type, n.x, n.y, { label: n.label, thick: !!n.thick });
      const b = add(doc, n.type, n.x + 0.45 * (cx - n.x), n.y + 0.45 * (cy - n.y) + (after ? -18 : 18), { label: '', thick: !!n.thick });
      drop(doc, all.map(l => l.w));
      const place = (s, ls) => {
        let i = 0, o = 0;
        for (const l of ls) {
          if (l.dir === 'in') connect(doc, l.other, l.otherPort, s, i++); else connect(doc, s, o++, l.other, l.otherPort);
        }
        return { i, o };
      };
      const ka = place(a, kept), kb = place(b, moved);
      a.inputs = ka.i + openIn + (after ? 0 : 1); a.outputs = ka.o + openOut + (after ? 1 : 0);
      b.inputs = kb.i + (after ? 1 : 0); b.outputs = kb.o + (after ? 0 : 1);
      if (after) connect(doc, a, a.outputs - 1, b, b.inputs - 1); else connect(doc, b, b.outputs - 1, a, a.inputs - 1);
      doc.nodes.delete(n.id);
      doc.refreshLegs && doc.refreshLegs();
      return { nodes: [a, b] };
    },
  },
  {
    id: 'identity', name: 'Remove identity', ref: 'a phase-free spider with two legs is a wire',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (n && isDot(n) && n.inputs === 1 && n.outputs === 1 && !n.portIsThick('in', 0) && !n.portIsThick('out', 0)) return { n };   // a classical wire (PQP (8.39)); thick legs would be decoherence
      return n && isSpider(n) && twoLegged(n) && isZeroPhase(phaseOf(n.label)) ? { n } : null;
    },
    apply(doc, { n }) {
      if (n.inputs !== 1) return { nodes: [toBend(doc, n)] };           // both legs one way: a cup or a cap (PQS Remark 3.2.2)
      const id = bypass(doc, n); return { nodes: id ? [id] : [] };
    },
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
    id: 'colour', name: 'Color change', ref: 'color change: Z(α) = H X(α) H on every leg (PQP (9.125))',
    match(doc, sel) {
      const n = sel.length === 1 && sel[0];
      if (!n || !isSpider(n)) return null;
      // back: every leg goes into its own H → drop them and change color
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
      const vars = outcomeVars(doc);
      // X(π), or X(aπ) for an outcome a when s's phase is a number (then (−1)^a times it is still a phase: c − 2c·aπ)
      const isPi = (p, s) => p && isSpider(p) && p.type !== s.type && twoLegged(p) && !!p.thick === !!s.thick
        && (isPiPhase(phaseOf(p.label)) || (outcomePi(phaseOf(p.label), vars) && numericBut(phaseOf(s.label), vars)));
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
      const typ = p.type;
      if (p.inputs !== 1) {
        // an X(π) with both legs one way is π on a bent wire: it moves off, and the wire stays bent (a cup or cap)
        toBend(doc, p);
      } else {
        // p's other leg (its far side) takes p's place on s
        const far = legs(doc, p).find(l => l.w !== link);
        drop(doc, [link, far ? far.w : null].filter(Boolean));
        doc.nodes.delete(p.id);
        // p sat on one wire: whatever was on its far side now meets s directly
        if (far) {
          if (sDir === 'in') connect(doc, far.other, far.otherPort, s, sPort);
          else connect(doc, s, sPort, far.other, far.otherPort);
        }
      }
      const vars = outcomeVars(doc), sp = phaseOf(s.label), out = outcomePi(phaseOf(p.label), vars);
      if (out) {
        // X(aπ) through Z(c + outcome terms): Z((−1)^a c + …) = Z(c − 2c·aπ + …) (the outcome terms are their own negatives)
        const num = -2 * sp.constant.num, den = sp.constant.den, g = gcd(num, den);
        const extra = { constant: Phase.ZERO, symbols: num ? { [out]: { num: num / g, den: den / g } } : {} };
        s.label = labelOf(reduceOutcomes(addPhases(sp, extra), vars));
      } else s.label = labelOf(reduceOutcomes(negPhase(sp), vars));
      doc.refreshLegs && doc.refreshLegs();
      const added = [];
      const piLabel = out ? p.label : 'π';                         // the copies: X(π), or X(aπ)
      for (let i = 0; i < s.inputs; i++) if (!(sDir === 'in' && i === sPort)) added.push(insertOnLeg(doc, s, 'in', i, typ, { label: piLabel, thick: !!s.thick }));
      for (let i = 0; i < s.outputs; i++) if (!(sDir === 'out' && i === sPort)) added.push(insertOnLeg(doc, s, 'out', i, typ, { label: piLabel, thick: !!s.thick }));
      return { nodes: [s, ...added] };
    },
  },
  {
    id: 'copy', name: 'Copy state', ref: 'a basis state copies through a phase-free spider (PQP (8.21), Prop. 9.68)',
    match(doc, sel) {
      // k: an other-color spider with one leg, phase 0 or π, wired to the spider s
      const isOther = (k, s) => k && isSpider(k) && k.type !== s.type && k.inputs + k.outputs === 1 && !!k.thick === !!s.thick
        && (isZeroPhase(phaseOf(k.label)) || isPiPhase(phaseOf(k.label)));
      const ok = s => (isSpider(s) && isZeroPhase(phaseOf(s.label))) || isDot(s);
      // …or a computational basis state/effect (0, 1, a summed index) on a Z spider: the Z spider copies that basis
      const zBasis = (k, s) => s.type === NODE_TYPES.Z_SPIDER && isBasisEnd(doc, k) && !!k.thick === !!s.thick;
      // …or on a white dot, which copies the computational basis onto each leg, thin or thick (PQP (8.21), §8.3)
      const dBasis = (k, s) => isDot(s) && isBasisEnd(doc, k);
      const basis = (k, s) => (isSpider(s) ? isOther(k, s) || zBasis(k, s) : dBasis(k, s));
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
        const c = add(doc, copyType(k, l.dir), at.x, at.y, { label: k.label, thick: isDot(s) ? s.portIsThick(l.dir, l.port) : !!k.thick, inputs: l.dir === 'out' ? 0 : 1, outputs: l.dir === 'out' ? 1 : 0 });
        if (l.dir === 'out') connect(doc, c, 0, l.other, l.otherPort); else connect(doc, l.other, l.otherPort, c, 0);
        added.push(c);
      }
      // open legs of s get a copy each, too
      for (const { dir, i } of open) {
        const p = s.port(dir, i);
        added.push(add(doc, copyType(k, dir), p.x, p.y + (dir === 'out' ? -30 : 30), { label: k.label, thick: isDot(s) ? s.portIsThick(dir, i) : !!k.thick, inputs: dir === 'out' ? 0 : 1, outputs: dir === 'out' ? 1 : 0 }));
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
      // back: a thick effect labeled with a summed index that nothing else uses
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
    // PQP Thm 9.70, (9.74) (PQS (sc)): phase-free spiders of the two colors, joined by one wire, are a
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
      return bipartiteFrom(doc, ctx.z, ctx.x, ctx.link, NODE_TYPES.X_SPIDER, NODE_TYPES.Z_SPIDER);
    },
  },
  {
    // PQP (9.120), PQS (eu): the Hadamard is Z(π/2) X(π/2) Z(π/2), up to a number; and back
    id: 'euler', name: 'Euler decomposition of H', ref: 'H = Z(π/2) X(π/2) Z(π/2) up to a number (PQP (9.120)); and three such spiders back into H',
    match(doc, sel) {
      if (sel.length === 1 && sel[0].type === NODE_TYPES.HADAMARD && sel[0].inputs === 1 && sel[0].outputs === 1) return { h: sel[0] };
      if (sel.length !== 3) return null;
      // three spiders in a row, each one wire in and one out, phase π/2, colors alternating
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
    // PQS Lemma 5.2.9 (5.10): an internal ±π/2 spider goes, its neighborhood is complemented, its neighbors get ∓π/2
    id: 'lc-remove', group: 'graph', name: 'Remove by local complementation (5.10)',
    ref: 'an internal Z spider with phase ±π/2, joined by Hadamard edges: remove it, complement the edges among its neighbors, and give each neighbor ∓π/2 (PQS Lemma 5.2.9; up to a number, Remark 5.2.10)',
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
    // PQS Lemma 5.2.11: two joined internal spiders with phases 0 or π go; the three neighbor sets are complemented
    // against each other, and pick up phases (Duncan, Kissinger, Perdrix and van de Wetering 2020, Lemma 5.3)
    id: 'pivot-remove', group: 'graph', name: 'Remove by pivoting (Lemma 5.2.11)',
    ref: 'two internal Z spiders with phases 0 or π, joined by a Hadamard edge: remove both, complement the edges between their other neighbors (only u’s, only v’s, both), and give them kπ, jπ and (j+k+1)π (PQS Lemma 5.2.11; up to a number)',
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
        // the CNOT's other end: a neighbor of s of the other color, joined by one wire (named in the selection if two could be)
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
  {
    // PQS (10.24): two H-boxes joined through a Hadamard fuse, if one of them is phase-free; the other's phase is kept
    id: 'hbox-fuse', group: 'hbox', name: 'Fuse H-boxes (10.24)',
    ref: 'two H-boxes joined by a Hadamard edge are one H-box, if one of them is phase-free (PQS (10.24))',
    match(doc, sel) {
      const hs = sel.filter(isHBox);
      if (hs.length !== 2 && !(hs.length === 3 && sel.length === 3)) return null;
      // which two are the ends (the third, if selected, is the Hadamard edge between them)
      for (const [a, b] of [[hs[0], hs[1]], [hs[0], hs[2]], [hs[1], hs[2]]]) {
        if (!a || !b) continue;
        if (sel.some(n => n !== a && n !== b && !isHEdgeLike(n))) continue;
        if (wireBetween(doc, a, b).length) continue;
        const cs = legs(doc, a).map(l => l.other).filter(o => isHEdgeLike(o) && o !== b && wireBetween(doc, o, b).length === 1 && wireBetween(doc, o, a).length === 1);
        const c = [...new Set(cs)];
        if (c.length !== 1) continue;
        if (!isPhaseFreeH(a) && !isPhaseFreeH(b)) continue;
        return { a, b, c: c[0] };
      }
      return null;
    },
    apply(doc, { a, b, c }) {
      const label = isPhaseFreeH(a) ? b.label : a.label;
      const m = mergeInto(doc, [a, b, c], NODE_TYPES.H_BOX, { label: (label || '').trim() && !isPiPhase(phaseOf(label)) ? label : '' });
      return { nodes: [m] };
    },
  },
  {
    // PQS (10.20): an H-box with one leg is a Z spider with one leg, the same phase (and a number); and back
    id: 'hbox-spider', group: 'hbox', name: 'One-legged H-box ↔ Z spider (10.20)',
    ref: 'an H-box with one leg and phase α is 1/√2 times a Z spider with one leg and phase α (PQS (10.20))',
    match(doc, sel) {
      if (sel.length !== 1) return null;
      const [n] = sel;
      if (isHBox(n) && n.inputs + n.outputs === 1 && hPhaseOf(n)) return { n, toZ: true };
      if (n.type === NODE_TYPES.Z_SPIDER && !n.thick && n.inputs + n.outputs === 1 && phaseOf(n.label) && usesHBoxes(doc)) return { n, toZ: false };
      return null;
    },
    apply(doc, { n, toZ }) {
      const ph = toZ ? hPhaseOf(n) : phaseOf(n.label);
      const m = mergeInto(doc, [n], toZ ? NODE_TYPES.Z_SPIDER : NODE_TYPES.H_BOX, { label: toZ ? labelOf(ph) : hLabelOf(ph) });
      return { nodes: [m] };
    },
  },
  {
    // PQS (10.11): a phase-free H-box with one input and one output is the Hadamard; and back
    id: 'hbox-had', group: 'hbox', name: 'H-box ↔ Hadamard (10.11)',
    ref: 'a phase-free H-box with two legs is the Hadamard gate (PQS (10.11))',
    match(doc, sel) {
      if (sel.length !== 1) return null;
      const [n] = sel;
      if (isPhaseFreeH(n) && n.inputs === 1 && n.outputs === 1) return { n, toH: true };
      if (n.type === NODE_TYPES.HADAMARD && !n.thick && usesHBoxes(doc)) return { n, toH: false };
      return null;
    },
    apply(doc, { n, toH }) {
      const m = mergeInto(doc, [n], toH ? NODE_TYPES.HADAMARD : NODE_TYPES.H_BOX, { label: '' });
      return { nodes: [m] };
    },
  },
  {
    // PQS (10.29): a phase-free H-box and a phase-free X spider joined by one wire are a complete bipartite
    // graph: a Z spider for each of the H-box's other legs and a phase-free H-box for each of the X spider's
    id: 'zh-bialgebra', group: 'hbox', name: 'ZH bialgebra (10.29)',
    ref: 'a phase-free H-box and a phase-free X spider joined by one wire become a complete bipartite graph of Z spiders and H-boxes (PQS (10.29))',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const h = sel.find(isPhaseFreeH), x = sel.find(n => n.type === NODE_TYPES.X_SPIDER && !n.thick && isZeroPhase(phaseOf(n.label)));
      if (!h || !x) return null;
      const between = wireBetween(doc, h, x);
      return between.length === 1 ? { h, x, link: between[0] } : null;
    },
    apply(doc, { h, x, link }) {
      return bipartiteFrom(doc, h, x, link, NODE_TYPES.Z_SPIDER, NODE_TYPES.H_BOX);
    },
  },
  {
    // PQS (10.34), first: a Z spider joined to an H-box by two (or more) wires — AND of a copied value is the value
    id: 'hbox-double', group: 'hbox', name: 'Two wires from a Z spider into an H-box are one (10.34)',
    ref: 'a Z spider joined to an H-box by several wires is joined by one (PQS (10.34): copying a value and taking the AND gives the value back)',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const h = sel.find(isHBox), z = sel.find(n => n.type === NODE_TYPES.Z_SPIDER && !n.thick);
      if (!h || !z) return null;
      const ws = wireBetween(doc, h, z);
      return ws.length >= 2 ? { h, z, ws } : null;
    },
    apply(doc, { h, z, ws }) {
      // drop all but the first wire, and the legs they were on (highest ports first, so the others keep their numbers)
      const ends = ws.slice(1).flatMap(w => [{ n: doc.nodes.get(w.fromNodeId), dir: 'out', port: w.fromPort }, { n: doc.nodes.get(w.toNodeId), dir: 'in', port: w.toPort }]);
      drop(doc, ws.slice(1));
      ends.sort((p, q) => q.port - p.port).forEach(e => doc.removePort(e.n, e.dir, e.port));
      return { nodes: [h, z] };
    },
  },
  {
    // PQS (10.34), second: a phase-free H-box with a Z(π) on one leg is X(π) on each other leg — ⟨1| after AND is ⟨1…1|
    id: 'hbox-pi', group: 'hbox', name: 'Z(π) on an H-box: X(π) on its other legs (10.34)',
    ref: 'a phase-free H-box with a one-legged Z(π) on a leg is a one-legged X(π) on each of its other legs (PQS (10.34), (10.35))',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const h = sel.find(isPhaseFreeH), p = sel.find(n => oneLegged(n, NODE_TYPES.Z_SPIDER, isPiPhase));
      if (!h || !p || wireBetween(doc, h, p).length !== 1) return null;
      return { h, p };
    },
    apply(doc, { h, p }) {
      const ls = outerLegs(doc, [h, p]);
      removeNodes(doc, [h, p]);
      return { nodes: ls.map(l => capLeg(doc, l, NODE_TYPES.X_SPIDER, 'π')) };
    },
  },
  {
    // PQS (10.25): an H-box absorbs |1⟩ (a one-legged X(π)): that leg goes, the phase stays
    id: 'hbox-one', group: 'hbox', name: 'H-box absorbs |1⟩ (10.25)',
    ref: 'a one-legged X(π) (that is |1⟩, up to a number) on a leg of an H-box is absorbed: the leg goes (PQS (10.25))',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const h = sel.find(isHBox), x = sel.find(n => oneLegged(n, NODE_TYPES.X_SPIDER, isPiPhase));
      if (!h || !x || wireBetween(doc, h, x).length !== 1) return null;
      return { h, x };
    },
    apply(doc, { h, x }) {
      const m = mergeInto(doc, [h, x], NODE_TYPES.H_BOX, { label: h.label });
      return { nodes: [m] };
    },
  },
  {
    // PQS (10.30): |0⟩ (a one-legged phase-free X spider) on a leg of an H-box explodes it: a one-legged Z on each other leg
    id: 'hbox-zero', group: 'hbox', name: '|0⟩ into an H-box: Z on its other legs (10.30)',
    ref: 'a one-legged phase-free X spider (|0⟩, up to a number) on a leg of an H-box is a one-legged Z spider on each of its other legs (PQS (10.30))',
    match(doc, sel) {
      if (sel.length !== 2) return null;
      const h = sel.find(isHBox), x = sel.find(n => oneLegged(n, NODE_TYPES.X_SPIDER, isZeroPhase));
      if (!h || !x || wireBetween(doc, h, x).length !== 1 || !hPhaseOf(h)) return null;
      return { h, x };
    },
    apply(doc, { h, x }) {
      const ls = outerLegs(doc, [h, x]);
      removeNodes(doc, [h, x]);
      return { nodes: ls.map(l => capLeg(doc, l, NODE_TYPES.Z_SPIDER, '')) };
    },
  },
  {
    // up to 4 legs: with 5 the 26 gadgets are more than the proof checker can contract
    // PQS Theorem 10.2.2: an H-box with n legs and phase α is n Z spiders and a phase gadget on every non-empty
    // subset of them, of size d, with phase (−1)^(d−1) α/2^(n−1) (a gadget on one spider is just its phase)
    id: 'hbox-fourier', group: 'hbox', name: 'Graphical Fourier transform (Thm 10.2.2)',
    ref: 'an H-box with n legs and phase α is n Z spiders with a phase gadget on every non-empty subset of size d, phase (−1)^(d−1) α/2^(n−1) (PQS Theorem 10.2.2)',
    match(doc, sel) {
      if (sel.length !== 1 || !isHBox(sel[0])) return null;
      const h = sel[0], n = h.inputs + h.outputs;
      return n >= 1 && n <= 4 && hPhaseOf(h) ? { h } : null;
    },
    apply(doc, { h }) {
      const alpha = hPhaseOf(h), ls = outerLegs(doc, [h]), n = ls.length, cx = h.x, cy = h.y;
      removeNodes(doc, [h]);
      const unit = scalePhase(alpha, 1, 1 << (n - 1));
      // one Z spider per leg, in a row; each keeps its leg (port 0) and gets one more leg per gadget it is in
      const zs = ls.map((l, i) => {
        const z = add(doc, NODE_TYPES.Z_SPIDER, cx + (i - (n - 1) / 2) * 60, cy, { label: '', inputs: l.dir === 'in' ? 1 : 0, outputs: l.dir === 'out' ? 1 : 0 });
        reattachLeg(doc, z, l, 0);
        return z;
      });
      const made = [...zs];
      const G = (1 << n) - 1 - n;   // the gadgets (sets of two or more), in one row below the spiders, each leaf under its hub
      let g = 0;
      for (let mask = 1; mask < (1 << n); mask++) {
        const members = zs.filter((_, i) => mask & (1 << i)), d = members.length;
        const ph = d % 2 ? unit : negPhase(unit);
        if (d === 1) { const z = members[0]; z.label = labelOf(addPhases(phaseOf(z.label) || { constant: Phase.ZERO, symbols: {} }, ph)); continue; }
        // a phase gadget (PQS (7.10)): an X hub on the members, with a one-legged Z leaf carrying the phase
        const hub = add(doc, NODE_TYPES.X_SPIDER, cx + (g++ - (G - 1) / 2) * 48, cy + 90, { label: '', inputs: 1, outputs: d });
        const leaf = add(doc, NODE_TYPES.Z_SPIDER, hub.x, hub.y + 55, { label: labelOf(ph), inputs: 0, outputs: 1 });
        connect(doc, leaf, 0, hub, 0);
        members.forEach((z, j) => { z.inputs++; connect(doc, hub, j, z, z.inputs - 1); });
        made.push(hub, leaf);
      }
      return { nodes: made };
    },
  },
  {
    // PQS Theorem 10.2.2 read backwards: n Z spiders with phase u each and a phase gadget on every subset of two or
    // more of them, of size d, with phase (−1)^(d−1) u, are an H-box with phase 2^(n−1) u on their other legs
    id: 'hbox-fourier-back', group: 'hbox', name: 'Graphical Fourier transform, back to an H-box (Thm 10.2.2)',
    ref: 'n Z spiders of phase u, with a phase gadget of phase (−1)^(d−1) u on every subset of size d ≥ 2, are an H-box with phase 2^(n−1) u (PQS Theorem 10.2.2, backwards)',
    match(doc, sel) { return fourierBackOf(doc, sel); },
    apply(doc, ctx) { return fourierBack(doc, ctx); },
  },
];

/**
 * The selection as the right-hand side of PQS Theorem 10.2.2: its Z spiders (the members), and phase gadgets
 * (a hub and a leaf, both selected) on subsets of them. Gadgets on the same subset add up, and a gadget on one
 * member adds to its phase. Every subset must end up with phase (−1)^(d−1) u for one u ≠ 0, and each member’s
 * other legs must leave the selection. → { members, gadgets, u, n } | null
 */
function fourierBackOf(doc, sel) {
  const ids = new Set(sel.map(x => x.id));
  const gadgets = sel.map(x => gadgetOf(doc, x)).filter(g => g && ids.has(g.hub.id));
  const parts = new Set(gadgets.flatMap(g => [g.leaf.id, g.hub.id]));
  const members = sel.filter(x => !parts.has(x.id));
  const n = members.length;
  if (n < 2 || n > 4 || !gadgets.length || !members.every(isZ)) return null;
  if (new Set(gadgets.map(g => g.hub.id)).size !== gadgets.length) return null;   // one leaf per hub
  const index = new Map(members.map((m, i) => [m.id, i]));
  const zero = { constant: Phase.ZERO, symbols: {} };
  const total = new Map();                                                       // subset mask → its phase
  for (const m of members) {
    const ph = phaseOf(m.label || '0');
    if (!ph) return null;
    total.set(1 << index.get(m.id), ph);
  }
  for (const g of gadgets) {
    if (![...g.on].every(z => index.has(z.id))) return null;
    const mask = [...g.on].reduce((t, z) => t | (1 << index.get(z.id)), 0), ph = phaseOf(g.leaf.label || '0');
    if (!ph) return null;
    total.set(mask, addPhases(total.get(mask) || zero, ph));
  }
  const u = total.get(1);
  if (!u || isZeroPhase(u)) return null;
  for (let mask = 1; mask < (1 << n); mask++) {
    let d = 0; for (let k = mask; k; k >>= 1) d += k & 1;
    const want = d % 2 ? u : negPhase(u);
    if (!isZeroPhase(addPhases(total.get(mask) || zero, negPhase(want)))) return null;
  }
  // each member's legs, other than to its gadgets' hubs, go out of the selection
  const hubs = new Set(gadgets.map(g => g.hub.id));
  for (const m of members) for (const l of legs(doc, m)) if (l.other && ids.has(l.other.id) && !hubs.has(l.other.id)) return null;
  return { members, gadgets, u, n };
}

/** Replace the members and gadgets by one H-box; a member with other than one outside leg stays as a phase-free Z spider. */
function fourierBack(doc, { members, gadgets, u, n }) {
  const hubWires = new Set(doc.wires.filter(w => gadgets.some(g => w.fromNodeId === g.hub.id || w.toNodeId === g.hub.id)));
  const plan = members.map(m => ({ m, ls: outerLegs(doc, [m], hubWires) }));
  const cx = members.reduce((t, m) => t + m.x, 0) / n, cy = members.reduce((t, m) => t + m.y, 0) / n;
  removeNodes(doc, [...members, ...gadgets.flatMap(g => [g.hub, g.leaf])]);
  // each H-box leg: the member's one outside leg, or a link to the member kept as a spider (below the box: an input)
  const hLegs = plan.map(({ m, ls }) => ({ m, ls, dir: ls.length === 1 ? ls[0].dir : (m.y >= cy ? 'in' : 'out'), x: m.x }));
  const ins = hLegs.filter(l => l.dir === 'in').sort((a, b) => a.x - b.x), outs = hLegs.filter(l => l.dir === 'out').sort((a, b) => a.x - b.x);
  const h = add(doc, NODE_TYPES.H_BOX, cx, cy, { label: hLabelOf(scalePhase(u, 1 << (n - 1), 1)), inputs: ins.length, outputs: outs.length });
  const made = [h];
  const wireUp = (l, port) => {
    if (l.ls.length === 1) { reattachLeg(doc, h, l.ls[0], port); return; }
    const li = l.ls.filter(x => x.dir === 'in'), lo = l.ls.filter(x => x.dir === 'out'), linkIn = l.dir === 'out';   // the box's output feeds the spider
    const z = add(doc, NODE_TYPES.Z_SPIDER, l.m.x, l.m.y, { label: '', inputs: li.length + (linkIn ? 1 : 0), outputs: lo.length + (linkIn ? 0 : 1) });
    li.forEach((x, i) => reattachLeg(doc, z, x, i));
    lo.forEach((x, i) => reattachLeg(doc, z, x, i));
    if (linkIn) connect(doc, h, port, z, li.length); else connect(doc, z, lo.length, h, port);
    made.push(z);
  };
  ins.forEach((l, i) => wireUp(l, i));
  outs.forEach((l, i) => wireUp(l, i));
  return { nodes: made };
}

/**
 * Strong complementarity read backwards: phase-free X spiders and Z spiders (the same thickness), each X
 * joined to each Z by exactly one wire, none joined to its own color, each with exactly one other leg.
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
/**
 * Does this use of a rule hold in every process theory that has spiders, not only in linear maps? Fusion, removing
 * an identity and complementarity do when the spiders are phase-free, or white dots: spiders fuse by definition in
 * relations and in Spekkens’ toy theory too (PQP §11.2), but there phases add by another arithmetic.
 */
export function holdsInEveryTheory(ruleId, ctx) {
  const free = n => n && (isDot(n) || isZeroPhase(phaseOf(n.label || '0')));
  if (ruleId === 'fuse' || ruleId === 'hopf') return !!ctx && free(ctx.a) && free(ctx.b);
  if (ruleId === 'identity') return !!ctx && free(ctx.n);
  return false;
}

export function rulesFor(doc, ids) {
  const sel = ids.map(id => doc.nodes.get(id)).filter(Boolean);
  if (!sel.length) return [];
  if (typeof doc.refreshLegs === 'function') doc.refreshLegs();
  const out = [];
  for (const r of RULES) {
    const ctx = r.match(doc, sel);
    if (!ctx) continue;
    const name = r.id === 'colour' && ctx.back ? 'Color change (remove the H’s)'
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
  // Outcome variables in phases (aπ, a ∈ {0, 1}): the rewrite must hold for every assignment, not for a random phase
  const ovars = outcomeVarsIn([...before.nodes.values(), ...doc.nodes.values()].filter(n => isSpider(n) || n.type.key === 'h-box').map(n => n.label), outcomeVars(doc));
  if (ovars.length) {
    const put = (d, asg) => { const c = DiagramDocument.copyOf(d); for (const n of c.nodes.values()) if (isSpider(n) || n.type.key === 'h-box') n.label = phaseWith(n.label, asg); return c; };
    const cases = assignments(ovars).map(asg => [put(before, asg), put(doc, asg)]);
    const all = rel => cases.every(([b, a]) => checkStep(b.toIR(), a.toIR(), rel, { assumptions }).status === 'ok');
    const relation = r.approx ? '≈' : all('=') ? '=' : '≈';
    if (!all(relation)) {
      doc._restore(snapshot);
      return { ok: false, why: `This rewrite would change the diagram for some value of ${ovars.join(', ')} — left as it was` };
    }
    return { ok: true, relation, scalar: null, nodes: res.nodes || [] };
  }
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
    // Symbols: exact if the checker says so (fusion, color change, …), else up to a scalar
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


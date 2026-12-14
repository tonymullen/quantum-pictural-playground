/**
 * ZXOptimise — simplify a circuit as a ZX-diagram and extract a new circuit
 * (Picturing Quantum Software §3.4, ch. 4–5; Duncan, Kissinger, Perdrix and
 * van de Wetering 2020; Backens et al. 2021; PyZX is the reference).
 *
 *   1. circuit → graph-like ZX-diagram: Z spiders only, Hadamard edges between
 *      them (an X spider is a Z spider with H on its legs), plain edges only
 *      to the boundary. Toffolis and controlled phases are first decomposed
 *      into Clifford+T gates.
 *   2. simplify: spider fusion, identity removal, local complementation (an
 *      interior spider with phase ±π/2 goes) and pivoting (two joined interior
 *      spiders with phases 0 or π go). These keep a gflow, so a circuit can
 *      be extracted again.
 *   3. extract: from the outputs back to the inputs. Phases on the frontier
 *      become Z(α) gates, Hadamard edges between frontier spiders CZs, and
 *      Gaussian elimination over 𝔽₂ on the edges from the frontier to the
 *      next spiders gives CNOTs; a frontier spider with one neighbor left
 *      moves the frontier on (an H gate). What is left is a permutation:
 *      swaps.
 *
 * Global phases and scalars are dropped: the new circuit is the same map up
 * to a global phase. optimise(circ) refuses, with a reason, what it cannot
 * read (a measurement, a symbolic phase, a gate with more controls than a
 * Toffoli).
 *
 * Gates are { g: 'H'|'Z'|'CZ'|'CNOT'|'SWAP', q?, phase?, a?, b?, c?, t? };
 * qubit q is the circuit's q-th wire.
 */
import Phase from './Phase.js';
import { analyzeColumn, MEASURE, cellAngle } from './CircuitGates.js';

const PI = Phase.PI, ZERO = Phase.ZERO;
const ph = (n, d = 1) => new Phase(n, d);
const isPauli = p => { const m = p.mod2(); return m.isZero() || m.isPI(); };
const isProperClifford = p => { const m = p.mod2(); return m.den === 2; };
const isT = p => { const m = p.mod2(); return m.den === 4; };

/* ---------------- 1. The circuit as gates ---------------- */

const Z1 = { Z: PI, S: ph(1, 2), Sdg: ph(-1, 2), T: ph(1, 4), Tdg: ph(-1, 4) };

/**
 * The circuit's gates in time order, Toffolis and controlled phases
 * decomposed into Clifford+T. @returns {{ gates }|{ why }}
 */
export function circuitGates(circ) {
  const gates = [];
  const H = q => gates.push({ g: 'H', q }), Zp = (q, p) => { if (!p.mod2().isZero()) gates.push({ g: 'Z', q, phase: p }); };
  const Xp = (q, p) => { if (p.mod2().isZero()) return; H(q); Zp(q, p); H(q); };
  const CX = (c, t) => gates.push({ g: 'CNOT', c, t }), CZ = (a, b) => gates.push({ g: 'CZ', a, b });
  // controlled phase θ on a, b: Z(θ/2) on both, then CNOT · Z(−θ/2) · CNOT on b
  const CP = (a, b, p) => { const h = new Phase(p.num, p.den * 2); Zp(a, h); Zp(b, h); CX(a, b); Zp(b, h.neg()); CX(a, b); };
  // the Toffoli (N&C Fig. 4.9): seven T gates; CCZ is the same without the H's
  const CCZ = (a, b, t) => {
    const T = q => Zp(q, ph(1, 4)), Td = q => Zp(q, ph(-1, 4));
    CX(b, t); Td(t); CX(a, t); T(t); CX(b, t); Td(t); CX(a, t); T(b); T(t); CX(a, b); T(a); Td(b); CX(a, b);
  };
  const single = (q, cell) => {
    const g = cell.gate;
    if (g in Z1) { Zp(q, Z1[g]); return null; }
    if (g === 'H') { H(q); return null; }
    if (g === 'X') { Xp(q, PI); return null; }
    if (g === 'Y') { Zp(q, PI); Xp(q, PI); return null; }        // Y = i X Z
    if (g === 'P') { const p = Phase.parse(cell.param ?? ''); if (!p) return `the phase ${cell.param} is a symbol`; Zp(q, p); return null; }
    if (g === 'XP') { const p = Phase.parse(cell.param ?? ''); if (!p) return `the phase ${cell.param} is a symbol`; Xp(q, p); return null; }
    if (g === 'RY') {                                               // R_y(θ) ∝ Z(π/2) X(θ) Z(−π/2), the last first
      const p = Phase.parse(cell.param ?? '');
      if (!p) return cellAngle(cell) === null ? `the angle ${cell.param} is a symbol` : `the angle ${cell.param} is not a multiple of π`;
      Zp(q, ph(-1, 2)); Xp(q, p); Zp(q, ph(1, 2)); return null;
    }
    if (g === 'BOX') return `the named box ${cell.param || 'U'} has no matrix`;
    return `the gate ${g}`;
  };
  for (let t = 0; t < circ.columns.length; t++) {
    const a = analyzeColumn(circ.columns[t] || []);
    if (a.measures.length) return { why: `step ${t + 1} measures a qubit: the optimizer works on unitary circuits` };
    const ctl = a.controls;
    for (const { q, anti } of ctl) if (anti) Xp(q, PI);             // an anti-control is a control between two X gates
    if (a.swaps.length === 2) {
      if (ctl.length) return { why: `step ${t + 1} is a controlled swap` };
      gates.push({ g: 'SWAP', a: a.swaps[0], b: a.swaps[1] });
    }
    for (const { q, cell } of a.targets) {
      if (!ctl.length) { const w = single(q, cell); if (w) return { why: `step ${t + 1}: ${w}` }; continue; }
      const cs = ctl.map(c => c.q);
      const zph = cell.gate in Z1 ? Z1[cell.gate] : cell.gate === 'P' ? Phase.parse(cell.param ?? '') : null;
      if (cell.gate === 'P' && !zph) return { why: `step ${t + 1}: the phase ${cell.param} is a symbol` };
      if (cs.length === 1) {
        if (cell.gate === 'X') CX(cs[0], q);
        else if (cell.gate === 'Z') CZ(cs[0], q);
        else if (zph) CP(cs[0], q, zph);
        else return { why: `step ${t + 1} has a controlled ${cell.gate}: decompose it into CNOTs and single-qubit gates first` };
      } else if (cs.length === 2 && (cell.gate === 'X' || cell.gate === 'Z')) {
        if (cell.gate === 'X') H(q);
        CCZ(cs[0], cs[1], q);
        if (cell.gate === 'X') H(q);
      } else return { why: `step ${t + 1} has a gate with ${cs.length} controls: the optimizer decomposes up to Toffoli and CCZ` };
    }
    for (const { q, anti } of ctl) if (anti) Xp(q, PI);
  }
  return { gates };
}

/** Counts: all gates, two-qubit gates, T gates (phases an odd multiple of π/4), non-Clifford phases, Hadamards. */
export function countGates(gates) {
  return {
    total: gates.length,
    nonClifford: gates.filter(x => x.g === 'Z' && x.phase.mod2().den > 2).length,
    twoQubit: gates.filter(x => x.g === 'CNOT' || x.g === 'CZ' || x.g === 'SWAP').length,
    t: gates.filter(x => x.g === 'Z' && isT(x.phase)).length,
    h: gates.filter(x => x.g === 'H').length,
  };
}

/* ---------------- 2. The graph-like diagram ---------------- */

class Graph {
  constructor() { this.v = new Map(); this.adj = new Map(); this.next = 0; }
  add(type, phase = ZERO, extra = {}) { const id = this.next++; this.v.set(id, { type, phase, ...extra }); this.adj.set(id, new Map()); return id; }
  edge(a, b) { return this.adj.get(a).get(b); }
  setEdge(a, b, t) { if (t) { this.adj.get(a).set(b, t); this.adj.get(b).set(a, t); } else { this.adj.get(a).delete(b); this.adj.get(b).delete(a); } }
  nbrs(a) { return [...this.adj.get(a).keys()]; }
  remove(a) { for (const b of this.nbrs(a)) this.adj.get(b).delete(a); this.adj.delete(a); this.v.delete(a); }
  isZ(a) { return this.v.get(a).type === 'Z'; }
  addPhase(a, p) { const x = this.v.get(a); x.phase = x.phase.add(p).mod2(); }
  /** Join a and b with an edge of type t ('S' plain, 'H' Hadamard), combining with an edge already there. */
  connect(a, b, t) {
    const old = this.edge(a, b);
    if (!old) { this.setEdge(a, b, t); return; }
    if (old === 'H' && t === 'H') { this.setEdge(a, b, null); return; }          // two H-edges: Hopf, they disconnect
    if (old === 'S' && t === 'S') return;                                           // two plain wires: one (they fuse anyway)
    this.setEdge(a, b, 'S'); this.addPhase(a, PI);                                 // a plain wire and an H-edge: fuse, a π
  }
  /** Toggle a Hadamard edge between two Z spiders. */
  toggle(a, b) { if (this.edge(a, b)) this.setEdge(a, b, null); else this.setEdge(a, b, 'H'); }
  boundaryNbrs(a) { return this.nbrs(a).filter(b => !this.isZ(b)); }
}

/** The circuit's gates as a ZX-diagram, spiders fused: graph-like. */
function toGraph(n, gates) {
  const g = new Graph();
  const ins = [], outs = [], cur = [], had = [];
  for (let q = 0; q < n; q++) { ins[q] = g.add('B', ZERO, { io: 'in', q }); cur[q] = ins[q]; had[q] = 0; }
  const addZ = (q, p) => { const v = g.add('Z', p.mod2()); g.connect(cur[q], v, had[q] ? 'H' : 'S'); cur[q] = v; had[q] = 0; return v; };
  for (const x of gates) {
    if (x.g === 'H') had[x.q] ^= 1;
    else if (x.g === 'Z') addZ(x.q, x.phase);
    else if (x.g === 'CZ') { const a = addZ(x.a, ZERO), b = addZ(x.b, ZERO); g.connect(a, b, 'H'); }
    else if (x.g === 'CNOT') { const c = addZ(x.c, ZERO); had[x.t] ^= 1; const t = addZ(x.t, ZERO); had[x.t] ^= 1; g.connect(c, t, 'H'); }
    else if (x.g === 'SWAP') { [cur[x.a], cur[x.b]] = [cur[x.b], cur[x.a]]; [had[x.a], had[x.b]] = [had[x.b], had[x.a]]; }
  }
  for (let q = 0; q < n; q++) { outs[q] = g.add('B', ZERO, { io: 'out', q }); g.connect(cur[q], outs[q], had[q] ? 'H' : 'S'); }
  const stats = { fused: 0, identities: 0, lcomp: 0, pivot: 0 };
  fuseAll(g, stats);
  return { g, ins, outs, stats };
}

/** Fuse every pair of Z spiders joined by a plain wire. */
function fuseAll(g, stats) {
  let again = true;
  while (again) {
    again = false;
    for (const a of [...g.v.keys()]) {
      if (!g.v.has(a) || !g.isZ(a)) continue;
      const b = g.nbrs(a).find(b => g.isZ(b) && g.edge(a, b) === 'S');
      if (b === undefined) continue;
      g.addPhase(a, g.v.get(b).phase);
      for (const c of g.nbrs(b)) {
        if (c === a) continue;
        const t = g.edge(b, c);
        g.setEdge(b, c, null);
        g.connect(a, c, t);
      }
      g.remove(b);
      stats.fused++; again = true;
    }
  }
}

const interior = (g, a) => g.isZ(a) && g.boundaryNbrs(a).length === 0;

/** Simplify: identity removal, local complementation and pivoting, with fusion, until nothing changes. */
function simplify(g, stats) {
  let changed = true;
  while (changed) {
    changed = false;
    // identity removal: a phase-free spider with two H-edges to Z spiders is a plain wire between them
    for (const a of [...g.v.keys()]) {
      if (!g.v.has(a) || !g.isZ(a) || !g.v.get(a).phase.mod2().isZero()) continue;
      const ns = g.nbrs(a);
      if (ns.length !== 2 || !ns.every(b => g.isZ(b) && g.edge(a, b) === 'H') || ns[0] === ns[1]) continue;
      g.remove(a); g.connect(ns[0], ns[1], 'S'); stats.identities++; changed = true;
      fuseAll(g, stats);
    }
    // local complementation: an interior spider with phase ±π/2
    for (const a of [...g.v.keys()]) {
      if (!g.v.has(a) || !interior(g, a) || !isProperClifford(g.v.get(a).phase)) continue;
      const p = g.v.get(a).phase.mod2(), ns = g.nbrs(a);
      if (!ns.every(b => g.edge(a, b) === 'H')) continue;
      g.remove(a);
      for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) g.toggle(ns[i], ns[j]);
      for (const b of ns) g.addPhase(b, p.neg());
      stats.lcomp++; changed = true;
    }
    // pivoting: two joined interior spiders with phases 0 or π
    for (const u of [...g.v.keys()]) {
      if (!g.v.has(u) || !interior(g, u) || !isPauli(g.v.get(u).phase)) continue;
      const v = g.nbrs(u).find(v => interior(g, v) && isPauli(g.v.get(v).phase) && g.edge(u, v) === 'H');
      if (v === undefined) continue;
      if (![...g.nbrs(u), ...g.nbrs(v)].every(w => w === u || w === v || g.edge(u, w) === 'H' || g.edge(v, w) === 'H')) continue;
      pivot(g, u, v);
      stats.pivot++; changed = true;
    }
  }
}

/* ---------------- 3. Extraction ---------------- */

/** Put two phase-free spiders on a boundary edge, so the boundary has a spider of its own (and a plain wire to it). */
function separate(g, b) {
  const v = g.nbrs(b)[0], t = g.edge(b, v);
  g.setEdge(b, v, null);
  const z1 = g.add('Z', ZERO);
  g.setEdge(b, z1, 'S');
  if (t === 'H') { g.setEdge(z1, v, 'H'); return z1; }
  if (!g.isZ(v)) { const z2 = g.add('Z', ZERO); g.setEdge(z1, z2, 'H'); g.setEdge(z2, v, 'H'); return z1; }
  const z2 = g.add('Z', ZERO); g.setEdge(z1, z2, 'H'); g.setEdge(z2, v, 'H');
  return z1;
}

/** Pivot two joined interior spiders u, v with phases 0 or π: both go, their neighborhoods are complemented. */
function pivot(g, u, v) {
  const Nu = new Set(g.nbrs(u).filter(w => w !== v)), Nv = new Set(g.nbrs(v).filter(w => w !== u));
  const both = [...Nu].filter(w => Nv.has(w)), onlyU = [...Nu].filter(w => !Nv.has(w)), onlyV = [...Nv].filter(w => !Nu.has(w));
  const pu = g.v.get(u).phase, pv = g.v.get(v).phase;
  for (const a of onlyU) for (const b of onlyV) g.toggle(a, b);
  for (const a of onlyU) for (const c of both) g.toggle(a, c);
  for (const b of onlyV) for (const c of both) g.toggle(b, c);
  for (const a of onlyU) g.addPhase(a, pv);
  for (const b of onlyV) g.addPhase(b, pu);
  for (const c of both) g.addPhase(c, pu.add(pv).add(PI));
  g.remove(u); g.remove(v);
}

/**
 * During extraction, when no frontier spider can move on: a spider u beyond the frontier with phase 0 or π that has a
 * leaf (a spider joined to u alone) is a phase gadget's hub. A frontier spider w next to it (not an input's) is
 * unfused from its output, w —H— z —H— z' — output, and w and u are pivoted away (Backens et al. 2021). @returns {boolean}
 */
function pivotGadget(g, front, outs, inSpider) {
  for (let q = 0; q < front.length; q++) {
    const w = front[q];
    if (inSpider.has(w) || g.boundaryNbrs(w).length !== 1) continue;
    const u = g.nbrs(w).find(u => g.isZ(u) && !front.includes(u) && isPauli(g.v.get(u).phase)
      && g.nbrs(u).every(x => g.isZ(x) && g.edge(u, x) === 'H')
      && g.nbrs(u).some(l => !front.includes(l) && g.nbrs(l).length === 1));
    if (u === undefined) continue;
    const z = g.add('Z', ZERO), z1 = g.add('Z', ZERO);
    g.setEdge(w, outs[q], null); g.setEdge(z1, outs[q], 'S'); g.setEdge(z1, z, 'H'); g.setEdge(z, w, 'H');
    pivot(g, w, u);
    front[q] = z1;
    return true;
  }
  return false;
}

/** Extract a circuit from a graph-like diagram with gflow. @returns {{ gates }|{ why }} (time order) */
function extract(g, ins, outs) {
  const n = outs.length, rev = [];                // gates from the outputs back: reversed at the end
  // every input on a plain wire to a phase-free spider of its own; every output on a spider not touching another boundary
  for (const b of ins) {
    const v = g.nbrs(b)[0];
    if (!g.isZ(v) || g.edge(b, v) !== 'S' || !g.v.get(v).phase.mod2().isZero() || g.boundaryNbrs(v).length > 1) separate(g, b);
  }
  for (const b of outs) { const v = g.nbrs(b)[0]; if (!g.isZ(v) || g.boundaryNbrs(v).length > 1) separate(g, b); }
  const inSpider = new Set(ins.map(b => g.nbrs(b)[0]));
  const front = outs.map(b => g.nbrs(b)[0]);
  outs.forEach((b, q) => { if (g.edge(b, front[q]) === 'H') { rev.push({ g: 'H', q }); g.setEdge(b, front[q], 'S'); } });
  const done = () => front.every(v => inSpider.has(v) && g.nbrs(v).every(w => !g.isZ(w) || front.includes(w)));
  for (let guard = 0; guard < 10000; guard++) {
    // phases on the frontier
    front.forEach((v, q) => { const p = g.v.get(v).phase.mod2(); if (!p.isZero()) { rev.push({ g: 'Z', q, phase: p }); g.v.get(v).phase = ZERO; } });
    // H-edges between frontier spiders: CZs
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (g.edge(front[i], front[j]) === 'H') { rev.push({ g: 'CZ', a: i, b: j }); g.setEdge(front[i], front[j], null); }
    if (done()) break;
    // a frontier spider (not an input's) with one neighbor left beyond it: the frontier moves on (an H gate)
    const move = () => {
      let moved = false;
      for (let q = 0; q < n; q++) {
        const v = front[q];
        if (inSpider.has(v)) continue;
        const beyond = g.nbrs(v).filter(w => g.isZ(w) && !front.includes(w));
        if (beyond.length !== 1 || g.nbrs(v).some(w => g.isZ(w) && front.includes(w))) continue;
        const w = beyond[0];
        if (g.edge(v, w) === 'H') rev.push({ g: 'H', q });
        g.remove(v); g.setEdge(outs[q], w, 'S');
        front[q] = w; moved = true;
      }
      return moved;
    };
    if (move()) continue;
    // none can: Gauss–Jordan over 𝔽₂ on the biadjacency of the frontier with the spiders beyond it;
    // each row operation is a CNOT, and toggles the same edges in the graph
    const cols = [...new Set(front.flatMap(v => g.nbrs(v).filter(w => g.isZ(w) && !front.includes(w))))];
    const M = front.map(v => cols.map(w => (g.edge(v, w) ? 1 : 0)));
    const rowAdd = (t, c) => {                    // row t ⊕= row c
      for (let k = 0; k < cols.length; k++) if (M[c][k]) { M[t][k] ^= 1; g.toggle(front[t], cols[k]); }
      rev.push({ g: 'CNOT', c: t, t: c });
    };
    // only rows of frontier spiders that are not inputs' take part (FIX: an input's spider has a plain wire to its input, which a row operation cannot copy)
    const rows = front.map((v, i) => i).filter(i => !inSpider.has(front[i]));
    let r = 0;
    for (let k = 0; k < cols.length && r < rows.length; k++) {
      let p = -1;
      for (let j = r; j < rows.length; j++) if (M[rows[j]][k]) { p = j; break; }
      if (p < 0) continue;
      if (p !== r) rowAdd(rows[r], rows[p]);
      for (const i of rows) if (i !== rows[r] && M[i][k]) rowAdd(i, rows[r]);
      r++;
    }
    if (move()) continue;
    // still none: a phase gadget's hub beyond the frontier (a YZ measurement, PQS (9.33)) is pivoted away with a
    // frontier spider next to it, and its leaf joins the graph as an ordinary spider (Backens et al. 2021; PyZX)
    if (!pivotGadget(g, front, outs, inSpider)) return { why: 'the simplified diagram has no circuit to extract (no gflow)' };
  }
  // what is left: each frontier spider is an input's; a permutation
  const perm = front.map(v => ins.findIndex(b => g.nbrs(b)[0] === v));
  if (perm.some(i => i < 0)) return { why: 'extraction did not reach the inputs' };
  // the wires: output q comes from input perm[q]; swaps put them back, nearest the inputs
  const where = [...perm];                        // where[q]: the input now on wire q
  for (let q = 0; q < n; q++) {
    if (where[q] === q) continue;
    const s = where.indexOf(q);
    rev.push({ g: 'SWAP', a: q, b: s });
    [where[q], where[s]] = [where[s], where[q]];
  }
  return { gates: rev.reverse() };
}

/* ---------------- The whole: optimize ---------------- */

/**
 * @param {{ nQubits, columns }} circ
 * @param {{ level?: 'clifford'|'fuse' }} opts — 'fuse': spider fusion only; 'clifford' (the default): also
 *   identity removal, local complementation and pivoting
 * @returns {{ why }|{ before, after, gates, input, stats, spiders }}
 */
export function optimise(circ, { level = 'clifford' } = {}) {
  const read = circuitGates(circ);
  if (read.why) return { why: read.why };
  const n = circ.nQubits;
  const { g, ins, outs, stats } = toGraph(n, read.gates);
  if (level !== 'fuse') simplify(g, stats);
  const spiders = [...g.v.values()].filter(x => x.type === 'Z').length;   // the simplified diagram's (extraction uses them up)
  const ex = extract(g, ins, outs);
  if (ex.why) return { why: ex.why };
  const gates = tidy(ex.gates);
  return { before: countGates(read.gates), after: countGates(gates), gates, input: read.gates, stats, spiders };
}

const touches = (x, q) => x.q === q || x.a === q || x.b === q || x.c === q || x.t === q;

/** H · CZ · H on one wire of the CZ is a CNOT onto that wire. */
function czToCnot(gates) {
  const out = [...gates];
  for (let i = 0; i < out.length; i++) {
    const x = out[i];
    if (!x || x.g !== 'CZ') continue;
    for (const [c, t] of [[x.a, x.b], [x.b, x.a]]) {
      let p = i - 1; while (p >= 0 && !(out[p] && touches(out[p], t))) p--;
      let q = i + 1; while (q < out.length && !(out[q] && touches(out[q], t))) q++;
      if (p >= 0 && q < out.length && out[p].g === 'H' && out[p].q === t && out[q].g === 'H' && out[q].q === t) {
        out[p] = null; out[q] = null; out[i] = { g: 'CNOT', c, t };
        break;
      }
    }
  }
  return out.filter(Boolean);
}

/**
 * A circuit from an open graph: Z spiders (with phases) joined by Hadamard
 * edges, input k and output k on plain wires to their spiders (a measurement
 * pattern's ZX-diagram, PQS §9.1). Extracted as above, which works when the
 * graph has a gflow (PQS §9.4), or, with leaves (phase gadgets: a YZ or XZ
 * measurement, PQS §9.5), a 3-plane gflow.
 * @param {{ phases: Phase[], edges: [number, number][], inputs: number[], outputs: number[], leaves?: [number, Phase][] }} spec
 * @returns {{ gates }|{ why }}
 */
export function circuitFromGraph({ phases, edges, inputs, outputs, leaves = [] }) {
  if (inputs.length !== outputs.length) return { why: `it has ${inputs.length} input${inputs.length === 1 ? '' : 's'} and ${outputs.length} output${outputs.length === 1 ? '' : 's'}: a circuit needs as many of each` };
  const g = new Graph();
  const vs = phases.map(p => g.add('Z', p.mod2()));
  for (const [a, b] of edges) g.toggle(vs[a], vs[b]);
  // leaves: a phase gadget on a spider (a YZ or XZ measurement, PQS (9.31), (9.33)). A hub with phase ±π/2 (XZ) is
  // removed at once by local complementation, which makes its leaf an ordinary spider
  const hubs = leaves.map(([v, p]) => { const l = g.add('Z', p.mod2()); g.setEdge(vs[v], l, 'H'); return vs[v]; });
  for (let again = true; again;) {
    again = false;
    for (const a of hubs) {
      if (!g.v.has(a) || !isProperClifford(g.v.get(a).phase)) continue;
      const p = g.v.get(a).phase.mod2(), ns = g.nbrs(a);
      g.remove(a);
      for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) g.toggle(ns[i], ns[j]);
      for (const b of ns) g.addPhase(b, p.neg());
      again = true;
    }
  }
  const ins = inputs.map((v, q) => { const b = g.add('B', ZERO, { io: 'in', q }); g.setEdge(b, vs[v], 'S'); return b; });
  const outs = outputs.map((v, q) => { const b = g.add('B', ZERO, { io: 'out', q }); g.connect(vs[v], b, 'S'); return b; });
  const ex = extract(g, ins, outs);
  return ex.why ? ex : { gates: tidy(ex.gates) };
}

/** Merge neighboring Z phases on a wire, and cancel H·H; then H·CZ·H into CNOTs, until nothing changes. */
function tidy(gates) {
  let cur = gates, size = -1;
  while (cur.length !== size) { size = cur.length; cur = czToCnot(merge(cur)); }
  return cur;
}

function merge(gates) {
  const out = [];
  const last = q => { for (let i = out.length - 1; i >= 0; i--) if (touches(out[i], q)) return i; return -1; };
  for (const x of gates) {
    if (x.g === 'Z' || x.g === 'H') {
      const i = last(x.q), y = i >= 0 ? out[i] : null;
      if (y && y.g === x.g && y.q === x.q) {
        if (x.g === 'H') { out.splice(i, 1); continue; }
        const p = y.phase.add(x.phase).mod2();
        if (p.isZero()) out.splice(i, 1); else y.phase = p;
        continue;
      }
    }
    out.push({ ...x });
  }
  return out;
}

/** Gates as circuit columns (single-qubit gates share a step; two-qubit gates have their own). */
export function gatesToColumns(gates, n) {
  const cols = [];
  const cellOfZ = p => {
    const m = p.mod2();
    const named = [['Z', PI], ['S', ph(1, 2)], ['Sdg', ph(3, 2)], ['T', ph(1, 4)], ['Tdg', ph(7, 4)]].find(([, v]) => v.equals(m));
    return named ? { gate: named[0] } : { gate: 'P', param: m.toString() };
  };
  let open = null;                                 // the step single-qubit gates are going into
  for (const x of gates) {
    if (x.g === 'H' || x.g === 'Z') {
      if (!open || open[x.q]) { open = Array(n).fill(null); cols.push(open); }
      open[x.q] = x.g === 'H' ? { gate: 'H' } : cellOfZ(x.phase);
      continue;
    }
    const c = Array(n).fill(null);
    if (x.g === 'CNOT') { c[x.c] = { gate: 'ctrl' }; c[x.t] = { gate: 'X' }; }
    else if (x.g === 'CZ') { c[x.a] = { gate: 'ctrl' }; c[x.b] = { gate: 'Z' }; }
    else if (x.g === 'SWAP') { c[x.a] = { gate: 'swap' }; c[x.b] = { gate: 'swap' }; }
    cols.push(c); open = null;
  }
  return cols;
}

export { isT };

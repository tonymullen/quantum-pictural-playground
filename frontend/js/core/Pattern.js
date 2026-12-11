/**
 * Pattern — measurement-based quantum computation (Picturing Quantum
 * Software ch. 9): an open graph whose non-output vertices are measured in
 * one of the three planes XY, XZ, YZ of the Bloch sphere (PQS §9.5).
 *
 * A pattern is { vertices: [{ input, output, angle }], edges: [[a, b]] }:
 * the graph state on the vertices (inputs not prepared: they are the
 * pattern's inputs), each non-output vertex measured at its angle α, in its
 * plane (v.plane: 'XY', the default, 'XZ' or 'YZ'). For the XY plane, as in
 * PQS (9.6) and PQP, that is a Z spider with phase α: the effect
 * ⟨0| + e^{iα}⟨1|, up to a number (many MBQC papers write it the other way
 * round, ⟨+_α| = ⟨0| + e^{−iα}⟨1|). Its ZX-diagram is the graph, Z spiders
 * joined by Hadamard edges, a measured vertex with phase α. The other planes'
 * effects are PQS (9.31): YZ an X(α) effect, XZ a Z(π/2) phase and then an
 * X(α) effect, on the vertex's measurement leg.
 *
 *   gflow(p)    the measurement order and correction sets, when the pattern is
 *               deterministic (every outcome can be corrected): Mhalla and
 *               Perdrix's algorithm, by Gaussian elimination over 𝔽₂ (PQS §9.2);
 *               for three planes, the 3-plane gflow of PQS Def. 9.5.2
 *   patternTensor(p)  the linear map of the branch where every outcome is 0
 *               (outputs × inputs, qubits in qubitOrder), by simulation
 *   asGraph(p)  the open graph for ZXOptimise.circuitFromGraph (PQS §9.4)
 *   qubitOrder(p)  inputs and outputs top to bottom, as the editor reads them
 */
import Phase from './Phase.js';
import Tensor from './Tensor.js';

/** A vertex's measurement plane: 'XY' (the default), 'XZ' or 'YZ'. */
export const planeOf = v => (v && (v.plane === 'XZ' || v.plane === 'YZ') ? v.plane : 'XY');
export const PLANES = ['XY', 'XZ', 'YZ'];

/** The vertices adjacent to each vertex. */
const adjacency = p => {
  const adj = p.vertices.map(() => new Set());
  for (const [a, b] of p.edges) { if (a === b) continue; adj[a].add(b); adj[b].add(a); }
  return adj;
};

/**
 * Solve M k = e over 𝔽₂ (M: rows × cols, 0/1), or null.
 */
function solve(M, e) {
  const rows = M.length, cols = rows ? M[0].length : 0;
  const A = M.map((r, i) => [...r, e[i]]);
  const pivots = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows; c++) {
    const p = A.findIndex((row, i) => i >= r && row[c]);
    if (p < 0) continue;
    [A[r], A[p]] = [A[p], A[r]];
    for (let i = 0; i < rows; i++) if (i !== r && A[i][c]) for (let k = c; k <= cols; k++) A[i][k] ^= A[r][k];
    pivots.push(c); r++;
  }
  for (let i = r; i < rows; i++) if (A[i][cols]) return null;     // inconsistent
  const x = Array(cols).fill(0);
  pivots.forEach((c, i) => { x[c] = A[i][cols]; });
  return x;
}

/**
 * A gflow, by layers from the outputs back (a maximally delayed one): layer 0
 * the outputs, then each vertex v that can be corrected by a set g(v) of
 * vertices already placed (not inputs) whose odd neighbourhood, among the
 * vertices not yet placed, is just v.
 *
 * With three planes (PQS Def. 9.5.2): v ∈ Odd(g(v)) exactly when X is in its
 * plane (XY, XZ), and v ∈ g(v) exactly when Z is (XZ, YZ). So for XZ and YZ,
 * g(v) is v itself and placed vertices, whose odd neighbourhood among the
 * vertices not yet placed is {v} (XZ) or nothing (YZ). For XY only this is
 * the single-plane gflow of Def. 9.2.2.
 * @returns {{ layers: number[][], g: Map<number, number[]>, depth: number }|{ why: string, stuck: number[] }}
 */
export function gflow(p) {
  const n = p.vertices.length, adj = adjacency(p);
  const layerOf = Array(n).fill(-1), g = new Map();
  const outs = p.vertices.map((v, i) => (v.output ? i : -1)).filter(i => i >= 0);
  if (!outs.length) return { why: 'it has no outputs', stuck: [] };
  for (const o of outs) layerOf[o] = 0;
  const layers = [outs];
  for (let k = 1; ; k++) {
    const placed = [...Array(n).keys()].filter(i => layerOf[i] >= 0);
    const rest = [...Array(n).keys()].filter(i => layerOf[i] < 0);
    if (!rest.length) break;
    const cand = placed.filter(i => !p.vertices[i].input);          // correctors: placed vertices that are not inputs
    const M = rest.map(u => cand.map(c => (adj[c].has(u) ? 1 : 0)));
    const now = [];
    for (const v of rest) {
      const pl = planeOf(p.vertices[v]), self = pl !== 'XY', wantV = pl !== 'YZ';
      if (self && p.vertices[v].input) continue;                    // g(v) has no inputs, so an input is XY
      // g(v) = K (∪ {v}); Odd(g(v)) among the rest: M K (+ v's neighbours there) must be {v} or nothing
      const x = solve(M, rest.map(u => ((u === v ? wantV : false) !== (self && adj[v].has(u)) ? 1 : 0)));
      if (x) { now.push(v); g.set(v, [...(self ? [v] : []), ...cand.filter((_, j) => x[j])]); }
    }
    if (!now.length) return { why: 'no gflow: some measurement outcomes could not be corrected, so the pattern is not deterministic', stuck: rest };
    for (const v of now) layerOf[v] = k;
    layers.push(now);
  }
  return { layers, g, depth: layers.length - 1, layerOf };
}

/**
 * The open graph of the pattern's ZX-diagram (the branch where every outcome
 * is 0): an XY vertex has phase α; a YZ vertex phase 0 and an XZ vertex phase
 * π/2, each with a leaf of phase α, its X(α) effect (PQS (9.31), (9.33)).
 */
export function asGraph(p, order = null) {
  const angle = v => Phase.parse(v.angle ?? '') || Phase.ZERO;
  const other = v => !v.output && planeOf(v) !== 'XY';
  const phases = p.vertices.map(v => (v.output ? Phase.ZERO : !other(v) ? angle(v) : planeOf(v) === 'XZ' ? new Phase(1, 2) : Phase.ZERO));
  const idx = order || p.vertices.map((_, i) => i);
  return {
    phases,
    leaves: p.vertices.flatMap((v, i) => (other(v) ? [[i, angle(v)]] : [])),
    edges: p.edges.filter(([a, b]) => a !== b),
    inputs: idx.filter(i => p.vertices[i].input),
    outputs: idx.filter(i => p.vertices[i].output),
  };
}

/**
 * The pattern's linear map, the branch where every outcome is 0: |+⟩ on each
 * vertex that is not an input, CZ on each edge, then each measured vertex's
 * effect (PQS (9.31), numbers left out): XY ⟨0| + e^{iα}⟨1|, YZ the X(α)
 * effect ⟨+| + e^{iα}⟨−|, XZ the X(α) effect after Z(π/2). Rows are the
 * outputs, columns the inputs, each in qubitOrder, the first qubit the most
 * significant bit. null if an angle is not a number or it is too big.
 */
export function patternTensor(p) {
  const n = p.vertices.length;
  if (n > 18 || angleProblem(p)) return null;
  const order = qubitOrder(p), ins = order.filter(i => p.vertices[i].input), outs = order.filter(i => p.vertices[i].output);
  const meas = [...Array(n).keys()].filter(i => !p.vertices[i].output);
  const effect = v => {
    const a = (Phase.parse(v.angle ?? '') || Phase.ZERO).toRadians(), e = [Math.cos(a), Math.sin(a)];
    const pl = planeOf(v), r = Math.SQRT1_2;
    if (pl === 'XY') return [[1, 0], e];                                       // ⟨0| + e^{iα}⟨1|
    const x = [[r * (1 + e[0]), r * e[1]], [r * (1 - e[0]), -r * e[1]]];        // ⟨+| + e^{iα}⟨−|
    return pl === 'YZ' ? x : [x[0], [-x[1][1], x[1][0]]];                      // XZ: then times Z(π/2) = diag(1, i)
  };
  const effs = meas.map(i => effect(p.vertices[i]));
  const edges = p.edges.filter(([a, b]) => a !== b);
  const R = 1 << outs.length, Cn = 1 << ins.length, d = Array(R * Cn).fill(null).map(() => [0, 0]);
  for (let col = 0; col < Cn; col++) {
    // amplitude of each full basis string: the inputs fixed by col, the others summed over (|+⟩, unnormalised)
    const free = [...Array(n).keys()].filter(i => !p.vertices[i].input);
    for (let m = 0; m < (1 << free.length); m++) {
      const bit = Array(n).fill(0);
      ins.forEach((v, k) => { bit[v] = (col >> (ins.length - 1 - k)) & 1; });
      free.forEach((v, k) => { bit[v] = (m >> k) & 1; });
      let sign = 1;
      for (const [a, b] of edges) if (bit[a] && bit[b]) sign = -sign;
      let amp = [sign, 0];
      for (let k = 0; k < meas.length; k++) {
        const c = effs[k][bit[meas[k]]];
        amp = [amp[0] * c[0] - amp[1] * c[1], amp[0] * c[1] + amp[1] * c[0]];
      }
      let row = 0; outs.forEach(v => { row = (row << 1) | bit[v]; });
      const z = d[row * Cn + col]; z[0] += amp[0]; z[1] += amp[1];
    }
  }
  return new Tensor(R, Cn, d);
}

/** The order of the qubits, as the editor reads them: top to bottom (then left to right). */
export const qubitOrder = p => p.vertices.map((_, i) => i)
  .sort((a, b) => (p.vertices[a].y ?? 0) - (p.vertices[b].y ?? 0) || (p.vertices[a].x ?? 0) - (p.vertices[b].x ?? 0));

/** Is every measured vertex's angle a multiple of π (so the pattern has numbers)? */
export const angleProblem = p => {
  const v = p.vertices.find(x => !x.output && !Phase.parse(x.angle ?? ''));
  return v ? `the angle ${v.angle} is not a multiple of π` : null;
};

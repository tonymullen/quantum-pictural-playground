/**
 * Pattern — measurement-based quantum computation (Picturing Quantum
 * Software ch. 9): an open graph whose non-output vertices are measured in
 * the XY plane.
 *
 * A pattern is { vertices: [{ input, output, angle }], edges: [[a, b]] }:
 * the graph state on the vertices (inputs not prepared: they are the
 * pattern's inputs), each non-output vertex measured at its angle α. As in
 * PQS (9.6) and PQP, that is a Z spider with phase α: the effect
 * ⟨0| + e^{iα}⟨1|, up to a number (many MBQC papers write it the other way
 * round, ⟨+_α| = ⟨0| + e^{−iα}⟨1|). Its ZX-diagram is the graph, Z spiders
 * joined by Hadamard edges, a measured vertex with phase α.
 *
 *   gflow(p)    the measurement order and correction sets, when the pattern is
 *               deterministic (every outcome can be corrected): Mhalla and
 *               Perdrix's algorithm, by Gaussian elimination over 𝔽₂ (PQS §9.2)
 *   asGraph(p)  the open graph for ZXOptimise.circuitFromGraph (PQS §9.4)
 *   qubitOrder(p)  inputs and outputs top to bottom, as the editor reads them
 */
import Phase from './Phase.js';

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
      const x = solve(M, rest.map(u => (u === v ? 1 : 0)));
      if (x) { now.push(v); g.set(v, cand.filter((_, j) => x[j])); }
    }
    if (!now.length) return { why: 'no gflow: some measurement outcomes could not be corrected, so the pattern is not deterministic', stuck: rest };
    for (const v of now) layerOf[v] = k;
    layers.push(now);
  }
  return { layers, g, depth: layers.length - 1, layerOf };
}

/** The open graph of the pattern's ZX-diagram (the branch where every outcome is 0). */
export function asGraph(p, order = null) {
  const phases = p.vertices.map(v => (v.output ? Phase.ZERO : (Phase.parse(v.angle ?? '') || Phase.ZERO)));
  const idx = order || p.vertices.map((_, i) => i);
  return {
    phases,
    edges: p.edges.filter(([a, b]) => a !== b),
    inputs: idx.filter(i => p.vertices[i].input),
    outputs: idx.filter(i => p.vertices[i].output),
  };
}

/** The order of the qubits, as the editor reads them: top to bottom (then left to right). */
export const qubitOrder = p => p.vertices.map((_, i) => i)
  .sort((a, b) => (p.vertices[a].y ?? 0) - (p.vertices[b].y ?? 0) || (p.vertices[a].x ?? 0) - (p.vertices[b].x ?? 0));

/** Is every measured vertex's angle a multiple of π (so the pattern has numbers)? */
export const angleProblem = p => {
  const v = p.vertices.find(x => !x.output && !Phase.parse(x.angle ?? ''));
  return v ? `the angle ${v.angle} is not a multiple of π` : null;
};

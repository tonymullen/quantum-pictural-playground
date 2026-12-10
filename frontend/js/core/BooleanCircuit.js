/**
 * BooleanCircuit — a circuit that acts classically on basis states, the way
 * Picturing Quantum Software (Kissinger and van de Wetering) describes it.
 *
 * Its gates are X (with any controls and anti-controls: NOT, CNOT, Toffoli…),
 * swaps, and diagonal phase gates (Z, S, S†, T, T†, Z(θ), with any controls).
 * Such a circuit sends each basis state to one basis state, with a phase:
 *
 *   U|x⟩ = e^{iφ(x)} |f(x)⟩
 *
 * analyse(circ) describes it three ways:
 *   · table   — the truth table x ↦ f(x), with the phase φ(x) (PQS §10.3)
 *   · affine  — when f is affine, f(x) = A x ⊕ b: the parity matrix A over 𝔽₂
 *               and the vector b (PQS §4.1; b ≠ 0 needs X gates)
 *   · phase   — when f is affine: the phase polynomial φ(x) = α₀ + Σ_y α_y (y·x),
 *               a sum of parities of the inputs (PQS §7.1). A controlled phase is
 *               expanded with x·y = ½(x + y − x⊕y) (PQS (10.4)).
 *
 * synthesise(A, b) is a CNOT circuit (and X gates) with that parity map, by
 * Gaussian elimination (PQS §4.1.3, Algorithm 1).
 *
 * subspaceOf(circ, a) reads a phase-free state (PQS §4.3): a CNOT circuit on
 * inputs |0⟩ and |+⟩ makes, up to a number, the uniform superposition over a
 * linear subspace S of 𝔽₂ⁿ (Thm 4.3.2) — its parity map applied to the inputs'
 * subspace (4.19). It gives S's basis (the Z-X normal form's vectors, Def. 4.3.1)
 * and a basis of S⊥ (the X-Z normal form's, Def. 4.3.7, (4.18)).
 *
 * Qubit q is the q-th wire of the circuit (q0 at the top). Bit q of an index
 * x is input x_q; masks are bit sets over the inputs.
 */
import Phase from './Phase.js';
import { GATES, analyzeColumn, MEASURE, CONTROL } from './CircuitGates.js';

/** The phase a diagonal gate puts on |1⟩ (undefined: not diagonal; null: a symbolic phase). */
const DIAGONAL = { Z: Phase.PI, S: new Phase(1, 2), Sdg: new Phase(-1, 2), T: new Phase(1, 4), Tdg: new Phase(-1, 4) };
function diagonalPhase(cell) {
  if (cell.gate in DIAGONAL) return DIAGONAL[cell.gate];
  if (cell.gate === 'P') return Phase.parse(cell.param ?? '');
  return undefined;
}

const bit = (x, q) => (x >> q) & 1;

/**
 * Is the circuit classical (basis states to basis states)? If not, why not.
 * @returns {string|null} the reason it is not, or null
 */
export function whyNotClassical(circ) {
  for (let t = 0; t < circ.columns.length; t++) {
    const col = circ.columns[t] || [];
    for (let q = 0; q < col.length; q++) {
      const c = col[q];
      if (!c) continue;
      if (c.gate === MEASURE) return `step ${t + 1} measures qubit ${q}`;
      if (c.gate === 'X' || c.gate === 'swap' || c.gate === CONTROL || c.gate === 'actrl') continue;
      if (diagonalPhase(c) === undefined) {
        const g = GATES[c.gate];
        return `step ${t + 1} has ${g ? g.label.replace('θ', c.param || 'θ') : c.gate} on qubit ${q}, which does not send basis states to basis states`;
      }
    }
  }
  return null;
}

/**
 * Describe a classical circuit. Inputs and outputs (fixed states, ⏚) are left
 * out: this is the map its gates make.
 * @param {{ nQubits:number, columns:any[][] }} circ
 * @param {{ maxTable?: number }} opts — the truth table is made up to this many qubits
 * @returns {{ n, why?, table?, affine?, phase?, symbolic }}
 */
export function analyse(circ, { maxTable = 10 } = {}) {
  const n = circ.nQubits;
  const why = whyNotClassical(circ);
  if (why) return { n, why };
  const cols = circ.columns.map(col => analyzeColumn(col || []));
  const symbolic = cols.some(a => a.targets.some(({ cell }) => diagonalPhase(cell) === null));

  // The truth table: each basis state, gate by gate
  let table = null;
  if (n <= maxTable) {
    table = [];
    for (let x = 0; x < (1 << n); x++) {
      let y = x, ph = Phase.ZERO;
      for (const a of cols) {
        const on = a.controls.every(({ q, anti }) => bit(y, q) === (anti ? 0 : 1));
        if (!on) continue;
        for (const { q, cell } of a.targets) {
          const d = diagonalPhase(cell);
          if (d && bit(y, q)) ph = ph.add(d);
        }
        for (const { q, cell } of a.targets) if (cell.gate === 'X') y ^= 1 << q;
        if (a.swaps.length === 2) {
          const [p, r] = a.swaps;
          if (bit(y, p) !== bit(y, r)) y ^= (1 << p) | (1 << r);
        }
      }
      table.push({ x, y, phase: symbolic ? null : ph.mod2() });
    }
  }

  // Affine tracking: each wire holds an affine function of the inputs, { m: mask, c: 0|1 }
  let wires = Array.from({ length: n }, (_, q) => ({ m: 1 << q, c: 0 }));
  const terms = new Map();                   // mask → Phase (the coefficient of the parity y·x)
  let constant = Phase.ZERO, affine = true;
  const addTerm = (mask, ph) => {
    if (!mask) { constant = constant.add(ph); return; }
    terms.set(mask, (terms.get(mask) || Phase.ZERO).add(ph));
  };
  for (const a of cols) {
    const fac = ({ q, anti }) => ({ m: wires[q].m, c: wires[q].c ^ (anti ? 1 : 0) });
    // phases first (on the wires as they come into the step), then the X gates and swaps
    for (const { q, cell } of a.targets) {
      const d = diagonalPhase(cell);
      if (d === undefined || d === null) continue;
      // θ · Π fᵢ, with Π fᵢ = 2^{1−k} Σ_{∅≠T⊆S} (−1)^{|T|−1} ⊕_{i∈T} fᵢ  (PQS (10.4), generalised)
      const fs = [{ m: wires[q].m, c: wires[q].c }, ...a.controls.map(fac)], k = fs.length;
      for (let T = 1; T < (1 << k); T++) {
        let m = 0, c = 0, size = 0;
        for (let i = 0; i < k; i++) if ((T >> i) & 1) { m ^= fs[i].m; c ^= fs[i].c; size++; }
        const sign = size % 2 ? 1 : -1;
        const coef = new Phase(sign * d.num, d.den * (1 << (k - 1)));
        // an affine g = (m, c) is the integer parity(m·x) when c = 0, and 1 − parity(m·x) when c = 1
        if (c) { addTerm(0, coef); addTerm(m, coef.neg()); } else addTerm(m, coef);
      }
    }
    for (const { q, cell } of a.targets) {
      if (cell.gate !== 'X') continue;
      if (a.controls.length === 0) wires[q] = { m: wires[q].m, c: wires[q].c ^ 1 };
      else if (a.controls.length === 1) { const f = fac(a.controls[0]); wires[q] = { m: wires[q].m ^ f.m, c: wires[q].c ^ f.c }; }
      else affine = false;                    // a Toffoli: f is no longer affine
    }
    if (a.swaps.length === 2) {
      if (a.controls.length) affine = false;  // a controlled swap (Fredkin)
      else { const [p, r] = a.swaps; [wires[p], wires[r]] = [wires[r], wires[p]]; }
    }
    if (!affine) break;
  }
  let affineOut = null, phase = null;
  if (affine) {
    // A[i][j] = 1 when output i depends on input j
    const A = wires.map(f => Array.from({ length: n }, (_, j) => bit(f.m, j)));
    affineOut = { A, b: wires.map(f => f.c), isCNOT: wires.every(f => !f.c) };
    if (!symbolic) {
      const list = [...terms].map(([mask, ph]) => ({ mask, phase: ph.mod2() })).filter(t => !t.phase.isZero())
        .sort((u, v) => (bitCount(u.mask) - bitCount(v.mask)) || (u.mask - v.mask));
      phase = { constant: constant.mod2(), terms: list };
    }
  }
  return { n, table, affine: affineOut, phase, symbolic };
}

const bitCount = m => { let k = 0; while (m) { k += m & 1; m >>= 1; } return k; };

/**
 * A CNOT circuit (columns) with parity matrix A, followed by X gates for b
 * (PQS §4.1.3): Gaussian elimination to the identity, the row operations in
 * reverse. Row i ⊕= row j is a CNOT with control j and target i.
 * @returns {{ columns: object[][] }|{ why: string }}
 */
export function synthesise(A, b = null) {
  const n = A.length;
  const M = A.map(r => [...r]);
  const ops = [];                             // [target, control]: row t ⊕= row c, reducing M to the identity
  const addRow = (t, c) => { for (let j = 0; j < n; j++) M[t][j] ^= M[c][j]; ops.push([t, c]); };
  for (let j = 0; j < n; j++) {
    if (!M[j][j]) {
      const r = M.findIndex((row, i) => i > j && row[j]);
      if (r < 0) return { why: 'The parity matrix is not invertible, so no circuit has it' };
      addRow(j, r);
    }
    for (let i = 0; i < n; i++) if (i !== j && M[i][j]) addRow(i, j);
  }
  const col = () => Array(n).fill(null);
  const columns = ops.reverse().map(([t, c]) => { const k = col(); k[c] = { gate: CONTROL }; k[t] = { gate: 'X' }; return k; });
  if (b && b.some(Boolean)) { const k = col(); b.forEach((v, q) => { if (v) k[q] = { gate: 'X' }; }); columns.push(k); }
  return { columns };
}

/** y·x as text: x₀ ⊕ x₂, with the qubits' labels. */
export function parityText(mask, labels) {
  const on = labels.filter((_, j) => (mask >> j) & 1);
  return on.length ? on.join(' ⊕ ') : '0';
}

/* ---------------- Phase-free states as subspaces (PQS §4.3) ---------------- */

/** Row-reduce bit vectors over 𝔽₂ (reduced echelon form); the non-zero rows: a basis of their span. */
export function reduceBasis(vectors, n) {
  const rows = vectors.map(v => [...v]);
  let r = 0;
  for (let q = 0; q < n && r < rows.length; q++) {
    const p = rows.findIndex((R, i) => i >= r && R[q]);
    if (p < 0) continue;
    [rows[r], rows[p]] = [rows[p], rows[r]];
    for (let i = 0; i < rows.length; i++) if (i !== r && rows[i][q]) rows[i] = rows[i].map((v, j) => v ^ rows[r][j]);
    r++;
  }
  return rows.slice(0, r);
}

/** A basis of S⊥ = { w : w·v = 0 for every v in S }, for S spanned by `basis` (reduced). */
export function perpBasis(basis, n) {
  const B = reduceBasis(basis, n);
  const pivots = B.map(R => R.findIndex(v => v));
  return [...Array(n).keys()].filter(q => !pivots.includes(q)).map(f => {
    const w = Array(n).fill(0); w[f] = 1;
    B.forEach((R, i) => { if (R[f]) w[pivots[i]] = 1; });
    return w;
  });
}

/**
 * The phase-free state a circuit makes, as a subspace (PQS §4.3). Null when an
 * input is open (it is a map, not a state); { why } when it is a state but not
 * phase-free; else { basis, perp, elements? } (vectors q0 first; elements when
 * there are at most 16).
 * @param {{ nQubits, inputs?, outputs?, columns }} circ
 * @param {object} a — analyse(circ)
 */
export function subspaceOf(circ, a) {
  const n = circ.nQubits, ins = circ.inputs || [];
  if (!ins.length || ins.some(s => !s || s === 'open')) return null;
  if (a.why || !a.affine) return { why: 'the gates are not all CNOTs' };
  const odd = ins.findIndex(s => s !== '0' && s !== '+');
  if (odd >= 0) return { why: `qubit ${odd} starts in |${ins[odd]}⟩: a phase-free state starts from |0⟩ and |+⟩ (a |1⟩ or |−⟩ is a π phase)` };
  if (!a.affine.isCNOT) return { why: 'it has an X gate, which is a π phase: the outcomes are an affine subspace, not a linear one' };
  const hasPhase = a.symbolic || (a.phase && (a.phase.terms.length || !a.phase.constant.isZero()));
  if (hasPhase) return { why: 'it has phase gates, so it is not phase-free' };
  const outs = circ.outputs || [];
  if (outs.some(s => s && s !== 'open')) return { why: 'an output is fixed or discarded: read the state before that' };
  const { A } = a.affine;
  const basis = reduceBasis(ins.map((s, q) => (s === '+' ? A.map(row => row[q]) : null)).filter(Boolean), n);
  const perp = perpBasis(basis, n);
  let elements = null;
  if (basis.length <= 4) {
    elements = [];
    for (let m = 0; m < (1 << basis.length); m++) {
      const x = Array(n).fill(0);
      basis.forEach((v, j) => { if ((m >> j) & 1) v.forEach((b, q) => { x[q] ^= b; }); });
      elements.push(x.join(''));
    }
    elements.sort();
  }
  return { basis, perp, elements };
}

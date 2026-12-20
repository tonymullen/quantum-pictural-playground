/**
 * CircuitGates — Gate library and reference semantics for quantum circuits.
 *
 * A circuit (see CircuitDocument) is
 *   { nQubits, inputs: string[], outputs: string[], columns: (Cell|null)[][] }
 * where columns[t][q] is the cell on qubit q at time step t and
 *   Cell = { gate: <gate id>, param?: string }.
 * Qubit 0 is the leftmost tensor factor (most significant bit) — the
 * leftmost wire in the PQP diagram.
 *
 * Column semantics follow Quirk: every control (•) or anti-control (∘) in a
 * column conditions every gate in that column; a column with exactly two ×
 * cells swaps those qubits.
 *
 * Inputs: 'open' | '0' | '1' | '+' | '-'.  Outputs: 'open' | '0' | '1' | '+' | '-' | 'discard'
 * (a fixed output is a post-selected effect ⟨0|, ⟨1|, ⟨+|, ⟨−|; 'discard' is ⏚).
 *
 * Measurement (PQP ch. 8, strictly): a 'measure' cell measures its qubit in the
 * computational basis, and from then on the wire is classical. Only controls
 * may sit on a classical wire — they make the column's gates classically
 * controlled. A circuit with a measurement (or a discarded output) is a
 * quantum process, not a linear map: it is drawn in the doubled picture.
 */
import C from './Complex.js';
import Tensor from './Tensor.js';
import Phase from './Phase.js';
import * as K from './KnownGates.js';

const diag = z => Tensor.fromRows([[C.ONE, C.ZERO], [C.ZERO, z]]);

/**
 * Gate descriptors.
 *   label  — short text drawn on the circuit
 *   latex  — Dirac form (a function of the phase LaTeX for parametrized gates)
 *   zx     — ZX translation: { spider: 'z'|'x', phase } | { h: true } | { y: true }
 *   param  — true if the gate takes a phase parameter (a Phase.parse string);
 *            'angle' if it takes a rotation angle: a multiple of π, a decimal
 *            number of radians, or a symbol (cellAngle);
 *            'name' for the named box, whose param is its name (boxName)
 *   zx: { box: true } — drawn as one box with the gate's matrix (no spider form)
 *   zx: { named: true } — drawn as PQP's box with that name (no matrix: a symbol)
 */
export const GATES = {
  H:   { id: 'H',   label: 'H',  latex: () => 'H',              zx: { h: true },                     matrix: () => K.H },
  X:   { id: 'X',   label: 'X',  latex: () => 'X',              zx: { spider: 'x', phase: Phase.PI }, matrix: () => K.X },
  Y:   { id: 'Y',   label: 'Y',  latex: () => 'Y',              zx: { y: true },                     matrix: () => K.Y },
  Z:   { id: 'Z',   label: 'Z',  latex: () => 'Z',              zx: { spider: 'z', phase: Phase.PI }, matrix: () => K.Z },
  S:   { id: 'S',   label: 'S',  latex: () => 'S',              zx: { spider: 'z', phase: new Phase(1, 2) },  matrix: () => K.S },
  Sdg: { id: 'Sdg', label: 'S†', latex: () => 'S^\\dagger',     zx: { spider: 'z', phase: new Phase(-1, 2) }, matrix: () => Tensor.dagger(K.S) },
  T:   { id: 'T',   label: 'T',  latex: () => 'T',              zx: { spider: 'z', phase: new Phase(1, 4) },  matrix: () => K.T },
  Tdg: { id: 'Tdg', label: 'T†', latex: () => 'T^\\dagger',     zx: { spider: 'z', phase: new Phase(-1, 4) }, matrix: () => Tensor.dagger(K.T) },
  // Z-phase gate diag(1, e^{iθ}) = Z spider with phase θ
  P:   { id: 'P',   label: 'Z(θ)', param: true,
         latex: t => `(|0\\rangle\\langle 0| + e^{i ${t}}|1\\rangle\\langle 1|)`,
         zx: { spider: 'z', phase: 'param' },
         matrix: ph => ph ? diag(ph.toComplex()) : null },
  // X-phase gate H·diag(1, e^{iθ})·H = X spider with phase θ
  XP:  { id: 'XP',  label: 'X(θ)', param: true,
         latex: t => `(|+\\rangle\\langle +| + e^{i ${t}}|-\\rangle\\langle -|)`,
         zx: { spider: 'x', phase: 'param' },
         matrix: ph => ph ? Tensor.mul(K.H, Tensor.mul(diag(ph.toComplex()), K.H)) : null },
  // Rotation about the Y axis, R_y(θ) = cos(θ/2) I − i sin(θ/2) Y: real, so it picks up no phase when
  // it is controlled (a controlled X(θ) puts e^{iθ/2} on the control). On an ancilla in |0⟩ it gives the
  // probabilities cos²(θ/2), sin²(θ/2): the gate a channel of chosen strength needs.
  RY:  { id: 'RY',  label: 'Ry(θ)', param: 'angle',
         latex: t => `R_y(${t})`,
         zx: { box: true },
         matrix: a => a === null ? null
           : Tensor.fromRows([[[Math.cos(a / 2), 0], [-Math.sin(a / 2), 0]], [[Math.sin(a / 2), 0], [Math.cos(a / 2), 0]]]) },
  // A named box: a one-qubit gate known only by its name, like PQP's box f. Its param is the name, with
  // † (adjoint), ᵀ (transpose) or * (conjugate) after it for the same box turned (boxName). It has no
  // matrix, so a circuit with one is checked by giving the name random values, as a diagram's box is.
  BOX: { id: 'BOX', label: 'U', param: 'name',
         latex: name => boxName(name).latex,
         zx: { named: true },
         matrix: () => null },
};

/** The name a named box starts with. */
export const BOX_NAME = 'U';

/**
 * A named box's name read: the symbol, and how it is turned (PQP's f†, fᵀ, f*
 * are f reflected: flip.v the adjoint, flip.h the conjugate, both the transpose).
 * @returns {{ name: string, flip: {v: boolean, h: boolean}, latex: string, text: string }}
 */
export function boxName(param) {
  let s = String(param ?? '').trim().replace(/\u0304/g, '*');      // f̄ (a combining bar) is the conjugate
  let v = false, h = false;
  const SUFFIX = [['†', 'v'], ['^\\dagger', 'v'], ['^{\\dagger}', 'v'], ['ᵀ', 'vh'], ['^T', 'vh'], ['^{T}', 'vh'], ['*', 'h'], ['^*', 'h'], ['^{*}', 'h']];
  for (let more = true; more;) {
    more = false;
    for (const [suf, how] of SUFFIX) {
      if (s.length > suf.length && s.endsWith(suf)) {
        if (how.includes('v')) v = !v;
        if (how.includes('h')) h = !h;
        s = s.slice(0, -suf.length).trim(); more = true; break;
      }
    }
  }
  const name = s || BOX_NAME;
  const base = name.replace(/α/g, '\\alpha ').replace(/β/g, '\\beta ').replace(/γ/g, '\\gamma ').replace(/θ/g, '\\theta ')
    .replace(/φ/g, '\\phi ').replace(/ψ/g, '\\psi ').trim();
  const latex = v && h ? `${base}^T` : v ? `${base}^\\dagger` : h ? `${base}^*` : base;
  const text = v && h ? `${name}ᵀ` : v ? `${name}†` : h ? `${name}*` : name;
  return { name, flip: { v, h }, latex, text };
}

/** What a gate cell says on its face: its label, with its phase, angle or name. */
export function gateText(cell) {
  const g = GATES[cell.gate];
  if (!g) return cell.gate;
  if (g.param === 'name') return boxName(cell.param).text;
  return g.param ? g.label.replace('θ', cell.param || 'θ') : g.label;
}

/** Non-gate cells. */
export const CONTROL = 'ctrl', ANTI_CONTROL = 'actrl', SWAP = 'swap', MEASURE = 'measure';
/** The identity: a placeholder on a wire that does nothing (it holds a step, or a place, open). */
export const IDENTITY = 'id';

/** Does the circuit measure or discard anything (so it is a quantum process, drawn doubled)? */
export function isMixedCircuit(circ) {
  return (circ.outputs || []).includes('discard')
    || (circ.columns || []).some(col => (col || []).some(c => c && c.gate === MEASURE));
}

/**
 * Which wires are classical before each step: classicalBefore(circ)[t] is the
 * set of qubits measured in a step before t (t = columns.length: at the outputs).
 * Also returns measuredAt[q] = the step that measures q (or -1).
 */
export function wireKinds(circ) {
  const n = circ.nQubits, measuredAt = Array(n).fill(-1), before = [];
  let cur = new Set();
  (circ.columns || []).forEach((col, t) => {
    before.push(new Set(cur));
    (col || []).forEach((c, q) => { if (c && c.gate === MEASURE && measuredAt[q] < 0) { measuredAt[q] = t; cur.add(q); } });
  });
  before.push(new Set(cur));
  return { classicalBefore: before, measuredAt };
}

/** Phase of a parametrized cell (null if symbolic, e.g. "α"). */
export function cellPhase(cell) {
  return Phase.parse(cell.param ?? '');
}

/** A decimal number, e.g. "0.927" (an angle in radians). */
export const isDecimal = s => /^[+-]?(\d+\.?\d*|\.\d+)$/.test(String(s ?? '').trim());

/**
 * Angle of a rotation cell in radians: a multiple of π ("π/3", "2π/3"), or a
 * decimal number of radians ("0.927"); null if symbolic (e.g. "θ").
 */
export function cellAngle(cell) {
  const ph = Phase.parse(cell.param ?? '');
  if (ph) return ph.toRadians();
  return isDecimal(cell.param) ? parseFloat(cell.param) : null;
}

/** 2×2 matrix of a gate cell, or null if symbolic. */
export function cellMatrix(cell) {
  const g = GATES[cell.gate];
  if (!g) return null;
  if (g.param === 'name') return null;              // a named box is a symbol
  if (g.param === 'angle') return g.matrix(cellAngle(cell));
  return g.param ? g.matrix(cellPhase(cell)) : g.matrix();
}

/** Single-qubit kets for inputs/outputs: the bases, Y's eigenstates |±i⟩, and the magic state |T⟩ = (|0⟩ + e^{iπ/4}|1⟩)/√2 (PQS §3.3.1). */
const _r = 1 / Math.sqrt(2);
export const BASIS_KET = {
  '0': K.KET0, '1': K.KET1, '+': K.KET_PLUS, '-': K.KET_MINUS,
  '+i': Tensor.fromRows([[C.real(_r)], [[0, _r]]]),
  '-i': Tensor.fromRows([[C.real(_r)], [[0, -_r]]]),
  T: Tensor.fromRows([[C.real(_r)], [[_r * Math.cos(Math.PI / 4), _r * Math.sin(Math.PI / 4)]]]),
};

/**
 * Classify the cells of one column.
 * @returns {{ controls: {q:number, anti:boolean}[], targets: {q:number, cell:object}[],
 *             swaps: number[], diagnostics: string[] }}
 */
export function analyzeColumn(col) {
  const controls = [], targets = [], swapQs = [], measures = [], diagnostics = [];
  (col || []).forEach((cell, q) => {
    if (!cell) return;
    if (cell.gate === CONTROL) controls.push({ q, anti: false });
    else if (cell.gate === ANTI_CONTROL) controls.push({ q, anti: true });
    else if (cell.gate === SWAP) swapQs.push(q);
    else if (cell.gate === MEASURE) measures.push(q);
    else if (cell.gate === IDENTITY) return;      // the identity: nothing happens there
    else if (GATES[cell.gate]) targets.push({ q, cell });
    else diagnostics.push(`Unknown gate "${cell.gate}" on qubit ${q}`);
  });
  let swaps = swapQs;
  if (swapQs.length !== 0 && swapQs.length !== 2) {
    diagnostics.push(`A swap needs exactly two × in a column (found ${swapQs.length}); ignored`);
    swaps = [];
  }
  return { controls, targets, swaps, measures, diagnostics };
}

/** Is a column empty or a no-op (controls with nothing to control)? */
export function isIdleColumn(col) {
  const a = analyzeColumn(col);
  return a.targets.length === 0 && a.swaps.length === 0 && a.measures.length === 0;
}

/**
 * The exact operator of one column, restricted to `qubits` (ascending; the
 * first is the most significant bit). Every cell of the column must lie on
 * one of `qubits`. Returns null if a gate is symbolic.
 */
export function columnOperator(col, qubits) {
  const { controls, targets, swaps } = analyzeColumn(col);
  const k = qubits.length, dim = 1 << k;
  const pos = new Map(qubits.map((q, i) => [q, k - 1 - i])); // qubit → bit position
  const bit = (x, q) => (x >> pos.get(q)) & 1;

  const ops = new Map();
  for (const { q, cell } of targets) {
    const m = cellMatrix(cell);
    if (!m) return null;
    ops.set(q, m);
  }
  const satisfied = j => controls.every(({ q, anti }) => bit(j, q) === (anti ? 0 : 1));
  const swapBits = x => {
    if (swaps.length !== 2) return x;
    const [a, b] = swaps, ba = bit(x, a), bb = bit(x, b);
    if (ba === bb) return x;
    return x ^ (1 << pos.get(a)) ^ (1 << pos.get(b));
  };

  const M = Tensor.zeros(dim, dim);
  for (let j = 0; j < dim; j++) {
    if (!satisfied(j)) { M.set(j, j, C.ONE); continue; }
    for (let i = 0; i < dim; i++) {
      let amp = C.ONE;
      for (const q of qubits) {
        const op = ops.get(q);
        if (op) amp = C.mul(amp, op.get(bit(i, q), bit(j, q)));
        else if (bit(i, q) !== bit(j, q)) { amp = C.ZERO; break; }
      }
      if (!C.isZero(amp)) M.set(swapBits(i), j, amp);
    }
  }
  return M;
}

/**
 * Reference semantics: the circuit's tensor, computed directly by
 * multiplying column operators (independent of the ZX translation).
 * Shape (2^#open outputs) × (2^#open inputs), qubit 0 most significant.
 * Returns null if any gate is symbolic.
 */
export function circuitTensor(circ) {
  const n = circ.nQubits;
  const all = Array.from({ length: n }, (_, q) => q);
  let U = Tensor.identity(1 << n);
  for (const col of circ.columns) {
    const op = columnOperator(col, all);
    if (!op) return null;
    U = Tensor.mul(op, U);
  }
  let S = null, E = null;
  for (let q = 0; q < n; q++) {
    const inp = circ.inputs[q] || 'open', out = circ.outputs[q] || 'open';
    const s = inp === 'open' ? K.I2 : BASIS_KET[inp];
    const e = out === 'open' ? K.I2 : Tensor.dagger(BASIS_KET[out]);
    S = S ? Tensor.kron(S, s) : s;
    E = E ? Tensor.kron(E, e) : e;
  }
  if (n === 0) return Tensor.identity(1);
  return Tensor.mul(E, Tensor.mul(U, S));
}

/**
 * Reference semantics of a circuit with measurements: its channel, in the
 * index convention of the doubled picture (see DiagramToIR), computed
 * directly with density operators — independent of the diagram.
 *
 * Measuring dephases the qubit; a classically controlled gate is then just
 * the controlled gate (its control is diagonal). Each open quantum wire is a
 * pair (conjugate index a, index b), standing for the operator |b⟩⟨a|; each
 * open classical wire is one index c (the diagonal entry). Wires are in qubit
 * order, qubit 0 most significant (big-endian). Returns null if symbolic.
 * @returns {Tensor|null} (out dim) × (in dim)
 */
export function circuitChannel(circ) {
  const n = circ.nQubits, N = 1 << n;
  const all = Array.from({ length: n }, (_, q) => q);
  const bitOf = (x, q) => (x >> (n - 1 - q)) & 1;
  const steps = [];
  for (const col of circ.columns) {
    const a = analyzeColumn(col);
    if (a.targets.length || a.swaps.length) {
      const U = columnOperator(col.map(c => (c && c.gate === MEASURE ? null : c)), all);
      if (!U) return null;
      steps.push({ U, Ud: Tensor.dagger(U) });
    }
    for (const q of a.measures) steps.push({ measure: q });
  }
  const { classicalBefore } = wireKinds(circ);
  const classicalOut = classicalBefore[circ.columns.length];
  const openIn = all.filter(q => (circ.inputs[q] || 'open') === 'open');
  const outKind = q => {
    const o = circ.outputs[q] || 'open';
    if (o !== 'open') return o;
    return classicalOut.has(q) ? 'c' : 'q';
  };
  const inDim = 4 ** openIn.length;
  const outQ = all.filter(q => ['q', 'c'].includes(outKind(q)));
  const outDim = outQ.reduce((d, q) => d * (outKind(q) === 'q' ? 4 : 2), 1);
  const M = Tensor.zeros(outDim, inDim);
  const ket = s => BASIS_KET[s];
  for (let j = 0; j < inDim; j++) {
    // |b⟩⟨a| on the open inputs (pairs (a, b), qubit order), |s⟩⟨s| on fixed ones
    let X = Tensor.fromRows([[C.ONE]]);
    let k = openIn.length;
    for (const q of all) {
      const inp = circ.inputs[q] || 'open';
      let f;
      if (inp === 'open') {
        k--; const pair = (j >> (2 * k)) & 3, a = pair >> 1, b = pair & 1;
        f = Tensor.zeros(2, 2); f.set(b, a, C.ONE);
      } else f = Tensor.mul(ket(inp), Tensor.dagger(ket(inp)));
      X = q === 0 ? f : Tensor.kron(X, f);
    }
    for (const st of steps) {
      if (st.U) X = Tensor.mul(st.U, Tensor.mul(X, st.Ud));
      else {
        const Y = Tensor.zeros(N, N);
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++)
          if (bitOf(r, st.measure) === bitOf(c, st.measure)) Y.set(r, c, X.get(r, c));
        X = Y;
      }
    }
    // Read off the outputs: sum over discarded / post-selected wires
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const v = X.get(r, c);
      if (C.isZero(v)) continue;
      let w = C.ONE, idx = 0, ok = true;
      for (const q of all) {
        const o = outKind(q), br = bitOf(r, q), bc = bitOf(c, q);
        if (o === 'q') idx = idx * 4 + bc * 2 + br;          // pair (conj a = column, b = row)
        else if (o === 'c') { if (br !== bc) { ok = false; break; } idx = idx * 2 + br; }
        else if (o === 'discard') { if (br !== bc) { ok = false; break; } }
        else {                                                // post-select ⟨s|·|s⟩
          const e = ket(o);
          w = C.mul(w, C.mul(C.conj(e.get(br, 0)), e.get(bc, 0)));
        }
      }
      if (!ok || C.isZero(w)) continue;
      M.set(idx, j, C.add(M.get(idx, j), C.mul(w, v)));
    }
  }
  return M;
}

/**
 * What comes out of a circuit, before its outputs: the density operator of the
 * state its steps make from its inputs (measurements dephase their wire), qubit 0
 * the most significant bit. For the readouts at the ends of the wires.
 * @returns {{ rho: Tensor }|{ open: number[] }|null} open: the open inputs (then it is a map, not
 *   a state); null if a gate is symbolic
 */
export function outputDensity(circ) {
  const n = circ.nQubits, N = 1 << n;
  const open = [];
  for (let q = 0; q < n; q++) if ((circ.inputs[q] || 'open') === 'open') open.push(q);
  if (open.length) return { open };
  const all = Array.from({ length: n }, (_, q) => q);
  const bitOf = (x, q) => (x >> (n - 1 - q)) & 1;
  let X = null;
  for (const q of all) { const k = BASIS_KET[circ.inputs[q]], f = Tensor.mul(k, Tensor.dagger(k)); X = X ? Tensor.kron(X, f) : f; }
  if (!X) return { rho: Tensor.identity(1) };
  for (const col of circ.columns) {
    const a = analyzeColumn(col);
    if (a.targets.length || a.swaps.length) {
      const U = columnOperator(col.map(c => (c && c.gate === MEASURE ? null : c)), all);
      if (!U) return null;
      X = Tensor.mul(U, Tensor.mul(X, Tensor.dagger(U)));
    }
    for (const m of a.measures) {
      const Y = Tensor.zeros(N, N);
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (bitOf(r, m) === bitOf(c, m)) Y.set(r, c, X.get(r, c));
      X = Y;
    }
  }
  return { rho: X };
}

/**
 * The probability of each value of some wires, from a density operator on n qubits
 * (qubit 0 the most significant bit): wires[0] is the most significant bit of the value.
 * @returns {number[]} 2^wires.length probabilities
 */
export function wireDistribution(rho, n, wires) {
  const p = Array(1 << wires.length).fill(0);
  for (let i = 0; i < rho.rows; i++) {
    let v = 0;
    for (const q of wires) v = (v << 1) | ((i >> (n - 1 - q)) & 1);
    p[v] += rho.get(i, i)[0];
  }
  return p;
}

/** "25%", "0.5%", "100%": a probability for a readout. */
export const percentText = p => (p < 0.0005 ? '0%' : p > 0.9995 ? '100%' : `${(100 * p).toFixed(p < 0.1 || p > 0.9 ? 1 : 0)}%`);

/** One qubit's own state, from a density operator on n qubits: its Bloch vector and that vector's length (1: pure). */
export function reducedQubit(rho, n, q) {
  const r = [[[0, 0], [0, 0]], [[0, 0], [0, 0]]];
  const m = 1 << (n - 1 - q);
  for (let i = 0; i < rho.rows; i++) for (let j = 0; j < rho.cols; j++) {
    if ((i & ~m) !== (j & ~m)) continue;
    const v = rho.get(i, j), a = (i & m) ? 1 : 0, b = (j & m) ? 1 : 0;
    r[a][b] = [r[a][b][0] + v[0], r[a][b][1] + v[1]];
  }
  const bloch = [2 * r[0][1][0], -2 * r[0][1][1], r[0][0][0] - r[1][1][0]].map(v => (Math.abs(v) < 5e-10 ? 0 : v));
  return { bloch, purity: Math.hypot(...bloch) };
}

/**
 * What the readouts at the ends of a circuit's wires show (the Circuit Editor, and its exports): for each wire
 * not in a register, the chance of 1; for each register (circ.registers), the chance of each value, in the
 * circuit's ⊗ order, with the most likely value(s). Or why there is nothing to read out.
 * A wire whose output is an effect ⟨0|, ⟨1|, ⟨+| or ⟨−| reads out the chance of that outcome instead:
 * `bra` is the effect, `p` the chance shown (p1 when the output is open or discarded). `joint` is the chance
 * that every such wire comes out right together (not the product of theirs when they are entangled).
 * @returns {{ why: string }|{ wires: {q, p1, p, bra, bloch, purity}[], joint: number|null,
 *            registers: {reg, k, p: number[], ties: number[], top: number}[] }}
 */
/** |x⟩⟨x| for an output effect ⟨x| (real entries). */
const BRA_PROJECTOR = { '0': [[1, 0], [0, 0]], '1': [[0, 0], [0, 1]], '+': [[0.5, 0.5], [0.5, 0.5]], '-': [[0.5, -0.5], [-0.5, 0.5]] };

/** The chance Tr(ρ P) that each listed wire q gives its effect x ([q, x] pairs) when all are measured together. */
export function effectChance(rho, n, pairs) {
  let t = 0;
  for (let i = 0; i < rho.rows; i++) for (let j = 0; j < rho.cols; j++) {
    let w = 1;
    for (let q = 0; q < n && w; q++) {
      const m = 1 << (n - 1 - q), a = (i & m) ? 1 : 0, b = (j & m) ? 1 : 0;
      const pr = pairs.find(([pq]) => pq === q);
      w *= pr ? BRA_PROJECTOR[pr[1]][b][a] : (a === b ? 1 : 0);
    }
    if (w) t += w * rho.get(i, j)[0];
  }
  return Math.abs(t) < 5e-12 ? 0 : t;
}

/** A wire readout's outcome, as it is shown: |1⟩ (an open output), or the output's effect ⟨0|, ⟨+|, …; `latex` for LaTeX. */
export function readoutOutcome(w, latex = false) {
  if (!w.bra) return latex ? '|1\\rangle' : '|1⟩';
  const x = w.bra === '-' ? (latex ? '-' : '−') : w.bra;
  return latex ? `\\langle ${x}|` : `⟨${x}|`;
}

export function readoutOf(circ) {
  const out = outputDensity(circ);
  if (!out) return { why: 'A gate has a symbol (α, θ): no numbers to read out' };
  if (out.open) {
    const o = out.open;
    return { why: `Qubit${o.length === 1 ? ` ${o[0]}'s input is` : `s ${o.join(', ')}' inputs are`} open, so the circuit is a map, not a state: choose input states (|0⟩, |+⟩, …) to read out what comes out` };
  }
  const n = circ.nQubits, regs = circ.registers || [];
  const inReg = q => regs.some(r => r.q0 <= q && q <= r.q1);
  const wires = [];
  for (let q = 0; q < n; q++) {
    if (inReg(q)) continue;
    const p1 = wireDistribution(out.rho, n, [q])[1], red = reducedQubit(out.rho, n, q);
    const bra = BRA_PROJECTOR[circ.outputs[q]] ? circ.outputs[q] : null;
    const p = !bra ? p1 : bra === '1' ? p1 : bra === '0' ? 1 - p1 : (1 + (bra === '+' ? 1 : -1) * red.bloch[0]) / 2;
    wires.push({ q, p1, p, bra, ...red });
  }
  const fixed = wires.filter(w => w.bra);
  const joint = fixed.length > 1 ? effectChance(out.rho, n, fixed.map(w => [w.q, w.bra])) : null;
  const registers = regs.map(reg => {
    const ws = []; for (let q = reg.q0; q <= reg.q1; q++) ws.push(q);
    if (circ.tensorOrder === 'little-endian') ws.reverse();       // the top wire is the last digit
    const p = wireDistribution(out.rho, n, ws), top = Math.max(...p);
    return { reg, k: ws.length, p, top, ties: p.map((pv, v) => (Math.abs(pv - top) < 1e-9 ? v : -1)).filter(v => v >= 0) };
  });
  return { wires, joint, registers };
}

/** A register's readout heading: "a = 5 · 62%", "a ∈ {0, 3} · 50% each", "a: 4 values · 25% each". */
export function registerHeading(r) {
  const { reg, ties, top } = r;
  return ties.length === 1 ? `${reg.label} = ${ties[0]} · ${percentText(top)}`
    : ties.length <= 3 ? `${reg.label} ∈ {${ties.join(', ')}} · ${percentText(top)} each`
      : `${reg.label}: ${ties.length} values · ${percentText(top)} each`;
}

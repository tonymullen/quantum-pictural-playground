/**
 * Interpret — the tensor (matrix) of each IR generator: spiders, H, cups,
 * caps, swaps, basis states and effects, numbers, and boxes that carry a
 * matrix, in the orientation they are drawn. ContractIR.js composes them
 * along the graph's wiring.
 */
import C from './Complex.js';
import Tensor from './Tensor.js';
import Phase from './Phase.js';
import { GenKind } from './IR.js';
import { parseScalarLabel } from './ScalarLabel.js';

/**
 * Get the tensor for a single IR generator node.
 * @param {import('./IR.js').IRNode} node
 * @returns {Tensor|null} — null if symbolic (no concrete matrix)
 */
export function generatorTensor(node) {
  // If the node carries an explicit tensor, use it — in the node's orientation
  if (node.tensor) return orientTensor(node.tensor, node.flip);

  const nIn = node.totalIn, nOut = node.totalOut;

  // Spider with a symbolic (non-numeric) phase has no concrete tensor
  if ((node.kind === GenKind.Z_SPIDER || node.kind === GenKind.X_SPIDER || node.kind === GenKind.H_BOX) && node.phaseSymbolic)
    return null;

  switch (node.kind) {
    case GenKind.Z_SPIDER:
      return zSpiderTensor(nIn, nOut, _phase(node));
    case GenKind.X_SPIDER:
      return xSpiderTensor(nIn, nOut, _phase(node));
    case GenKind.HADAMARD:
      return hadamardTensor();
    case GenKind.H_BOX:
      return hBoxTensor(nIn, nOut, node.phase ? _phase(node) : Phase.PI);
    case GenKind.CUP:
      return cupTensor();
    case GenKind.CAP:
      return capTensor();
    case GenKind.SWAP:
      return swapTensor();
    case GenKind.IDENTITY:
      return Tensor.identity(2);
    case GenKind.STATE:
    case GenKind.EFFECT: {
      // A basis label (0, 1, +, −) is that basis vector; anything else is symbolic
      const b = basisTensor(node.label, node);
      return b ? orientTensor(b, node.flip) : null;
    }
    case GenKind.SCALAR: {
      // A number: "2", "0", "1/√2", "e^(iπ/4)" … is that number; "λ" is a symbol
      const z = parseScalarLabel(node.label);
      return z ? orientTensor(new Tensor(1, 1, [z]), node.flip) : null;
    }
    case GenKind.MORPHISM:
      // Symbolic unless a tensor is attached
      return null;
    default:
      return null;
  }
}

/** A spider's phase; the conjugate copy of a doubled spider has the opposite phase. */
function _phase(node) {
  const p = node.phase || Phase.ZERO;
  return node.conj ? p.neg() : p;
}

/**
 * Z-spider: |0...0⟩⟨0...0| + e^{iα}|1...1⟩⟨1...1|
 * As a tensor of shape (2^nOut) × (2^nIn).
 */
function zSpiderTensor(nIn, nOut, phase) {
  const dIn = 1 << nIn, dOut = 1 << nOut;
  const t = Tensor.zeros(dOut, dIn);
  // |0...0⟩⟨0...0| entry: row 0, col 0
  t.set(0, 0, C.ONE);
  // e^{iα}|1...1⟩⟨1...1| entry: row (dOut-1), col (dIn-1).
  // Added (not overwritten) so a spider with no legs gives 1 + e^{iα}.
  t.set(dOut - 1, dIn - 1, C.add(t.get(dOut - 1, dIn - 1), phase.toComplex()));
  return t;
}

/**
 * X-spider: H⊗n · Z-spider · H⊗m (Hadamard-conjugated Z-spider).
 */
function xSpiderTensor(nIn, nOut, phase) {
  const z = zSpiderTensor(nIn, nOut, phase);
  // Build H⊗nIn and H⊗nOut
  const s2 = 1 / Math.sqrt(2);
  const H = Tensor.fromRows([[C.real(s2), C.real(s2)],
                              [C.real(s2), C.real(-s2)]]);
  let hIn = Tensor.identity(1);
  for (let i = 0; i < nIn; i++) hIn = Tensor.kron(hIn, H);
  let hOut = Tensor.identity(1);
  for (let i = 0; i < nOut; i++) hOut = Tensor.kron(hOut, H);
  return Tensor.mul(hOut, Tensor.mul(z, hIn));
}

/**
 * H-box (PQS (10.8)): (1/√2) Σ e^{iα·j₁…jₘk₁…kₙ} |k₁…kₙ⟩⟨j₁…jₘ| — every entry 1/√2 except the all-ones one,
 * e^{iα}/√2. With no legs it is the number e^{iα}/√2 (the empty product is 1).
 */
export function hBoxTensor(nIn, nOut, phase) {
  const dIn = 1 << nIn, dOut = 1 << nOut, s = 1 / Math.sqrt(2);
  const t = Tensor.zeros(dOut, dIn);
  for (let r = 0; r < dOut; r++) for (let c = 0; c < dIn; c++) t.set(r, c, C.real(s));
  t.set(dOut - 1, dIn - 1, C.scale(s, phase.toComplex()));
  return t;
}

function hadamardTensor() {
  const s2 = 1 / Math.sqrt(2);
  return Tensor.fromRows([[C.real(s2), C.real(s2)],
                           [C.real(s2), C.real(-s2)]]);
}

/** Cup: |00⟩ + |11⟩ as a 4×1 column vector (0 inputs, 2 outputs). */
function cupTensor() {
  return Tensor.fromRows([[C.ONE], [C.ZERO], [C.ZERO], [C.ONE]]);
}

/** Cap: ⟨00| + ⟨11| as a 1×4 row vector (2 inputs, 0 outputs). */
function capTensor() {
  return Tensor.fromRows([[C.ONE, C.ZERO, C.ZERO, C.ONE]]);
}

/** SWAP: 4×4 permutation matrix. */
function swapTensor() {
  return Tensor.fromRows([
    [1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1]
  ]);
}

const _s2 = Math.SQRT1_2;
const BASIS = { '0': [1, 0], '1': [0, 1], '+': [_s2, _s2], '-': [_s2, -_s2], '−': [_s2, -_s2] };

/**
 * The basis vector for a state/effect label, in the node's canonical shape
 * (a ket for a state, a bra for an effect; a flipped node is oriented after).
 * Returns null if the label is not a basis label.
 */
export function basisTensor(label, node) {
  // One basis symbol per leg: a two-leg state labelled "01" is |0⟩ ⊗ |1⟩ (left leg first), like the ket |01⟩
  const legs = node.totalOut + node.totalIn;
  const chars = [...(label || '').trim()];
  if (!chars.length || chars.length !== Math.max(1, legs) || !chars.every(ch => BASIS[ch])) return null;
  let col = [1];
  for (const ch of chars) { const v = BASIS[ch], next = []; for (const a of col) for (const b of v) next.push(a * b); col = next; }
  const isStateNow = node.totalIn === 0 && node.totalOut > 0;
  const canonicalIsState = isStateNow !== !!(node.flip && node.flip.v);
  return canonicalIsState
    ? Tensor.fromRows(col.map(x => [C.real(x)]))
    : Tensor.fromRows([col.map(x => C.real(x))]);
}

/**
 * A symbol's matrix in a drawn orientation (PQP's asymmetric boxes):
 *   reflected top↔bottom (v) → adjoint f†;  left↔right (h) → conjugate f̄;
 *   both → transpose fᵀ.
 */
export function orientTensor(M, flip) {
  if (!flip || (!flip.v && !flip.h)) return M;
  if (flip.v && flip.h) return Tensor.dagger(new Tensor(M.rows, M.cols, M.d.map(C.conj)));   // transpose
  if (flip.v) return Tensor.dagger(M);
  return new Tensor(M.rows, M.cols, M.d.map(C.conj));
}


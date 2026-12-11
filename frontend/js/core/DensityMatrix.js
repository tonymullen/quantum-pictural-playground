/**
 * DensityMatrix — states as density matrices and back, for the views that
 * show states (the Numbers Editor, the Amplitude Viewer).
 */
import Tensor from './Tensor.js';
import C from './Complex.js';
import { rank } from './LinAlg.js';

/**
 * A doubled index as the operator |b⟩⟨a| it stands for: each quantum wire is a
 * pair (conjugate a, plain b), each classical wire one bit (a = b). Wires in
 * order, the first most significant. @returns {{ a: number, b: number }}
 */
function unpair(idx, kinds) {
  const n = kinds.length, digits = [];
  let rest = idx, a = 0, b = 0;
  for (let w = n - 1; w >= 0; w--) { const base = kinds[w] === 'q' ? 4 : 2; digits[w] = rest % base; rest = Math.floor(rest / base); }
  for (let w = 0; w < n; w++) {
    const d = digits[w];
    const [x, y] = kinds[w] === 'q' ? [d >> 1, d & 1] : [d, d];
    a = (a << 1) | x; b = (b << 1) | y;
  }
  return { a, b };
}

/** The density operator of a doubled state (pairs (a, b) ↔ |b⟩⟨a|; a classical wire is diagonal). */
export function densityOf(T, kinds) {
  const N = 1 << kinds.length, rho = Tensor.zeros(N, N);
  for (let idx = 0; idx < T.rows; idx++) {
    const v = T.get(idx, 0);
    if (C.isZero(v)) continue;
    const { a: c, b: r } = unpair(idx, kinds);
    rho.set(r, c, C.add(rho.get(r, c), v));
  }
  return rho;
}

/**
 * The Choi matrix of a doubled process T (its superoperator, in the
 * doubled picture's index convention; kinds = { in, out }):
 *
 *   Λ = Σᵢⱼ |i⟩⟨j| ⊗ Φ(|i⟩⟨j|)       rows and columns: input ⊗ output
 *
 * the "col" convention of Wood, Biamonte and Cory (arXiv:1111.6950, (3.22)).
 * It is T reshuffled: Λ(i r, j c) = T(c r, j i). In PQP's picture it is the
 * process with its input bent round a doubled cup, a state. A classical wire
 * counts as a qubit whose operators are diagonal.
 */
export function choiOf(T, kinds) {
  const dIn = 1 << kinds.in.length, dOut = 1 << kinds.out.length, L = Tensor.zeros(dIn * dOut, dIn * dOut);
  for (let row = 0; row < T.rows; row++) {
    const { a: c, b: r } = unpair(row, kinds.out);
    for (let col = 0; col < T.cols; col++) {
      const v = T.get(row, col);
      if (C.isZero(v)) continue;
      const { a: j, b: i } = unpair(col, kinds.in);
      const R = i * dOut + r, K = j * dOut + c;
      L.set(R, K, C.add(L.get(R, K), v));
    }
  }
  return L;
}

/**
 * The state vector of a pure (rank-1) density matrix: ρ = |ψ⟩⟨ψ| gives
 * ψ_i = ρ(i, j) / √ρ(j, j) for the j with the largest ρ(j, j) — which makes
 * ψ_j real and positive (the global phase is not in ρ).
 */
export function pureVector(rho) {
  let j = 0;
  for (let i = 1; i < rho.rows; i++) if (rho.get(i, i)[0] > rho.get(j, j)[0]) j = i;
  const s = Math.sqrt(rho.get(j, j)[0]);
  if (!(s > 1e-12)) return null;
  const psi = Tensor.zeros(rho.rows, 1);
  for (let i = 0; i < rho.rows; i++) { const z = rho.get(i, j); psi.set(i, 0, [z[0] / s, z[1] / s]); }
  return psi;
}

/**
 * A doubled state as what the state views need: its density matrix, and its
 * state vector when ρ is pure (rank 1).
 * @returns {{ rho: Tensor, psi: Tensor|null, rank: number, purity: number, trace: number }}
 */
export function stateFromDoubled(T, kinds) {
  const rho = densityOf(T, kinds);
  const tr = Tensor.trace(rho)[0];
  const r = rank(rho);
  const purity = tr > 1e-12 ? Tensor.trace(Tensor.mul(rho, rho))[0] / (tr * tr) : 0;
  return { rho, psi: r === 1 ? pureVector(rho) : null, rank: r, purity, trace: tr };
}

/** |0…0⟩ … |1…1⟩ for n wires ('·' for none). */
export const basisLabels = n => (n === 0 ? ['·'] : Array.from({ length: 1 << n }, (_, i) => `|${i.toString(2).padStart(n, '0')}⟩`));

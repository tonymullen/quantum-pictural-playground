/**
 * DensityMatrix — states as density matrices and back, for the views that
 * show states (the Numbers Editor, the Amplitude Viewer).
 */
import Tensor from './Tensor.js';
import C from './Complex.js';
import { rank } from './LinAlg.js';

/** The density operator of a doubled state (pairs (a, b) ↔ |b⟩⟨a|; a classical wire is diagonal). */
export function densityOf(T, kinds) {
  const n = kinds.length, N = 1 << n, rho = Tensor.zeros(N, N);
  for (let idx = 0; idx < T.rows; idx++) {
    const v = T.get(idx, 0);
    if (C.isZero(v)) continue;
    let rest = idx, r = 0, c = 0;
    const digits = [];
    for (let w = n - 1; w >= 0; w--) { const base = kinds[w] === 'q' ? 4 : 2; digits[w] = rest % base; rest = Math.floor(rest / base); }
    for (let w = 0; w < n; w++) {
      const d = digits[w];
      const [a, b] = kinds[w] === 'q' ? [d >> 1, d & 1] : [d, d];
      r = (r << 1) | b; c = (c << 1) | a;
    }
    rho.set(r, c, C.add(rho.get(r, c), v));
  }
  return rho;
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

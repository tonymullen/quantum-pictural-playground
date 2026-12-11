/**
 * MatrixFunctions — complex square matrices: inverse, determinant, integer powers, the matrix exponential, and
 * the eigenvalues of any square matrix (LinAlg has the Hermitian case). Used by DiracEval (A^{-1}, \det A,
 * e^{-iθX/2}) and by the Scratchpad's calculator.
 *
 *   inverse(M)      → Tensor, or throws Error('singular') when M has no inverse
 *   det(M)          → [re, im]
 *   power(M, n)     → Tensor (n may be negative)
 *   expm(M)         → Tensor e^M (scaling and squaring with a Taylor series)
 *   eigenvalues(M)  → [[re, im], …], n of them with multiplicity, largest real part first
 */
import C from './Complex.js';
import Tensor from './Tensor.js';

const square = M => { if (M.rows !== M.cols) throw new Error(`a ${M.rows}×${M.cols} matrix is not square`); return M.rows; };
const rowsOf = M => Array.from({ length: M.rows }, (_, i) => Array.from({ length: M.cols }, (_, j) => M.get(i, j)));

/** Gaussian elimination with partial pivoting on [M | I]. */
export function inverse(M) {
  const n = square(M), A = rowsOf(M), B = rowsOf(Tensor.identity(n));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (C.abs(A[r][c]) > C.abs(A[p][c])) p = r;
    if (C.abs(A[p][c]) < 1e-12) throw new Error('singular');
    [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
    const inv = C.div(C.ONE, A[c][c]);
    for (let j = 0; j < n; j++) { A[c][j] = C.mul(A[c][j], inv); B[c][j] = C.mul(B[c][j], inv); }
    for (let r = 0; r < n; r++) {
      if (r === c || C.isZero(A[r][c])) continue;
      const f = A[r][c];
      for (let j = 0; j < n; j++) { A[r][j] = C.sub(A[r][j], C.mul(f, A[c][j])); B[r][j] = C.sub(B[r][j], C.mul(f, B[c][j])); }
    }
  }
  return Tensor.fromRows(B);
}

/** LU elimination with partial pivoting: the product of the pivots, with the sign of the row swaps. */
export function det(M) {
  const n = square(M), A = rowsOf(M);
  let d = C.ONE;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (C.abs(A[r][c]) > C.abs(A[p][c])) p = r;
    if (C.abs(A[p][c]) < 1e-14) return C.ZERO;
    if (p !== c) { [A[c], A[p]] = [A[p], A[c]]; d = C.neg(d); }
    d = C.mul(d, A[c][c]);
    for (let r = c + 1; r < n; r++) {
      const f = C.div(A[r][c], A[c][c]);
      for (let j = c; j < n; j++) A[r][j] = C.sub(A[r][j], C.mul(f, A[c][j]));
    }
  }
  return d;
}

export function power(M, k) {
  const n = square(M);
  let base = k < 0 ? inverse(M) : M, e = Math.abs(k), out = Tensor.identity(n);
  while (e > 0) { if (e & 1) out = Tensor.mul(out, base); base = Tensor.mul(base, base); e >>= 1; }
  return out;
}

const norm1 = M => { let m = 0; for (let j = 0; j < M.cols; j++) { let s = 0; for (let i = 0; i < M.rows; i++) s += C.abs(M.get(i, j)); m = Math.max(m, s); } return m; };

export function expm(M) {
  const n = square(M);
  const s = Math.max(0, Math.ceil(Math.log2(norm1(M) || 1)) + 1);
  const A = Tensor.scale([2 ** -s, 0], M);
  let term = Tensor.identity(n), sum = Tensor.identity(n);
  for (let k = 1; k <= 24; k++) {
    term = Tensor.scale([1 / k, 0], Tensor.mul(term, A));
    sum = Tensor.add(sum, term);
  }
  for (let i = 0; i < s; i++) sum = Tensor.mul(sum, sum);
  return sum;
}

/**
 * Eigenvalues of a square complex matrix: the characteristic polynomial by Faddeev–LeVerrier, its roots by
 * Durand–Kerner, each polished by Newton's method. Fine for the small matrices of quantum circuits (n ≤ 16).
 */
export function eigenvalues(M) {
  const n = square(M);
  if (n === 1) return [M.get(0, 0)];
  // c[k]: coefficients of det(λI − M) = λⁿ + c₁λⁿ⁻¹ + … + cₙ
  const c = [C.ONE];
  let Mk = Tensor.zeros(n, n);
  const I = Tensor.identity(n);
  for (let k = 1; k <= n; k++) {
    Mk = Tensor.mul(M, Tensor.add(Mk, Tensor.scale(c[k - 1], I)));
    c[k] = C.scale(-1 / k, Tensor.trace(Mk));
  }
  const p = z => c.reduce((acc, ck) => C.add(C.mul(acc, z), ck), C.ZERO);
  const dp = z => { let acc = C.ZERO; for (let k = 0; k < n; k++) acc = C.add(C.mul(acc, z), C.scale(n - k, c[k])); return acc; };
  const R = 1 + Math.max(...c.slice(1).map(C.abs));
  let roots = Array.from({ length: n }, (_, k) => C.scale(R, C.phase(2 * Math.PI * k / n + 0.4)));
  for (let it = 0; it < 500; it++) {
    let moved = 0;
    roots = roots.map((z, i) => {
      let den = C.ONE;
      roots.forEach((w, j) => { if (j !== i) den = C.mul(den, C.sub(z, w)); });
      if (C.abs(den) < 1e-300) den = [1e-12, 0];
      const step = C.div(p(z), den);
      moved = Math.max(moved, C.abs(step));
      return C.sub(z, step);
    });
    if (moved < 1e-14) break;
  }
  roots = roots.map(z => { for (let k = 0; k < 3; k++) { const d = dp(z); if (C.abs(d) < 1e-12) break; z = C.sub(z, C.div(p(z), d)); } return z; });
  const clean = z => [Math.abs(z[0]) < 1e-10 ? 0 : z[0], Math.abs(z[1]) < 1e-10 ? 0 : z[1]];
  return roots.map(clean).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
}

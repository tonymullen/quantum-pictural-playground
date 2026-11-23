/**
 * LinAlg — the matrix facts the Numbers Editor reports, for small matrices
 * (a few qubits): rank, Hermitian eigenvalues, singular values, and whether a
 * matrix is self-adjoint, positive, a projector, an isometry, unitary; and a
 * two-part state's Schmidt coefficients.
 *
 * Eigenvalues of a complex Hermitian n×n matrix A + iB come from the real
 * symmetric 2n×2n matrix [[A, −B], [B, A]], whose spectrum is A + iB's with
 * every value twice; that one is diagonalised by Jacobi rotations (exact
 * enough, and short). Singular values are the square roots of the
 * eigenvalues of M†M.
 */
import Tensor from './Tensor.js';
import C from './Complex.js';

const TOL = 1e-9;

/** M† = M, entry by entry (within tol). */
export function isHermitian(M, tol = TOL) {
  if (M.rows !== M.cols) return false;
  for (let i = 0; i < M.rows; i++)
    for (let j = i; j < M.cols; j++) {
      const a = M.get(i, j), b = C.conj(M.get(j, i));
      if (Math.abs(a[0] - b[0]) > tol || Math.abs(a[1] - b[1]) > tol) return false;
    }
  return true;
}

/** Real symmetric eigenvalues by cyclic Jacobi (in place on a copy). */
function jacobiEigenvalues(S) {
  const n = S.length, a = S.map(r => r.slice());
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {             // rotate columns p, q
        const akp = a[k][p], akq = a[k][q];
        a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {             // and rows p, q
        const apk = a[p][k], aqk = a[q][k];
        a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk;
      }
    }
  }
  return a.map((r, i) => r[i]);
}

/**
 * The eigenvalues of a Hermitian matrix, largest first (real numbers).
 * @returns {number[]|null} null if M is not Hermitian
 */
export function hermitianEigenvalues(M, tol = TOL) {
  if (!isHermitian(M, Math.max(tol, 1e-8))) return null;
  const n = M.rows, S = Array.from({ length: 2 * n }, () => new Array(2 * n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const [re, im] = M.get(i, j);
    S[i][j] = re; S[i + n][j + n] = re; S[i][j + n] = -im; S[i + n][j] = im;
  }
  const all = jacobiEigenvalues(S).sort((x, y) => y - x);
  const out = [];
  for (let k = 0; k < all.length; k += 2) out.push(Math.abs(all[k]) < tol ? 0 : all[k]);   // each value appears twice
  return out;
}

/** Singular values of any matrix, largest first. */
export function singularValues(M) {
  const G = Tensor.mul(Tensor.dagger(M), M);
  return hermitianEigenvalues(G).map(l => Math.sqrt(Math.max(0, l)));
}

/** The rank: how many singular values are not (numerically) zero. */
export function rank(M, tol = 1e-7) {
  const sv = singularValues(M);
  const top = sv[0] || 0;
  return sv.filter(s => s > tol * Math.max(1, top)).length;
}

/** M² = M (within tol). */
function idempotent(M, tol = 1e-8) { return M.rows === M.cols && Tensor.equal(Tensor.mul(M, M), M, tol); }

/**
 * What kind of matrix it is (PQP §4.3, §5.1): each a boolean.
 *   selfAdjoint  M† = M
 *   positive     M = g†g for some g, i.e. self-adjoint with no negative eigenvalue
 *   projector    positive and P∘P = P (equivalently self-adjoint and idempotent)
 *   isometry     M†M = 1
 *   unitary      M†M = 1 and MM† = 1
 */
export function matrixKinds(M) {
  const square = M.rows === M.cols;
  const selfAdjoint = square && isHermitian(M, 1e-8);
  const eig = selfAdjoint ? hermitianEigenvalues(M) : null;
  const positive = !!eig && eig.every(l => l > -1e-8);
  const projector = selfAdjoint && idempotent(M);
  const isometry = M.rows >= M.cols && Tensor.equal(Tensor.mul(Tensor.dagger(M), M), Tensor.identity(M.cols), 1e-8);
  const unitary = square && isometry && Tensor.equal(Tensor.mul(M, Tensor.dagger(M)), Tensor.identity(M.rows), 1e-8);
  return { selfAdjoint, positive, projector, isometry, unitary, eigenvalues: eig };
}

/**
 * Schmidt coefficients of a state on two systems split after the first
 * `nA` qubits (of n): the singular values of its amplitudes arranged as a
 * 2^nA × 2^(n−nA) matrix. Their count (the Schmidt rank) is 1 exactly when
 * the state is a product of a state of the first part and one of the rest.
 * @param {Tensor} psi  a 2^n × 1 state
 */
export function schmidtCoefficients(psi, nA) {
  const n = Math.round(Math.log2(psi.rows)), dA = 1 << nA, dB = 1 << (n - nA);
  const M = Tensor.zeros(dA, dB);
  for (let i = 0; i < dA; i++) for (let j = 0; j < dB; j++) M.set(i, j, psi.get(i * dB + j, 0));
  return singularValues(M).filter(s => s > 1e-8);
}

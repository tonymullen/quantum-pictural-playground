/**
 * ExactSynthesis — one-qubit Clifford+T unitaries, exactly, the way Picturing
 * Quantum Software §11.1.1 does it (Algorithm 5).
 *
 * Every gate built from H and T has entries in the ring 𝔻[ω] of sums
 * a + bω + cω² + dω³ with dyadic rationals a, b, c, d, where ω = e^{iπ/4}
 * (Def. 11.1.1). Write a column as (x|0⟩ + y|1⟩)/δᵏ with x, y in ℤ[ω] and
 * δ = 1 + ω; the smallest such k is its least denominator exponent (lde).
 * An lde of 0 means a basis vector up to a power of ω (Lemma 11.1.2), and
 * some H·Tˡ (l = 0, …, 7) always lowers the lde (Lemma 11.1.3). Doing that
 * until the first column is ωʲ|i⟩, then an X if i = 1 and a T power to even
 * up the phases, gives gates with G_s ⋯ G_1 U = ωʲ I; their adjoints, in the
 * other order, make U up to a global phase.
 *
 *   matrixOf(circ)  the circuit's matrix over 𝔻[ω] (one qubit; H, X, Y, Z,
 *                   S, S†, T, T†, and Z(θ), X(θ) with θ a multiple of π/4),
 *                   or { why }
 *   synthesise(U)   { steps: [{ l, lde }], start, gates, tCount, phase }:
 *                   gates in time order ({ gate } cells for a circuit column)
 *   lde(v)          the least denominator exponent of a vector over 𝔻[ω]
 *   zText(z)        an element of ℤ[ω] written out, e.g. "2 + 3ω + 2ω²"
 *
 * Numbers are exact: ℤ[ω] elements are four BigInts, 𝔻[ω] elements are a
 * ℤ[ω] element over a power of 2.
 */
import Phase from './Phase.js';

// ---- ℤ[ω]: [a, b, c, d] = a + bω + cω² + dω³, with ω⁴ = −1 ----
const Z = (a = 0, b = 0, c = 0, d = 0) => [BigInt(a), BigInt(b), BigInt(c), BigInt(d)];
const zAdd = (p, q) => p.map((v, i) => v + q[i]);
const zSub = (p, q) => p.map((v, i) => v - q[i]);
const zMul = (p, q) => {
  const r = [0n, 0n, 0n, 0n];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const k = i + j, v = p[i] * q[j];
    if (k < 4) r[k] += v; else r[k - 4] -= v;
  }
  return r;
};
/** z·ωᵏ */
const zOmega = (z, k) => { let r = z; for (let t = 0; t < ((k % 8) + 8) % 8; t++) r = [-r[3], r[0], r[1], r[2]]; return r; };
const zIsZero = z => z.every(v => v === 0n);
const zEven = z => z.every(v => v % 2n === 0n);
const zHalf = z => z.map(v => v / 2n);
const DELTA = Z(1, 1, 0, 0);                         // δ = 1 + ω

// ---- 𝔻[ω]: { z, m } = z / 2^m, kept with m as small as it can be ----
const D = (z, m = 0) => { while (m > 0 && zEven(z)) { z = zHalf(z); m--; } return { z, m }; };
const dAdd = (p, q) => {
  const m = Math.max(p.m, q.m), up = (x, k) => x.map(v => v << BigInt(k));
  return D(zAdd(up(p.z, m - p.m), up(q.z, m - q.m)), m);
};
const dMul = (p, q) => D(zMul(p.z, q.z), p.m + q.m);
const dOmega = (p, k) => ({ z: zOmega(p.z, k), m: p.m });
const ZERO = D(Z()), ONE = D(Z(1));
const INV_SQRT2 = D(Z(0, 1, 0, -1), 1);              // 1/√2 = (ω − ω³)/2

const mat = (a, b, c, d) => [[a, b], [c, d]];
const mMul = (A, B) => [0, 1].map(i => [0, 1].map(j => dAdd(dMul(A[i][0], B[0][j]), dMul(A[i][1], B[1][j]))));
const omegaDiag = k => mat(ONE, ZERO, ZERO, dOmega(ONE, k));
const H = mat(INV_SQRT2, INV_SQRT2, INV_SQRT2, dOmega(INV_SQRT2, 4));
const X = mat(ZERO, ONE, ONE, ZERO);
const DIAG = { Z: 4, S: 2, Sdg: 6, T: 1, Tdg: 7 };

/** A phase that is a multiple of π/4, as k with phase = kπ/4 (mod 2π); null if it is not one. */
function eighths(ph) {
  if (!ph) return null;
  const k = (4 * ph.num) / ph.den;
  return Number.isInteger(k) ? ((k % 8) + 8) % 8 : null;
}

/** The 2×2 matrix of one gate cell over 𝔻[ω], or null. */
function gateMatrix(cell) {
  if (cell.gate in DIAG) return omegaDiag(DIAG[cell.gate]);
  if (cell.gate === 'H') return H;
  if (cell.gate === 'X') return X;
  if (cell.gate === 'Y') return mat(ZERO, dOmega(ONE, 6), dOmega(ONE, 2), ZERO);   // [[0, −i], [i, 0]], i = ω²
  if (cell.gate === 'P' || cell.gate === 'XP') {
    const k = eighths(Phase.parse(cell.param ?? ''));
    if (k === null) return null;
    return cell.gate === 'P' ? omegaDiag(k) : mMul(H, mMul(omegaDiag(k), H));
  }
  return null;
}

/**
 * The matrix of a one-qubit circuit over 𝔻[ω] (PQS §11.1), or why it has none.
 * @returns {{ U: object[][] } | { why: string }}
 */
export function matrixOf(circ) {
  if (circ.nQubits !== 1) return { why: 'exact synthesis here is for one qubit' };
  let U = mat(ONE, ZERO, ZERO, ONE);
  for (const col of circ.columns) {
    const cell = (col || [])[0];
    if (!cell || cell.gate === 'id') continue;          // the identity changes nothing
    const G = gateMatrix(cell);
    if (!G) return { why: cell.gate === 'P' || cell.gate === 'XP' ? `the phase ${cell.param} is not a multiple of π/4` : `a ${cell.gate} gate is not Clifford+T` };
    U = mMul(G, U);
  }
  return { U };
}

/** The least denominator exponent of an element: the smallest k with δᵏ q in ℤ[ω]. */
function ldeOf(q) {
  if (zIsZero(q.z)) return 0;
  const mod = 1n << BigInt(q.m);
  let z = q.z;
  for (let k = 0; ; k++) {
    if (z.every(v => v % mod === 0n)) return k;
    z = zMul(z, DELTA);
  }
}
/** The least denominator exponent of a vector (or matrix, flattened) over 𝔻[ω] (PQS §11.1.1). */
export function lde(v) { return Math.max(0, ...v.flat().map(ldeOf)); }

/** δᵏ q, in ℤ[ω] (k at least q's lde). */
function scaled(q, k) {
  let z = q.z;
  for (let t = 0; t < k; t++) z = zMul(z, DELTA);
  const mod = 1n << BigInt(q.m);
  return z.map(v => v / mod);
}

/** The matrix written as (1/δᵏ)·M with M over ℤ[ω]: { k, M }. */
export function overDelta(U) {
  const k = lde(U);
  return { k, M: U.map(row => row.map(q => scaled(q, k))) };
}

/** Which power of ω a unit-modulus ℤ[ω] element is (±1, ±ω, …), or −1. */
function omegaPower(q) {
  if (q.m) return -1;
  for (let j = 0; j < 8; j++) if (zIsZero(zSub(q.z, zOmega(Z(1), j)))) return j;
  return -1;
}

/** Tᵐ as gates (m mod 8): S, Z, T and their adjoints. */
const T_POWER = [[], ['T'], ['S'], ['S', 'T'], ['Z'], ['Z', 'T'], ['Sdg'], ['Tdg']];
const tPower = m => T_POWER[((m % 8) + 8) % 8].map(gate => ({ gate }));

const applyTo = (G, v) => [dAdd(dMul(G[0][0], v[0]), dMul(G[0][1], v[1])), dAdd(dMul(G[1][0], v[0]), dMul(G[1][1], v[1]))];

/**
 * Algorithm 5 (PQS §11.1.1): gates G_1, …, G_s with G_s ⋯ G_1 U = ωʲ I, and the circuit their adjoints
 * make, in time order — U up to the global phase ωʲ.
 * @returns {{ start: number, steps: { l: number, lde: number }[], flip: boolean, fix: number, gates: {gate: string}[], tCount: number, phase: number } | { why: string }}
 */
export function synthesise(U) {
  let c0 = [U[0][0], U[1][0]], c1 = [U[0][1], U[1][1]];
  const start = lde(c0), steps = [];
  let k = start;
  while (k > 0) {
    let done = false;
    for (let l = 0; l < 8 && !done; l++) {
      const G = mMul(H, omegaDiag(l)), v = applyTo(G, c0), kv = lde(v);
      if (kv < k) { c0 = v; c1 = applyTo(G, c1); k = kv; steps.push({ l, lde: kv }); done = true; }
    }
    if (!done) return { why: 'no H·Tˡ lowers the lde: the matrix is not unitary' };
  }
  // c0 is now ωʲ|i⟩ (Lemma 11.1.2): an X sends it to ωʲ|0⟩
  const flip = zIsZero(c0[0].z);
  if (flip) { c0 = applyTo(X, c0); c1 = applyTo(X, c1); }
  const j = omegaPower(c0[0]), j2 = omegaPower(c1[1]);
  if (j < 0 || j2 < 0 || !zIsZero(c0[1].z) || !zIsZero(c1[0].z)) return { why: 'the matrix is not unitary' };
  const fix = ((j - j2) % 8 + 8) % 8;                 // T^{j − j'} evens up the phases: then G_s ⋯ G_1 U = ωʲ I
  // U = ωʲ G_1† ⋯ G_s†: in time order G_s† comes first
  const gates = [...tPower(-fix)];
  if (flip) gates.push({ gate: 'X' });
  for (let s = steps.length - 1; s >= 0; s--) gates.push({ gate: 'H' }, ...tPower(-steps[s].l));   // (H Tˡ)† = T⁻ˡ H
  const tCount = gates.filter(g => g.gate === 'T' || g.gate === 'Tdg').length;
  return { start, steps, flip, fix, gates, tCount, phase: j };
}

/** An element of ℤ[ω] written out: "2 + 3ω − ω³". */
export function zText(z) {
  const parts = [];
  ['', 'ω', 'ω²', 'ω³'].forEach((p, i) => {
    const v = z[i];
    if (v === 0n) return;
    const abs = v < 0n ? -v : v, coef = p && abs === 1n ? '' : String(abs);
    parts.push({ neg: v < 0n, s: coef + p });
  });
  if (!parts.length) return '0';
  return parts.map((t, i) => (i ? (t.neg ? ' − ' : ' + ') : (t.neg ? '−' : '')) + t.s).join('');
}

/** The complex value of an element of 𝔻[ω] (for checks). */
export function toComplex(q) {
  const r = Math.SQRT1_2, w = [[1, 0], [r, r], [0, 1], [-r, r]], s = 2 ** -q.m;
  let re = 0, im = 0;
  q.z.forEach((v, i) => { re += Number(v) * w[i][0]; im += Number(v) * w[i][1]; });
  return [re * s, im * s];
}

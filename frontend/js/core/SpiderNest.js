/**
 * SpiderNest — π/4 phase gadgets as Picturing Quantum Software §11.2–11.3
 * reads them.
 *
 * A CNOT+phase circuit with phases that are multiples of π/4 has a phase
 * polynomial φ(x) = (π/4) Σ_y c_y (y·x), c_y mod 8 (BooleanCircuit.analyse).
 * As gadgets, it is c_y copies of a π/4 gadget on each parity y. The odd c_y
 * are the non-Clifford part: one T each.
 *
 *   gadgetsOf(terms)   { counts: Map mask → c (1…7), odd: masks with c odd }, or null
 *                      when some phase is not a multiple of π/4
 *   threeEven(masks, n)          each column, pair and triple of columns has even
 *                                weight (Def. 11.2.2): the gadgets are a Clifford
 *                                (Cor. 11.2.4, Thm 11.2.10)
 *   stronglyThreeEven(counts, n) the same, with each gadget counted c_y times,
 *                                mod 8, 4 and 2 (Def. 11.2.2): the identity
 *                                (Prop. 11.2.3)
 *   indicatorANF(masks, n)  the indicator polynomial f (f(y) = 1 iff y is a gadget)
 *                           as monomials (masks of the variables Y_j), and its degree:
 *                           at most n − 4 exactly when 3-even (Lemma 11.2.9)
 *   decode(masks, n)        the closest degree-(n−4) polynomial g, by trying them all
 *                           (Reed–Muller decoding, §11.3.1; n ≤ 6): the gadgets of
 *                           f ⊕ g are a T-count-optimal set equal to these up to a Clifford
 *   reduce(phase, A, b, n)  a circuit with the decoded gadgets, the diagonal Clifford
 *                           that makes up the difference, and the parity map:
 *                           { columns, tCount }, equal to the original up to a global phase
 *
 * Masks are bit sets over the qubits (bit q = qubit q).
 */
import { synthesise as synthesiseParity } from './BooleanCircuit.js';

const popcount = m => { let k = 0; while (m) { k += m & 1; m >>>= 1; } return k; };
const parity = m => popcount(m) & 1;

/** The phase polynomial's terms as gadget counts c_y (mod 8, in units of π/4), or null. */
export function gadgetsOf(terms) {
  const counts = new Map();
  for (const { mask, phase } of terms) {
    const k = (4 * phase.num) / phase.den;
    if (!Number.isInteger(k)) return null;
    const c = ((k % 8) + 8) % 8;
    if (c) counts.set(mask, c);
  }
  const odd = [...counts].filter(([, c]) => c % 2).map(([m]) => m).sort((u, v) => popcount(u) - popcount(v) || u - v);
  return { counts, odd };
}

/** Weights of columns, pairs and triples, each gadget counted `count(mask)` times. */
function weights(entries, n, mods) {
  for (let i = 0; i < n; i++) {
    let w = 0; for (const [m, c] of entries) if ((m >> i) & 1) w += c;
    if (w % mods[0]) return { ok: false, where: [i] };
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    let w = 0; for (const [m, c] of entries) if ((m >> i) & 1 && (m >> j) & 1) w += c;
    if (w % mods[1]) return { ok: false, where: [i, j] };
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let w = 0; for (const [m, c] of entries) if ((m >> i) & 1 && (m >> j) & 1 && (m >> k) & 1) w += c;
    if (w % mods[2]) return { ok: false, where: [i, j, k] };
  }
  return { ok: true };
}

/** Is the gadget matrix (one row per mask) 3-even (PQS Def. 11.2.2)? { ok, where } — where: the columns that fail. */
export const threeEven = (masks, n) => weights(masks.map(m => [m, 1]), n, [2, 2, 2]);
/** Is it strongly 3-even, each gadget counted c times (PQS Def. 11.2.2)? */
export const stronglyThreeEven = (counts, n) => weights([...counts], n, [8, 4, 2]);

/**
 * The indicator polynomial of a set of masks, as its monomials (algebraic normal form) and its degree. The value at
 * y = 0 is a gadget on no qubit, a global phase, so it may be either: the one with the lower degree is taken (PQS
 * §11.2.3 — so all 15 gadgets on four qubits have the constant polynomial 1).
 */
export function indicatorANF(masks, n) {
  const N = 1 << n;
  const anf = f0 => {
    const f = new Uint8Array(N);
    for (const m of masks) if (m) f[m] ^= 1;
    f[0] = f0;
    for (let i = 0; i < n; i++) for (let x = 0; x < N; x++) if ((x >> i) & 1) f[x] ^= f[x ^ (1 << i)];   // Möbius transform over 𝔽₂
    const monomials = [];
    for (let x = 0; x < N; x++) if (f[x]) monomials.push(x);
    monomials.sort((u, v) => popcount(u) - popcount(v) || u - v);
    return { monomials, degree: monomials.length ? Math.max(...monomials.map(popcount)) : -1 };
  };
  const a = anf(0), b = anf(1);
  return b.degree < a.degree ? b : a;
}

export const MAX_DECODE = 6;      // 2^22 code words at n = 6

/**
 * Reed–Muller decoding (PQS §11.3.1): the g of degree ≤ n − 4 that makes |f ⊕ g| smallest, where |·| counts
 * the non-zero y with f(y) ⊕ g(y) = 1. Every code word is tried (n ≤ 6).
 * @returns {{ masks: number[], weight: number } | null} the gadgets of f ⊕ g; null if n is too big
 */
export function decode(masks, n) {
  if (n > MAX_DECODE) return null;
  const N = 1 << n;
  // truth tables as two 32-bit words (N ≤ 64)
  const word = set => { const w = [0, 0]; for (let y = 1; y < N; y++) if (set(y)) w[y >> 5] |= 1 << (y & 31); return w; };
  const fset = new Set(masks), f = word(y => fset.has(y));
  const basis = [];
  for (let mono = 0; mono < N; mono++) if (popcount(mono) <= n - 4) basis.push(word(y => (y & mono) === mono));
  const pc = x => popcount(x >>> 0);
  let best = [...f], bestW = pc(f[0]) + pc(f[1]), cur = [...f];
  // Gray code over the code words: one basis vector toggles at each step
  for (let i = 1; i < (1 << basis.length); i++) {
    const b = basis[31 - Math.clz32(i & -i)];
    cur[0] ^= b[0]; cur[1] ^= b[1];
    const w = pc(cur[0]) + pc(cur[1]);
    if (w < bestW) { bestW = w; best = [...cur]; }
  }
  const out = [];
  for (let y = 1; y < N; y++) if ((best[y >> 5] >>> (y & 31)) & 1) out.push(y);
  return { masks: out.sort((u, v) => popcount(u) - popcount(v) || u - v), weight: bestW };
}

/**
 * A circuit for U|x⟩ = e^{iφ(x)}|Ax ⊕ b⟩ (φ given by gadget counts) built from the gadgets `masks` (+π/4 each),
 * the diagonal Clifford that makes up the difference (S gates and CZs, read off with the Möbius transform as in
 * PQS Exercise 11.5), and the parity map A, b (Gaussian elimination). Equal to the original up to a global phase.
 * @returns {{ columns: object[][], tCount: number } | { why: string }}
 */
export function reduce(counts, masks, A, b, n) {
  const N = 1 << n, d = new Int32Array(N);
  for (let x = 0; x < N; x++) {
    let v = 0;
    for (const [m, c] of counts) v += c * parity(m & x);
    for (const m of masks) v -= parity(m & x);
    d[x] = ((v % 8) + 8) % 8;
  }
  // d(x) = Σ_S β_S Π_{i∈S} xᵢ (mod 8): the Möbius transform over the integers
  for (let i = 0; i < n; i++) for (let x = 0; x < N; x++) if ((x >> i) & 1) d[x] = (((d[x] - d[x ^ (1 << i)]) % 8) + 8) % 8;
  const lin = [], cz = [];
  for (let S = 1; S < N; S++) {
    const k = popcount(S), v = d[S];
    if (!v) continue;
    if (k === 1 && v % 2 === 0) lin.push([31 - Math.clz32(S), v]);
    else if (k === 2 && v === 4) cz.push([31 - Math.clz32(S & -S), 31 - Math.clz32(S)]);
    else return { why: 'the difference is not a Clifford (this should not happen)' };
  }
  const columns = [], empty = () => Array(n).fill(null);
  for (const m of masks) {
    const qs = []; for (let q = 0; q < n; q++) if ((m >> q) & 1) qs.push(q);
    const t = qs[qs.length - 1], ladder = qs.slice(0, -1).map(c => { const col = empty(); col[c] = { gate: 'ctrl' }; col[t] = { gate: 'X' }; return col; });
    const tc = empty(); tc[t] = { gate: 'T' };
    columns.push(...ladder, tc, ...ladder.slice().reverse().map(col => col.map(x => x && { ...x })));
  }
  const S_POW = { 2: 'S', 4: 'Z', 6: 'Sdg' };
  if (lin.length) { const col = empty(); for (const [q, v] of lin) col[q] = { gate: S_POW[v] }; columns.push(col); }
  for (const [p, q] of cz) { const col = empty(); col[p] = { gate: 'ctrl' }; col[q] = { gate: 'Z' }; columns.push(col); }
  const lm = synthesiseParity(A, b);
  if (lm.why) return { why: lm.why };
  columns.push(...lm.columns);
  return { columns, tCount: masks.length };
}

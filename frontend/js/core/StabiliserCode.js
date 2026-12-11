/**
 * StabiliserCode — stabiliser codes as Picturing Quantum Software ch. 12 reads them
 * (online edition; ch. 11 of the PDF).
 *
 * A Pauli string on n ≤ 30 qubits is { x, z, e }: i^e · Π X_q^{x_q} Z_q^{z_q}, x and z bit masks
 * (bit q = qubit q), so Y = i X Z is x = z = 1 with e = 1 — the convention of Stabiliser.js.
 *
 *   parsePauliText(text, n)  "XZZXI", "−XXXX", "X ⊗ I ⊗ X", or PQS's compact "X1X5X6X7" (qubits from 1)
 *   parseCode(text)          one generator a line (a label "S1 :=" may lead; # starts a comment)
 *                            → { n, gens, errors }
 *   parseLogicals(text, n)   lines "X̄1 = XXII", "Z2 = ZZII" → { X: [], Z: [], errors }
 *   analyse(gens, n)         commuting, independent, self-adjoint; k = n − m; CSS (each generator
 *                            all-X or all-Z, PQS §12.2); self-dual (Def. 12.3.7)
 *   distance(code)           the least weight of a Pauli not in S commuting with S (Def. 12.1.3):
 *                            { d, witness } or { atLeast } when the search is too long; a CSS code is
 *                            searched as two classical codes (Thm 12.2.3's split, X part and Z part)
 *   findLogicals(code)       k pairs X̄ᵢ, Z̄ᵢ (§12.1.5): X̄ᵢ Z̄ᵢ = −Z̄ᵢ X̄ᵢ, all else commuting
 *                            (Exercise 12.5); for a CSS code all-X and all-Z ones; each made as
 *                            light as multiplying by stabilisers can
 *   checkLogicals(code, L)   what is wrong with a set of logical operators, or []
 *   syndrome(code, E)        sⱼ = 1 when E anti-commutes with the j-th generator (§12.1.2)
 *   decodeMinWeight(code, s) a least-weight Pauli with that syndrome (Def. 12.1.9)
 *   matchingDecode(code, s)  minimum-weight perfect matching on the checks, PQS §12.2.4.1
 *   outcome(code, L, E, Q)   after correcting E by Q: no error, corrected, or a logical error (which)
 *   transversal(code, L, o)  H, S and T on every qubit (o.tPowers: T^p on each qubit instead): is the code kept,
 *                            and what logical gate is it?
 *                            CNOT (every CSS code, Thm 12.3.6); triorthogonality (Def. 12.3.10)
 *   encoderCircuit(code, L)  a Clifford circuit: k open inputs, the rest fixed, that encodes (§12.1.5)
 *   surfaceCode(d, e)        the rotated surface code on d × e qubits (PQS (12.24))
 *   PRESETS                  the codes of PQS ch. 12
 *   readCode(state)          a Code Editor's state ({ gens, logicals } text) read: { parsed, code, L, Lok, … }
 */
import { tableauOf } from './Stabiliser.js';
import { threeEven, stronglyThreeEven } from './SpiderNest.js';

export const MAX_N = 30;
const pc = m => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
const ctz = m => 31 - Math.clz32(m & -m);
const bitsOf = m => { const out = []; for (let q = 0; m; q++, m >>>= 1) if (m & 1) out.push(q); return out; };

/* ---------------- Pauli strings ---------------- */

/** The Pauli with letters given by x, z and a + sign (each Y carries its i). */
export const plain = (x, z) => ({ x, z, e: pc(x & z) % 4 });
export const mulP = (A, B) => ({ x: A.x ^ B.x, z: A.z ^ B.z, e: (A.e + B.e + 2 * pc(A.z & B.x)) % 4 });
/** 1 when A and B anti-commute (the symplectic product), else 0. */
export const sympl = (A, B) => pc((A.x & B.z) ^ (A.z & B.x)) & 1;
export const weight = A => pc(A.x | A.z);
export const isHermitian = A => ((A.e + pc(A.x & A.z)) & 1) === 0;
/** The sign in front of the letters: 0 +, 1 +i, 2 −, 3 −i. */
export const signOf = A => (((A.e - pc(A.x & A.z)) % 4) + 4) % 4;
const sameLetters = (A, B) => A.x === B.x && A.z === B.z;

/** "XZZXI", with a sign in front when it is not + (− , i, −i). */
export function pauliString(A, n) {
  let s = '';
  for (let q = 0; q < n; q++) { const x = (A.x >>> q) & 1, z = (A.z >>> q) & 1; s += x && z ? 'Y' : x ? 'X' : z ? 'Z' : 'I'; }
  return ['', 'i', '−', '−i'][signOf(A)] + s;
}
/** PQS's compact form, qubits from 1: "X4X5X6", "Z1Y3"; "I" for the identity. */
export function compactString(A) {
  const parts = [];
  for (const q of bitsOf(A.x | A.z)) { const x = (A.x >>> q) & 1, z = (A.z >>> q) & 1; parts.push((x && z ? 'Y' : x ? 'X' : 'Z') + (q + 1)); }
  return ['', 'i', '−', '−i'][signOf(A)] + (parts.join('') || 'I');
}

/**
 * A Pauli from text: "XZZXI", "+XZZXI", "−XXXX", "-iZZ", "X ⊗ I ⊗ X", or compact "X1X5X6X7" / "X_1 Z_3"
 * (qubits from 1). → { P, n } (n: its length, or its largest qubit when compact) or { why }.
 */
export function parsePauliText(text, n = null) {
  let s = String(text || '').replace(/[⊗·*\s]/g, '').replace(/−/g, '-');
  const m = /^([+-]?)(i?)(.*)$/.exec(s);
  let e = (m[1] === '-' ? 2 : 0) + (m[2] ? 1 : 0), body = m[3];
  if (m[2] && /^[IXYZ]*$/i.test(body) && n != null && body.length === n - 1) { body = 'I' + body; e -= 1; }   // "IXZ": a letter, not the phase i
  if (!body) return { why: 'no Pauli string' };
  let x = 0, z = 0, len;
  if (/^[IXYZ]+$/i.test(body)) {
    len = body.length;
    if (len > MAX_N) return { why: `more than ${MAX_N} qubits` };
    [...body.toUpperCase()].forEach((ch, q) => { if (ch === 'X' || ch === 'Y') x |= 1 << q; if (ch === 'Z' || ch === 'Y') z |= 1 << q; });
  } else if (/^([XYZ]_?\d+)+$/i.test(body)) {
    len = 0;
    for (const [, ch, d] of body.matchAll(/([XYZ])_?(\d+)/gi)) {
      const q = Number(d) - 1;
      if (q < 0 || q >= MAX_N) return { why: `qubit ${d} is out of range (qubits are numbered from 1)` };
      const b = 1 << q, C = ch.toUpperCase();
      if ((x | z) & b) return { why: `qubit ${d} appears twice` };
      if (C === 'X' || C === 'Y') x |= b; if (C === 'Z' || C === 'Y') z |= b;
      len = Math.max(len, q + 1);
    }
    if (n != null && len > n) return { why: `qubit ${len} is out of range: the code has ${n}` };
    len = null;                                   // compact: the length comes from the code
  } else return { why: `“${text.trim()}” is not a Pauli string` };
  e += pc(x & z);                                 // each Y = i X Z
  return { P: { x, z, e: ((e % 4) + 4) % 4 }, n: len };
}

const LABEL = /^[^=]*?(:=|=)\s*/;
const stripLine = l => l.replace(/#.*/, '').trim();

/** One generator a line → { n, gens, lines (the source line of each), errors: [{ line, why }] }. */
export function parseCode(text) {
  const rows = [], errors = [];
  String(text || '').split('\n').forEach((raw, i) => {
    let l = stripLine(raw);
    if (!l) return;
    l = l.replace(LABEL, '');
    const r = parsePauliText(l);
    if (r.why) errors.push({ line: i, why: r.why }); else rows.push({ ...r, line: i });
  });
  const full = rows.filter(r => r.n != null);
  let n = full.length ? full[0].n : 0;
  for (const r of full) if (r.n !== n) errors.push({ line: r.line, why: `it has ${r.n} letters, and the first generator has ${n}` });
  if (!full.length) for (const r of rows) n = Math.max(n, 32 - Math.clz32(r.P.x | r.P.z));
  for (const r of rows) if (r.n == null && (r.P.x | r.P.z) >>> n) errors.push({ line: r.line, why: `it acts on a qubit past ${n}` });
  return { n, gens: rows.map(r => r.P), lines: rows.map(r => r.line), errors };
}

/** Logical operators, a line each: "X̄1 = XXII", "Z̄₂ := ZZII", "X = …" when k = 1 → { X: [], Z: [], errors }. */
export function parseLogicals(text, n) {
  const X = [], Z = [], errors = [];
  String(text || '').split('\n').forEach((raw, i) => {
    const l = stripLine(raw).replace(/̄/g, '').replace(/[₀-₉]/g, d => String(d.charCodeAt(0) - 0x2080));
    if (!l) return;
    const m = /^([XZ])\s*_?(\d*)\s*(:=|=|:)\s*(.+)$/i.exec(l);
    if (!m) { errors.push({ line: i, why: 'write it as X̄1 = … or Z̄1 = …' }); return; }
    const r = parsePauliText(m[4], n);
    if (r.why) { errors.push({ line: i, why: r.why }); return; }
    if (r.n != null && r.n !== n) { errors.push({ line: i, why: `it has ${r.n} letters, and the code has ${n} qubits` }); return; }
    const k = (m[2] ? Number(m[2]) : 1) - 1, list = m[1].toUpperCase() === 'X' ? X : Z;
    if (k < 0) { errors.push({ line: i, why: 'logical qubits are numbered from 1' }); return; }
    if (list[k]) { errors.push({ line: i, why: `${m[1].toUpperCase()}̄${k + 1} is given twice` }); return; }
    list[k] = r.P;
  });
  return { X, Z, errors };
}

/* ---------------- Linear algebra over 𝔽₂ ---------------- */

/** A span of vectors (x, z) in 𝔽₂^{2n}, remembering which of the added vectors make up each row. */
class Span {
  constructor(n) { this.n = n; this.rows = []; }
  _has(x, z, p) { return p < this.n ? (x >>> p) & 1 : (z >>> (p - this.n)) & 1; }
  _pivot(x, z) { return x ? ctz(x) : z ? this.n + ctz(z) : -1; }
  reduce(v, c = 0n) {
    let { x, z } = v;
    for (const r of this.rows) if (this._has(x, z, r.p)) { x ^= r.x; z ^= r.z; c ^= r.c; }
    return { x, z, c };
  }
  contains(v) { const r = this.reduce(v); return !r.x && !r.z; }
  /** Add v (tagged c); false when it is already in the span. */
  add(v, c = 0n) {
    const r = this.reduce(v, c), p = this._pivot(r.x, r.z);
    if (p < 0) return false;
    const i = this.rows.findIndex(o => o.p > p);
    this.rows.splice(i < 0 ? this.rows.length : i, 0, { ...r, p });
    return true;
  }
  get size() { return this.rows.length; }
}
const tag = i => 1n << BigInt(i);
const tagged = c => { const out = []; for (let i = 0; c; i++, c >>= 1n) if (c & 1n) out.push(i); return out; };

/**
 * Solve over 𝔽₂: rows are BigInt bit vectors of N bits, rhs their wanted values (0/1).
 * → { x: one solution (BigInt) or null, kernel: a basis of the solutions of the homogeneous system }.
 */
function solveF2(rows, rhs, N) {
  const A = rows.map((r, i) => r | (BigInt(rhs[i] || 0) << BigInt(N)));
  const piv = [];
  let r = 0;
  for (let c = 0; c < N && r < A.length; c++) {
    const bc = 1n << BigInt(c);
    const k = A.findIndex((row, i) => i >= r && (row & bc));
    if (k < 0) continue;
    [A[r], A[k]] = [A[k], A[r]];
    for (let i = 0; i < A.length; i++) if (i !== r && (A[i] & bc)) A[i] ^= A[r];
    piv.push(c); r++;
  }
  const top = 1n << BigInt(N);
  const solvable = A.every((row, i) => i < r || !(row & top));
  let x = null;
  if (solvable) { x = 0n; piv.forEach((c, i) => { if (A[i] & top) x |= 1n << BigInt(c); }); }
  const kernel = [];
  for (let f = 0; f < N; f++) {
    if (piv.includes(f)) continue;
    let v = 1n << BigInt(f);
    piv.forEach((c, i) => { if (A[i] & (1n << BigInt(f))) v |= 1n << BigInt(c); });
    kernel.push(v);
  }
  return { x, kernel };
}
const toBig = (v, n) => BigInt(v.x >>> 0) | (BigInt(v.z >>> 0) << BigInt(n));
const fromBig = (b, n) => { const m = (1n << BigInt(n)) - 1n; return { x: Number(b & m), z: Number((b >> BigInt(n)) & m) }; };
/** The functional v ↦ sympl(v, g), as a row over (x | z). */
const symplRow = (g, n) => BigInt(g.z >>> 0) | (BigInt(g.x >>> 0) << BigInt(n));

/* ---------------- The code ---------------- */

/**
 * Commuting, independent, self-adjoint generators? → { n, m, k, gens, ok, anticommute: [[i, j]], dependent: [i],
 * notHermitian: [i], css: { X: [i], Z: [i] } | null, selfDual }.
 */
export function analyse(gens, n) {
  const anticommute = [], dependent = [], notHermitian = [];
  gens.forEach((g, i) => { if (!isHermitian(g)) notHermitian.push(i); for (let j = i + 1; j < gens.length; j++) if (sympl(g, gens[j])) anticommute.push([i, j]); });
  const span = new Span(n);
  gens.forEach((g, i) => { if (!span.add(g, tag(i))) dependent.push(i); });
  // −I in the group: some product of the generators is −1 (only when they are dependent)
  let minusI = false;
  if (!anticommute.length) for (const i of dependent) {
    const r = new Span(n);
    gens.slice(0, i).forEach((g, j) => r.add(g, tag(j)));
    const red = r.reduce(gens[i]);
    let p = gens[i];
    for (const j of tagged(red.c)) p = mulP(p, gens[j]);
    if (p.e === 2) minusI = true;
  }
  const X = [], Z = [];
  let css = true;
  gens.forEach((g, i) => { if (!g.z) X.push(i); else if (!g.x) Z.push(i); else css = false; });
  const m = gens.length - dependent.length;
  const ok = !anticommute.length && !dependent.length && !notHermitian.length && gens.length > 0;
  let selfDual = false;
  if (ok && css && X.length === Z.length) {
    const sx = new Span(n); X.forEach(i => sx.add({ x: gens[i].x, z: 0 }));
    selfDual = Z.every(i => sx.contains({ x: gens[i].z, z: 0 }));
  }
  return { n, m, k: n - m, gens, ok, anticommute, dependent, notHermitian, minusI, css: css && gens.length ? { X, Z } : null, selfDual, span };
}

/** Is P (with its sign) in the group the generators make? 1: P is, −1: −P is, 0: neither. */
export function inGroup(P, gens, n) {
  const span = new Span(n);
  gens.forEach((g, i) => span.add(g, tag(i)));
  const r = span.reduce(P);
  if (r.x || r.z) return 0;
  let q = { x: 0, z: 0, e: 0 };
  for (const j of tagged(r.c)) q = mulP(q, gens[j]);
  const d = ((P.e - q.e) % 4 + 4) % 4;
  return d === 0 ? 1 : d === 2 ? -1 : 0;
}

/* ---------------- Searching by weight ---------------- */

/** The w-subsets of n qubits, as masks (Gosper's hack). */
function* subsets(n, w) {
  if (w === 0) { yield 0; return; }
  if (w > n) return;
  let s = (1 << w) - 1;
  const lim = 2 ** n;
  while (s < lim) {
    yield s;
    const c = s & -s, r = s + c;
    s = (((r ^ s) >>> 2) / c) | r;
  }
}
/** Each Pauli supported exactly on the mask: 3^w of them. */
function* paulisOn(mask) {
  const qs = bitsOf(mask), w = qs.length;
  const total = 3 ** w;
  for (let t = 0; t < total; t++) {
    let x = 0, z = 0, u = t;
    for (const q of qs) { const d = u % 3; u = (u - d) / 3; if (d !== 1) x |= 1 << q; if (d !== 0) z |= 1 << q; }   // 0 X, 1 Z, 2 Y
    yield { x, z };
  }
}
const BUDGET = 3e6;

/** The least w ≥ 1 and a mask (classical) or Pauli (quantum) passing test, searching by weight. */
function leastClassical(n, test, budget = BUDGET) {
  let count = 0;
  for (let w = 1; w <= n; w++) for (const s of subsets(n, w)) { if (++count > budget) return { atLeast: w }; if (test(s)) return { w, s }; }
  return null;
}
function leastPauli(n, test, budget = BUDGET, from = 1) {
  let count = 0;
  for (let w = from; w <= n; w++) for (const s of subsets(n, w)) for (const P of paulisOn(s)) { if (++count > budget) return { atLeast: w }; if (test(P)) return { w, P }; }
  return null;
}
/** A mask's parity against each row: the bits sᵢ = |row ∧ v| mod 2. */
const parities = (rows, v) => rows.reduce((s, r, i) => s | ((pc(r & v) & 1) << i), 0);

/** The code distance, Def. 12.1.3. → { d, witness } | { atLeast } | { none: true } (k = 0) | { why }. */
export function distance(code) {
  if (!code.ok) return { why: 'the generators do not make a stabiliser code yet' };
  if (code.k === 0) return { none: true };
  const { n, gens, css } = code;
  if (css) {
    const hx = css.X.map(i => gens[i].x), hz = css.Z.map(i => gens[i].z);
    const sx = new Span(n), sz = new Span(n);
    hx.forEach(v => sx.add({ x: v, z: 0 })); hz.forEach(v => sz.add({ x: v, z: 0 }));
    // an X-type logical: commutes with the Z checks, is not a product of X checks; and the other way round
    const dx = leastClassical(n, v => !parities(hz, v) && !sx.contains({ x: v, z: 0 }));
    const dz = leastClassical(n, v => !parities(hx, v) && !sz.contains({ x: v, z: 0 }));
    if (!dx || !dz) return { why: 'no logical operator was found' };
    if (dx.atLeast || dz.atLeast) return { atLeast: Math.min(dx.atLeast || dx.w, dz.atLeast || dz.w) };
    return dx.w <= dz.w ? { d: dx.w, witness: plain(dx.s, 0) } : { d: dz.w, witness: plain(0, dz.s) };
  }
  if (n > 15) return { why: 'searching all Pauli strings is too slow past 15 qubits (a CSS code is searched faster)' };
  const r = leastPauli(n, P => gens.every(g => !sympl(P, g)) && !code.span.contains(P));
  if (!r) return { why: 'no logical operator was found' };
  return r.atLeast ? { atLeast: r.atLeast } : { d: r.w, witness: plain(r.P.x, r.P.z) };
}

/* ---------------- Logical operators (§12.1.5) ---------------- */

/** Multiply by stabilisers (the ones listed) to make P as light as can be; keeps P's letters' sign +. */
function lighten(P, stabs) {
  let best = P, cur = { x: P.x, z: P.z };
  if (stabs.length <= 16) {
    for (let t = 1; t < 1 << stabs.length; t++) {           // Gray code: one stabiliser in or out each step
      const g = stabs[ctz(t)];
      cur = { x: cur.x ^ g.x, z: cur.z ^ g.z };
      if (weight(cur) < weight(best)) best = cur;
    }
  } else {
    let again = true;
    while (again) { again = false; for (const g of stabs) { const c = { x: best.x ^ g.x, z: best.z ^ g.z }; if (weight(c) < weight(best)) { best = c; again = true; } } }
  }
  return plain(best.x, best.z);
}

/** Symplectic Gram–Schmidt: 2k vectors → k pairs (X, Z) with sympl(Xᵢ, Zⱼ) = δᵢⱼ and the rest commuting. */
function pairUp(W) {
  const X = [], Z = [];
  W = [...W];
  while (W.length) {
    const a = W.shift();
    const j = W.findIndex(w => sympl(a, w));
    if (j < 0) return null;
    const b = W.splice(j, 1)[0];
    X.push(a); Z.push(b);
    W = W.map(u => {
      let v = u;
      if (sympl(u, b)) v = { x: v.x ^ a.x, z: v.z ^ a.z };
      if (sympl(u, a)) v = { x: v.x ^ b.x, z: v.z ^ b.z };
      return v;
    });
  }
  return { X, Z };
}

/** k pairs of logical operators for a code (all-X and all-Z ones for a CSS code), each lightened. → { X, Z } | { why }. */
export function findLogicals(code) {
  if (!code.ok) return { why: 'the generators do not make a stabiliser code yet' };
  const { n, gens, css, k } = code;
  if (k === 0) return { X: [], Z: [] };
  if (css) {
    const hx = css.X.map(i => gens[i].x), hz = css.Z.map(i => gens[i].z);
    const kernelOf = H => solveF2(H.map(r => BigInt(r >>> 0)), H.map(() => 0), n).kernel.map(b => Number(b));
    const pick = (cands, stabRows) => {
      const s = new Span(n); stabRows.forEach(v => s.add({ x: v, z: 0 }));
      return cands.filter(v => s.add({ x: v, z: 0 }));
    };
    let lx = pick(kernelOf(hz), hx), lz = pick(kernelOf(hx), hz);
    if (lx.length !== k || lz.length !== k) return { why: 'the logical operators could not be found' };
    // pair them: lxᵢ · lzⱼ = δᵢⱼ (PQS: L_X L_Zᵀ = I)
    for (let i = 0; i < k; i++) {
      const j = lz.findIndex((v, t) => t >= i && (pc(lx[i] & v) & 1));
      if (j < 0) return { why: 'the logical operators could not be paired' };
      [lz[i], lz[j]] = [lz[j], lz[i]];
      for (let t = 0; t < k; t++) {
        if (t !== i && (pc(lx[i] & lz[t]) & 1)) lz[t] ^= lz[i];
        if (t !== i && (pc(lx[t] & lz[i]) & 1)) lx[t] ^= lx[i];
      }
    }
    const SX = css.X.map(i => gens[i]), SZ = css.Z.map(i => gens[i]);
    return { X: lx.map(v => lighten(plain(v, 0), SX)), Z: lz.map(v => lighten(plain(0, v), SZ)) };
  }
  // the centraliser: every v with sympl(v, g) = 0; modulo S, 2k vectors; paired up
  const C = solveF2(gens.map(g => symplRow(g, n)), gens.map(() => 0), 2 * n).kernel.map(b => fromBig(b, n));
  const s = new Span(n); gens.forEach(g => s.add(g));
  const W = C.filter(v => s.add(v));
  const pairs = W.length === 2 * k ? pairUp(W) : null;
  if (!pairs) return { why: 'the logical operators could not be found' };
  return { X: pairs.X.map(v => lighten(plain(v.x, v.z), gens)), Z: pairs.Z.map(v => lighten(plain(v.x, v.z), gens)) };
}

/** What is wrong with these logical operators ([] when nothing): Exercise 12.5's conditions. */
export function checkLogicals(code, L) {
  const out = [], { k, gens, n } = code, name = (t, i) => `${t}̄${k > 1 ? i + 1 : ''}`;
  for (const t of ['X', 'Z']) {
    for (let i = 0; i < k; i++) if (!L[t][i]) out.push(`${name(t, i)} is missing (the code has ${k} logical qubit${k === 1 ? '' : 's'})`);
    if (L[t].length > k) out.push(`there are more ${t}̄s than logical qubits (${k})`);
  }
  if (out.length) return out;
  const all = [...L.X.map((P, i) => [name('X', i), P]), ...L.Z.map((P, i) => [name('Z', i), P])];
  for (const [nm, P] of all) {
    if (!isHermitian(P)) out.push(`${nm} is not self-adjoint (its sign is ±i)`);
    const j = gens.findIndex(g => sympl(P, g));
    if (j >= 0) out.push(`${nm} anti-commutes with generator ${j + 1}, so it is not a logical operator`);
    else if (code.span.contains(P)) out.push(`${nm} is a stabiliser: it does nothing to the logical qubits`);
  }
  if (out.length) return out;
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
    const pair = a < k && b === a + k;                               // X̄ᵢ and Z̄ᵢ
    const anti = sympl(all[a][1], all[b][1]);
    if (pair && !anti) out.push(`${all[a][0]} and ${all[b][0]} should anti-commute`);
    if (!pair && anti) out.push(`${all[a][0]} and ${all[b][0]} should commute`);
  }
  return out;
}

/* ---------------- Errors, syndromes, decoding ---------------- */

/** sⱼ = 1 when E anti-commutes with generator j (PQS §12.1.2). */
export const syndrome = (code, E) => code.gens.map(g => sympl(E, g));

/** A least-weight Pauli with this syndrome (Def. 12.1.9). → { Q, how } | { atLeast } | null. */
export function decodeMinWeight(code, s) {
  const { n, gens, css } = code;
  if (s.every(b => !b)) return { Q: plain(0, 0), how: 'exact' };
  const want = s.reduce((m, b, j) => m | (b << j), 0);
  const synOf = P => gens.reduce((m, g, j) => m | (sympl(P, g) << j), 0);
  if (n <= 12 || !css) {
    const r = leastPauli(n, P => synOf(P) === want);
    if (r && !r.atLeast) return { Q: plain(r.P.x, r.P.z), how: 'exact' };
    if (!css) return r;
  }
  // a CSS code: the X part from the Z checks, the Z part from the X checks, each the least it can be (PQS §12.2.4.1)
  const hz = css.Z.map(i => gens[i].z), hx = css.X.map(i => gens[i].x);
  const sz = css.Z.reduce((m, i, t) => m | (s[i] << t), 0), sx = css.X.reduce((m, i, t) => m | (s[i] << t), 0);
  const px = sz ? leastClassical(n, v => parities(hz, v) === sz) : { w: 0, s: 0 };
  const pz = sx ? leastClassical(n, v => parities(hx, v) === sx) : { w: 0, s: 0 };
  if (!px || !pz) return null;
  if (px.atLeast || pz.atLeast) return { atLeast: Math.max(px.atLeast || 0, pz.atLeast || 0) };
  return { Q: plain(px.s, pz.s), how: 'split' };
}

/**
 * Minimum-weight perfect matching (PQS §12.2.4.1), for a CSS code whose qubits are each in at most two checks of
 * a kind: X errors from the Z checks, Z errors from the X checks. Each check that fires is matched to another or to
 * the boundary, along shortest paths. → { Q, pairs: [{ kind, a, b (−1: the boundary), path }] } | { why }.
 */
export function matchingDecode(code, s) {
  const { n, gens, css } = code;
  if (!css) return { why: 'matching is for CSS codes' };
  let Qx = 0, Qz = 0;
  const pairs = [];
  for (const [kind, checks] of [['X', css.Z], ['Z', css.X]]) {          // the error kind, and the checks that see it
    const masks = checks.map(i => (kind === 'X' ? gens[i].z : gens[i].x));
    const B = checks.length;                                             // the boundary node
    const adj = Array.from({ length: B + 1 }, () => []);
    for (let q = 0; q < n; q++) {
      const on = masks.map((m, t) => ((m >>> q) & 1 ? t : -1)).filter(t => t >= 0);
      if (on.length > 2) return { why: `qubit ${q + 1} is in more than two ${kind === 'X' ? 'Z' : 'X'} checks, so the checks are not a graph` };
      if (on.length === 1) { adj[on[0]].push([B, q]); adj[B].push([on[0], q]); }
      if (on.length === 2) { adj[on[0]].push([on[1], q]); adj[on[1]].push([on[0], q]); }
    }
    const fired = checks.map((i, t) => (s[i] ? t : -1)).filter(t => t >= 0);
    if (!fired.length) continue;
    if (fired.length > 16) return { why: 'too many checks fired to match them all exactly' };
    // breadth-first search from each fired check: the distance to everything, and a path
    const bfs = src => {
      const dist = Array(B + 1).fill(Infinity), via = Array(B + 1).fill(null);
      dist[src] = 0;
      const queue = [src];
      while (queue.length) { const u = queue.shift(); for (const [v, q] of adj[u]) if (dist[v] === Infinity) { dist[v] = dist[u] + 1; via[v] = [u, q]; queue.push(v); } }
      const path = t => { const out = []; for (let v = t; via[v]; v = via[v][0]) out.push(via[v][1]); return out; };
      return { dist, path };
    };
    const trees = fired.map(bfs);
    const F = fired.length, memo = new Map();
    const best = mask => {                                               // least total length matching the fired checks in mask
      if (!mask) return { cost: 0, plan: [] };
      if (memo.has(mask)) return memo.get(mask);
      const i = ctz(mask), rest = mask & ~(1 << i);
      let out = { cost: Infinity, plan: null };
      const tb = best(rest), cb = trees[i].dist[B];
      if (cb + tb.cost < out.cost) out = { cost: cb + tb.cost, plan: [[i, -1], ...tb.plan] };
      for (let j = i + 1; j < F; j++) if ((rest >>> j) & 1) {
        const t = best(rest & ~(1 << j)), c = trees[i].dist[fired[j]];
        if (c + t.cost < out.cost) out = { cost: c + t.cost, plan: [[i, j], ...t.plan] };
      }
      memo.set(mask, out);
      return out;
    };
    const m = best((1 << F) - 1);
    if (m.cost === Infinity) return { why: 'the checks that fired cannot be matched' };
    for (const [i, j] of m.plan) {
      const path = trees[i].path(j < 0 ? B : fired[j]);
      let mask = 0; for (const q of path) mask ^= 1 << q;
      if (kind === 'X') Qx ^= mask; else Qz ^= mask;
      pairs.push({ kind, a: checks[fired[i]], b: j < 0 ? -1 : checks[fired[j]], path });
    }
  }
  return { Q: plain(Qx, Qz), pairs };
}

/**
 * Express R (commuting with the code) as stabilisers times logical operators: → the logical Pauli it is, as a
 * Pauli on k qubits { x, z, e } (X̄ᵢ → bit i of x, Z̄ᵢ → bit i of z), or null when R is not in ⟨S, X̄, Z̄⟩.
 */
export function logicalPart(code, L, R) {
  const { n, gens, k } = code, m = gens.length;
  const basis = [...gens, ...L.X, ...L.Z];
  const span = new Span(n);
  basis.forEach((b, i) => span.add(b, tag(i)));
  const r = span.reduce(R);
  if (r.x || r.z) return null;
  const used = new Set(tagged(r.c));
  let P0 = { x: 0, z: 0, e: 0 }, lx = 0, lz = 0;
  gens.forEach((g, j) => { if (used.has(j)) P0 = mulP(P0, g); });
  for (let i = 0; i < k; i++) {
    if (used.has(m + i)) { P0 = mulP(P0, L.X[i]); lx |= 1 << i; }
    if (used.has(m + k + i)) { P0 = mulP(P0, L.Z[i]); lz |= 1 << i; }
  }
  return { x: lx, z: lz, e: (((R.e - P0.e) % 4) + 4) % 4 };
}
/** A logical Pauli as text: X̄, −Ȳ₁Z̄₂, Ī. */
export function logicalText(P, k) {
  const SUB = '₀₁₂₃₄₅₆₇₈₉', sub = i => (k > 1 ? String(i + 1).split('').map(d => SUB[d]).join('') : '');
  let s = '';
  for (let i = 0; i < k; i++) { const x = (P.x >>> i) & 1, z = (P.z >>> i) & 1; if (x || z) s += (x && z ? 'Y' : x ? 'X' : 'Z') + '̄' + sub(i); }
  return ['', 'i', '−', '−i'][signOf(P)] + (s || 'Ī');
}

/**
 * After the error E and the correction Q: → { kind: 'none' | 'corrected' | 'logical' | 'uncorrected', logical? }.
 * 'corrected': Q E is a stabiliser; 'logical': Q E commutes with the code but is not one — a logical error, named.
 */
export function outcome(code, L, E, Q) {
  if (!E.x && !E.z) return { kind: 'none' };
  const R = mulP(Q, E);
  if (code.gens.some(g => sympl(R, g))) return { kind: 'uncorrected' };
  if (code.span.contains(R)) return { kind: 'corrected' };
  const lp = L ? logicalPart(code, L, R) : null;
  return { kind: 'logical', logical: lp ? logicalText(plain(lp.x, lp.z), code.k) : null };     // which logical, its sign aside
}

/* ---------------- Transversal gates (§12.3.1) ---------------- */

/** U^{⊗n} P (U^{⊗n})†, for U = H or S on every qubit. */
const conjAll = {
  H: P => ({ x: P.z, z: P.x, e: (P.e + 2 * pc(P.x & P.z)) % 4 }),           // X^a Z^b → Z^a X^b = (−1)^{ab} X^b Z^a
  S: P => ({ x: P.x, z: P.z ^ P.x, e: (P.e + pc(P.x)) % 4 }),                 // X → i X Z
};
const LOGICAL1 = { 'X,Z': 'the identity', 'Z,X': 'H', 'Y,Z': 'S', '−Y,Z': 'S†' };

/** What U on every qubit does: { keeps: bool, action?: [{ from, to }], name? }. */
function cliffordAction(code, L, U) {
  const { gens, n, k } = code;
  if (!gens.every(g => inGroup(conjAll[U](g), gens, n) === 1)) return { keeps: false };
  if (!L) return { keeps: true };
  const imgs = [];
  for (const [t, list] of [['X', L.X], ['Z', L.Z]]) list.forEach((P, i) => {
    const lp = logicalPart(code, L, conjAll[U](P));
    imgs.push({ from: logicalText({ x: t === 'X' ? 1 << i : 0, z: t === 'Z' ? 1 << i : 0, e: 0 }, k), to: lp ? logicalText(lp, k) : '?', lp, t, i });
  });
  let name = null;
  const bare = s => s.replace(/̄/g, '').replace(/[₀-₉]/g, '');
  if (k === 1) {
    const key = imgs.map(m => bare(m.to)).join(','), unsigned = key.replace(/−/g, '');
    name = LOGICAL1[key] || (LOGICAL1[unsigned] ? `${LOGICAL1[unsigned]}, up to a Pauli` : null);
  } else {
    // H on every logical qubit and a permutation: X̄ᵢ ↦ ±Z̄_π(i), Z̄ᵢ ↦ ±X̄_π(i)
    const perm = imgs.map(m => (m.lp && pc(m.lp.x | m.lp.z) === 1 ? { kind: m.lp.x ? (m.lp.z ? 'Y' : 'X') : 'Z', to: ctz(m.lp.x | m.lp.z) } : null));
    const xs = perm.slice(0, k), zs = perm.slice(k);
    if (xs.every((p, i) => p && p.kind === 'Z' && zs[i] && zs[i].kind === 'X' && zs[i].to === p.to)) {
      const pi = xs.map(p => p.to), id = pi.every((t, i) => t === i);
      name = id ? 'H on every logical qubit' : k === 2 ? 'H on both logical qubits, then a swap' : 'H on every logical qubit, then a permutation';
    } else if (xs.every((p, i) => p && p.kind === 'X' && p.to === i) && zs.every((p, i) => p && p.kind === 'Z' && p.to === i)) name = 'the identity';
  }
  return { keeps: true, action: imgs.map(({ from, to }) => ({ from, to })), name };
}

/**
 * The phases ω^{w(a)} that T^{p₁} ⊗ … ⊗ T^{pₙ} gives each logical basis state |a⟩ of a CSS code (p: powers mod 8, all 1
 * by default — PQS Example 12.3.13 allows any), or why it does not keep the code.
 */
function tAction(code, L, powers = null) {
  const { gens, css, k } = code;
  if (gens.some(g => signOf(g) !== 0) || L.X.some(P => signOf(P) !== 0)) return { why: 'checked for + signs only' };
  const SX = css.X.map(i => gens[i].x), LX = L.X.map(P => P.x);
  if (SX.length + k > 22) return { why: 'too many X operators to check' };
  const w = [];
  for (let a = 0; a < 1 << k; a++) {
    let base = 0; for (let i = 0; i < k; i++) if ((a >>> i) & 1) base ^= LX[i];
    let first = null;
    for (let b = 0; b < 1 << SX.length; b++) {
      let v = base; for (let j = 0; j < SX.length; j++) if ((b >>> j) & 1) v ^= SX[j];
      let r = 0;
      if (powers) { for (let q = 0; q < code.n; q++) if ((v >>> q) & 1) r += powers[q]; r = ((r % 8) + 8) % 8; } else r = pc(v) % 8;
      if (first === null) first = r; else if (r !== first) return { keeps: false };
    }
    w.push(first);
  }
  const rel = w.map(x => (x - w[0] + 8) % 8);
  let name = null;
  const T = ['the identity', 'T', 'S', 'S T (= Z(3π/4))', 'Z', 'Z T (= Z(5π/4))', 'S†', 'T†'];
  if (k === 1) name = T[rel[1]];
  else if (rel.every((r, a) => r === 0)) name = 'the identity';
  else if (rel.every((r, a) => r === (8 - pc(a) % 8) % 8)) name = 'T† on every logical qubit';
  else if (k === 3 && rel.every((r, a) => r === (a === 7 ? 4 : 0))) name = 'CCZ';
  else if (k === 3 && rel.every((r, a) => r === (a === 0 ? 0 : 4))) name = 'CCZ with X̄ on every logical qubit before and after (−1 on all but |000⟩), up to a global phase';
  return { keeps: true, phases: rel, name };     // phases[a]: logical |a⟩ gets ω^phases[a] (ω = e^{iπ/4}), up to a global phase
}

/**
 * Transversal gates: → { cnot, H, S, T, triorthogonal }. H, S: { keeps, action, name }; T (CSS): { keeps, phases,
 * name } or { why }; triorthogonal (CSS): { three, strong } for PQS's matrix M = (I L_X ; 0 S_X), Def. 12.3.10.
 */
export function transversal(code, L, { tPowers = null } = {}) {
  const out = { cnot: !!code.css, H: cliffordAction(code, L, 'H'), S: cliffordAction(code, L, 'S') };
  if (code.css && L) {
    out.T = tAction(code, L, tPowers);
    const k = code.k, SX = code.css.X.map(i => code.gens[i].x), rowsLX = L.X.map(P => P.x), R = k + SX.length;
    if (R <= 30) {
      // a column of M per gadget: the identity's columns, then one per qubit; bit r = row r (the X̄s, then the X checks)
      const cols = [];
      for (let i = 0; i < k; i++) cols.push(1 << i);
      for (let q = 0; q < code.n; q++) {
        let c = 0;
        rowsLX.forEach((v, i) => { if ((v >>> q) & 1) c |= 1 << i; });
        SX.forEach((v, j) => { if ((v >>> q) & 1) c |= 1 << (k + j); });
        cols.push(c);
      }
      out.triorthogonal = { three: threeEven(cols, R).ok, strong: stronglyThreeEven(cols.map(c => [c, 1]), R).ok };
    }
  }
  return out;
}

/* ---------------- Encoders (§12.1.5, §12.2.3) ---------------- */

/** Clifford gates on bit masks, signs ignored. */
function conjMask(v, g) {
  const b = q => 1 << q;
  if (g.g === 'H') { const xb = (v.x >>> g.q) & 1, zb = (v.z >>> g.q) & 1; v.x = (v.x & ~b(g.q)) | (zb << g.q); v.z = (v.z & ~b(g.q)) | (xb << g.q); }
  else if (g.g === 'S') { if ((v.x >>> g.q) & 1) v.z ^= b(g.q); }
  else if (g.g === 'CNOT') { if ((v.x >>> g.c) & 1) v.x ^= b(g.t); if ((v.z >>> g.t) & 1) v.z ^= b(g.c); }
  else if (g.g === 'SWAP') for (const k of ['x', 'z']) { const p = (v[k] >>> g.a) & 1, r = (v[k] >>> g.b) & 1; if (p !== r) v[k] ^= b(g.a) | b(g.b); }
}

/** A Clifford circuit with these images of X_q and Z_q (signs ignored): gates reducing it to the identity, undone. */
function synthClifford(imgX, imgZ, n) {
  const X = imgX.map(v => ({ x: v.x, z: v.z })), Z = imgZ.map(v => ({ x: v.x, z: v.z })), G = [];
  const apply = g => { G.push(g); for (const v of X) conjMask(v, g); for (const v of Z) conjMask(v, g); };
  const has = (m, q) => (m >>> q) & 1;
  for (let q = 0; q < n; q++) {
    for (let j = q; j < n; j++) if (has(X[q].z, j) && !has(X[q].x, j)) apply({ g: 'H', q: j });
    for (let j = q; j < n; j++) if (has(X[q].z, j)) apply({ g: 'S', q: j });
    if (!has(X[q].x, q)) apply({ g: 'SWAP', a: q, b: ctz(X[q].x) });
    for (const j of bitsOf(X[q].x)) if (j !== q) apply({ g: 'CNOT', c: q, t: j });
    for (let j = q + 1; j < n; j++) {
      if (has(Z[q].x, j) && has(Z[q].z, j)) apply({ g: 'S', q: j });
      if (has(Z[q].x, j)) apply({ g: 'H', q: j });
    }
    for (const j of bitsOf(Z[q].z)) if (j > q) apply({ g: 'CNOT', c: j, t: q });
    if (has(Z[q].x, q)) { apply({ g: 'H', q }); apply({ g: 'S', q }); apply({ g: 'H', q }); }
  }
  return G.reverse().map(g => (g.g === 'S' ? { g: 'Sdg', q: g.q } : g));
}

/** Gates → circuit columns: one-qubit gates share a step, two-qubit gates have one each. */
function toColumns(gates, n) {
  const cols = [];
  let open = null;
  for (const g of gates) {
    if (g.g === 'CNOT' || g.g === 'SWAP') {
      const c = Array(n).fill(null);
      if (g.g === 'CNOT') { c[g.c] = { gate: 'ctrl' }; c[g.t] = { gate: 'X' }; } else { c[g.a] = { gate: 'swap' }; c[g.b] = { gate: 'swap' }; }
      cols.push(c); open = null; continue;
    }
    if (!open || open[g.q]) { open = Array(n).fill(null); cols.push(open); }
    open[g.q] = { gate: g.g };
  }
  return cols;
}

/** Stabiliser.js's array Paulis → masks. */
const fromArrays = P => ({ x: P.x.reduce((m, b, q) => m | (b << q), 0), z: P.z.reduce((m, b, q) => m | (b << q), 0), e: P.e });
const OWN = { '0': [0, 1, 0], '+': [1, 0, 0] };

/**
 * Set the signs right: a layer of Paulis at the end, anti-commuting with each generator whose sign the circuit
 * gets wrong, and with each logical operator it implements with the wrong sign. → the circuit, or { why }.
 */
function fixSigns(code, L, circ, logicalWires) {
  const { n, gens, k } = code;
  const tab = tableauOf(circ);
  if (tab.why) return { why: tab.why };
  const imgX = tab.X.map(fromArrays), imgZ = tab.Z.map(fromArrays);
  const T = [];
  circ.inputs.forEach((s, q) => { if (OWN[s]) T.push(s === '0' ? imgZ[q] : imgX[q]); });
  const signIn = P => { const r = inGroup(P, T, n); return r === 0 ? null : r === 1 ? 0 : 1; };
  const wrong = [], against = [];
  for (const g of gens) { const w = signIn(g); if (w === null) return { why: 'the circuit does not make this code' }; wrong.push(w); against.push(g); }
  for (let i = 0; i < k; i++) for (const [img, P] of [[imgX[logicalWires[i]], L.X[i]], [imgZ[logicalWires[i]], L.Z[i]]]) {
    const w = signIn(mulP(img, P));
    if (w === null) return { why: 'the circuit implements other logical operators' };
    wrong.push(w); against.push(P);
  }
  if (wrong.some(Boolean)) {
    const s = solveF2(against.map(P => symplRow(P, n)), wrong, 2 * n);
    if (s.x === null) return { why: 'the signs could not be set' };
    const Q = fromBig(s.x, n), col = Array(n).fill(null);
    for (let q = 0; q < n; q++) { const x = (Q.x >>> q) & 1, z = (Q.z >>> q) & 1; if (x || z) col[q] = { gate: x && z ? 'Y' : x ? 'X' : 'Z' }; }
    circ.columns.push(col);
  }
  return circ;
}

/**
 * An encoder as a circuit (§12.1.5): n wires, the logical qubits' inputs open, the others fixed. A CSS code gets
 * PQS's parity form (12.21) — |+⟩ on a pivot of each X check, each X̄ᵢ fanned out by CNOTs from a wire of its own —
 * when its X̄s allow it; any other code a Clifford circuit made from its tableau (X̄ᵢ, Z̄ᵢ; Sⱼ and a destabiliser).
 * → { circuit: { nQubits, inputs, outputs, columns }, logicalWires, form: 'parity' | 'tableau' } | { why }.
 */
export function encoderCircuit(code, L) {
  if (!code.ok) return { why: 'the generators do not make a stabiliser code yet' };
  const bad = checkLogicals(code, L);
  if (bad.length) return { why: `the logical operators are not right: ${bad[0]}` };
  const { n, gens, k, css } = code;
  const blank = () => ({ nQubits: n, inputs: Array(n).fill('0'), outputs: Array(n).fill('open'), columns: [] });
  if (css && L.X.every(P => !P.z)) {
    // the X checks in reduced echelon form; the X̄s cleared on their pivots; the X̄s need pivots of their own
    const rows = css.X.map(i => gens[i].x), piv = [];
    for (let r = 0; r < rows.length; r++) {
      const p = ctz(rows[r]); piv.push(p);
      for (let t = 0; t < rows.length; t++) if (t !== r && ((rows[t] >>> p) & 1)) rows[t] ^= rows[r];
    }
    const lx = L.X.map(P => { let v = P.x; rows.forEach((r, t) => { if ((v >>> piv[t]) & 1) v ^= r; }); return v; });
    const lpiv = [];
    let fine = true;
    lx.forEach((v, i) => {
      const p = bitsOf(v).find(q => !lpiv.includes(q) && lx.every((u, j) => j === i || !((u >>> q) & 1)));
      if (p === undefined) fine = false; else lpiv.push(p);
    });
    if (fine) {
      const circ = blank(), gates = [];
      piv.forEach(p => { circ.inputs[p] = '+'; });
      lpiv.forEach(p => { circ.inputs[p] = 'open'; });
      lx.forEach((v, i) => { for (const t of bitsOf(v)) if (t !== lpiv[i]) gates.push({ g: 'CNOT', c: lpiv[i], t }); });
      rows.forEach((v, r) => { for (const t of bitsOf(v)) if (t !== piv[r]) gates.push({ g: 'CNOT', c: piv[r], t }); });
      circ.columns = toColumns(gates, n);
      const done = fixSigns(code, L, circ, lpiv);
      if (!done.why) return { circuit: done, logicalWires: lpiv, form: 'parity' };
    }
  }
  // the tableau: X_q, Z_q ↦ X̄_q, Z̄_q on the first k wires; Z_{k+j} ↦ Sⱼ, X_{k+j} ↦ a destabiliser
  const m = gens.length, basis = [...gens, ...L.X, ...L.Z];
  const destab = [];
  for (let j = 0; j < m; j++) {
    const s = solveF2(basis.map(P => symplRow(P, n)), basis.map((_, t) => (t === j ? 1 : 0)), 2 * n);
    if (s.x === null) return { why: 'no destabilisers could be found' };
    let d = fromBig(s.x, n);
    for (let l = 0; l < j; l++) if (sympl(d, destab[l])) d = { x: d.x ^ gens[l].x, z: d.z ^ gens[l].z };
    destab.push(d);
  }
  const imgX = [...L.X, ...destab], imgZ = [...L.Z, ...gens];
  const circ = blank();
  for (let q = 0; q < k; q++) circ.inputs[q] = 'open';
  circ.columns = toColumns(synthClifford(imgX, imgZ, n), n);
  const done = fixSigns(code, L, circ, [...Array(k).keys()]);
  if (done.why) return done;
  return { circuit: done, logicalWires: [...Array(k).keys()], form: 'tableau' };
}

/* ---------------- The surface code (§12.2.4) ---------------- */

/**
 * The rotated surface code on d rows × e columns of qubits, PQS (12.24): a chequerboard of X tiles (the top-left
 * one X) and Z tiles, and weight-2 checks on every other boundary edge — X ones on the left and right (the X
 * boundaries), Z ones on the top and bottom. X̄ is a row of Xs from one X boundary to the other, Z̄ a column of Zs.
 * Qubit q is row ⌊q / e⌋, column q mod e. → { gens: [P], X: [P], Z: [P], at: [[row, col]], rows, cols }.
 */
export function surfaceCode(d, e = d) {
  const q = (r, c) => r * e + c, mask = list => list.reduce((m, t) => m | (1 << t), 0);
  const xs = [], zs = [];
  for (let r = 0; r < d - 1; r++) for (let c = 0; c < e - 1; c++) {
    const m = mask([q(r, c), q(r, c + 1), q(r + 1, c), q(r + 1, c + 1)]);
    ((r + c) % 2 === 0 ? xs : zs).push(m);
  }
  const tileX = (r, c) => (r + c) % 2 === 0;
  for (let c = 0; c < e - 1; c++) {
    if (tileX(0, c)) zs.push(mask([q(0, c), q(0, c + 1)]));
    if (tileX(d - 2, c)) zs.push(mask([q(d - 1, c), q(d - 1, c + 1)]));
  }
  for (let r = 0; r < d - 1; r++) {
    if (!tileX(r, 0)) xs.push(mask([q(r, 0), q(r + 1, 0)]));
    if (!tileX(r, e - 2)) xs.push(mask([q(r, e - 1), q(r + 1, e - 1)]));
  }
  const mid = Math.floor(d / 2), midc = Math.floor(e / 2);
  const lx = mask([...Array(e).keys()].map(c => q(mid, c))), lz = mask([...Array(d).keys()].map(r => q(r, midc)));
  return {
    gens: [...xs.map(m => plain(m, 0)), ...zs.map(m => plain(0, m))],
    X: [plain(lx, 0)], Z: [plain(0, lz)],
    at: [...Array(d * e).keys()].map(t => [Math.floor(t / e), t % e]), rows: d, cols: e,
  };
}

/* ---------------- The codes of PQS ch. 12 ---------------- */

const str = (P, n) => pauliString(P, n);
function presetFromSurface(name, d, e = d) {
  const s = surfaceCode(d, e), n = d * e;
  return { name, gens: s.gens.map(P => str(P, n)), logicals: [`X = ${str(s.X[0], n)}`, `Z = ${str(s.Z[0], n)}`], layout: { rows: d, cols: e } };
}
/** ⟦15,1,3⟧ quantum Reed–Muller (Example 12.3.12): qubit q is the 4-bit string q (1…15). */
function rm15() {
  const on = f => { let s = ''; for (let y = 1; y <= 15; y++) s += f(y) ? 'X' : 'I'; return s; };
  const bit = (y, a) => (y >>> a) & 1;
  const X = [0, 1, 2, 3].map(a => on(y => bit(y, a)));
  const Z = [...[0, 1, 2, 3].map(a => on(y => bit(y, a))), ...[[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([a, b]) => on(y => bit(y, a) && bit(y, b)))].map(s => s.replace(/X/g, 'Z'));
  return { name: 'Quantum Reed–Muller ⟦15,1,3⟧ (Example 12.3.12)', gens: [...X, ...Z], logicals: ['X = ' + 'X'.repeat(15), 'Z = ' + 'Z'.repeat(15)] };
}

export const PRESETS = {
  ghz: { name: 'GHZ code ⟦3,1,1⟧ (§12.1.2)', gens: ['ZZI', 'IZZ'], logicals: ['X = XXX', 'Z = ZII'] },
  '422': { name: '⟦4,2,2⟧ (Examples 12.1.6, 12.2.5)', gens: ['XXXX', 'ZZZZ'], logicals: ['X1 = XXII', 'Z1 = ZIZI', 'X2 = XIXI', 'Z2 = ZZII'] },
  '513': { name: '⟦5,1,3⟧ (Example 12.1.7)', gens: ['XZZXI', 'IXZZX', 'XIXZZ', 'ZXIXZ'], logicals: [] },
  steane: { name: 'Steane ⟦7,1,3⟧ (Example 12.1.5)', gens: ['XIIIXXX', 'IXIXIXX', 'IIXXXIX', 'ZIIIZZZ', 'IZIZIZZ', 'IIZZZIZ'], logicals: ['X = IIIXXXI', 'Z = IIIZZZI'] },
  color8: { name: 'Colour code ⟦8,3,2⟧ (Example 12.3.15)', gens: ['XXXXXXXX', 'ZZZZZZZZ', 'IZIZIZIZ', 'IIZZIIZZ', 'IIIIZZZZ'], logicals: ['X1 = IXIXIXIX', 'Z1 = ZZIIIIII', 'X2 = IIXXIIXX', 'Z2 = ZIZIIIII', 'X3 = IIIIXXXX', 'Z3 = ZIIIZIII'] },
  rm15: rm15(),
  surface3: presetFromSurface('Surface code, d = 3 (§12.2.4)', 3),
  surface5: presetFromSurface('Surface code, d = 5 (§12.2.4)', 5),
  surface35: presetFromSurface('Surface code, 3 × 5 (§12.2.4)', 3, 5),
};
export { presetFromSurface };

/** "1 7 7 1 …" (or "T T† …"): a power of T for each of n qubits, mod 8 → numbers, or null. */
export function parseTPowers(text, n) {
  const parts = String(text || '').trim().split(/[\s,]+/).filter(Boolean);
  if (parts.length !== n) return null;
  const out = parts.map(t => (/^T$/i.test(t) ? 1 : /^T(†|dg|\^?-1)$/i.test(t) ? 7 : /^-?\d+$/.test(t) ? ((Number(t) % 8) + 8) % 8 : NaN));
  return out.some(Number.isNaN) ? null : out;
}

/** A Code Editor's state read: the code, and its logical operators (as given, else found). */
export function readCode(st) {
  const parsed = parseCode(st.gens || '');
  const code = parsed.gens.length && !parsed.errors.length ? analyse(parsed.gens, parsed.n) : null;
  const given = parseLogicals(st.logicals || '', parsed.n);
  const hasGiven = given.X.length || given.Z.length;
  let L = null, Lsource = null, Lproblems = [];
  if (code && code.ok) {
    if (hasGiven) { Lproblems = checkLogicals(code, given); L = given; Lsource = 'given'; }
    else { const f = findLogicals(code); if (!f.why) { L = f; Lsource = 'found'; } else Lproblems = [f.why]; }
  }
  return { parsed, code, given, L, Lsource, Lproblems, Lok: !!L && !Lproblems.length && !given.errors.length };
}

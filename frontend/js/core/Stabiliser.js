/**
 * Stabiliser — Clifford circuits as stabiliser tableaux (Picturing Quantum
 * Software ch. 6; Aaronson and Gottesman 2004).
 *
 * A Pauli on n qubits is { x: bits, z: bits, e } meaning i^e · ⊗_q X^{x_q} Z^{z_q}
 * (so Y = i X Z is x = z = 1 with e = 1 on that qubit). A Clifford circuit is
 * known by where it sends X_q and Z_q under conjugation: U X_q U†, U Z_q U†.
 *
 *   tableauOf(circ)        → { images: { X: Pauli[], Z: Pauli[] } } | { why }
 *   stabilisersOf(circ)    → the generators of the state the circuit makes from
 *                            its fixed inputs (|0⟩, |1⟩, |+⟩, |−⟩, |±i⟩)  | { why }
 *                            (an input |T⟩: { why, magic: q } — not a stabiliser state)
 *   push(tableau, P)       → U P U†
 *   parsePauli(text, n), pauliText(P)
 *   bitString(P)           → { z, x, sign }: PQS's (z⃗ | x⃗) with the sign in
 *                            front, (6.20); bitText(P) → "(10|11)+"
 *   symplecticOf(tableau)  → Ŝ(U), the 2n×2n matrix over 𝔽₂ (PQS §6.4.4): its
 *                            columns the bit strings of U Z_q U† then U X_q U†
 *   isSymplectic(M)        → Mᵀ Ω M = Ω over 𝔽₂ (Def. 6.4.6, (6.22))
 *   levelThree(circ)       → is a (non-Clifford) circuit in level 3 of the Clifford
 *                            hierarchy, U P U† Clifford for every Pauli P (PQS Def. 6.5.1)?
 *                            { level3: bool, witness? } | { why }   (numerically, ≤ 4 qubits)
 *   outcomesOf(state)      → measuring every qubit (PQS §5.4.2): the parities A x = b the
 *                            outcomes obey, all 2^r of them equally likely; each qubit's marginal
 *   sampleOutcomes(out, k) → k sampled bit strings (weak simulation, Prop. 5.4.10)
 *   allOutcomes(out)       → every outcome, if there are few
 *
 * Qubit q is the circuit's q-th wire; Pauli strings are written q0 first.
 */
import { analyzeColumn, MEASURE, circuitTensor } from './CircuitGates.js';
import Tensor from './Tensor.js';
import C from './Complex.js';
import Phase from './Phase.js';

/* ---------------- Paulis ---------------- */

const id = n => ({ x: Array(n).fill(0), z: Array(n).fill(0), e: 0 });
const copy = P => ({ x: [...P.x], z: [...P.z], e: P.e });

/** P · Q, with its phase: on each qubit X^a Z^b · X^c Z^d = (−1)^{b c} X^{a+c} Z^{b+d}. */
export function mul(P, Q) {
  const R = copy(P);
  let e = P.e + Q.e;
  for (let q = 0; q < P.x.length; q++) {
    if (P.z[q] && Q.x[q]) e += 2;                // Z X = − X Z
    R.x[q] ^= Q.x[q]; R.z[q] ^= Q.z[q];
  }
  R.e = ((e % 4) + 4) % 4;
  return R;
}

/** "+XYZ", "-iZI", "XX" (sign optional) → a Pauli on n qubits, or null. */
export function parsePauli(text, n) {
  const m = /^\s*([+-]?)\s*(i?)\s*([IXYZ]+)\s*$/i.exec(String(text || ''));
  if (m && m[2] && m[3].length === n - 1) { m[3] = m[2] + m[3]; m[2] = ''; }   // "IXZ": the I is a letter, not the phase i
  if (!m || m[3].length !== n) return null;
  const P = id(n);
  let e = (m[1] === '-' ? 2 : 0) + (m[2] ? 1 : 0);
  [...m[3].toUpperCase()].forEach((ch, q) => {
    if (ch === 'X' || ch === 'Y') P.x[q] = 1;
    if (ch === 'Z' || ch === 'Y') P.z[q] = 1;
    if (ch === 'Y') e += 1;                      // Y = i X Z
  });
  P.e = ((e % 4) + 4) % 4;
  return P;
}

/** The Pauli as text: +XYZ, −iZI (the phase in front; Y for X Z with its i). */
export function pauliText(P) {
  let e = P.e;
  const s = P.x.map((x, q) => { const z = P.z[q]; if (x && z) { e += 3; return 'Y'; } return x ? 'X' : z ? 'Z' : 'I'; }).join('');   // X Z = −i Y
  e = ((e % 4) + 4) % 4;
  return ['+', '+i', '−', '−i'][e] + s;
}

/* ---------------- Bit strings and symplectic matrices (PQS §6.4.3–6.4.4) ---------------- */

/**
 * PQS's bit string of a Pauli, (6.20): s P₁ ⊗ … ⊗ Pₙ = (z⃗ | x⃗)_s, Z bits first,
 * with Pᵢ = i^{−zᵢxᵢ} Z^{zᵢ} X^{xᵢ}, so Y = (1|1)₊ (6.19). The sign s is the one
 * the Pauli string is written with (pauliText), one of +, +i, −, −i.
 */
export function bitString(P) {
  return { z: [...P.z], x: [...P.x], sign: pauliText(P).match(/^[+−]i?/)[0] };
}
export const bitText = P => { const b = bitString(P); return `(${b.z.join('')}|${b.x.join('')})${b.sign}`; };

/** Ŝ(U): column c is the bit string (z⃗, x⃗) of U Z_c U† (c < n) or U X_{c−n} U† (PQS §6.4.4, as for CNOT after (6.23)). */
export function symplecticOf(tab) {
  const n = tab.n, cols = [...tab.Z, ...tab.X].map(P => [...P.z, ...P.x]);
  return Array.from({ length: 2 * n }, (_, r) => cols.map(col => col[r]));
}

/** Does M preserve the symplectic inner product, Mᵀ Ω M = Ω over 𝔽₂ (Ω = [[0, I], [I, 0]] mod 2, (6.22))? */
export function isSymplectic(M) {
  const m = M.length, n = m / 2;
  if (!Number.isInteger(n) || M.some(r => r.length !== m)) return false;
  const omega = (u, v) => { let s = 0; for (let i = 0; i < n; i++) s += u[i] * v[n + i] + u[n + i] * v[i]; return s % 2; };
  const col = j => M.map(r => r[j]);
  for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) {
    const want = (a < n && b === a + n) || (b < n && a === b + n) ? 1 : 0;
    if (omega(col(a), col(b)) !== want) return false;
  }
  return true;
}

/* ---------------- The Clifford hierarchy (PQS §6.5) ---------------- */

const HIER_MAX = 4;

/** The 2ⁿ × 2ⁿ matrix of X_q or Z_q on n qubits (q0 the most significant bit). */
function pauliMatrix(n, q, kind) {
  const N = 1 << n, M = Tensor.zeros(N, N), bit = 1 << (n - 1 - q);
  for (let r = 0; r < N; r++) {
    if (kind === 'X') M.set(r ^ bit, r, C.ONE);
    else M.set(r, r, (r & bit) ? C.real(-1) : C.ONE);
  }
  return M;
}

/** Is W a non-zero number times a Pauli string? (A monomial matrix W[r ⊕ x][r] = c (−1)^{z·r}.) */
function isPauliTimesNumber(W) {
  const N = W.rows, tol = 1e-8;
  let x = -1;
  for (let r = 0; r < N; r++) if (C.abs(W.get(r, 0)) > tol) { x = r; break; }
  if (x < 0) return false;
  const c = W.get(x, 0), mag = C.abs(c);
  for (let col = 0; col < N; col++) {
    for (let r = 0; r < N; r++) {
      const v = W.get(r, col);
      if (r !== (col ^ x)) { if (C.abs(v) > tol) return false; continue; }
      const ratio = C.div(v, c);                       // must be ±1
      if (Math.abs(Math.abs(ratio[0]) - 1) > tol || Math.abs(ratio[1]) > tol || Math.abs(C.abs(v) - mag) > tol) return false;
    }
  }
  // the signs must be a character r ↦ (−1)^{z·r}: multiplicative over ⊕
  const sign = col => Math.sign(C.div(W.get(col ^ x, col), c)[0]);
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (sign(a ^ b) !== sign(a) * sign(b)) return false;
  return true;
}

/** Is V Clifford: does it send each X_q and Z_q to a Pauli string, up to a number? */
function isCliffordMatrix(V, n) {
  const Vd = Tensor.dagger(V);
  for (let q = 0; q < n; q++) for (const k of ['X', 'Z']) {
    if (!isPauliTimesNumber(Tensor.mul(V, Tensor.mul(pauliMatrix(n, q, k), Vd)))) return false;
  }
  return true;
}

/**
 * Level 3 of the Clifford hierarchy (PQS Def. 6.5.1): U P U† is Clifford for every Pauli string P. It is
 * enough to check the X_q and Z_q, since U (PQ) U† = (U P U†)(U Q U†) and Cliffords are closed under products.
 * The circuit's gates are read as a map (its inputs and outputs left open).
 */
export function levelThree(circ) {
  const n = circ.nQubits;
  if (n > HIER_MAX) return { why: `checking the hierarchy is limited to ${HIER_MAX} qubits` };
  if (circ.columns.some(col => analyzeColumn(col || []).measures.length)) return { why: 'it measures a qubit, so it is not a unitary' };
  const U = circuitTensor({ ...circ, inputs: Array(n).fill('open'), outputs: Array(n).fill('open') });
  if (!U) return { why: 'it has a gate without numbers (a symbolic phase)' };
  const Ud = Tensor.dagger(U);
  for (let q = 0; q < n; q++) for (const k of ['X', 'Z']) {
    const V = Tensor.mul(U, Tensor.mul(pauliMatrix(n, q, k), Ud));
    if (!isCliffordMatrix(V, n)) return { level3: false, witness: `${k}${q}` };
  }
  return { level3: true };
}

/* ---------------- Clifford gates on Paulis (conjugation P ↦ U P U†) ---------------- */

/** Conjugate P by a gate, in place. */
function conj(P, g) {
  const sw = (q, r) => { [P.x[q], P.x[r]] = [P.x[r], P.x[q]]; [P.z[q], P.z[r]] = [P.z[r], P.z[q]]; };
  switch (g.g) {
    case 'H': { const q = g.q; if (P.x[q] && P.z[q]) P.e = (P.e + 2) % 4; [P.x[q], P.z[q]] = [P.z[q], P.x[q]]; break; }   // X↔Z, XZ ↦ ZX = −XZ
    case 'S': { const q = g.q; if (P.x[q]) { P.e = (P.e + 1) % 4; P.z[q] ^= 1; } break; }   // S X S† = i X Z; S (X Z) S† = i X
    case 'X': { if (P.z[g.q]) P.e = (P.e + 2) % 4; break; }
    case 'Z': { if (P.x[g.q]) P.e = (P.e + 2) % 4; break; }
    case 'CNOT': { const { c, t } = g; P.x[t] ^= P.x[c]; P.z[c] ^= P.z[t]; break; }
    case 'CZ': { const { a, b } = g; if (P.x[a] && P.x[b]) P.e = (P.e + 2) % 4; P.z[a] ^= P.x[b]; P.z[b] ^= P.x[a]; break; }
    case 'SWAP': sw(g.a, g.b); break;
    default: throw new Error(`not a Clifford gate: ${g.g}`);
  }
}

/** The circuit's Clifford gates in time order, or why it is not Clifford. */
export function cliffordGates(circ) {
  const out = [];
  // Z(θ) = diag(1, e^{iθ}) is exactly S^k when θ = kπ/2, and X(θ) = H Z(θ) H
  const quarters = cell => { const p = Phase.parse(cell.param ?? ''); if (!p) return null; const k = (2 * p.num) / p.den; return Number.isInteger(k) ? ((k % 4) + 4) % 4 : null; };
  const one = (q, gate, cell) => {
    if (gate === 'P' || gate === 'XP') {
      const k = quarters(cell);
      if (k === null) return false;
      if (gate === 'XP') out.push({ g: 'H', q });
      for (let i = 0; i < k; i++) out.push({ g: 'S', q });
      if (gate === 'XP') out.push({ g: 'H', q });
      return true;
    }
    switch (gate) {
      case 'H': case 'S': case 'X': case 'Z': out.push({ g: gate, q }); return true;
      case 'Sdg': out.push({ g: 'S', q }, { g: 'S', q }, { g: 'S', q }); return true;
      case 'Y': out.push({ g: 'X', q }, { g: 'Z', q }); return true;      // Y ∝ X Z (the global phase does not act)
      default: return false;
    }
  };
  for (let t = 0; t < circ.columns.length; t++) {
    const a = analyzeColumn(circ.columns[t] || []);
    if (a.measures.length) return { why: `step ${t + 1} measures a qubit` };
    for (const { q, anti } of a.controls) if (anti) out.push({ g: 'X', q });
    if (a.swaps.length === 2) {
      if (a.controls.length) return { why: `step ${t + 1} is a controlled swap, which is not Clifford` };
      out.push({ g: 'SWAP', a: a.swaps[0], b: a.swaps[1] });
    }
    for (const { q, cell } of a.targets) {
      const c = a.controls;
      if (!c.length) { if (!one(q, cell.gate, cell)) return { why: `step ${t + 1} has ${cell.gate === 'P' || cell.gate === 'XP' || cell.gate === 'RY' ? `${cell.gate === 'P' ? 'Z' : cell.gate === 'XP' ? 'X' : 'Ry'}(${cell.param})` : cell.gate} on qubit ${q}, which is not a Clifford gate` }; continue; }
      if (c.length === 1 && cell.gate === 'X') out.push({ g: 'CNOT', c: c[0].q, t: q });
      else if (c.length === 1 && cell.gate === 'Z') out.push({ g: 'CZ', a: c[0].q, b: q });
      else if (c.length === 1 && cell.gate === 'Y') out.push({ g: 'S', q }, { g: 'S', q }, { g: 'S', q }, { g: 'CNOT', c: c[0].q, t: q }, { g: 'S', q });
      else return { why: `step ${t + 1} has a ${c.length > 1 ? `gate with ${c.length} controls` : `controlled ${cell.gate}`}, which is not Clifford` };
    }
    for (const { q, anti } of a.controls) if (anti) out.push({ g: 'X', q });
  }
  return { gates: out };
}

/** Where the circuit sends each X_q and Z_q: U X_q U†, U Z_q U†. */
export function tableauOf(circ) {
  const r = cliffordGates(circ);
  if (r.why) return r;
  const n = circ.nQubits, X = [], Z = [];
  for (let q = 0; q < n; q++) {
    const px = id(n); px.x[q] = 1; const pz = id(n); pz.z[q] = 1;
    for (const g of r.gates) { conj(px, g); conj(pz, g); }
    X.push(px); Z.push(pz);
  }
  return { n, X, Z, gates: r.gates };
}

/** U P U†, from the tableau: P = i^e Π X_q^{x_q} Z_q^{z_q}, each factor replaced by its image. */
export function push(tab, P) {
  let R = id(tab.n); R.e = P.e;
  for (let q = 0; q < tab.n; q++) {
    if (P.x[q]) R = mul(R, tab.X[q]);
    if (P.z[q]) R = mul(R, tab.Z[q]);
  }
  return R;
}

/** Each fixed input's own stabiliser: |0⟩ Z, |1⟩ −Z, |+⟩ X, |−⟩ −X, |+i⟩ Y, |−i⟩ −Y (as i^e X^x Z^z, Y = i X Z). */
const OWN = { '0': [0, 1, 0], '1': [0, 1, 2], '+': [1, 0, 0], '-': [1, 0, 2], '+i': [1, 1, 1], '-i': [1, 1, 3] };

/** The stabilisers of the state made from fixed inputs: U g U† for the inputs' own. */
export function stabilisersOf(circ) {
  const n = circ.nQubits, ins = circ.inputs || [];
  const open = [...Array(n).keys()].filter(q => (ins[q] || 'open') === 'open');
  if (open.length) return { why: `qubit ${open[0]} has an open input: the circuit is a map, not a state` };
  const magic = [...Array(n).keys()].find(q => !OWN[ins[q]]);
  if (magic !== undefined) return { why: `qubit ${magic} starts in |${ins[magic]}⟩, which is not a stabiliser state: no Pauli string fixes it`, magic };
  const tab = tableauOf(circ);
  if (tab.why) return tab;
  const gens = ins.map((s, q) => {
    const P = id(n), [x, z, e] = OWN[s];
    P.x[q] = x; P.z[q] = z; P.e = e;
    return push(tab, P);
  });
  return { n, generators: gens, reduced: reduce(gens) };
}

/**
 * The generators in a reduced (row echelon) form: Gaussian elimination over
 * the X part, then the Z part — the same group, its generators as simple as
 * the elimination makes them.
 */
export function reduce(gens) {
  const G = gens.map(copy), n = G.length ? G[0].x.length : 0;
  let r = 0;
  for (const part of ['x', 'z']) {
    for (let q = 0; q < n && r < G.length; q++) {
      const p = G.findIndex((P, i) => i >= r && P[part][q]);
      if (p < 0) continue;
      [G[r], G[p]] = [G[p], G[r]];
      for (let i = 0; i < G.length; i++) if (i !== r && G[i][part][q]) G[i] = mul(G[i], G[r]);
      r++;
    }
  }
  return G;
}

/* ---------------- Measuring every qubit: strong and weak simulation (PQS §5.4.2) ---------------- */

/**
 * What measuring every qubit of a stabiliser state gives (PQS §5.4.2, Prop. 5.4.10).
 * The stabilisers with no X part are ±Z^a, and each says a·x = 0 (for +) or 1 (for −)
 * of every outcome x: together, A x = b. The outcomes are the solutions, all equally
 * likely: a particular solution plus any combination of a basis of A's kernel.
 *   → { n, parities: [{ a, b }], particular, kernel, count: 2^|kernel|,
 *       marginal: P(x_q = 1) for each q (0, ½ or 1) }
 */
export function outcomesOf(st) {
  const n = st.n;
  const parities = reduce(st.generators).filter(P => P.x.every(v => !v)).map(P => ({ a: [...P.z], b: P.e === 2 ? 1 : 0 }));
  // A x = b in reduced row echelon form, by Gaussian elimination over 𝔽₂
  const rows = parities.map(({ a, b }) => [...a, b]), pivots = [];
  let r = 0;
  for (let q = 0; q < n && r < rows.length; q++) {
    const p = rows.findIndex((R, i) => i >= r && R[q]);
    if (p < 0) continue;
    [rows[r], rows[p]] = [rows[p], rows[r]];
    for (let i = 0; i < rows.length; i++) if (i !== r && rows[i][q]) rows[i] = rows[i].map((v, j) => v ^ rows[r][j]);
    pivots.push(q); r++;
  }
  const particular = Array(n).fill(0);
  pivots.forEach((q, i) => { particular[q] = rows[i][n]; });
  const kernel = [...Array(n).keys()].filter(q => !pivots.includes(q)).map(f => {
    const v = Array(n).fill(0); v[f] = 1;
    pivots.forEach((q, i) => { v[q] = rows[i][f]; });
    return v;
  });
  const marginal = particular.map((v, q) => kernel.some(k => k[q]) ? 0.5 : v);
  return { n, parities, particular, kernel, count: 2 ** kernel.length, marginal };
}

/** k outcomes drawn as Prop. 5.4.10 draws them: the particular solution plus random kernel bits. → bit strings, q0 first */
export function sampleOutcomes(out, k, rand = Math.random) {
  return Array.from({ length: k }, () => {
    const x = [...out.particular];
    for (const v of out.kernel) if (rand() < 0.5) v.forEach((b, q) => { x[q] ^= b; });
    return x.join('');
  });
}

/** Every outcome, when there are at most `max` of them (strong simulation lists them all). → bit strings | null */
export function allOutcomes(out, max = 16) {
  if (out.count > max) return null;
  return Array.from({ length: out.count }, (_, m) => {
    const x = [...out.particular];
    out.kernel.forEach((v, j) => { if ((m >> j) & 1) v.forEach((b, q) => { x[q] ^= b; }); });
    return x.join('');
  }).sort();
}

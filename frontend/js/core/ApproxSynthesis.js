/**
 * ApproxSynthesis — approximating any one-qubit gate by H and T gates: the
 * brute-force search over all words up to a T-count, and the Solovay–Kitaev
 * algorithm (Dawson and Nielsen's version).
 *
 * Gates are taken up to a global phase, so a gate is a unit quaternion
 * q = (w, x, y, z) up to sign, standing for w·I − i(x X + y Y + z Z) in SU(2).
 * It turns the Bloch sphere by θ = 2·acos|w| about the axis (x, y, z). The
 * product of quaternions is the product of matrices.
 *
 * Distance: ε(U, V) = min over phases φ of ‖U − e^{iφ}V‖ (the operator norm),
 * which for quaternions p, q is √(2 − 2|p·q|). The Bloch sphere needs a turn of
 * 4·asin(ε/2) to take one to the other.
 *
 * Words of H and T, by T-count: every Clifford+T gate is exactly one word of
 * the Matsumoto–Amano normal form Tᵃ(HT | SHT)* C (a = 0 or 1), with C one of the 24
 * one-qubit Cliffords (up to phase), and its T-count is its number of T's
 * (Matsumoto and Amano 2008). So the words up to T-count n are listed once
 * each, with no search for duplicates: 24 with no T, and 72·2ⁿ⁻¹ with n.
 *
 *   quatOf(U)                the quaternion of a 2 × 2 unitary ([re, im] entries), its phase dropped
 *   gateQuat(g)              the quaternion of a gate id (H, X, Y, Z, S, Sdg, T, Tdg, id)
 *   wordQuat(gates)          the quaternion of gates in time order
 *   dist(p, q)               ε, as above
 *   blochTurn(eps)           the Bloch-sphere angle of a distance ε
 *   rotationOf(q)            { angle, axis }: the turn of the Bloch sphere
 *   apply(q, v)              the Bloch vector v turned by q
 *   CLIFFORDS                the 24 Cliffords: { q, gates } (shortest words over H, S, S†, X, Z: no Y, which
 *                            exercises that ask for H, X, Z, S, S†, T, T† do not allow; Y is XZ up to a phase)
 *   eachWord(n, f)           f(q, code) for every word up to T-count n
 *   wordGates(code)          a word's gates, in time order
 *   bestWords(U, n)          for each T-count k ≤ n, the word nearest U: [{ k, eps, gates, q }]
 *   baseNet(n)               the words up to T-count n, packed, for nearest()
 *   nearest(net, q)          { q, gates, eps }: the word of the net nearest q
 *   groupCommutator(q)       { v, w } with v w v† w† = q (balanced: v and w turn by the same angle)
 *   solovayKitaev(U, depth, { net }) → the approximations U₀ … U_depth, each
 *                            { q, gates, eps, tCount, delta, phi } (see below)
 *   simplify(gates)          adjacent inverses cancelled and phases merged (same map)
 *   tCount(gates)
 */

const S2 = Math.SQRT1_2;
const c8 = Math.cos(Math.PI / 8), s8 = Math.sin(Math.PI / 8);

/** Hamilton product: the quaternion of the matrix product p·q. */
export const mul = (p, q) => [
  p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3],
  p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2],
  p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1],
  p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0],
];
export const conj = q => [q[0], -q[1], -q[2], -q[3]];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3];
const norm = q => { const n = Math.hypot(...q); return q.map(v => v / n); };
const ID = [1, 0, 0, 0];

const GATES = {
  id: ID,
  H: [0, S2, 0, S2],
  X: [0, 1, 0, 0], Y: [0, 0, 1, 0], Z: [0, 0, 0, 1],
  S: [S2, 0, 0, S2], Sdg: [S2, 0, 0, -S2],
  T: [c8, 0, 0, s8], Tdg: [c8, 0, 0, -s8],
};
const INVERSE = { H: 'H', X: 'X', Y: 'Y', Z: 'Z', S: 'Sdg', Sdg: 'S', T: 'Tdg', Tdg: 'T', id: 'id' };

export function gateQuat(g) { return GATES[g] || null; }

/** Gates in time order (the first one acts first) as one quaternion. */
export function wordQuat(gates) {
  let q = ID;
  for (const g of gates) q = mul(GATES[g], q);
  return norm(q);
}

/** The quaternion of a 2 × 2 unitary, entries [re, im] in rows: U = [[a, b], [c, d]]. */
export function quatOf(U) {
  let [[a, b], [c, d]] = U;
  // divide by √det so that det = 1
  const det = [a[0] * d[0] - a[1] * d[1] - (b[0] * c[0] - b[1] * c[1]), a[0] * d[1] + a[1] * d[0] - (b[0] * c[1] + b[1] * c[0])];
  const r = Math.sqrt(Math.hypot(...det)), t = Math.atan2(det[1], det[0]) / 2;
  const k = [Math.cos(-t) / r, Math.sin(-t) / r];
  const m = z => [z[0] * k[0] - z[1] * k[1], z[0] * k[1] + z[1] * k[0]];
  [a, b, c, d] = [a, b, c, d].map(m);
  // a = w − iz, b = −y − ix, c = y − ix, d = w + iz
  return norm([(a[0] + d[0]) / 2, -(b[1] + c[1]) / 2, (c[0] - b[0]) / 2, (d[1] - a[1]) / 2]);
}

/** ε = min over phases of the operator-norm distance. */
export const dist = (p, q) => Math.min(
  Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2], p[3] - q[3]),
  Math.hypot(p[0] + q[0], p[1] + q[1], p[2] + q[2], p[3] + q[3]));   // ‖p ∓ q‖² = 2 ∓ 2 p·q, without the rounding of 1 − |p·q|
/** The turn of the Bloch sphere that takes one gate to another ε away. */
export const blochTurn = eps => 4 * Math.asin(Math.min(1, eps / 2));

/** The turn of the Bloch sphere a gate makes: angle in [0, π], and a unit axis. */
export function rotationOf(q) {
  const s = q[0] < 0 ? -1 : 1;
  const w = Math.min(1, s * q[0]), v = [s * q[1], s * q[2], s * q[3]], n = Math.hypot(...v);
  return { angle: 2 * Math.acos(w), axis: n < 1e-12 ? [0, 0, 1] : v.map(c => c / n) };
}

/** The Bloch vector v turned by q (v' = v + 2w(u × v) + 2u × (u × v)). */
export function apply(q, v) {
  const [w, x, y, z] = q;
  const cx = y * v[2] - z * v[1], cy = z * v[0] - x * v[2], cz = x * v[1] - y * v[0];
  return [v[0] + 2 * (w * cx + y * cz - z * cy), v[1] + 2 * (w * cy + z * cx - x * cz), v[2] + 2 * (w * cz + x * cy - y * cx)];
}

/* ---------------- The 24 Cliffords ---------------- */

const key = q => {
  const i = q.findIndex(v => Math.abs(v) > 1e-9), s = q[i] < 0 ? -1 : 1;
  return q.map(v => Math.round(s * v * 1e6) + 0).join(',');
};
/** The 24 one-qubit Cliffords up to phase, each with a shortest word (fewest gates, then fewest H). */
export const CLIFFORDS = (() => {
  const seen = new Map([[key(ID), { q: ID, gates: [] }]]);
  let frontier = [seen.get(key(ID))];
  while (frontier.length) {
    const next = [];
    for (const c of frontier) for (const g of ['S', 'Sdg', 'X', 'Z', 'H']) {
      const q = mul(GATES[g], c.q), k = key(q);
      if (!seen.has(k)) { const e = { q, gates: [...c.gates, g] }; seen.set(k, e); next.push(e); }
    }
    frontier = next;
  }
  if (seen.size !== 24) throw new Error(`ApproxSynthesis: ${seen.size} Cliffords, not 24`);
  return [...seen.values()];
})();

/* ---------------- All words up to a T-count ---------------- */

// syllables, as matrix products: HT and SHT (read left to right; the rightmost acts first)
const HT = mul(GATES.H, GATES.T), SHT = mul(GATES.S, HT);

/**
 * Every word Tᵃ(HT | SHT)^m C with T-count ≤ n, once each: f(q, code), where code = { t, m, bits, c }
 * (t: the leading T; m syllables; bit i of bits: syllable i is SHT; c: the Clifford's index). f may return
 * true to stop.
 */
export function eachWord(n, f) {
  const visitCliffords = (P, code) => {
    for (let c = 0; c < 24; c++) if (f(mul(P, CLIFFORDS[c].q), { ...code, c })) return true;
    return false;
  };
  const walk = (P, t, m, bits, left) => {
    if (visitCliffords(P, { t, m, bits })) return true;
    if (left === 0) return false;
    return walk(mul(P, HT), t, m + 1, bits, left - 1) || walk(mul(P, SHT), t, m + 1, bits | (1 << m), left - 1);
  };
  if (walk(ID, 0, 0, 0, n)) return;
  if (n >= 1) walk(GATES.T, 1, 0, 0, n - 1);
}

/** A word's gates in time order (the matrix product read right to left). */
export function wordGates({ t, m, bits, c }) {
  const product = [];                                     // left to right, as in the matrix product
  if (t) product.push('T');
  for (let i = 0; i < m; i++) product.push(...((bits >> i) & 1 ? ['S', 'H', 'T'] : ['H', 'T']));
  return [...CLIFFORDS[c].gates, ...product.reverse()];
}

/**
 * For each T-count k = 0, …, n, the word of T-count at most k nearest U (a quaternion or a 2 × 2 unitary):
 * [{ k, eps, gates, q }]. The search visits every word, 72·2ⁿ of them, about.
 */
export function bestWords(U, n) {
  const target = Array.isArray(U[0]) ? quatOf(U) : U;
  const best = Array.from({ length: n + 1 }, (_, k) => ({ k, dot: -1, code: null, tk: 0 }));
  // the left factor P of P·C: |(P·C)·u| = |C·(P†·u)|, so one product per prefix, then 24 dots
  const visit = (P, t, m, bits) => {
    const r = mul(conj(P), target), tk = t + m;
    let bd = -1, bc = 0;
    for (let c = 0; c < 24; c++) { const d = Math.abs(dot(CLIFFORDS[c].q, r)); if (d > bd) { bd = d; bc = c; } }
    if (bd > best[tk].dot) best[tk] = { k: tk, dot: bd, code: { t, m, bits, c: bc }, tk };
  };
  const walk = (P, t, m, bits, left) => {
    visit(P, t, m, bits);
    if (left === 0) return;
    walk(mul(P, HT), t, m + 1, bits, left - 1);
    walk(mul(P, SHT), t, m + 1, bits | (1 << m), left - 1);
  };
  walk(ID, 0, 0, 0, n);
  if (n >= 1) walk(GATES.T, 1, 0, 0, n - 1);
  // at most k: carry the best forward
  const out = [];
  let run = null;
  for (const b of best) {
    if (!run || b.dot > run.dot) run = b;
    const gates = wordGates(run.code);
    const q = wordQuat(gates);
    out.push({ k: b.k, tCount: run.tk, eps: dist(q, target), gates, q });
  }
  return out;
}

/* ---------------- Solovay–Kitaev ---------------- */

/** The words up to T-count n, packed for nearest(). */
export function baseNet(n) {
  const qs = [], codes = [];
  eachWord(n, (q, code) => { qs.push(...q); codes.push(code); });
  return { n, q: Float64Array.from(qs), codes, size: codes.length };
}

/** The word of the net nearest q. */
export function nearest(net, q) {
  const a = net.q;
  let bd = -1, bi = 0;
  for (let i = 0, o = 0; i < net.size; i++, o += 4) {
    const d = Math.abs(a[o] * q[0] + a[o + 1] * q[1] + a[o + 2] * q[2] + a[o + 3] * q[3]);
    if (d > bd) { bd = d; bi = i; }
  }
  const gates = wordGates(net.codes[bi]), w = wordQuat(gates);
  return { q: w, gates, eps: dist(w, q) };
}

const rot = (angle, axis) => { const s = Math.sin(angle / 2); return [Math.cos(angle / 2), s * axis[0], s * axis[1], s * axis[2]]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The rotation taking the unit vector a to the unit vector b, the short way. */
function turnTo(a, b) {
  const c = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  let ax = cross(a, b), n = Math.hypot(...ax);
  if (n < 1e-12) {
    if (c > 0) return ID;
    ax = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]); n = Math.hypot(...ax);
  }
  return rot(Math.acos(c), ax.map(v => v / n));
}

/**
 * A balanced group commutator: v, w with v·w·v†·w† = q (up to sign), both turning the Bloch sphere by the same
 * angle φ. If q turns it by θ, then sin(θ/2) = 2 sin²(φ/2) √(1 − sin⁴(φ/2)), so φ = 2 asin √(sin(θ/4)), about
 * √(2θ) for small θ: v and w are much bigger turns than q, and that is the point (Dawson and Nielsen 2006, §3).
 */
export function groupCommutator(q) {
  const { angle: theta, axis } = rotationOf(q);
  const phi = 2 * Math.asin(Math.sqrt(Math.sin(theta / 4)));
  const V = rot(phi, [1, 0, 0]), W = rot(phi, [0, 1, 0]);
  const C = mul(mul(V, W), mul(conj(V), conj(W)));
  const S = turnTo(rotationOf(C).axis, axis), Sc = conj(S);
  return { v: mul(mul(S, V), Sc), w: mul(mul(S, W), Sc), theta, phi };
}

/** Gates in time order of a word's adjoint. */
const dagger = gates => gates.slice().reverse().map(g => INVERSE[g]);

/**
 * Solovay–Kitaev: U₀ is the word of the base net nearest U, and
 *   U_n = V W V† W† U_{n−1},
 * where Δ = U U_{n−1}† is what U_{n−1} gets wrong, Δ = v w v† w† is its balanced group commutator, and V, W
 * approximate v, w at level n − 1. Errors in V and W mostly cancel in the commutator, so if level n − 1 is good
 * to ε, level n is good to about c·ε^{3/2}; and each level is about five times as long.
 *
 * Returns the approximations U₀ … U_depth of U itself: { q, gates, eps, tCount, delta, phi, deltaQ, v, w }, where
 * delta is the angle Δ turns the Bloch sphere by, phi the angle of v and w, and deltaQ, v, w their quaternions
 * (none of them for U₀).
 */
export function solovayKitaev(U, depth, { net } = {}) {
  const target = Array.isArray(U[0]) ? quatOf(U) : U;
  const base = net || baseNet(8);
  const sk = (q, n) => {
    if (n === 0) return nearest(base, q);
    const prev = sk(q, n - 1);
    return step(q, prev, n).approx;
  };
  const step = (q, prev, n) => {
    const delta = mul(q, conj(prev.q));
    const { v, w, theta, phi } = groupCommutator(delta);
    const V = sk(v, n - 1), W = sk(w, n - 1);
    // time order: U_{n−1} first, then W†, V†, W, V
    const gates = [...prev.gates, ...dagger(W.gates), ...dagger(V.gates), ...W.gates, ...V.gates];
    const qq = norm(mul(mul(mul(V.q, W.q), mul(conj(V.q), conj(W.q))), prev.q));
    return { approx: { q: qq, gates, eps: dist(qq, q) }, theta, phi, delta, v, w };
  };
  const out = [];
  let cur = nearest(base, target);
  out.push({ ...cur, level: 0, tCount: tCount(cur.gates) });
  for (let n = 1; n <= depth; n++) {
    const s = step(target, cur, n);
    cur = s.approx;
    out.push({ ...cur, level: n, tCount: tCount(cur.gates), delta: s.theta, phi: s.phi, deltaQ: s.delta, v: s.v, w: s.w });
  }
  return out;
}

/* ---------------- Little helpers ---------------- */

export const tCount = gates => gates.reduce((n, g) => n + (g === 'T' || g === 'Tdg' ? 1 : 0), 0);

const PHASE8 = { id: 0, T: 1, S: 2, Z: 4, Sdg: 6, Tdg: 7 };            // diagonal gates as eighths of a turn
const FROM8 = [[], ['T'], ['S'], ['S', 'T'], ['Z'], ['Z', 'T'], ['Sdg'], ['Tdg']];
/** The same map, shorter: runs of diagonal gates merged (T T = S, …), and H H, X X, Y Y cancelled. */
export function simplify(gates) {
  const out = [];
  let phase = 0;                                          // a run of diagonal gates waiting to be written
  const flush = () => { out.push(...FROM8[((phase % 8) + 8) % 8]); phase = 0; };
  for (const g of gates) {
    if (g in PHASE8) { phase += PHASE8[g]; continue; }
    flush();
    if (out.length && out[out.length - 1] === g && (g === 'H' || g === 'X' || g === 'Y')) { out.pop(); continue; }
    out.push(g);
  }
  flush();
  // a flush can make new neighbors (H T⁸ H): go again until nothing changes
  return out.length < gates.length ? simplify(out) : out;
}

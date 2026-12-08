/**
 * NiceNumbers — complex numbers written the way people write them:
 * 1/√2 rather than 0.7071, i/2 rather than 0.5i, and a matrix with a common
 * factor taken out (H = 1/√2 · [[1, 1], [1, −1]]).
 *
 * Only exact-looking values get a closed form: p/q, p/(q√2) and p√2/q,
 * p/(q√3) and p√3/q, for small p and q. Anything else is a decimal.
 */
import C from './Complex.js';

const EPS = 1e-9;
const MAX_DEN = 16, MAX_NUM = 16;

/** p/q for x, if it is one with small p and q. */
function rational(x) {
  for (let q = 1; q <= MAX_DEN; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p) <= MAX_NUM * q && Math.abs(x * q - p) < EPS * q) return [p, q];
  }
  return null;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** Decimal text: up to 4 places, trailing zeros dropped. */
export function decimal(x) {
  if (Math.abs(x - Math.round(x)) < EPS) return String(Math.round(x));
  return x.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
}

/**
 * A real number, exactly if it looks exact: "1/2", "1/√2", "√3/2", "1/(2√2)",
 * otherwise a decimal. The sign is a proper minus (−).
 */
export function niceReal(x) {
  if (Math.abs(x) < EPS) return '0';
  const sign = x < 0 ? '−' : '';
  const a = Math.abs(x);
  const r = rational(a);
  if (r) return sign + (r[1] === 1 ? String(r[0]) : `${r[0]}/${r[1]}`);
  for (const s of [2, 3, 6]) {
    const root = `√${s}`;
    // a = p/(q√s): written with the root below when p = 1 (1/√2, 1/(2√2))
    const below = rational(a * Math.sqrt(s));
    if (below && below[0] === 1) return sign + (below[1] === 1 ? `1/${root}` : `1/(${below[1]}${root})`);
    // a = p√s/q
    const above = rational(a / Math.sqrt(s));
    if (above) return sign + `${above[0] === 1 ? '' : above[0]}${root}${above[1] === 1 ? '' : '/' + above[1]}`;
  }
  return sign + decimal(a);
}

/** b·i written nicely: "i", "−i", "i/2", "i/√2", "√3i/2", "0.25i". */
function niceImag(b) {
  const t = niceReal(b);
  const sign = t.startsWith('−') ? '−' : '';
  const body = sign ? t.slice(1) : t;
  if (body === '1') return `${sign}i`;
  const k = body.indexOf('/');
  if (k < 0) return `${sign}${body}i`;
  const num = body.slice(0, k), den = body.slice(k + 1);
  return `${sign}${num === '1' ? '' : num}i/${den}`;
}

/** A complex number: "1/√2", "−i/2", "1/2 + i/2", "0.3 − 0.1i". */
export function niceComplex(z) {
  const [a, b] = z;
  const ra = Math.abs(a) < EPS, rb = Math.abs(b) < EPS;
  if (rb) return niceReal(a);
  if (ra) return niceImag(b);
  const im = niceImag(Math.abs(b));
  return `${niceReal(a)} ${b < 0 ? '−' : '+'} ${im}`;
}

/** Is the text an exact form (not a decimal)? */
const exactText = t => !/\./.test(t);

/**
 * A common factor to take out of a list of complex entries: the size every
 * non-zero entry shares, when that is not 1 and has an exact form (1/√2, 1/2,
 * …); otherwise the smallest |entry| when every entry is then a small integer
 * (or i times one).
 * @returns {{ factor: number, text: string }|null}
 */
export function commonFactor(entries) {
  const sizes = entries.map(C.abs).filter(m => m > EPS);
  if (!sizes.length) return null;
  // the non-zero real and imaginary parts (so 1/2 + i/2 and 1/2 share 1/2)
  const parts = entries.flatMap(z => z).map(Math.abs).filter(v => v > EPS);
  const tryFactor = f => {
    if (Math.abs(f - 1) < EPS) return null;
    const text = niceReal(f);
    if (!exactText(text)) return null;
    const ok = entries.every(z => {
      const w = [z[0] / f, z[1] / f];
      return [w[0], w[1]].every(v => Math.abs(v - Math.round(v)) < 1e-7);
    });
    // a rational factor only when every entry is ± it (H⊗H = 1/2·[±1]); [1, 1/2] stays as it is
    const same = parts.every(v => Math.abs(v - f) < EPS);
    return ok && (text.includes('√') || same) ? { factor: f, text } : null;
  };
  const candidates = [Math.min(...sizes), Math.min(...parts)];
  for (const f of candidates) { const r = tryFactor(f); if (r) return r; }
  // integers with a common divisor > 1 are left alone (that is not "clearer")
  return null;
}

/**
 * A matrix's entries as text, with a common factor taken out where there is
 * one: { factor: '1/√2' | null, cells: string[][] }.
 * @param {{ rows: number, cols: number, get: (i: number, j: number) => [number, number] }} M
 */
export function niceMatrix(M) {
  const entries = [];
  for (let i = 0; i < M.rows; i++) for (let j = 0; j < M.cols; j++) entries.push(M.get(i, j));
  const f = commonFactor(entries);
  const cells = [];
  for (let i = 0; i < M.rows; i++) {
    const row = [];
    for (let j = 0; j < M.cols; j++) {
      const z = M.get(i, j);
      row.push(niceComplex(f ? [z[0] / f.factor, z[1] / f.factor] : z));
    }
    cells.push(row);
  }
  return { factor: f ? f.text : null, cells };
}

/** A phase as a multiple of π where it is one: "0", "π/2", "−3π/4"; otherwise radians. */
export function nicePhase(z) {
  const t = C.arg(z) / Math.PI;
  for (const den of [1, 2, 3, 4, 6, 8, 12, 16]) {
    const num = Math.round(t * den);
    if (Math.abs(t * den - num) < 1e-6) {
      if (num === 0) return '0';
      const g = gcd(num, den), n = num / g, d = den / g;
      return `${n === 1 ? '' : n === -1 ? '−' : n < 0 ? '−' + -n : n}π${d === 1 ? '' : '/' + d}`;
    }
  }
  return `${decimal(C.arg(z))} rad`;
}

/** The degrees, anticlockwise from 0 ≤ θ < 360, of a phase (circle notation's dial). */
export const phaseDegrees = z => ((C.arg(z) * 180 / Math.PI) % 360 + 360) % 360;

/** A probability as a percentage: 0, 0.42%, 37.5%, 100%. */
export const percent = p => (p < 1e-12 ? '0' : p > 1 - 1e-12 ? '100%' : `${(100 * p).toFixed(p < 0.01 ? 2 : 1)}%`);

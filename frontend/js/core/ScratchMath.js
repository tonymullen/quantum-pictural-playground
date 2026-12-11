/**
 * ScratchMath — the Scratchpad's calculator: no DOM, so it can be tested on its own.
 *
 * A Scratchpad line is LaTeX in the notation of quantum computing (kets, bras, ⊗, †, Pauli and Clifford gates,
 * matrices written with \begin{pmatrix}). Each line is one of
 *   a definition   A := \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix},  |\psi\rangle := \frac{1}{\sqrt2}(|0\rangle + |1\rangle),
 *                  \theta := \pi/4      (also \coloneqq; later lines can use the name)
 *   an equation    H|0\rangle = |+\rangle        (any number of sides: a = b = c)
 *   an expression  (H \otimes I)|00\rangle
 * Definitions apply to the lines below them, as in a notebook.
 *
 *   readLine(src)                → { kind: 'def', name, rhs } | { kind: 'eq', sides } | { kind: 'expr', src } | { kind: 'empty' }
 *   definitionsBefore(lines, k)  → Defs (from lines 0 … k−1)
 *   evaluate(src, defs)          → { value: Tensor } | { missing: [names] } | { error }
 *   checkEquation(sides, defs)   → { verdict: 'true' | 'false' | 'up-to' | 'unknown', text, factor? }
 *   resultLatex(T)               → { latex, matrixLatex?, diracLatex? }   (how to write a value)
 *   operationsFor(T)             → [{ id, label, group }]   what can be done with a value
 *   runOperation(id, src, defs)  → { line } | { error }      the line to write below, e.g. "\det(A) = -2"
 */
import parseDirac, { ParseError } from './DiracParser.js';
import evalDirac, { DiracEvalError } from './DiracEval.js';
import Tensor from './Tensor.js';
import C from './Complex.js';
import { latexToUnicode } from './LatexSymbols.js';
import { niceComplex } from './NiceNumbers.js';
import { tensorToLatex } from './DiagramToDirac.js';
import { matrixKinds } from './LinAlg.js';
import * as MF from './MatrixFunctions.js';

/* ---------------- Reading a line ---------------- */

/** Split at a top-level separator (not inside braces, brackets or parentheses). */
export function splitTop(src, seps) {
  const out = []; let depth = 0, cur = '', i = 0;
  while (i < src.length) {
    const ch = src[i];
    if ('{[('.includes(ch)) depth++;
    else if ('}])'.includes(ch)) depth--;
    const sep = depth === 0 && seps.find(s => src.startsWith(s, i) && !(s === '=' && (src[i - 1] === ':' || src[i - 1] === '\\')));
    if (sep) { out.push(cur); cur = ''; i += sep.length; continue; }
    cur += ch; i++;
  }
  out.push(cur);
  return out.map(s => s.trim());
}

export function readLine(src) {
  const s = String(src || '').trim();
  if (!s) return { kind: 'empty' };
  const def = splitTop(s, [':=', '\\coloneqq']);
  if (def.length === 2 && def[0]) return { kind: 'def', name: def[0], rhs: def[1] };
  const sides = splitTop(s, ['=']);
  if (sides.length >= 2 && sides.every(x => x)) return { kind: 'eq', sides };
  return { kind: 'expr', src: s };
}

/**
 * What people type in a scratchpad, made readable to the Dirac parser: multi-letter gate names (CNOT, CZ,
 * SWAP, Id) as \mathrm{…}, and i before a capital letter as a number (iZ is i·Z, as physicists write it).
 */
export function normalizeInput(src) {
  return String(src)
    .replace(/(^|[^\\a-zA-Z{])(CNOT|CX|CZ|SWAP|Id)(?![a-zA-Z])/g, '$1\\mathrm{$2}')
    .replace(/(^|[^\\a-zA-Z])i(?=[A-Z])/g, '$1i\\,');
}

/* ---------------- Definitions ---------------- */

/** Names a definition can give: a ket |ψ⟩, or an operator or number named by a letter (A, U, θ, \phi_1, …). */
function definedName(lhs) {
  let ast;
  try { ast = parseDirac(normalizeInput(lhs)); } catch { return null; }
  if (ast.type === 'ket') return { kind: 'ket', key: latexToUnicode(ast.label) };
  if (ast.type === 'operator') return { kind: 'op', key: ast.name };
  return null;
}

export class Defs {
  constructor() { this.kets = new Map(); this.ops = new Map(); }
  clone() { const d = new Defs(); this.kets.forEach((v, k) => d.kets.set(k, v)); this.ops.forEach((v, k) => d.ops.set(k, v)); return d; }
  /** The lookup DiracEval takes (it asks for ψ or \psi; both are tried). */
  symbols(extra = null) {
    const get = (map, n) => map.get(n) || map.get(latexToUnicode(n)) || null;
    return {
      ket: n => get(this.kets, n),
      bra: n => { const k = get(this.kets, n); return k ? Tensor.dagger(k) : null; },
      op: n => get(this.ops, n) || (extra ? extra(n) : null),
    };
  }
}

export function definitionsBefore(lines, k) {
  const defs = new Defs();
  for (let i = 0; i < k && i < lines.length; i++) {
    const r = readLine(lines[i]);
    if (r.kind !== 'def') continue;
    const name = definedName(r.name);
    const v = name && evaluate(r.rhs, defs);
    if (!name || !v.value) continue;
    (name.kind === 'ket' ? defs.kets : defs.ops).set(name.key, v.value);
  }
  return defs;
}

/* ---------------- Evaluating ---------------- */

const KNOWN_OPS = new Set(['H', 'X', 'Y', 'Z', 'S', 'T', 'I', 'Id', 'CNOT', 'CX', 'CZ', 'SWAP', 'ρ']);
const KNOWN_KET = /^([01+-]+|\\?Phi\^[+-]|\\?Psi\^[+-]|Φ\^[+-]|Ψ\^[+-])$/;

/** The names in an expression that have no value: operators that are not gates, and kets that are not basis kets. */
function freeNames(ast, out = new Set()) {
  if (!ast || typeof ast !== 'object') return out;
  if (ast.type === 'operator' && !KNOWN_OPS.has(ast.name)) out.add(ast.name);
  if (ast.type === 'ket' || ast.type === 'bra') { const l = ast.label; if (!KNOWN_KET.test(l)) out.add(`|${latexToUnicode(l)}⟩`); }
  if (ast.type === 'braket') for (const l of [ast.braLabel, ast.ketLabel]) if (!KNOWN_KET.test(l)) out.add(`|${latexToUnicode(l)}⟩`);
  for (const v of Object.values(ast)) {
    if (Array.isArray(v)) v.forEach(x => (Array.isArray(x) ? x.forEach(y => freeNames(y, out)) : freeNames(x && x.node ? x.node : x, out)));
    else if (v && typeof v === 'object') freeNames(v, out);
  }
  return out;
}

export function evaluate(src, defs = new Defs(), extra = null) {
  let ast;
  try { ast = parseDirac(normalizeInput(src)); } catch (e) { return { error: e instanceof ParseError ? `Can't read this: ${e.message}` : e.message }; }
  try {
    const value = evalDirac(ast, { symbols: defs.symbols(extra) });
    if (value) return { value };
    const missing = [...freeNames(ast)].filter(n => (n.startsWith('|') ? !defs.kets.has(n.slice(1, -1)) : !defs.ops.has(n)));
    return { missing: missing.length ? missing : ['a symbol'] };
  } catch (e) {
    return { error: e instanceof DiracEvalError ? e.message : `Can't work this out: ${e.message}` };
  }
}

/* ---------------- Equations ---------------- */

/** Names that read as numbers: Greek letters and lower-case letters (not i, e), as in e^{iθ} or α|0⟩ + β|1⟩. */
const scalarName = n => /^[α-ωa-df-hj-z](_.+)?$/.test(n) && n !== 'i' && n !== 'e';

function compare(values) {
  const [a, ...rest] = values;
  let verdict = 'true', factor = null;
  for (const b of rest) {
    if (a.rows !== b.rows || a.cols !== b.cols) return { verdict: 'false', text: `The sides have different shapes (${a.rows}×${a.cols} and ${b.rows}×${b.cols})` };
    if (Tensor.equal(a, b, 1e-9)) continue;
    // proportional?
    let k = -1, best = 0;
    for (let i = 0; i < a.d.length; i++) if (C.abs(a.d[i]) > best) { best = C.abs(a.d[i]); k = i; }
    if (k < 0 || C.abs(b.d[k]) < 1e-12) return { verdict: 'false', text: 'The sides are not equal' };
    const f = C.div(b.d[k], a.d[k]);
    if (!Tensor.equal(Tensor.scale(f, a), b, 1e-8)) return { verdict: 'false', text: 'The sides are not equal' };
    verdict = 'up-to'; factor = f;
  }
  return verdict === 'true' ? { verdict, text: 'True' } : { verdict, factor, text: `Equal up to a factor of ${niceComplex(factor)}` };
}

export function checkEquation(sides, defs = new Defs()) {
  const first = sides.map(s => evaluate(s, defs));
  const err = first.find(r => r.error);
  if (err) return { verdict: 'unknown', text: err.error };
  if (first.every(r => r.value)) return compare(first.map(r => r.value));
  // free names: numbers can be any value, so try a few (an identity in θ must hold for every θ)
  const missing = [...new Set(first.flatMap(r => r.missing || []))];
  const notScalar = missing.filter(n => !scalarName(n));
  if (notScalar.length) return { verdict: 'unknown', text: `Define ${notScalar.join(', ')} first (with :=) to check this` };
  let rnd = 12345;
  const rand = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
  let result = null;
  for (let trial = 0; trial < 4; trial++) {
    const vals = new Map(missing.map(n => [n, new Tensor(1, 1, [[2 * Math.PI * rand() - Math.PI, 0]])]));
    const rs = sides.map(s => evaluate(s, defs, n => vals.get(n) || vals.get(latexToUnicode(n)) || null));
    if (rs.some(r => !r.value)) return { verdict: 'unknown', text: (rs.find(r => r.error) || {}).error || 'Could not work this out' };
    const c = compare(rs.map(r => r.value));
    if (c.verdict === 'false') return { verdict: 'false', text: `Not true for every value of ${missing.join(', ')}` };
    if (c.verdict === 'up-to' && result && result.verdict === 'up-to' && !C.eq(result.factor, c.factor, 1e-8))
      return { verdict: 'false', text: `Not true for every value of ${missing.join(', ')}: the factor between the sides changes` };
    result = c;
  }
  return { ...result, text: `${result.text} for every value of ${missing.join(', ')} (checked at random values)` };
}

/* ---------------- Writing values ---------------- */

/** "1/√2", "−i/2", "1/2 + i/2" → LaTeX. */
export function niceLatex(t) {
  const term = s => {
    const neg = s.startsWith('−') || s.startsWith('-');
    let b = neg ? s.slice(1) : s;
    const conv = x => x.replace(/√(\d+)/g, '\\sqrt{$1}').replace(/π/g, '\\pi').replace(/^\((.*)\)$/, '$1');
    const k = b.indexOf('/');
    if (k >= 0) { const num = b.slice(0, k) || '1', den = b.slice(k + 1); b = `\\frac{${conv(num)}}{${conv(den)}}`; }
    else b = conv(b);
    return (neg ? '-' : '') + b;
  };
  const m = /^(.*?) ([+−]) (.*)$/.exec(t);
  return m ? `${term(m[1])} ${m[2] === '−' ? '-' : '+'} ${term(m[3])}` : term(t);
}

const scalarLatex = z => niceLatex(niceComplex(z));
const isPow2 = n => n > 1 && (n & (n - 1)) === 0;

function matrixLatex(T) {
  const entries = []; for (let i = 0; i < T.rows; i++) for (let j = 0; j < T.cols; j++) entries.push(T.get(i, j));
  const sizes = entries.map(C.abs).filter(m => m > 1e-12);
  // a common factor 1/√2ᵏ or 1/2ᵏ when it makes every entry a small integer or i times one
  let f = 1;
  for (const cand of [...new Set(sizes)].sort((a, b) => a - b)) {
    const ok = entries.every(z => [z[0] / cand, z[1] / cand].every(v => Math.abs(v - Math.round(v)) < 1e-9 && Math.abs(v) < 10));
    if (ok && Math.abs(cand - 1) > 1e-9) { f = cand; break; }
  }
  const rows = [];
  for (let i = 0; i < T.rows; i++) {
    const row = [];
    for (let j = 0; j < T.cols; j++) { const z = T.get(i, j); row.push(scalarLatex([z[0] / f, z[1] / f])); }
    rows.push(row.join(' & '));
  }
  const body = `\\begin{pmatrix} ${rows.join(' \\\\ ')} \\end{pmatrix}`;
  return f === 1 ? body : `${scalarLatex([f, 0])}${body}`;
}

export function resultLatex(T) {
  if (T.rows === 1 && T.cols === 1) return { latex: scalarLatex(T.get(0, 0)) };
  const m = matrixLatex(T);
  const vec = T.cols === 1 || T.rows === 1;
  if (vec && isPow2(T.rows * T.cols)) {
    const d = tensorToLatex(T);
    if (d && d.latex && d.nTerms <= 8) return { latex: d.latex, matrixLatex: m, diracLatex: d.latex };
  }
  return { latex: m, matrixLatex: m };
}

/* ---------------- Operations ---------------- */

const OPS = [
  { id: 'evaluate', label: 'Evaluate', group: 'any' },
  { id: 'decimal', label: 'As a decimal', group: 'scalar' },
  { id: 'polar', label: 'Size and phase', group: 'scalar' },
  { id: 'matrix', label: 'As a matrix', group: 'vector' },
  { id: 'norm', label: 'Norm', group: 'vector' },
  { id: 'normalize', label: 'Normalize', group: 'vector' },
  { id: 'probabilities', label: 'Measurement probabilities', group: 'ket' },
  { id: 'bloch', label: 'Bloch vector', group: 'qubit' },
  { id: 'dirac', label: 'In Dirac notation', group: 'square' },
  { id: 'det', label: 'Determinant', group: 'square' },
  { id: 'trace', label: 'Trace', group: 'square' },
  { id: 'inverse', label: 'Inverse', group: 'square' },
  { id: 'transpose', label: 'Transpose', group: 'matrix' },
  { id: 'dagger', label: 'Adjoint (†)', group: 'matrix' },
  { id: 'eigenvalues', label: 'Eigenvalues', group: 'square' },
  { id: 'properties', label: 'Properties (unitary, Hermitian, …)', group: 'square' },
];

export function operationsFor(T) {
  if (!T) return [];
  const scalar = T.rows === 1 && T.cols === 1, vector = !scalar && (T.cols === 1 || T.rows === 1);
  const sq = !scalar && T.rows === T.cols;
  const ket = T.cols === 1 && T.rows > 1;
  const has = g => g === 'any' || (g === 'scalar' && scalar) || (g === 'vector' && vector) || (g === 'ket' && ket)
    || (g === 'qubit' && ket && T.rows === 2) || (g === 'square' && sq) || (g === 'matrix' && !scalar);
  return OPS.filter(o => has(o.group)).map(({ id, label, group }) => ({ id, label, group }));
}

const wrap = s => (/^[A-Za-z]$|^\\[a-zA-Z]+$/.test(s.trim()) ? ` ${s.trim()}` : `\\left(${s.trim()}\\right)`);
const join = xs => xs.join(',\\ ');

export function runOperation(id, src, defs = new Defs()) {
  const r = evaluate(src, defs);
  if (r.error) return { error: r.error };
  if (!r.value) return { error: `Define ${r.missing.join(', ')} first (with :=)` };
  const T = r.value, s = wrap(src);
  try {
    switch (id) {
      case 'evaluate': return { line: `${src.trim()} = ${resultLatex(T).latex}` };
      case 'decimal': { const z = T.get(0, 0); return { line: `${src.trim()} \\approx ${+z[0].toFixed(6)}${Math.abs(z[1]) > 1e-12 ? ` ${z[1] < 0 ? '-' : '+'} ${Math.abs(+z[1].toFixed(6))}i` : ''}` }; }
      case 'polar': { const z = T.get(0, 0); return { line: `${src.trim()} = ${scalarLatex([C.abs(z), 0])}\\, e^{i(${scalarLatex([C.arg(z) / Math.PI, 0])})\\pi}` }; }
      case 'matrix': return { line: `${src.trim()} = ${matrixLatex(T)}` };
      case 'dirac': { const d = tensorToLatex(T); return { line: `${src.trim()} = ${d.latex}` }; }
      case 'norm': { let n2 = 0; T.d.forEach(z => { n2 += C.abs2 ? C.abs2(z) : C.abs(z) ** 2; }); return { line: `\\left\\| ${src.trim()} \\right\\| = ${scalarLatex([Math.sqrt(n2), 0])}` }; }
      case 'normalize': {
        let n2 = 0; T.d.forEach(z => { n2 += C.abs(z) ** 2; });
        if (n2 < 1e-24) return { error: 'The zero vector has no direction to normalize' };
        return { line: `\\frac{${src.trim()}}{\\left\\| ${src.trim()} \\right\\|} = ${resultLatex(Tensor.scale([1 / Math.sqrt(n2), 0], T)).latex}` };
      }
      case 'probabilities': {
        let n2 = 0; T.d.forEach(z => { n2 += C.abs(z) ** 2; });
        const nq = Math.round(Math.log2(T.rows));
        const ps = T.d.map((z, i) => [i, C.abs(z) ** 2 / n2]).filter(([, p]) => p > 1e-12)
          .map(([i, p]) => `P(${i.toString(2).padStart(nq, '0')}) = ${scalarLatex([p, 0])}`);
        return { line: `${join(ps)}${Math.abs(n2 - 1) > 1e-9 ? '\\quad\\text{(normalized)}' : ''}` };
      }
      case 'bloch': {
        let n2 = C.abs(T.get(0, 0)) ** 2 + C.abs(T.get(1, 0)) ** 2;
        const a = C.scale(1 / Math.sqrt(n2), T.get(0, 0)), b = C.scale(1 / Math.sqrt(n2), T.get(1, 0));
        const ab = C.mul(C.conj(a), b);
        const v = [2 * ab[0], 2 * ab[1], C.abs(a) ** 2 - C.abs(b) ** 2].map(x => scalarLatex([x, 0]));
        return { line: `\\text{Bloch vector of } ${src.trim()} = (${v.join(',\\ ')})` };
      }
      case 'det': return { line: `\\det${s} = ${scalarLatex(MF.det(T))}` };
      case 'trace': return { line: `\\mathrm{tr}${s} = ${scalarLatex(Tensor.trace(T))}` };
      case 'inverse': return { line: `${s}^{-1} = ${resultLatex(MF.inverse(T)).latex}` };
      case 'transpose': return { line: `${s}^T = ${resultLatex(Tensor.dagger(new Tensor(T.rows, T.cols, T.d.map(C.conj)))).latex}` };
      case 'dagger': return { line: `${s}^\\dagger = ${resultLatex(Tensor.dagger(T)).latex}` };
      case 'eigenvalues': {
        const ev = MF.eigenvalues(T).map(scalarLatex);
        return { line: `\\text{eigenvalues of } ${src.trim()}:\\ ${join(ev)}` };
      }
      case 'properties': {
        const k = matrixKinds(T), names = { unitary: 'unitary', selfAdjoint: 'Hermitian', projector: 'a projector', positive: 'positive', isometry: 'an isometry' };
        const yes = Object.entries(names).filter(([key]) => k[key]).map(([, n]) => n);
        return { line: `${src.trim()}\\ \\text{is ${yes.length ? yes.join(', ') : 'none of unitary, Hermitian, a projector, positive'}}` };
      }
      default: return { error: `No operation ${id}` };
    }
  } catch (e) {
    return { error: e.message === 'singular' ? 'This matrix has no inverse (its determinant is 0)' : e.message };
  }
}

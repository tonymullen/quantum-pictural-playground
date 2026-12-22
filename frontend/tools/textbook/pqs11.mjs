/**
 * Chapter 11 (Part II) — Clifford+T (Picturing Quantum Software ch. 11): its demos and exercise starters.
 *
 * Text: textbook/pqs11.html. PQS numbers are those of its HTML edition, Preprint Version 1.4.0. In the
 * October 2024 PDF (v1.1.0, ir.cwi.nl/pub/34646) this is Chapter 10, and it has one more section, §10.2
 * “Scalable ZX notation” (§7.2 online), so §11.2–11.4 are its §10.3–10.5. Definition 11.1.1, Lemmas 11.1.2
 * and 11.1.3 and Example 11.1.4 are its 10.1.1–10.1.4; Algorithm 5 is its Algorithm 4; Definition 11.2.2 is
 * its 10.3.1, Proposition 11.2.3 its 10.3.2, Lemma 11.2.9 its 10.3.6, Theorem 11.2.10 its 10.3.7, and
 * Theorem 11.4.1 its 10.5.1. Bits are written qubit by qubit, q0 first; PQS's x₁, …, x₄ are the
 * Playground's x₀, …, x₃.
 *
 * Every circuit that stands for an equation is checked when the workbooks are built: Example 11.1.4's matrix,
 * the spider nest (11.9) as the identity, the T-count of the decoded gadgets, and catalysis (11.30), (11.33)
 * exactly, with the |T⟩ coming back.
 */
import { circuit, leaf, split, withExercise, CircuitDocument } from '../demo-kit.mjs';
import { circuitTensor } from '../../js/core/CircuitGates.js';
import * as Exact from '../../js/core/ExactSynthesis.js';
import * as Nest from '../../js/core/SpiderNest.js';
import * as Approx from '../../js/core/ApproxSynthesis.js';

const demos = [];
const exercises = [];

/* ---------------- Little circuits ---------------- */

const OPEN = n => Array(n).fill('open');
const C = (name, n, cells, inputs = OPEN(n)) => circuit(name, n, cells, inputs);
const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']];
/** A circuit that is not in the workbook's store (for checks). */
const detached = (n, cells, inputs = OPEN(n)) => {
  const c = new CircuitDocument('(check)', n);
  c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } });
  inputs.forEach((st, q) => c.setInput(q, st));
  return c;
};
const mapOf = (n, cells, inputs) => circuitTensor(detached(n, cells, inputs));
/** A = z·B for one complex z, or null. */
const ratio = (A, B) => {
  if (A.rows !== B.rows || A.cols !== B.cols) return null;
  let z = null;
  for (let k = 0; k < B.d.length; k++) {
    const [c, d] = B.d[k];
    if (Math.hypot(c, d) < 1e-9) { if (Math.hypot(...A.d[k]) > 1e-9) return null; continue; }
    const [a, b] = A.d[k], m = c * c + d * d, w = [(a * c + b * d) / m, (b * c - a * d) / m];
    if (!z) z = w; else if (Math.hypot(z[0] - w[0], z[1] - w[1]) > 1e-9) return null;
  }
  return z;
};
const sameMap = (A, B) => { const z = ratio(A, B); return !!z && Math.hypot(z[0] - 1, z[1]) < 1e-9; };
const sameUpToPhase = (A, B) => { const z = ratio(A, B); return !!z && Math.abs(Math.hypot(...z) - 1) < 1e-9; };
const word = (gates, t0 = 0) => gates.map((g, i) => [t0 + i, 0, g]);
const tCount = cells => cells.filter(([, , g]) => g === 'T' || g === 'Tdg').length;
const popcount = m => m.toString(2).replace(/0/g, '').length;

/**
 * Phase gadgets as CNOT ladders: for each [mask, gate], CNOTs from the mask's other qubits onto its highest one,
 * the gate there, and the CNOTs again (PQS §7.2, and the way the Boolean View builds them).
 */
function gadgets(list, t0 = 0) {
  const cells = [];
  let t = t0;
  for (const [mask, gate] of list) {
    const qs = []; for (let q = 0; mask >> q; q++) if ((mask >> q) & 1) qs.push(q);
    const top = qs[qs.length - 1], rest = qs.slice(0, -1);
    for (const c of rest) cells.push(...cx(t++, c, top));
    cells.push([t++, top, gate]);
    for (const c of rest.slice().reverse()) cells.push(...cx(t++, c, top));
  }
  return cells;
}
const masksIn = n => [...Array((1 << n) - 1).keys()].map(i => i + 1).sort((u, v) => popcount(u) - popcount(v) || u - v);
const identity = n => mapOf(n, []);

/* ---------------- PQS Example 11.1.4 ---------------- */

const Zw = (a, b, c, d) => [BigInt(a), BigInt(b), BigInt(c), BigInt(d)], half = z => ({ z, m: 1 });
// U = ½ (1 − ω³, −1 + ω; −ω² + ω³, −1 + ω³)
const EX_U = [[half(Zw(1, 0, 0, -1)), half(Zw(-1, 1, 0, 0))], [half(Zw(0, 0, -1, 1)), half(Zw(-1, 0, 0, 1))]];
const EX_SYN = Exact.synthesise(EX_U);
if (EX_SYN.why || EX_SYN.steps.map(s => `${s.l}:${s.lde}`).join() !== '1:2,3:0' || !EX_SYN.flip || EX_SYN.fix !== 3)
  throw new Error('pqs11: Algorithm 5 does not run on Example 11.1.4 as PQS does it');
// Algorithm 5 makes U up to the phase ω^j; X·T†·X·T† = ω⁻¹ I evens it up, so the circuit's matrix is U itself
if (EX_SYN.phase !== 7) throw new Error('pqs11: Example 11.1.4 is not ω⁻¹ times its synthesized circuit');
const EX_GATES = [...EX_SYN.gates.map(g => g.gate), 'X', 'Tdg', 'X', 'Tdg'];
{
  const m = Exact.matrixOf(detached(1, word(EX_GATES)));
  const same = m.U.flat().every((q, i) => { const a = Exact.toComplex(q), b = Exact.toComplex(EX_U.flat()[i]); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-12; });
  if (!same || Exact.overDelta(m.U).k !== 3) throw new Error('pqs11: the circuit of Example 11.1.4 does not have matrix U, lde 3');
}

/* ---------------- An H, T word for exact synthesis (exercise 11.1) ---------------- */

const LONG = 'H T H T T H Tdg H T H S T H T H T T H'.split(' ');
const LONG_SYN = Exact.synthesise(Exact.matrixOf(detached(1, word(LONG))).U);
if (tCount(word(LONG)) !== 9 || LONG_SYN.tCount !== 5) throw new Error('pqs11: the long word should have 9 T gates and come back with 5');
const LONG_SHORT = word(LONG_SYN.gates.map(g => g.gate));
if (!sameUpToPhase(mapOf(1, LONG_SHORT), mapOf(1, word(LONG)))) throw new Error('pqs11: exact synthesis of the long word is wrong');

/* ---------------- Approximating Z(π/7) (PQS §11.1.2; Solovay–Kitaev) ---------------- */

const Z7 = [[0, 0, 'P', 'π/7']];
const Z7_Q = Approx.quatOf((() => { const T = mapOf(1, Z7); return [[T.d[0], T.d[1]], [T.d[2], T.d[3]]]; })());
// the best words: ε ≤ 0.03 needs T-count 13 (exercise 11.5)
const Z7_BEST = Approx.bestWords(Z7_Q, 13);
if (!(Z7_BEST[12].eps > 0.05 && Z7_BEST[13].eps < 0.025 && Z7_BEST[13].tCount === 13))
  throw new Error(`pqs11: the best words for Z(π/7) are not as the text says (T ≤ 12: ${Z7_BEST[12].eps}, T ≤ 13: ${Z7_BEST[13].eps})`);
const Z7_CLOSE = word(Z7_BEST[13].gates);
// Solovay–Kitaev from all words with T ≤ 8: better at every level, about five times as long
const Z7_SK = Approx.solovayKitaev(Z7_Q, 4, { net: Approx.baseNet(8) });
if (!Z7_SK.every((k, i) => i === 0 || (k.eps < Z7_SK[i - 1].eps && k.gates.length > 3 * Z7_SK[i - 1].gates.length)) || Z7_SK[4].eps > 1e-4)
  throw new Error('pqs11: Solovay–Kitaev on Z(π/7) does not get better at every level');
if (Z7_SK[2].eps > 0.03 || Z7_SK[2].tCount <= 13) throw new Error('pqs11: Solovay–Kitaev’s U₂ should be close enough for exercise 11.5 but have too many T gates');
const Z7_U1 = word(Approx.simplify(Z7_SK[1].gates));
if (Approx.dist(Approx.wordQuat(Z7_U1.map(c => c[2])), Z7_SK[1].q) > 1e-9) throw new Error('pqs11: merging U₁’s gates changed it');

/* ---------------- Spider nests (PQS (11.9)) ---------------- */

// all fifteen gadgets on four qubits: odd ones π/4, even ones −π/4
const NEST = gadgets(masksIn(4).map(m => [m, popcount(m) % 2 ? 'T' : 'Tdg']));
if (!sameMap(mapOf(4, NEST), identity(4))) throw new Error('pqs11: (11.9) is not the identity');
if (!Nest.stronglyThreeEven(new Map(masksIn(4).map(m => [m, popcount(m) % 2 ? 1 : 7])), 4).ok) throw new Error('pqs11: (11.9) is not strongly 3-even');

// ten of the fifteen, all +π/4 (the count of §11.2: 15 − 10 = 5 left)
const TEN_MASKS = [3, 5, 6, 7, 9, 10, 11, 12, 13, 15];
const TEN = gadgets(TEN_MASKS.map(m => [m, 'T']));
{
  const d = Nest.decode(TEN_MASKS, 4);
  if (!d || d.weight !== 5 || d.masks.join() !== '1,2,4,8,14') throw new Error('pqs11: decoding the ten gadgets should leave x₀, x₁, x₂, x₃ and x₁ ⊕ x₂ ⊕ x₃');
}

// exercise 11.2: the eleven gadgets with two or more legs, with the signs of (11.9) — so T† on every wire
const ELEVEN_MASKS = masksIn(4).filter(m => popcount(m) > 1);
const ELEVEN = gadgets(ELEVEN_MASKS.map(m => [m, popcount(m) % 2 ? 'T' : 'Tdg']));
const FOUR_TDG = [0, 1, 2, 3].map(q => [0, q, 'Tdg']);
if (!sameMap(mapOf(4, ELEVEN), mapOf(4, FOUR_TDG))) throw new Error('pqs11: the eleven gadgets of (11.9) are not T† on each wire');
// the 3-even question: which sets are a Clifford (Cor. 11.2.4)
{
  const all = Nest.threeEven(masksIn(4), 4).ok, ccz = Nest.threeEven([1, 2, 4, 3, 5, 6, 7], 4).ok;
  const q0 = Nest.threeEven(masksIn(4).filter(m => m & 1), 4).ok, singles = Nest.threeEven([1, 2, 4, 8], 4).ok;
  if (!all || ccz || q0 || singles) throw new Error('pqs11: the 3-even question has the wrong answer');
}

/* ---------------- Catalysis (PQS (11.30), (11.33)) ---------------- */

// with |T⟩ on q1: a CNOT from q0 to q1, then a controlled S — a T on q0, and the |T⟩ comes back
const CAT_IN = ['open', 'T'];
const CATALYSIS = [...cx(0, 0, 1), [1, 0, 'ctrl'], [1, 1, 'S']];
const T_THERE = [[0, 0, 'T']];
if (!sameMap(mapOf(2, CATALYSIS, CAT_IN), mapOf(2, T_THERE, CAT_IN))) throw new Error('pqs11: catalysis (11.30) is wrong');

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs11-tour',
  anchor: 'playground',
  name: '11.0 Exact synthesis of Example 11.1.4',
  description: 'PQS Example 11.1.4: a one-qubit circuit whose matrix is exactly PQS’s U = ½(1 − ω³, −1 + ω; −ω² + ω³, '
    + '−1 + ω³). The last four gates, X T† X T†, are only a global phase ω⁻¹, there so the matrix matches PQS’s. The '
    + 'Optimizer’s **Exact synthesis** section writes U as 1/δ³ times a matrix over ℤ[ω], with least denominator exponent 3, '
    + 'then runs PQS’s Algorithm 5. H·T lowers the lde to 2, H·T³ to 0, and an X and T³ finish the job. The gates it '
    + 'reads off make U again, up to a global phase, with three T gates.',
  features: ['optimiser-view', 'optimiser-exact-synthesis', 'optimiser-open', 'gate-h', 'gate-t', 'gate-s', 'gate-x'],
  build() {
    const c = C('Example 11.1.4', 1, word(EX_GATES));
    return split('vertical', 0.3, leaf('Circuit Editor', { docId: c.id }), leaf('Optimizer', { docId: c.id }));
  },
});
demos.push({
  id: 'pqs11-approx',
  anchor: 'sec-11-1-2',
  name: '11.1 Words of H and T near Z(π/7)',
  description: 'Z(π/7) is not a Clifford+T gate: no circuit of H and T gates is exactly it. The Approximation View lists '
    + 'every word of H and T gates up to a T-count, each gate once, and draws them as points of the Bloch ball. Move the '
    + 'slider: the ball fills in, and the nearest word gets nearer. The table gives the best word at each T-count up to 16, '
    + 'found by trying them all, and the chart shows how ε falls as the T-count grows.',
  features: ['approx-view', 'approx-cloud', 'approx-best', 'approx-chart', 'approx-open', 'gate-z-phase'],
  build() {
    const c = C('Z(π/7)', 1, Z7);
    return split('vertical', 0.2, leaf('Circuit Editor', { docId: c.id }), leaf('Approximation View', { docId: c.id, cloudT: 6, picture: 'ball', depth: 3, level: 1 }));
  },
});
demos.push({
  id: 'pqs11-sk',
  anchor: 'sec-11-1-sk',
  name: '11.2 Solovay–Kitaev, level by level',
  description: 'The Solovay–Kitaev algorithm on Z(π/7), from a base of every word with T-count at most 8. Each level fixes what '
    + 'the level before got wrong, a small turn Δ, by writing it as a group commutator v w v† w† of two bigger turns. The '
    + 'Approximation View’s table shows ε shrinking fast and the words growing about five times per level; pick a level '
    + 'to see its commutator drawn. Beside the target, U₁ itself as a circuit: ninety-odd gates for ε = 0.025, where '
    + 'the best word with that error has thirteen T gates and 37 gates in all.',
  features: ['approx-view', 'approx-sk', 'approx-commutator', 'approx-chart', 'gate-z-phase', 'gate-h', 'gate-t', 'gate-s'],
  build() {
    const c = C('Z(π/7)', 1, Z7), u = C('U₁ (Solovay–Kitaev)', 1, Z7_U1);
    return split('vertical', 0.3,
      split('horizontal', 0.25, leaf('Circuit Editor', { docId: c.id }), leaf('Circuit Editor', { docId: u.id })),
      leaf('Approximation View', { docId: c.id, cloudT: 6, picture: 'ball', depth: 4, level: 2 }));
  },
});
demos.push({
  id: 'pqs11-nest',
  anchor: 'sec-11-2',
  name: '11.3 A spider nest',
  description: 'PQS (11.9): all fifteen phase gadgets on four qubits, built as CNOT ladders, with π/4 (a T) on those with '
    + 'an odd number of legs and −π/4 (a T†) on the others. The Numbers Editor shows that the whole circuit is the identity. '
    + 'The Boolean View’s **π/4 gadgets and spider nests** section explains why: the gadgets are strongly 3-even (PQS '
    + 'Definition 11.2.2, Proposition 11.2.3), and their indicator polynomial is the constant 1, of degree 0 ≤ n − 4.',
  features: ['boolean-view', 'boolean-phase-polynomial', 'boolean-spider-nests', 'numbers-linked', 'numbers-matrix', 'gate-t', 'circuit-control', 'gate-x'],
  build() {
    const c = C('Spider nest (11.9)', 4, NEST);
    return split('vertical', 0.35, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Boolean View', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })));
  },
});
demos.push({
  id: 'pqs11-decode',
  anchor: 'sec-11-3-1',
  name: '11.4 Fewer T gates by decoding',
  description: 'PQS §11.2 and §11.3.1: ten π/4 gadgets on four qubits, ten T gates. More than half of the fifteen '
    + 'gadgets of (11.9) are there, so adding the whole spider nest toggles them, and only 15 − 10 = 5 are left, at the '
    + 'cost of a Clifford. The Boolean View finds this by Reed–Muller decoding, and **Build it with 5 T gates** makes '
    + 'the new circuit. Beside it, the Optimizer’s own ZX route, for comparison.',
  features: ['boolean-view', 'boolean-spider-nests', 'optimiser-view', 'gate-t', 'circuit-control', 'gate-x'],
  build() {
    const c = C('Ten gadgets', 4, TEN);
    return split('vertical', 0.35, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Boolean View', { docId: c.id }), leaf('Optimizer', { docId: c.id })));
  },
});
demos.push({
  id: 'pqs11-catalysis',
  anchor: 'sec-11-4',
  name: '11.5 Catalysis',
  description: 'PQS (11.30), drawn as the circuit (11.33): q1 starts in the magic state |T⟩ = T|+⟩. A CNOT from q0 to q1 '
    + 'and then a controlled S apply a T to q0, and q1 ends in |T⟩ again, so it can be used for the next T. Below, the '
    + 'plain T gate with the same |T⟩ sitting idle. The two Numbers Editors show the same 4 × 2 matrix, global phase '
    + 'included.',
  features: ['circuit-inputs', 'circuit-control', 'gate-s', 'gate-t', 'gate-x', 'numbers-linked', 'numbers-matrix'],
  build() {
    const a = C('Catalysis (11.33)', 2, CATALYSIS, CAT_IN), b = C('A T gate, |T⟩ idle', 2, T_THERE, CAT_IN);
    return split('vertical', 0.5,
      split('horizontal', 0.55, leaf('Circuit Editor', { docId: a.id }), leaf('Numbers Editor', { docId: a.id })),
      split('horizontal', 0.55, leaf('Circuit Editor', { docId: b.id }), leaf('Numbers Editor', { docId: b.id })));
  },
});

/* ---------------- Exercises ---------------- */

const ONE_QUBIT = ['H', 'X', 'Z', 'S', 'Sdg', 'T', 'Tdg'];
// 11.1: exact synthesis (PQS §11.1.1, Algorithm 5)
exercises.push({
  title: 'Exact synthesis',
  level: 2,
  summary: 'Count Algorithm 5’s steps, then rebuild a nine-T word of H and T gates with five T gates (PQS §11.1.1, Lemma 11.1.3, Algorithm 5).',
  statement: 'Algorithm 5 of PQS takes a 2 × 2 unitary over 𝔻[ω] and repeatedly applies the H·Tˡ that lowers the least '
    + 'denominator exponent (lde) of its first column (Lemma 11.1.3). When the lde reaches 0, an X and a power of T finish '
    + 'it off. The Optimizer runs it on any one-qubit Clifford+T circuit, under **Exact synthesis**.\n\n'
    + '- (a) Answer the question below.\n'
    + '- (b) The circuit **Given** is a word of 18 H, T, T† and S gates, nine of them T or T†. Make a circuit, in this '
    + 'workbook, that is the same map up to a global phase with at most five T and T† gates, from H, X, Z, S, S†, T '
    + 'and T†. You may build it by hand, or let the Optimizer open one for you.',
  done: 'The question is answered, and some circuit is Given up to a global phase with five T gates or fewer.',
  features: ['optimiser-view', 'optimiser-exact-synthesis', 'optimiser-open', 'gate-h', 'gate-t', 'gate-s', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'steps', label: '(a) How many steps',
      question: 'Algorithm 5 starts on a unitary whose first column has lde k. At most how many H·Tˡ steps does it take before the lde is 0?',
      options: ['k', '2k', '8k', 'It depends on U, and can be more than 8k'],
      answer: 0,
      explain: 'Each step lowers the lde by at least one (Lemma 11.1.3), and the lde cannot go below 0, so k steps are '
        + 'enough. It can take fewer, because one step can lower the lde by more than one.',
      why: [null, 'Each step lowers the lde by at least one, not by a half.', 'The 8 counts the choices of l to try at each step, not the steps.',
        'Lemma 11.1.3 says some H·Tˡ always lowers the lde, so the number of steps is bounded by k.'] },
    { kind: 'diagram', sameAs: 'Given', upToPhase: true, maxT: 5, only: ONE_QUBIT,
      label: '(b) Some circuit is “Given” up to a global phase, with at most five T gates' },
  ],
  ungraded: [],
  build() {
    const g = C('Given', 1, word(LONG));
    g._undoStack = [];
    return withExercise(split('vertical', 0.3, leaf('Circuit Editor', { docId: g.id }), leaf('Optimizer', { docId: g.id })));
  },
});
// 11.2: spider nests (PQS §11.2, (11.9), Def. 11.2.2, Cor. 11.2.4)
exercises.push({
  title: 'Spider nests',
  level: 2,
  summary: 'Recognize a 3-even set of gadgets, then replace eleven gadgets by four T gates using the spider nest (11.9) (PQS §11.2, Def. 11.2.2, Cor. 11.2.4).',
  statement: 'A set of π/4 phase gadgets is **3-even** when every qubit, every pair of qubits and every triple of '
    + 'qubits is touched by an even number of them (PQS Definition 11.2.2). Then the gadgets together are a Clifford '
    + '(Corollary 11.2.4).\n\n'
    + '- (a) Answer the question below.\n'
    + '- (b) The circuit **Eleven** has every gadget on four qubits with two or more legs: −π/4 on those with two or four '
    + 'legs and π/4 on those with three, eleven T and T† gates in all. Build a circuit in **Four** that is exactly the same '
    + 'map, with at most four T or T† gates.',
  done: 'The question is answered, and “Four” is “Eleven” with four T gates or fewer.',
  features: ['boolean-view', 'boolean-spider-nests', 'gate-t', 'circuit-place-gates', 'numbers-matrix', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'three-even', label: '(a) Which set is 3-even',
      question: 'Which of these sets of π/4 gadgets on four qubits is 3-even?',
      options: ['All fifteen gadgets', 'The seven gadgets on q0, q1 and q2 that make a CCZ (PQS (10.6))',
        'The eight gadgets that touch q0', 'One single-legged gadget on each qubit, four T gates'],
      answer: 0,
      explain: 'Each qubit is in 8 of the fifteen gadgets, each pair in 4 and each triple in 2, all even. With the signs '
        + 'of (11.9) the weights are even in the stronger sense too, mod 8, 4 and 2, and the fifteen gadgets are the identity.',
      why: [null, 'The triple q0, q1, q2 is touched only by the gadget on all three: once, an odd number. A CCZ is not a Clifford.',
        'The triple q1, q2, q3 is touched only by the four-legged gadget.', 'Each qubit is touched once.'] },
    { kind: 'diagram', doc: 'Four', sameAs: 'Eleven', maxT: 4, label: '(b) “Four” is exactly “Eleven”, with at most four T gates' },
  ],
  ungraded: [],
  build() {
    const e = C('Eleven', 4, ELEVEN), f = C('Four', 4, []);
    e._undoStack = []; f._undoStack = [];
    return withExercise(split('vertical', 0.45,
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: e.id }), leaf('Boolean View', { docId: e.id })),
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: f.id }), leaf('Numbers Editor', { docId: f.id }))));
  },
});
// 11.3: catalysis (PQS §11.4, (11.30), (11.33))
exercises.push({
  title: 'Catalysis',
  level: 2,
  summary: 'Apply a T gate with no T gate at all: a CNOT, a controlled S and a |T⟩ that comes back unchanged (PQS §11.4, (11.30), (11.33)).',
  statement: 'A catalyst is a state that a process needs but does not use up (PQS §11.4). In **Catalysis**, q1 starts in '
    + 'the magic state |T⟩ = T|+⟩.\n\n'
    + '- (a) Build, from CNOTs, controlled S gates, S, S†, Z, X and H, but no T or T† gates, a circuit that is exactly a T on '
    + 'q0 with q1 returned in the state |T⟩. The circuit **Target** is that map, written the easy way.',
  done: '“Catalysis” is exactly “Target”, with no T gates.',
  features: ['circuit-inputs', 'circuit-control', 'gate-s', 'gate-x', 'circuit-place-gates', 'numbers-matrix'],
  checks: [
    { kind: 'diagram', doc: 'Catalysis', sameAs: 'Target', only: ['ctrl', 'X', 'S', 'Sdg', 'Z', 'H'],
      label: '(a) “Catalysis” is a T on q0, with the |T⟩ given back, and no T gates' },
  ],
  ungraded: [],
  build() {
    const c = C('Catalysis', 2, [], CAT_IN), t = C('Target', 2, T_THERE, CAT_IN);
    c._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.55, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      split('horizontal', 0.55, leaf('Circuit Editor', { docId: t.id }), leaf('Numbers Editor', { docId: t.id }))));
  },
});
// 11.4: T-count, ANDs and catalysts (PQS (11.29), §11.3.2, (11.32), §11.4.1)
exercises.push({
  title: 'Counting T gates',
  level: 1,
  summary: 'A phase gadget as ANDs, when two sets of gadgets differ by a Clifford, and what catalysis costs (PQS (11.29), §11.3.2, (11.32), §11.4.1).',
  statement: 'Questions on §11.3.2 and §11.4. The Boolean View’s **Phase function as ANDs** can help with the first one: '
    + 'try it on a single gadget.',
  done: 'All three questions are answered.',
  features: ['boolean-view', 'boolean-and-form', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'gadget-and', label: '(a) A gadget as ANDs',
      question: 'Which is the phase function of one π/4 phase gadget on x₀, x₁ and x₂, written with ANDs (PQS (11.29))?',
      options: ['π/4 (x₀ + x₁ + x₂) − π/2 (x₀x₁ + x₀x₂ + x₁x₂) + π · x₀x₁x₂', 'π/4 (x₀ + x₁ + x₂)',
        'π/4 (x₀ + x₁ + x₂) + π/2 (x₀x₁ + x₀x₂ + x₁x₂) + π · x₀x₁x₂', 'π/4 · x₀x₁x₂'],
      answer: 0,
      explain: 'x₀ ⊕ x₁ ⊕ x₂ = x₀ + x₁ + x₂ − 2(x₀x₁ + x₀x₂ + x₁x₂) + 4x₀x₁x₂, and times π/4 that is the first option. '
        + 'The three kinds of term are T gates, CS gates and a CCZ.',
      why: [null, 'That is three T gates, which is π/4 · (x₀ + x₁ + x₂), not π/4 · (x₀ ⊕ x₁ ⊕ x₂): try x₀ = x₁ = 1.',
        'Check x₀ = x₁ = 1, x₂ = 0: the XOR is 0, so the phase must be 0 (mod 2π), and π/2 + π/2 = π is not.',
        'At x₀ = 1, x₁ = x₂ = 0 the XOR is 1, so the phase is π/4, but this gives 0.'] },
    { kind: 'choice', id: 'clifford', label: '(b) Equal up to a Clifford',
      question: 'Write a set of π/4 gadgets as π/4 Σ aⱼxⱼ + π/2 Σ bᵢⱼxᵢxⱼ + π Σ cᵢⱼₖxᵢxⱼxₖ. Exactly when are two such sets the same map up to a Clifford (PQS §11.3.2)?',
      options: ['When their a, b and c agree mod 2', 'When their a agree mod 8, b mod 4 and c mod 2',
        'When they have the same number of gadgets', 'When their c agree mod 2, whatever a and b are'],
      answer: 0,
      explain: 'S = T², CZ = CS² and the Clifford diagonal gates change aⱼ by 2 and bᵢⱼ by 2, and nothing else. So only '
        + 'the parities matter, which is why the problem becomes one about a binary 3-tensor (Definition 11.3.1).',
      why: [null, 'That is when they are the same map exactly (PQS Exercise 11.5). Up to a Clifford, less is needed.', 'Ten gadgets and five can be the same map up to a Clifford: demo 11.4.',
        'A single T gate has a = 1 and is not a Clifford.'] },
    { kind: 'choice', id: 'cost', label: '(c) What catalysis costs',
      question: 'With catalysts and an adder (PQS §11.4.1), about how many Toffolis does a phase gate Z(α) cost, to precision ε?',
      options: ['log₂(1/ε)', '1/ε', '(1/ε)²', 'None: catalysts make it free'],
      answer: 0,
      explain: 'Round α to a multiple of 2π/2ⁿ with 2⁻ⁿ < ε. An n-bit adder does it with n Toffolis, and the catalysts '
        + 'are given back, so the cost is about log₂(1/ε) Toffolis, or 4 log₂(1/ε) T gates.',
      why: [null, 'The number of bits n grows like log₂(1/ε), and the adder costs n Toffolis.', 'The number of bits n grows like log₂(1/ε), and the adder costs n Toffolis.',
        'The catalysts are free to reuse, but the adder still needs Toffolis.'] },
  ],
  ungraded: [],
  build() {
    const g = C('One gadget', 3, gadgets([[7, 'T']]));
    return withExercise(split('vertical', 0.35, leaf('Circuit Editor', { docId: g.id }), leaf('Boolean View', { docId: g.id })));
  },
});

// 11.5: approximate synthesis (PQS §11.1.2, §11.7; Solovay–Kitaev)
exercises.push({
  title: 'Approximate synthesis',
  level: 2,
  summary: 'How Solovay–Kitaev gets better level by level, and a word of H and T gates within 0.03 of Z(π/7) with few T gates (PQS §11.1.2, §11.7).',
  statement: 'Z(π/7) is not a Clifford+T gate, so it can only be approximated. Distances are ε = min over φ of '
    + '‖U − e^{iφ}V‖, as in the Approximation View.\n\n'
    + '- (a) and (b) Answer the questions below.\n'
    + '- (c) Make a circuit, in this workbook, within ε = 0.03 of **Target** with at most 13 T and T† gates, from H, X, Z, '
    + 'S, S†, T and T†. Solovay–Kitaev’s U₂ is close enough, but look at its T-count. The Approximation View can open '
    + 'words for you.',
  done: 'Both questions are answered, and some circuit is within 0.03 of “Target” with 13 T gates or fewer.',
  features: ['approx-view', 'approx-best', 'approx-sk', 'approx-open', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'rate', label: '(a) One more level',
      question: 'With a good enough base, Solovay–Kitaev’s level n − 1 is within ε of U. About how close is level n?',
      options: ['c·ε^(3/2), for a constant c', 'ε/5', 'ε²', 'c·√ε, for a constant c'],
      answer: 0,
      explain: 'The level-n correction V W V† W† is built from approximations of v and w good to ε, and in the commutator '
        + 'their errors mostly cancel: what is left is about ε·φ, and φ ≈ √(2θ) with θ about ε. So the error goes from ε to '
        + 'about c·ε^(3/2). Repeated, the number of digits of precision grows by half each level, while the word grows five '
        + 'times, which is how the length comes out as a power of log(1/ε).',
      why: [null, 'Five is how much longer each level is, not how much better.', 'That would need the errors in V and W to cancel completely.',
        'That would be worse than ε for small ε: each level must improve on the one before.'] },
    { kind: 'choice', id: 'why-commutator', label: '(b) Why a commutator',
      question: 'Level n must fix Δ = U U_{n−1}†, a small turn. Why does Solovay–Kitaev write Δ = v w v† w† instead of just approximating Δ at level n − 1?',
      options: ['Level n − 1 approximates any gate only to ε, and Δ is itself about ε from doing nothing, so that would gain nothing; in v w v† w† the errors of V and W mostly cancel',
        'Because v w v† w† is always a Clifford gate', 'Because it makes the word shorter', 'Because Δ is not unitary, and v and w are'],
      answer: 0,
      explain: 'Approximating Δ to ε is no better than leaving it out, since Δ is about ε from the identity. The commutator '
        + 'turns two coarse approximations, V and W, into a fine one, because what V and W get wrong appears with both signs.',
      why: [null, 'v and w are turns by angles like √(2θ), not Clifford gates, and their commutator is the small turn Δ.',
        'It makes it about five times longer: U_{n−1} once, and V, W and their adjoints.', 'Δ = U U_{n−1}† is a product of unitaries, so it is unitary.'] },
    { kind: 'diagram', sameAs: 'Target', within: 0.03, maxT: 13, only: ONE_QUBIT,
      label: '(c) Some circuit is within 0.03 of “Target”, with at most 13 T gates' },
  ],
  ungraded: [],
  build() {
    const g = C('Target', 1, Z7);
    g._undoStack = [];
    return withExercise(split('vertical', 0.22, leaf('Circuit Editor', { docId: g.id }), leaf('Approximation View', { docId: g.id, cloudT: 6, picture: 'ball', depth: 3, level: 1 })));
  },
});

export default {
  number: 11,
  prefix: 'pqs',
  part: 2,
  order: 21,
  title: 'Clifford+T',
  page: 'pqs11.html',
  demos,
  exercises,
};

// what the tests use to check the exercises' intended solutions
export const SOLUTIONS = { LONG_SHORT, FOUR_TDG, CATALYSIS, Z7_CLOSE, Z7_SK2: word(Approx.simplify(Z7_SK[2].gates)) };

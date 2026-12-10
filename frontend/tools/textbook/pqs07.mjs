/**
 * Chapter 7 (Part II) — Universal circuits (Picturing Quantum Software ch. 7):
 * its demos and exercise starters.
 *
 * Text: textbook/pqs07.html. PQS numbers are those of its HTML edition,
 * Preprint Version 1.4.0. The October 2024 PDF (v1.1.0, ir.cwi.nl/pub/34646)
 * arranges §7.1–7.2 differently (no scalable-notation section; synthesis and the
 * QFT are its §7.2), and its equation and exercise numbers differ after (7.12);
 * the numbered results of §7.3–7.6 are the same in both. Bits and kets are
 * written qubit by qubit, q0 first; PQS's x₁, x₂, x₃ are the Playground's
 * x₀, x₁, x₂.
 *
 * The circuit of the tour and of Exercise 7.2 is PQS (7.4) with every phase
 * π/4. Exercise 7.6's Given (Toffoli, CNOT, Toffoli) is two CNOTs; the build
 * checks that, and that the Optimiser's circuit for it is the same map up to a
 * global phase.
 */
import { circuit, leaf, split, withExercise, derivedDiagram, CircuitDocument, goalProof, add, wire, inWire, NT } from '../demo-kit.mjs';
import { circuitTensor } from '../../js/core/CircuitGates.js';
import { optimise, gatesToColumns } from '../../js/core/ZXOptimise.js';
import Tensor from '../../js/core/Tensor.js';

const demos = [];
const exercises = [];

/* ---------------- Little circuits and their formulas ---------------- */

const OPEN2 = ['open', 'open'], OPEN3 = ['open', 'open', 'open'];
const C = (name, n, cells, inputs) => circuit(name, n, cells, inputs);
/** A CNOT at step t, control c, target x. */
const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']];
/** A Toffoli at step t: controls a, b, target x. */
const tof = (t, a, b, x) => [[t, a, 'ctrl'], [t, b, 'ctrl'], [t, x, 'X']];

/** An entry r e^{ikπ/4} with r = 2^(−m/2), as LaTeX pieces, or null. */
function niceCoeff(re, im) {
  const r = Math.hypot(re, im);
  const m = Math.round(-2 * Math.log2(r));
  if (Math.abs(r - 2 ** (-m / 2)) > 1e-9) return null;
  const a = Math.atan2(im, re), k = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  if (Math.abs(Math.cos(a) - Math.cos(k * Math.PI / 4)) > 1e-9 || Math.abs(Math.sin(a) - Math.sin(k * Math.PI / 4)) > 1e-9) return null;
  const size = m === 0 ? '' : m === 1 ? '\\frac{1}{\\sqrt{2}}' : m % 2 ? `\\frac{1}{${2 ** ((m - 1) / 2)}\\sqrt{2}}` : `\\frac{1}{${2 ** (m / 2)}}`;
  const phase = ['', 'e^{i\\pi/4}', 'i', 'e^{3i\\pi/4}', '(-1)', '(-e^{i\\pi/4})', '(-i)', '(-e^{3i\\pi/4})'][k];
  return size + phase;
}
/** A matrix (every entry a power of √2 times an eighth root of unity) as a Dirac formula. */
function diracOf(T, n) {
  const bits = i => i.toString(2).padStart(n, '0');
  const terms = [];
  for (let i = 0; i < T.rows; i++) for (let j = 0; j < T.cols; j++) {
    const [re, im] = T.get(i, j);
    if (Math.hypot(re, im) < 1e-9) continue;
    const c = niceCoeff(re, im);
    if (c === null) throw new Error(`pqs07: entry ${re} + ${im}i is not a power of √2 times an eighth root of unity`);
    terms.push(`${c}|${bits(i)}\\rangle` + (T.cols > 1 ? `\\langle ${bits(j)}|` : ''));
  }
  return terms.join(' + ');
}
/** A circuit that is not in the workbook's store (for formulas and checks). */
const detached = (n, cells, inputs) => {
  const c = new CircuitDocument('(formula)', n);
  c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } });
  (inputs || []).forEach((st, q) => c.setInput(q, st));
  return c;
};
const mapOf = (n, cells) => circuitTensor(detached(n, cells, Array(n).fill('open')));
const formulaOf = (n, cells) => diracOf(mapOf(n, cells), n);
const sameMap = (A, B) => A.d.every((z, k) => Math.abs(z[0] - B.d[k][0]) < 1e-9 && Math.abs(z[1] - B.d[k][1]) < 1e-9);

/* ---------------- PQS (7.4): a CNOT+phase circuit ---------------- */

// PQS (7.4) on q0, q1, q2 (PQS's x₁, x₂, x₃), every phase π/4: α on x₁⊕x₂, β on x₀⊕x₁, γ on x₁⊕x₂, θ on x₁.
const V = [...cx(0, 2, 1), [1, 1, 'T'], ...cx(2, 0, 1), ...cx(3, 1, 2), [4, 2, 'T'], ...cx(5, 0, 1), [6, 1, 'T'],
  ...cx(7, 0, 2), [8, 2, 'T'], ...cx(9, 1, 2)];
// PQS (7.6), the same unitary from its phase polynomial: three CNOTs, and α + γ = π/2 as one S
const V_FOLDED = [...cx(0, 0, 1), [1, 1, 'T'], ...cx(2, 0, 1), [3, 1, 'T'], ...cx(4, 2, 1), [5, 1, 'S']];
if (!sameMap(mapOf(3, V), mapOf(3, V_FOLDED))) throw new Error('pqs07: PQS (7.6) is not the same map as (7.4)');
const V_MAP = formulaOf(3, V);

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs07-tour',
  anchor: 'playground',
  name: '7.0 Phase polynomials and the Optimiser',
  description: 'PQS §7.1.1: a circuit of CNOTs and Z-phase gates sends each basis state |x⟩ to e^{iφ(x)}|Ax⟩. Here it is PQS’s '
    + 'circuit (7.4), with every phase a T. The Boolean View reads off its parity matrix A and its phase polynomial φ, a '
    + 'sum of phases on parities of the inputs. Two of the four T gates sit on the same parity, x₁ ⊕ x₂, so they fold into '
    + 'one π/2. The Optimiser, below, simplifies the circuit as a ZX-diagram and counts the T gates before and after.',
  features: ['boolean-view', 'boolean-phase-polynomial', 'boolean-parity', 'optimiser-view', 'optimiser-level', 'gate-t', 'circuit-control', 'gate-x'],
  build() {
    const c = C('CNOT+phase circuit', 3, V, OPEN3);
    return split('vertical', 0.4, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Boolean View', { docId: c.id }), leaf('Optimiser', { docId: c.id })));
  },
});

// a three-legged phase gadget as a CNOT ladder (PQS (7.17)), and as a diagonal unitary (7.11)
const GADGET = [...cx(0, 0, 1), ...cx(1, 1, 2), [2, 2, 'T'], ...cx(3, 1, 2), ...cx(4, 0, 1)];
demos.push({
  id: 'pqs07-gadget',
  anchor: 'sec-7-1-2',
  name: '7.1 A phase gadget',
  description: 'PQS §7.1.2: a ladder of CNOTs brings the parity x₀ ⊕ x₁ ⊕ x₂ onto the last wire, a T puts a phase on it, '
    + 'and the ladder in reverse takes it away again. The result is diagonal, |x⟩ ↦ e^{iπ/4 (x₀ ⊕ x₁ ⊕ x₂)}|x⟩: one '
    + 'phase gadget (PQS (7.11), (7.17)). The Boolean View shows a phase polynomial with a single term and a parity '
    + 'matrix that is the identity; the Numbers Editor shows the diagonal of phases.',
  features: ['boolean-view', 'boolean-phase-polynomial', 'numbers-linked', 'numbers-matrix', 'link-circuit-diagram', 'diagram-orientation', 'gate-t', 'circuit-control'],
  build() {
    const g = C('Phase gadget', 3, GADGET, OPEN3);
    return split('horizontal', 0.5,
      split('vertical', 0.4, leaf('Circuit Editor', { docId: g.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(g).id, orientation: 'circuit', view: { fitted: true } })),
      split('vertical', 0.5, leaf('Boolean View', { docId: g.id }), leaf('Numbers Editor', { docId: g.id })));
  },
});

// Pauli exponentials ZZ(π/4) and XX(π/4) (PQS Def. 7.3.7, (7.65)): a phase gadget, and the same with Hadamards round it
const ZZ = [...cx(0, 0, 1), [1, 1, 'T'], ...cx(2, 0, 1)];
const XX = [[0, 0, 'H'], [0, 1, 'H'], ...cx(1, 0, 1), [2, 1, 'T'], ...cx(3, 0, 1), [4, 0, 'H'], [4, 1, 'H']];
const XX_MAP = (() => {        // XX(α) = ½(1 + e^{iα}) I + ½(1 − e^{iα}) X⊗X, here α = π/4
  const I = '|00\\rangle\\langle 00| + |01\\rangle\\langle 01| + |10\\rangle\\langle 10| + |11\\rangle\\langle 11|';
  const X2 = '|11\\rangle\\langle 00| + |10\\rangle\\langle 01| + |01\\rangle\\langle 10| + |00\\rangle\\langle 11|';
  return `\\frac{1}{2}(1 + e^{i\\pi/4})(${I}) + \\frac{1}{2}(1 - e^{i\\pi/4})(${X2})`;
})();
demos.push({
  id: 'pqs07-pauli',
  anchor: 'sec-7-3',
  name: '7.2 Pauli exponentials',
  description: 'PQS §7.3: a Pauli exponential is e^{±iθP} for a Pauli string P, and PQS writes P(α) for the one that is '
    + 'exactly a Z(α) phase gate when P = Z (7.65). ZZ(π/4) is a phase gadget, a CNOT, a T and a CNOT. Conjugating by '
    + 'Hadamards turns each Z into an X, so H ⊗ H before and after gives XX(π/4). Compare the two matrices: the first '
    + 'is diagonal, the second is not, and neither is Clifford, because π/4 is not a multiple of π/2 (Prop. 7.3.10).',
  features: ['numbers-linked', 'numbers-matrix', 'numbers-colour-map', 'gate-t', 'gate-h', 'circuit-control', 'gate-x'],
  build() {
    const z = C('ZZ(π/4)', 2, ZZ, OPEN2), x = C('XX(π/4)', 2, XX, OPEN2);
    return split('horizontal', 0.5,
      split('vertical', 0.4, leaf('Circuit Editor', { docId: z.id }), leaf('Numbers Editor', { docId: z.id })),
      split('vertical', 0.4, leaf('Circuit Editor', { docId: x.id }), leaf('Numbers Editor', { docId: x.id })));
  },
});

// the two-qubit QFT: the Playground's QFT block, and PQS (7.27) from H, T, T†, CNOTs and a swap
const QFT2_PQS = [[0, 0, 'H'], [1, 0, 'T'], [1, 1, 'T'], ...cx(2, 0, 1), [3, 1, 'Tdg'], ...cx(4, 0, 1), [5, 1, 'H'], [6, 0, 'swap'], [6, 1, 'swap']];
const QFT2_MAP = (() => {
  const q = new CircuitDocument('(qft)', 2);
  q.insertMacro('qft', 0, 0, 2);
  q.setInput(0, 'open'); q.setInput(1, 'open');
  const A = circuitTensor(q), B = mapOf(2, QFT2_PQS);
  if (!sameMap(A, B)) throw new Error('pqs07: PQS (7.27) is not the Playground’s two-qubit QFT');
  return diracOf(A, 2);
})();
demos.push({
  id: 'pqs07-qft',
  anchor: 'sec-7-1-5',
  name: '7.3 The quantum Fourier transform',
  description: 'PQS §7.1.5: the QFT on n qubits sends |x⟩ to a sum over y with phases e^{2πi b(x) b(y)/2ⁿ}, where b(x) reads '
    + 'the bits as a number, q0 the most significant (7.25). On top is the Playground’s QFT block on two qubits; '
    + 'below is PQS’s circuit (7.27) for it: a Hadamard, a controlled phase made of T gates and CNOTs, another Hadamard and '
    + 'a swap. The two Numbers Editors show the same matrix.',
  features: ['gate-qft', 'circuit-group', 'numbers-linked', 'numbers-matrix', 'gate-t', 'gate-h', 'circuit-swap', 'circuit-control'],
  build() {
    const q = C('QFT block', 2, [], OPEN2);
    q.insertMacro('qft', 0, 0, 2);
    const p = C('QFT from PQS (7.27)', 2, QFT2_PQS, OPEN2);
    return split('horizontal', 0.5,
      split('vertical', 0.4, leaf('Circuit Editor', { docId: q.id }), leaf('Numbers Editor', { docId: q.id })),
      split('vertical', 0.4, leaf('Circuit Editor', { docId: p.id }), leaf('Numbers Editor', { docId: p.id })));
  },
});

/* ---------------- Exercises ---------------- */

// 7.1: reading a phase polynomial by labelling wires (PQS §7.1.1)
const READ = [...cx(0, 0, 1), [1, 1, 'T'], ...cx(2, 1, 2), [3, 2, 'Tdg'], ...cx(4, 0, 1), [5, 1, 'T']];
const READ_FOLDED = [...READ, [6, 2, 'T']];
exercises.push({
  title: 'Reading a phase polynomial',
  level: 1,
  summary: 'Label the wires of a CNOT+phase circuit with parities, read off its parity map and phase polynomial, and fold one term away (PQS §7.1.1).',
  statement: 'A circuit of CNOTs and Z-phase gates sends each basis state to $e^{i\\varphi(x)}|Ax\\rangle$ (PQS §7.1.1). To '
    + 'find A and φ, label each input wire with its variable x₀, x₁, x₂ and push the labels through. A CNOT leaves its '
    + 'control’s label alone and puts the XOR of both labels on its target. A Z(α) gate on a wire labelled y adds the term '
    + 'α · y to φ. Work these out by hand first, and use the Boolean View to check.\n\n'
    + '- (a) Answer the first question below, about the circuit **Given**.\n'
    + '- (b) Answer the second question below.\n'
    + '- (c) The circuit **Fold** starts as a copy of Given. Add a single T gate to it, and nothing else, so that the term '
    + 'in x₀ ⊕ x₁ ⊕ x₂ disappears from its phase polynomial.',
  done: 'Both questions are answered, and “Fold” has lost its term in x₀ ⊕ x₁ ⊕ x₂, with one gate more than Given at most.',
  features: ['boolean-view', 'boolean-phase-polynomial', 'boolean-parity', 'gate-t', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'phi', label: '(a) The phase polynomial',
      question: 'What is the phase polynomial φ(x) of Given?',
      options: [
        'π/4 (x₀ ⊕ x₁) − π/4 (x₀ ⊕ x₁ ⊕ x₂) + π/4 x₁',
        'π/4 (x₀ ⊕ x₁) − π/4 x₂ + π/4 x₁',
        'π/4 x₁ − π/4 x₂ + π/4 x₁',
        'π/4 (x₀ ⊕ x₁) − π/4 (x₀ ⊕ x₁ ⊕ x₂) + π/4 (x₀ ⊕ x₁)',
      ],
      answer: 0,
      explain: 'The first CNOT puts x₀ ⊕ x₁ on q1, where the first T sits. The second puts x₀ ⊕ x₁ ⊕ x₂ on q2, under the T†. '
        + 'The third CNOT adds x₀ to q1 again, so the last T sits on x₁.',
      why: [null,
        'When the T† acts, q2 is no longer labelled x₂: the CNOT before it has added the label of q1 to it.',
        'Each CNOT changes its target’s label as you go: label the wires step by step, not from the inputs.',
        'The third CNOT adds x₀ to q1 a second time, and x₀ ⊕ x₀ = 0.'] },
    { kind: 'choice', id: 'parity', label: '(b) The parity map',
      question: 'Which basis state does Given send |x₀ x₁ x₂⟩ to (ignoring the phase)?',
      options: ['|x₀, x₁, x₀ ⊕ x₁ ⊕ x₂⟩', '|x₀, x₀ ⊕ x₁, x₀ ⊕ x₁ ⊕ x₂⟩', '|x₀, x₁, x₂⟩', '|x₀, x₁, x₁ ⊕ x₂⟩'],
      answer: 0,
      explain: 'Read the labels on the output wires: q0 keeps x₀, q1 is back to x₁, and q2 ends with x₀ ⊕ x₁ ⊕ x₂.',
      why: [null, 'The last CNOT adds x₀ to q1 again, which undoes the first one there.', 'q2 was the target of a CNOT and nothing undid it.',
        'When the second CNOT acts, q1 holds x₀ ⊕ x₁, not x₁.'] },
    { kind: 'diagram', doc: 'Fold', equals: formulaOf(3, READ_FOLDED), maxGates: 7, upToPhase: true,
      label: '(c) “Fold” has no term in x₀ ⊕ x₁ ⊕ x₂, with one gate added' },
  ],
  ungraded: [],
  build() {
    const g = C('Given', 3, READ, OPEN3), f = C('Fold', 3, READ, OPEN3);
    g._undoStack = []; f._undoStack = [];
    return withExercise(split('vertical', 0.45, leaf('Circuit Editor', { docId: g.id }), leaf('Boolean View', { docId: g.id })));
  },
});

// 7.2: phase folding by re-synthesis, PQS (7.4) → (7.6)
const PHASE_GATES = ['ctrl', 'X', 'T', 'Tdg', 'S', 'Sdg', 'Z', 'P'];
exercises.push({
  title: 'Phase folding',
  level: 2,
  summary: 'Re-synthesise PQS’s CNOT+phase circuit (7.4) from its phase polynomial, folding two T gates into one phase (PQS §7.1.1, (7.6)).',
  statement: 'The circuit **Given** is PQS’s circuit (7.4), with all four phases equal to π/4. It has six CNOTs and four '
    + 'T gates. Two phases on the same parity add up in the phase polynomial, wherever they are in the circuit, so they '
    + 'can be done by a single phase gate. This is **phase folding** (PQS §7.1.1).\n\n'
    + '- (a) Answer the question below.\n'
    + '- (b) In the circuit **Yours**, build a circuit of at most six gates, using only CNOTs and Z-phase gates (T, T†, S, '
    + 'S†, Z or Z(θ)), that is the same map as Given up to a global phase. Start from Given’s parity map and phase '
    + 'polynomial in the Boolean View.',
  done: 'The question is answered, and “Yours” is Given’s map with at most six CNOTs and phase gates.',
  features: ['boolean-view', 'boolean-phase-polynomial', 'boolean-parity', 'gate-t', 'gate-s', 'circuit-control', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'fold', label: '(a) Which phases fold',
      question: 'In Given, counting the T gates from the left, which two act on the same parity of the inputs?',
      options: ['The first and the third', 'The first and the second', 'The second and the fourth', 'None: each T acts on a different parity'],
      answer: 0,
      explain: 'Both sit on a wire labelled x₁ ⊕ x₂, so their phases add to π/2 in the phase polynomial, which a single S gate gives.',
      why: [null, 'Label the wires: the second T sits on x₀ ⊕ x₁, the first on x₁ ⊕ x₂.',
        'The fourth T sits on x₁ alone; the second on x₀ ⊕ x₁.', 'Look at the Boolean View: φ has three terms, not four.'] },
    { kind: 'diagram', doc: 'Yours', equals: V_MAP, only: PHASE_GATES, maxGates: 6, upToPhase: true,
      label: '(b) “Yours” is Given’s map, from at most six CNOTs and phase gates' },
  ],
  ungraded: [],
  build() {
    const g = C('Given', 3, V, OPEN3), y = C('Yours', 3, [], OPEN3);
    g._undoStack = []; y._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.55, leaf('Circuit Editor', { docId: g.id }), leaf('Boolean View', { docId: g.id })),
      leaf('Circuit Editor', { docId: y.id })));
  },
});

// 7.3: a phase gadget and a Pauli exponential, built from gates (PQS (7.11), (7.17), Def. 7.3.7, (7.65))
exercises.push({
  title: 'Phase gadgets and Pauli exponentials',
  level: 2,
  summary: 'Build a three-legged phase gadget from CNOTs and one T, then the Pauli exponential XX(π/4) (PQS §7.1.2, §7.3.4).',
  statement: 'A **phase gadget** on k wires is the diagonal unitary $|x\\rangle \\mapsto e^{i\\alpha (x_1 \\oplus \\cdots \\oplus x_k)}|x\\rangle$ '
    + '(PQS (7.11)). It is the Pauli exponential Z⋯Z(α) (PQS §7.3.4), and a CNOT ladder with a Z(α) in the middle '
    + 'builds it (Exercise 7.2 in PQS, (7.17)).\n\n'
    + '- (a) In **Gadget**, build $|x_0 x_1 x_2\\rangle \\mapsto e^{i\\pi/4 (x_0 \\oplus x_1 \\oplus x_2)}|x_0 x_1 x_2\\rangle$ from CNOTs and one T gate.\n'
    + '- (b) In **XX**, build the Pauli exponential XX(π/4) on two qubits, using only H, CNOT and T gates. Remember that '
    + 'H Z H = X.',
  done: 'Both circuits are their unitaries, up to a global phase, from the gates allowed.',
  features: ['gate-t', 'gate-h', 'circuit-control', 'circuit-place-gates', 'boolean-phase-polynomial', 'numbers-matrix'],
  checks: [
    { kind: 'diagram', doc: 'Gadget', equals: formulaOf(3, GADGET), only: ['ctrl', 'X', 'T'], maxGates: 5, upToPhase: true,
      label: '(a) “Gadget” is the phase gadget e^{iπ/4 (x₀ ⊕ x₁ ⊕ x₂)}, from CNOTs and one T' },
    { kind: 'diagram', doc: 'XX', equals: XX_MAP, only: ['H', 'ctrl', 'X', 'T'], maxGates: 7, upToPhase: true,
      label: '(b) “XX” is XX(π/4), from H, CNOT and T gates' },
  ],
  ungraded: [],
  build() {
    const g = C('Gadget', 3, [], OPEN3), x = C('XX', 2, [], OPEN2);
    g._undoStack = []; x._undoStack = [];
    return withExercise(split('vertical', 0.55, leaf('Circuit Editor', { docId: g.id }), leaf('Boolean View', { docId: g.id })));
  },
});

// 7.4: path sums (PQS Exercise 7.4) and a controlled phase from CNOTs and T gates (PQS (7.23), (7.26))
const CS = [[0, 0, 'T'], [0, 1, 'T'], ...cx(1, 0, 1), [2, 1, 'Tdg'], ...cx(3, 0, 1)];
const CS_MAP = formulaOf(2, [[0, 0, 'ctrl'], [0, 1, 'S']]);
if (CS_MAP !== formulaOf(2, CS)) throw new Error('pqs07: PQS (7.26) with α = π/2 is not a controlled S');
exercises.push({
  title: 'Path sums and controlled phases',
  level: 2,
  summary: 'Write the path sum of two Hadamards, and build a controlled S from CNOTs and T gates using x·y = ½(x + y − x ⊕ y) (PQS §7.1.4, (7.23), (7.26)).',
  statement: 'A Hadamard sends $|x\\rangle$ to $\\frac{1}{\\sqrt{2}}\\sum_y (-1)^{x \\cdot y}|y\\rangle$, so in a **path sum** each '
    + 'Hadamard brings in a new variable y that is summed over (PQS (7.22)). Phases on products x·y look out of reach '
    + 'of phase gadgets, which only make phases on XORs, but for bits $x \\cdot y = \\frac{1}{2}(x + y - x \\oplus y)$ '
    + '(PQS (7.23)).\n\n'
    + '- (a) Answer the first question below (PQS Exercise 7.4).\n'
    + '- (b) Answer the second question below.\n'
    + '- (c) In **Controlled S**, build the gate $|x\\,y\\rangle \\mapsto e^{i\\frac{\\pi}{2} x \\cdot y}|x\\,y\\rangle$, a '
    + 'controlled S, using only CNOTs, T and T† gates.',
  done: 'Both questions are answered, and “Controlled S” is a controlled S, made of CNOTs, T and T† gates.',
  features: ['gate-t', 'circuit-control', 'gate-x', 'circuit-place-gates', 'boolean-phase-polynomial', 'numbers-matrix', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'hh', label: '(a) The path sum of H · H',
      question: 'Which is the path sum of two Hadamards in a row, applied to |x⟩?',
      options: [
        '½ Σ_{y₁, y₂} (−1)^{x·y₁ + y₁·y₂} |y₂⟩',
        '½ Σ_{y₁, y₂} (−1)^{x·y₁ + x·y₂} |y₂⟩',
        '(1/√2) Σ_y (−1)^{2 x·y} |y⟩',
        '½ Σ_{y₁, y₂} (−1)^{x·y₂ + y₁·y₂} |y₁⟩',
      ],
      answer: 0,
      explain: 'The first Hadamard replaces x by a new variable y₁, with the phase (−1)^{x·y₁}; the second replaces y₁ by y₂, '
        + 'with (−1)^{y₁·y₂}. Summing over y₁ gives 2 when y₂ = x and 0 otherwise, so H·H is the identity.',
      why: [null, 'The second Hadamard acts on the wire’s label after the first, which is y₁, not x.',
        'Each Hadamard brings in a variable of its own, and a factor 1/√2 with it.',
        'The output carries the variable of the last Hadamard.'] },
    { kind: 'choice', id: 'xy', label: '(b) A phase on a product',
      question: 'Which phase polynomial is e^{iα x·y}, as phases on parities?',
      options: ['α/2 · x + α/2 · y − α/2 · (x ⊕ y)', 'α · x + α · y − α · (x ⊕ y)', 'α/2 · (x ⊕ y)', 'α/2 · x + α/2 · y + α/2 · (x ⊕ y)'],
      answer: 0,
      explain: 'Multiply x·y = ½(x + y − x ⊕ y) by α. Each term is a phase gate on a wire carrying x, y or x ⊕ y.',
      why: [null, 'Check x = y = 1: that gives α + α − 0 = 2α, not α.', 'Check x = y = 1: x ⊕ y = 0, so this gives no phase at all.',
        'Check x = 1, y = 0: that gives α/2 + α/2 = α, but x·y = 0.'] },
    { kind: 'diagram', doc: 'Controlled S', equals: CS_MAP, only: ['ctrl', 'X', 'T', 'Tdg'], maxGates: 5, upToPhase: true,
      label: '(c) “Controlled S” is a controlled S, from CNOTs, T and T†' },
  ],
  ungraded: [],
  build() {
    const c = C('Controlled S', 2, [], OPEN2);
    c._undoStack = [];
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Boolean View', { docId: c.id }), leaf('Numbers Editor', { docId: c.id }))));
  },
});

// 7.5: the two-qubit QFT from Clifford+T gates (PQS Exercise 7.5, (7.25)–(7.27))
exercises.push({
  title: 'The quantum Fourier transform',
  level: 2,
  summary: 'Build the two-qubit QFT from H, T, T†, CNOT and a swap, and see which terms of its path sum drop out (PQS §7.1.5, Exercise 7.5).',
  statement: 'The QFT on n qubits is $|\\vec x\\rangle \\mapsto \\frac{1}{\\sqrt{2^n}} \\sum_{\\vec y} e^{\\frac{2\\pi i}{2^n} b(\\vec x) b(\\vec y)}|\\vec y\\rangle$, '
    + 'where b reads a bit string as a number, q0 the most significant (PQS (7.25)). For two qubits, b(x) = 2x₀ + x₁. '
    + 'The circuit **QFT** holds the Playground’s QFT block, for comparison.\n\n'
    + '- (a) In **Yours**, build the two-qubit QFT using only H, T, T†, CNOT and swap gates. The controlled phase it needs '
    + 'is the one of Exercise 7.4.\n'
    + '- (b) Answer the first question below.\n'
    + '- (c) Answer the second question below.',
  done: '“Yours” is the two-qubit QFT, from H, T, T†, CNOT and swap gates, and both questions are answered.',
  features: ['gate-qft', 'gate-h', 'gate-t', 'circuit-control', 'circuit-swap', 'circuit-place-gates', 'numbers-matrix', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: QFT2_MAP, only: ['H', 'T', 'Tdg', 'ctrl', 'X', 'swap'], maxGates: 8, upToPhase: true,
      label: '(a) “Yours” is the two-qubit QFT, from H, T, T†, CNOT and swap gates' },
    { kind: 'choice', id: 'drop', label: '(b) A term that drops out',
      question: 'For two qubits, the phase is (2πi/4)(2x₀ + x₁)(2y₀ + y₁), and expanding it gives a term (2πi/4) · 4x₀y₀. Why can it be left out?',
      options: [
        'It is 2πi x₀y₀, and e^{2πi x₀y₀} = 1 for any bits x₀ and y₀',
        'It is a global phase, the same for every x and y',
        'The Hadamard on q0 cancels it',
        'It is a Clifford phase, so the Optimiser removes it',
      ],
      answer: 0,
      explain: 'Every term whose coefficient is a whole multiple of 2π contributes e^{2πik} = 1, whatever the bits are. The '
        + 'terms left are 2x₀y₁ and 2x₁y₀ (Hadamard-like, π) and x₁y₁ (a controlled phase π/2).',
      why: [null, 'It depends on x₀ and y₀, so it is not the same for every basis state. Try a different reason.',
        'Write out the term’s phase for x₀ = y₀ = 1 first.', 'The Optimiser does not come into it: this is about the formula itself.'] },
    { kind: 'choice', id: 'count', label: '(c) How the circuit grows',
      question: 'The QFT on n qubits is built from n Hadamards, a controlled phase between every pair of qubits, and swaps (PQS Exercise 7.5). How many controlled phases does it need?',
      options: ['n(n − 1)/2', 'n − 1', 'n²', '2ⁿ'],
      answer: 0,
      explain: 'One for each pair of qubits: n(n − 1)/2. For three qubits that is three, with phases π/2, π/4 and π/2. The QFT '
        + 'block in the Playground is built the same way.',
      why: [null, 'That is the number of controlled phases on q0 alone; the other qubits need theirs too.', 'A qubit does not need a controlled phase with itself.',
        'The circuit is efficient: its size grows polynomially in n.'] },
  ],
  ungraded: [],
  build() {
    const q = C('QFT', 2, [], OPEN2);
    q.insertMacro('qft', 0, 0, 2);
    const y = C('Yours', 2, [], OPEN2);
    q._undoStack = []; y._undoStack = [];
    return withExercise(split('horizontal', 0.5,
      split('vertical', 0.4, leaf('Circuit Editor', { docId: q.id }), leaf('Numbers Editor', { docId: q.id })),
      split('vertical', 0.4, leaf('Circuit Editor', { docId: y.id }), leaf('Numbers Editor', { docId: y.id }))));
  },
});

// 7.6: what the Optimiser can and cannot do (PQS §7.6): Toffoli · CNOT · Toffoli is two CNOTs
const TCT = [...tof(0, 0, 1, 2), ...cx(1, 0, 1), ...tof(2, 0, 1, 2)];
const TWO_CNOTS = [...cx(0, 0, 1), ...cx(1, 0, 2)];
const TCT_MAP = formulaOf(3, TCT);
const TCT_OPT = (() => {
  if (TCT_MAP !== formulaOf(3, TWO_CNOTS)) throw new Error('pqs07: Toffoli · CNOT · Toffoli is no longer two CNOTs');
  const g = detached(3, TCT, OPEN3), A = circuitTensor(g), out = {};
  for (const level of ['fuse', 'clifford']) {
    const res = optimise(g, { level });
    if (res.why) throw new Error(`pqs07: the Optimiser refuses Exercise 7.6’s Given: ${res.why}`);
    const B = circuitTensor({ ...g, columns: gatesToColumns(res.gates, 3) });
    if (!Tensor.equalUpToPhase(A, B, 1e-9).equal) throw new Error('pqs07: the Optimiser’s circuit for Exercise 7.6 is not Given’s map');
    out[level] = res;
  }
  const { fuse, clifford } = out;
  if (clifford.after.t === 0) throw new Error('pqs07: the Optimiser now removes every T gate from Exercise 7.6’s Given: rewrite the exercise');
  if (!(clifford.after.t < fuse.after.t && fuse.after.t < fuse.before.t)) throw new Error('pqs07: Exercise 7.6’s T counts no longer fall at each level: rewrite part (a)');
  return { before: fuse.before.t, fuse: fuse.after.t, clifford: clifford.after.t };
})();
exercises.push({
  title: 'What the Optimiser can and cannot do',
  level: 3,
  summary: `Count the T gates the Optimiser keeps in a Clifford+T circuit, see why it keeps ${TCT_OPT.clifford} of ${TCT_OPT.before}, and find that the circuit needs none (PQS §7.6).`,
  statement: 'The circuit **Given** is a Toffoli, a CNOT and another Toffoli. The Optimiser beside it reads each Toffoli '
    + `as seven T gates and some CNOTs, so it starts from ${TCT_OPT.before} T gates. It then simplifies the circuit as a `
    + 'ZX-diagram (PQS §7.6) and extracts a circuit again.\n\n'
    + '- (a) Try both settings of the Optimiser’s **Simplify by** menu, and answer the first question below.\n'
    + '- (b) Answer the second question below.\n'
    + '- (c) Now look at Given’s truth table in the Boolean View. In the circuit **Yours**, build a circuit of at most two '
    + 'gates that is exactly the same map as Given.',
  done: 'Both questions are answered, and “Yours” is exactly Given, in at most two gates.',
  features: ['optimiser-view', 'optimiser-level', 'boolean-view', 'boolean-truth-table', 'circuit-control', 'gate-x', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'counts', label: '(a) T gates at each level',
      question: `Given starts from ${TCT_OPT.before} T gates. How many are left after Spider fusion only, and after Clifford simplification?`,
      options: [
        `${TCT_OPT.fuse}, then ${TCT_OPT.clifford}`,
        `${TCT_OPT.before}, then ${TCT_OPT.clifford}`,
        `${TCT_OPT.fuse}, then 0`,
        `${TCT_OPT.clifford}, then ${TCT_OPT.clifford}`,
      ],
      answer: 0,
      explain: 'On q0 every gate is a control or a phase, so the whole wire fuses into one spider, and the T from each '
        + 'Toffoli there adds up to an S. Clifford simplification then brings a few more together. Neither gets anywhere near 0.',
      why: [null, 'Spider fusion alone already merges some of them: set Simplify by to Spider fusion only and read the T column.',
        'Look at the T column after Clifford simplification.', 'Set Simplify by to Spider fusion only and read the T column again.'] },
    { kind: 'choice', id: 'why', label: '(b) Why T gates stay',
      question: `After Clifford simplification the circuit still has ${TCT_OPT.clifford} T gates. Which statement explains it?`,
      options: [
        'Local complementation and pivoting only remove spiders whose phases are multiples of π/2; a T phase goes only when two spiders fuse and their phases add up to such a multiple',
        `${TCT_OPT.clifford} T gates is the fewest that any circuit for this map can have`,
        'Extracting a circuit from the simplified diagram adds T gates back',
        'The Optimiser keeps T gates on purpose, to keep the circuit shallow',
      ],
      answer: 0,
      explain: 'This is PQS’s observation in §7.6: none of the Clifford rewrites removes a spider with a non-Clifford phase. '
        + 'PQS adds phase-gadget rules (Lemmas 7.6.1, 7.6.2) and gadget fusion (Lemma 7.6.8) to go further; the '
        + 'Playground’s Optimiser does not have them.',
      why: [null, 'Part (c) shows otherwise.',
        'Extraction turns the phases of the spiders that are left into Z(α) gates, one per spider; it does not make new ones.',
        'The Optimiser does not look at depth at all.'] },
    { kind: 'diagram', doc: 'Yours', equals: TCT_MAP, only: ['ctrl', 'X'], maxGates: 2,
      label: '(c) “Yours” is exactly Given, in at most two gates' },
  ],
  ungraded: [],
  build() {
    const g = C('Given', 3, TCT, OPEN3), y = C('Yours', 3, [], OPEN3);
    g._undoStack = []; y._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: g.id }), leaf('Optimiser', { docId: g.id })),
      split('horizontal', 0.5, leaf('Boolean View', { docId: g.id }), leaf('Circuit Editor', { docId: y.id }))));
  },
});

// 7.7: two phase gadgets that cancel, by gadget fusion (gf) and then copying (PQS §7.1.2, (7.10), (gf))
// the gadgets hang below the wires (each phase spider a state into its hub), so copying it through the hub works directly
const gadgetsOn = (phases, d) => {
  const i0 = inWire(d, 120, 520), i1 = inWire(d, 320, 520), o0 = inWire(d, 120, 100), o1 = inWire(d, 320, 100);
  const q0 = add(d, NT.Z_SPIDER, 120, 220, { i: 1 + phases.length, o: 1, label: '' });
  const q1 = add(d, NT.Z_SPIDER, 320, 220, { i: 1 + phases.length, o: 1, label: '' });
  wire(d, i0, 0, q0, 0); wire(d, i1, 0, q1, 0); wire(d, q0, 0, o0, 0); wire(d, q1, 0, o1, 0);
  phases.forEach((ph, k) => {
    const x = 190 + 60 * k;
    const hub = add(d, NT.X_SPIDER, x, 330, { i: 1, o: 2, label: '' }), leafZ = add(d, NT.Z_SPIDER, x, 420, { i: 0, o: 1, label: ph });
    wire(d, leafZ, 0, hub, 0); wire(d, hub, 0, q0, 1 + k); wire(d, hub, 1, q1, 1 + k);
  });
};
const twoWires = d => {
  const i0 = inWire(d, 120, 520), i1 = inWire(d, 320, 520), o0 = inWire(d, 120, 100), o1 = inWire(d, 320, 100);
  wire(d, i0, 0, o0, 0); wire(d, i1, 0, o1, 0);
  add(d, NT.SCALAR, 420, 310, { label: '1/2' });
};
exercises.push({
  title: 'Two gadgets cancel',
  level: 2,
  summary: 'Prove that phase gadgets with opposite phases on the same wires cancel: gadget fusion (gf), then the phase-free gadget comes apart (PQS §7.1.2).',
  statement: 'A **phase gadget** is a Z spider with phase α joined to a phase-free X spider, the hub, whose other legs go '
    + 'to the wires (PQS (7.10)). Two gadgets on exactly the same wires fuse into one, and their phases add: this is '
    + '**gadget fusion** (gf). In the Playground it is one rewrite, under **Graph-like ▾**, when you select the two '
    + 'gadgets’ phase spiders.\n\n'
    + '- (a) In the Proof Editor, the first step has two gadgets on the same two wires, with phases π/4 and −π/4. The '
    + 'last step is the two wires on their own, times ½ (PQS leaves this number out, but the Playground keeps it). Fill in '
    + 'the steps between. Start with gadget fusion. A gadget with phase 0 then comes apart: its phase spider is a state that '
    + 'copies through the hub, and what is left fuses into the wires.\n',
  done: 'The proof is solved: every step checks, and each is one rule.',
  features: ['proof-goal', 'proof-check', 'diagram-graph-menu', 'rule-gadget-fuse', 'rule-copy', 'rule-fuse', 'rule-identity', 'rule-numbers'],
  checks: [{ kind: 'goal', proof: 'Two gadgets cancel', label: '(a) The gadgets are gone: the proof is solved' }],
  ungraded: [],
  build() {
    const p = goalProof('Two gadgets cancel', { build: d => gadgetsOn(['π/4', '-π/4'], d) }, { build: twoWires }, { minSteps: 4 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'gadget' })));
  },
});

// 7.8: a phase gadget walks through a CNOT's target and gains a leg (PQS (7.15), Exercise 7.2), proved by
// strong complementarity and fusion; the one-click walking rewrite is not allowed
const cnotAndGadget = after => d => {
  const i0 = inWire(d, 120, 520), i1 = inWire(d, 320, 520), o0 = inWire(d, 120, 80), o1 = inWire(d, 320, 80);
  const leafZ = add(d, NT.Z_SPIDER, 470, after ? 330 : 470, { i: 0, o: 1, label: 'π/4' });
  if (!after) {
    // the gadget on q1 before the CNOT: i1 → a → t → o1, with the hub on a
    const c = add(d, NT.Z_SPIDER, 120, 250, { i: 1, o: 2, label: '' }), t = add(d, NT.X_SPIDER, 320, 250, { i: 2, o: 1, label: '' });
    const a = add(d, NT.Z_SPIDER, 320, 380, { i: 2, o: 1, label: '' }), hub = add(d, NT.X_SPIDER, 420, 420, { i: 1, o: 1, label: '' });
    wire(d, i0, 0, c, 0); wire(d, c, 0, o0, 0); wire(d, c, 1, t, 1);
    wire(d, i1, 0, a, 0); wire(d, a, 0, t, 0); wire(d, t, 0, o1, 0);
    wire(d, leafZ, 0, hub, 0); wire(d, hub, 0, a, 1);
  } else {
    // after the CNOT, on both wires: i1 → t → a → o1, the hub on a and on the control spider
    // (drawn the way strong complementarity leaves it: the X spiders' legs point up into the Z spiders)
    const c = add(d, NT.Z_SPIDER, 120, 250, { i: 3, o: 1, label: '' }), t = add(d, NT.X_SPIDER, 320, 380, { i: 1, o: 2, label: '' });
    const a = add(d, NT.Z_SPIDER, 320, 200, { i: 2, o: 1, label: '' }), hub = add(d, NT.X_SPIDER, 420, 300, { i: 1, o: 2, label: '' });
    wire(d, i0, 0, c, 0); wire(d, c, 0, o0, 0); wire(d, t, 1, c, 1);
    wire(d, i1, 0, t, 0); wire(d, t, 0, a, 0); wire(d, a, 0, o1, 0);
    wire(d, leafZ, 0, hub, 0); wire(d, hub, 1, c, 2); wire(d, hub, 0, a, 1);
    add(d, NT.SCALAR, 520, 160, { label: '√2' });
  }
};
exercises.push({
  title: 'A gadget walks through a CNOT',
  level: 3,
  summary: 'Prove PQS (7.15): a phase gadget on a CNOT’s target, pushed through the CNOT, gains a leg on the control. By strong complementarity and fusion (PQS Exercise 7.2).',
  statement: 'A phase gadget commutes with a CNOT if it only touches the control, because the gadget’s leg and the control '
    + 'are both Z spiders and fuse (PQS (7.14)). On the target it is different. Pushed through the CNOT, the gadget picks '
    + 'up an extra leg on the control (7.15), and read backwards, a gadget on both wires loses that leg (7.16). PQS leaves '
    + 'the proof as its Exercise 7.2.\n\n'
    + '- (a) In the Proof Editor, the first step is a CNOT with a π/4 gadget on its target wire, before it. The last is '
    + 'the CNOT with the gadget after it, on both wires, times √2 (PQS writes ∝ and leaves the number out). Fill in the '
    + 'steps between with strong complementarity and spider fusion. The one-click **Walk a phase gadget** rewrite under '
    + '**Graph-like ▾** does exactly this step, so it is not allowed here.\n',
  done: 'The proof is solved by strong complementarity and fusion: (7.15) holds.',
  features: ['proof-goal', 'proof-check', 'rule-bialgebra', 'rule-fuse', 'rule-gadget-walk'],
  checks: [{ kind: 'goal', proof: 'A gadget walks through a CNOT', notRules: ['gadget-walk'],
    label: '(a) The proof is solved, without the walking rewrite' }],
  ungraded: [],
  build() {
    const p = goalProof('A gadget walks through a CNOT', { build: cnotAndGadget(false) }, { build: cnotAndGadget(true) }, { minSteps: 2 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'strong complementarity' })));
  },
});

export default {
  number: 7,
  prefix: 'pqs',
  part: 2,
  order: 17,
  title: 'Universal circuits',
  page: 'pqs07.html',
  demos,
  exercises,
};

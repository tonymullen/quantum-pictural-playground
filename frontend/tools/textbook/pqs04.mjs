/**
 * Chapter 4 — CNOT circuits and parity matrices (Picturing Quantum Software
 * ch. 4): Part II's first chapter, its demos and exercise starters.
 *
 * Text: textbook/pqs04.html. PQS numbers are checked against its HTML edition,
 * Preprint Version 1.4.0 (13 October 2026). Bits and kets are written qubit by
 * qubit, q0 first (the circuits' ⊗ order is top wire first).
 *
 * The order of Algorithm 1's CNOTs (checked 2026-12-08 against both editions):
 * the October 2024 PDF (v1.1.0, ir.cwi.nl/pub/34646) eliminates by columns,
 * A E₁⋯E_k = 1, so its CNOTs come out in circuit order. The online edition
 * (v1.4.0) eliminates by rows but keeps that order (it writes E₁⋯E_k A = 1 where
 * the row operations give E_k⋯E₁ A = 1), so its CNOTs, in the order returned,
 * make A⁻¹. Computed here (BooleanCircuit.js, y = A x, row operations) they are
 * reversed to make A. The book's box "Which way round the gates go" says so;
 * Exercise 4.2 checks the circuit against Given exactly.
 */
import { add, NT, circuit, diagram, goalProof, rewriteProof, leaf, split, withExercise, derivedDiagram } from '../demo-kit.mjs';
import CircuitDocument from '../../js/editors/CircuitEditor/CircuitDocument.js';
import { analyse, subspaceOf } from '../../js/core/BooleanCircuit.js';
import { zxNormalForm } from '../../js/editors/BooleanView/BooleanView.js';

const demos = [];
const exercises = [];

/* ---------------- Little circuits ---------------- */

/** CNOT cells [step, qubit, gate] for CNOTs [control, target], one per step. */
const cnots = list => list.flatMap(([c, t], k) => [[k, c, 'ctrl'], [k, t, 'X']]);
/** The circuit's map as a Dirac formula: Σ_x |f(x)⟩⟨x| (bits q0 first), for a check. */
function mapFormula(n, cells) {
  const c = new CircuitDocument('m', n);
  c._edit(() => { for (const [t, q, gate] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = { gate }; } });
  const bits = v => Array.from({ length: n }, (_, q) => (v >> q) & 1).join('');
  return analyse(c).table.map(r => `|${bits(r.y)}\\rangle\\langle ${bits(r.x)}|`).join(' + ');
}
/** PQS Algorithm 1 (CNOT-SYNTH), to know how many CNOTs it gives: row t ⊕= row c is a CNOT from c to t. */
function algorithm1(A0) {
  const A = A0.map(r => [...r]), n = A.length, ops = [];
  const add = (t, c) => { for (let k = 0; k < n; k++) A[t][k] ^= A[c][k]; ops.push([c, t]); };
  for (let i = 0; i < n; i++) {
    if (!A[i][i]) { const k = A.findIndex((r, j) => j > i && r[i]); add(i, k); }
    for (let j = i + 1; j < n; j++) if (A[j][i]) add(j, i);
  }
  for (let i = n - 1; i >= 0; i--) for (let j = i - 1; j >= 0; j--) if (A[j][i]) add(j, i);
  return ops;
}
const matText = A => A.map(r => `(${r.join(' ')})`).join(' ');

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs04-tour',
  anchor: 'playground',
  name: '4.0 Parity matrices',
  description: 'PQS §4.1: a CNOT circuit sends each basis state to one basis state, |x⟩ ↦ |Ax⟩, with A a parity matrix over 𝔽₂ '
    + '(Prop. 4.1.3). The Boolean View writes A out, with each output as the parity of some inputs; the Numbers Editor '
    + 'shows the same circuit as its 8 × 8 matrix, a permutation of the basis states (PQS Remark 4.1.5: two matrices '
    + 'for one circuit). Add a CNOT and watch both change; Synthesise as CNOTs builds a circuit back from A.',
  features: ['boolean-view', 'boolean-parity', 'boolean-truth-table', 'boolean-synthesise', 'circuit-control', 'gate-x',
    'circuit-place-gates', 'numbers-linked', 'numbers-matrix'],
  build() {
    const c = circuit('A CNOT circuit', 3, cnots([[0, 1], [1, 2]]), ['open', 'open', 'open']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Boolean View', { docId: c.id }));
  },
});

demos.push({
  id: 'pqs04-phasefree',
  anchor: 'sec-4-2',
  name: '4.1 Strong complementarity',
  description: 'PQS §4.2 and Figure 4.1: the phase-free ZX-calculus has spider fusion and strong complementarity (sc). '
    + 'A CNOT is a Z spider joined to an X spider by one wire; (sc) turns them into a complete bipartite graph, an X '
    + 'spider for each of the Z spider’s other legs and a Z spider for each of the X spider’s. The Rule Reference '
    + 'beside it gives each rule’s name in PQP and in PQS.',
  features: ['proof-check', 'proof-rule-note', 'rule-bialgebra', 'rules-reference', 'link-circuit-diagram'],
  build() {
    const c = circuit('A CNOT', 2, cnots([[0, 1]]), ['open', 'open']);
    const sc = d => [...d.nodes.values()].filter(n => n.type.key === 'z-spider' || n.type.key === 'x-spider');
    const p = rewriteProof('Strong complementarity on a CNOT', derivedDiagram(c), [
      { rule: 'bialgebra', pick: sc, note: 'strong complementarity (sc): the Z and the X spider, joined by one wire, become a 2 × 2 complete bipartite graph' },
    ]);
    return split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 1 }), leaf('Rule Reference', { q: 'pqs' }));
  },
});

demos.push({
  id: 'pqs04-line',
  anchor: 'sec-4-4',
  name: '4.2 CNOTs on a line',
  description: 'PQS §4.4: on hardware where qubit 0 can only talk to qubit 1, and qubit 1 to qubit 2, a CNOT from q0 to q2 '
    + 'has to be built from CNOTs between neighbours. Swap insertion (PQS (4.20)) does it with seven: swap q1 and q2 '
    + '(three CNOTs), a CNOT from q0 to q1, and swap back. The two Boolean Views show the same parity matrix. Exercise 4.5 '
    + 'asks for a cheaper way.',
  features: ['boolean-view', 'boolean-parity', 'circuit-control', 'gate-x', 'circuit-place-gates'],
  build() {
    const swap12 = [[1, 2], [2, 1], [1, 2]];
    const ins = circuit('By swap insertion', 3, cnots([...swap12, [0, 1], ...swap12]), ['open', 'open', 'open']);
    const direct = circuit('A CNOT from q0 to q2', 3, cnots([[0, 2]]), ['open', 'open', 'open']);
    return split('vertical', 0.45, leaf('Circuit Editor', { docId: ins.id }),
      split('horizontal', 0.5, leaf('Boolean View', { docId: ins.id }), leaf('Boolean View', { docId: direct.id })));
  },
});

demos.push({
  id: 'pqs04-subspace',
  anchor: 'sec-4-3',
  name: '4.3 States as subspaces',
  description: 'PQS §4.3: a phase-free state is, up to a number, the sum of |x⟩ over an 𝔽₂-linear subspace S (Theorem 4.3.2). '
    + 'Here q0 and q1 start in |+⟩ and q2 in |0⟩, and two CNOTs follow. The Boolean View’s section “As a subspace” gives a '
    + 'basis of S, its four elements, and S⊥ with the parity check it stands for (the X-Z normal form, Definition 4.3.7). '
    + 'Below the circuit is the Z-X normal form (Definition 4.3.1): one Z spider per basis vector of S, joined to the X '
    + 'spiders on the outputs where the vector has a 1. Change the inputs or the CNOTs and the subspace follows; '
    + 'Draw the Z-X normal form makes a new diagram.',
  features: ['boolean-view', 'boolean-subspace', 'circuit-control', 'gate-x', 'circuit-place-gates'],
  build() {
    const c = circuit('A phase-free state', 3, cnots([[0, 1], [1, 2]]), ['+', '+', '0']);
    const sp = subspaceOf(c, analyse(c));
    if (sp?.basis?.length !== 2) throw new Error('pqs04-subspace: expected a 2-dimensional subspace');
    const nf = diagram('A phase-free state · Z-X normal form', d => zxNormalForm(d, sp.basis, 3));
    return split('horizontal', 0.55,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Diagram Editor', { docId: nf.id })),
      leaf('Boolean View', { docId: c.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 4.1: three CNOTs, read off by hand
const READ = [[0, 1], [2, 0], [1, 2]];
exercises.push({
  title: 'Reading a parity matrix',
  level: 1,
  summary: 'Work out the parity matrix of a three-CNOT circuit by hand (PQS Exercise 4.1(a)), then check it in the Boolean View.',
  statement: 'A CNOT circuit sends a basis state |x⟩ to |Ax⟩, where A is its **parity matrix**: row i says which inputs '
    + 'output i is the parity of (PQS Definition 4.1.2, Proposition 4.1.3). A CNOT from qubit i to qubit j is the identity '
    + 'matrix with one extra 1, $E_{ij}$ (Example 4.1.6), and a circuit’s parity matrix is the product of its gates’ — '
    + 'the last gate on the left.\n\n'
    + '- (a) The circuit **Three CNOTs** has a CNOT from q0 to q1, then from q2 to q0, then from q1 to q2. Work out its '
    + 'parity matrix by hand: follow the parities x₀, x₁, x₂ along the wires.\n'
    + '- (b) Answer the question below, then check your answer in the Boolean View (open it from any panel’s editor menu).',
  done: 'The question is answered.',
  features: ['boolean-view', 'boolean-parity', 'circuit-control', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'matrix', label: '(b) Its parity matrix',
      question: 'Rows y₀, y₁, y₂; columns x₀, x₁, x₂. Which is the parity matrix of Three CNOTs?',
      options: [
        '(1 0 1) (1 1 0) (1 1 1)',
        '(1 0 1) (1 1 0) (0 1 1)',
        '(1 1 1) (1 0 1) (0 1 1)',
        '(1 1 1) (0 1 1) (1 0 1)',
      ],
      answer: 0,
      explain: 'After the first CNOT, q1 holds x₀ ⊕ x₁; after the second, q0 holds x₀ ⊕ x₂; the third adds q1’s parity to q2: x₀ ⊕ x₁ ⊕ x₂.',
      why: [null,
        'That is each CNOT acting on the inputs as they were: the third CNOT sees q1 after the first has changed it.',
        'That is the gates in the opposite order.',
        'That is the transpose (PQS Remark 4.1.5: the transpose is not the inverse, nor the same matrix).'] },
  ],
  ungraded: ['(a) the working by hand'],
  build() {
    const c = circuit('Three CNOTs', 3, cnots(READ), ['open', 'open', 'open']);
    c._undoStack = [];
    return withExercise(leaf('Circuit Editor', { docId: c.id }));
  },
});

// 4.2: a long circuit, synthesised again by Algorithm 1
const GIVEN = [[1, 2], [1, 0], [2, 0], [0, 1], [1, 0], [0, 1], [2, 1]];
const GIVEN_A = (() => { const c = new CircuitDocument('g', 3); c._edit(() => { c.columns = cnots(GIVEN).reduce((cols, [t, q, gate]) => { while (cols.length <= t) cols.push(Array(3).fill(null)); cols[t][q] = { gate }; return cols; }, []); }); return analyse(c).affine.A; })();
const GIVEN_SYNTH = algorithm1(GIVEN_A).length;
exercises.push({
  title: 'Synthesise it again',
  level: 2,
  summary: `A circuit of ${GIVEN.length} CNOTs has a parity matrix that Gaussian elimination builds with ${GIVEN_SYNTH}: find it (PQS Exercise 4.1(b), Algorithm 1).`,
  statement: `The circuit **Given** has ${GIVEN.length} CNOTs. Every invertible parity matrix is a CNOT circuit, and PQS Algorithm 1 `
    + '(CNOT-SYNTH) finds one by Gauss–Jordan elimination: reduce A to the identity with row operations, and each '
    + 'operation “add row c to row t” is a CNOT with control c and target t (Theorem 4.1.7).\n\n'
    + '- (a) Find the parity matrix of **Given** (the Boolean View will tell you).\n'
    + `- (b) Run Algorithm 1 on it by hand, and build the CNOTs it gives in the circuit **Yours**: at most ${GIVEN_SYNTH}, `
    + 'with the same parity matrix as Given.\n'
    + '- (c) Answer the question below.',
  done: `“Yours” has the same parity matrix as “Given”, with at most ${GIVEN_SYNTH} CNOTs, and the question is answered.`,
  features: ['boolean-view', 'boolean-parity', 'circuit-control', 'circuit-place-gates', 'gate-x', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: mapFormula(3, cnots(GIVEN)), only: ['ctrl', 'X'], maxGates: GIVEN_SYNTH,
      label: `(b) “Yours” is the same CNOT circuit as Given, in at most ${GIVEN_SYNTH} CNOTs` },
    { kind: 'choice', id: 'invertible', label: '(c) Why it can be done',
      question: 'Algorithm 1 needs A to be invertible. Why is the parity matrix of a CNOT circuit always invertible?',
      options: [
        'It is a product of the gates’ matrices E_ij, and each E_ij is its own inverse',
        'A parity matrix is always symmetric',
        'A parity matrix always has 1s on its diagonal',
        'A CNOT circuit’s parity matrix is always the identity',
      ],
      answer: 0,
      explain: 'E_ij E_ij = 1 (PQS Example 4.1.6), so a product of them is invertible: undo the gates in reverse order.',
      why: [null, 'The parity matrix of Three CNOTs (Exercise 4.1) is not symmetric.', 'A swap’s parity matrix has 0s on its diagonal (Part I, Exercise 9.9).', 'Then every CNOT circuit would do nothing.'] },
  ],
  ungraded: ['(b) running Algorithm 1 by hand'],
  build() {
    const g = circuit('Given', 3, cnots(GIVEN), ['open', 'open', 'open']);
    const y = circuit('Yours', 3, [], ['open', 'open', 'open']);
    g._undoStack = []; y._undoStack = [];
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: y.id }), leaf('Boolean View', { docId: g.id })));
  },
});

// 4.3: undo a CNOT circuit; its inverse is not its transpose
exercises.push({
  title: 'Undoing a CNOT circuit',
  level: 1,
  summary: 'Build the inverse of a CNOT circuit, and see that its parity matrix is the inverse, not the transpose (PQS Remark 4.1.5).',
  statement: 'For a unitary, the inverse is the adjoint: transpose and conjugate. A parity matrix is different: its inverse '
    + 'need not be its transpose (PQS Remark 4.1.5). Each CNOT is its own inverse (Example 4.1.6), so a CNOT circuit is '
    + 'undone by its own gates in reverse order.\n\n'
    + '- (a) The circuit **Forward** is the circuit of Exercise 4.1. In **Backward**, build a circuit of at most three '
    + 'CNOTs that undoes it: Forward followed by Backward is the identity.\n'
    + '- (b) Compare the two parity matrices in the Boolean View, and answer the question below.',
  done: '“Backward” undoes “Forward” with at most three CNOTs, and the question is answered.',
  features: ['boolean-view', 'boolean-parity', 'circuit-control', 'circuit-place-gates', 'gate-x', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Backward', equals: mapFormula(3, cnots([...READ].reverse())), only: ['ctrl', 'X'], maxGates: 3,
      label: '(a) “Backward” undoes “Forward”, with at most three CNOTs' },
    { kind: 'choice', id: 'transpose', label: '(b) Inverse or transpose',
      question: 'Forward’s parity matrix is A = (1 0 1) (1 1 0) (1 1 1). Which is Backward’s?',
      options: ['(1 1 1) (1 0 1) (0 1 1)', '(1 1 1) (0 1 1) (1 0 1)', '(1 0 1) (1 1 0) (1 1 1)', '(0 1 0) (0 1 1) (1 0 1)'],
      answer: 0,
      explain: 'Backward’s matrix is A⁻¹: A times it is the identity. It is not Aᵀ = (1 1 1) (0 1 1) (1 0 1), whose product with A is not the identity.',
      why: [null, 'That is Aᵀ, the transpose: multiply it by A and see that you do not get the identity.', 'That is A itself: Forward twice is not the identity.',
        'Check it in the Boolean View: link it to Backward.'] },
  ],
  ungraded: [],
  build() {
    const f = circuit('Forward', 3, cnots(READ), ['open', 'open', 'open']);
    const b = circuit('Backward', 3, [], ['open', 'open', 'open']);
    f._undoStack = []; b._undoStack = [];
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: b.id }), leaf('Boolean View', { docId: f.id })));
  },
});

// 4.4: two CNOTs cancel, by the phase-free rules
exercises.push({
  title: 'Two CNOTs cancel, by rewriting',
  level: 2,
  summary: 'Prove with the phase-free ZX rules that a CNOT followed by the same CNOT is the identity (PQS §4.2).',
  statement: 'The phase-free ZX-calculus (PQS §4.2, Figure 4.1) is enough to prove every equation between CNOT circuits '
    + '(Theorem 4.2.14). Here is a small one: a CNOT is its own inverse ($E_{ij}^2 = 1$, Example 4.1.6).\n\n'
    + '- (a) In the Proof Editor, the first step is the diagram of two CNOTs, one after the other, and the last is two '
    + 'plain wires. Fill in the steps between, each one rewrite: fuse spiders, disconnect a Z and an X spider joined by '
    + 'two wires (complementarity), remove identities, and multiply the numbers.\n',
  done: 'The proof is solved: every step checks, and each is one rule.',
  features: ['proof-goal', 'proof-check', 'rule-fuse', 'rule-hopf', 'rule-identity', 'rule-numbers'],
  checks: [{ kind: 'goal', proof: 'Two CNOTs cancel', label: '(a) CNOT · CNOT = 1: the proof is solved' }],
  ungraded: [],
  build() {
    const c = circuit('Two CNOTs', 2, cnots([[0, 1], [0, 1]]), ['open', 'open']);
    const two = derivedDiagram(c);
    // the goal: two plain wires, where the two qubits' wires are
    const xs = [...two.nodes.values()].filter(n => n.type.key === 'z-spider' || n.type.key === 'x-spider').map(n => n.x);
    const left = Math.min(...xs), right = Math.max(...xs);
    const p = goalProof('Two CNOTs cancel', { from: two }, { build: d => { add(d, NT.IDENTITY, left, 300); add(d, NT.IDENTITY, right, 300); } }, { minSteps: 3 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'spider' })));
  },
});

// 4.5: a CNOT across a line of three, from CNOTs between neighbours
exercises.push({
  title: 'A CNOT across a line',
  level: 3,
  summary: 'Build a CNOT from q0 to q2 out of CNOTs between neighbouring qubits only, with four of them (PQS §4.4).',
  statement: 'On a line of three qubits, q0 can talk only to q1, and q1 only to q0 and q2 (PQS §4.4). Swap insertion '
    + 'makes a CNOT from q0 to q2 with seven neighbouring CNOTs (demo 4.2). PQS shows a cheaper way, by thinking of '
    + 'what each CNOT does to the parities (§4.4, (4.21)–(4.23)).\n\n'
    + '- (a) In the circuit **On a line**, build a CNOT from q0 to q2 using only CNOTs between neighbours (q0–q1 and '
    + 'q1–q2), at most four of them. Every step may act on two neighbouring qubits only.\n',
  done: '“On a line” is a CNOT from q0 to q2, made of at most four CNOTs between neighbours.',
  features: ['boolean-view', 'boolean-parity', 'circuit-control', 'circuit-place-gates', 'gate-x'],
  checks: [
    { kind: 'diagram', doc: 'On a line', equals: mapFormula(3, cnots([[0, 2]])), only: ['ctrl', 'X'], maxGates: 4, adjacent: true,
      label: '(a) “On a line” is a CNOT from q0 to q2, in at most four CNOTs between neighbours' },
  ],
  ungraded: [],
  build() {
    const c = circuit('On a line', 3, [], ['open', 'open', 'open']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Boolean View', { docId: c.id })));
  },
});

// 4.6: a phase-free state for a given subspace (the subspace of PQS Exercise 4.13), its perp, and (4.19)
exercises.push({
  title: 'A state from a subspace',
  level: 2,
  summary: 'Build the phase-free state of the subspace Span{110, 011} with two CNOTs, find its S⊥, and see what a CNOT does to the subspace (PQS §4.3, (4.19)).',
  statement: 'A phase-free state is, up to a number, the sum of |x⟩ over a subspace S of 𝔽₂ⁿ (PQS Theorem 4.3.2). Take '
    + 'S = Span{110, 011}, the subspace of PQS Exercise 4.13 (bits q0 first).\n\n'
    + '- (a) The circuit **Yours** starts in |+⟩|0⟩|+⟩. Add at most two CNOTs so that its state is '
    + '½(|000⟩ + |110⟩ + |011⟩ + |101⟩). The Boolean View beside it shows the subspace of whatever you build.\n'
    + '- (b) and (c) Answer the questions below.',
  done: '“Yours” is the state of Span{110, 011}, with at most two CNOTs, and both questions are answered.',
  features: ['boolean-view', 'boolean-subspace', 'circuit-control', 'circuit-place-gates', 'gate-x', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: '\\frac{1}{2}(|000\\rangle + |110\\rangle + |011\\rangle + |101\\rangle)',
      only: ['ctrl', 'X'], maxGates: 2, label: '(a) “Yours” is the state of Span{110, 011}, with at most two CNOTs' },
    { kind: 'choice', id: 'perp', label: '(b) The parity checks',
      question: 'S⊥ is the set of w with w·v = 0 for every v in S; its vectors are the parity checks the X-Z normal form '
        + 'describes (Definition 4.3.7). Which is S⊥ for S = Span{110, 011}?',
      options: ['Span{111}', 'Span{101}', 'Span{110, 011}', 'Span{010}'],
      answer: 0,
      explain: '111·110 = 1 ⊕ 1 = 0 and 111·011 = 0, and S⊥ has dimension 3 − 2 = 1. So every element of S satisfies '
        + 'x₀ ⊕ x₁ ⊕ x₂ = 0: an even number of 1s.',
      why: [null, '101·110 = 1: 101 is not orthogonal to 110.', 'That is S itself. Over 𝔽₂ a vector can be orthogonal to '
        + 'itself (110·110 = 0), but 110·011 = 1.', '010·110 = 1.'] },
    { kind: 'choice', id: 'image', label: '(c) A CNOT on the state',
      question: 'Now add a CNOT from q0 to q1 after your circuit. By PQS (4.19), the new state is the sum over p(S), where p is '
        + 'the CNOT’s parity map. Which bit strings are in p(S)?',
      options: ['000, 100, 011, 111', '000, 110, 011, 101', '000, 010, 111, 101', '000, 100, 010, 001'],
      answer: 0,
      explain: 'p(x₀, x₁, x₂) = (x₀, x₀ ⊕ x₁, x₂), so 110 ↦ 100, 011 ↦ 011 and 101 ↦ 111. A CNOT is invertible, so p(S) '
        + 'has as many elements as S, and it is again a subspace.',
      why: [null, 'That is S itself: the CNOT does change it.', 'That is a CNOT from q1 to q0.', 'That is not a subspace: '
        + '100 ⊕ 010 = 110 is missing.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Yours', 3, [], ['+', '0', '+']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Boolean View', { docId: c.id })));
  },
});

export default {
  number: 4,
  prefix: 'pqs',
  part: 2,
  order: 14,
  title: 'CNOT circuits and parity matrices',
  page: 'pqs04.html',
  demos,
  exercises,
};

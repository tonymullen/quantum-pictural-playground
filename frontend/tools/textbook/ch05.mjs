/**
 * Chapter 5 — Hilbert space from diagrams (PQP ch. 5): its demos and exercise starters.
 *
 * Text: textbook/ch05.html. PQP numbers are checked against the authors' PDF
 * (printed pages 171–277). PQP indexes qubit bases from 0, writes a matrix entry
 * f^j_i = ⟨j|f|i⟩ (row j from the output, column i from the input), and numbers
 * the Bell basis B₀ = Φ⁺, B₁ = Ψ⁺, B₂ = Φ⁻, B₃ = Ψ⁻ (5.50).
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, NT, Tensor,
  mat, inWire, num,
} from '../demo-kit.mjs';
import * as KG from '../../js/core/KnownGates.js';
import { daggerOfGdg, gdg } from './ch04.mjs';

/** The Bell circuit as one box: H on the first wire, then CNOT (PQP Exercise 5.97). */
const BELL = Tensor.mul(KG.CNOT, Tensor.kron(KG.H, Tensor.fromRows([[[1, 0], [0, 0]], [[0, 0], [1, 0]]])));

/* ---------------- Little diagrams ---------------- */

const boxOnWire = (label, tensor) => d => { const i = inWire(d, 200, 320), b = add(d, NT.MORPHISM, 200, 220, { label, tensor }); wire(d, i, 0, b, 0); };

const M = mat([[1, 2], [[0, 3], 4]]);          // rows are outputs: ⟨1|M|0⟩ = 3i, ⟨0|M|1⟩ = 2, tr M = 5
const N = mat([[0, 1], [1, 1]]);
const P = mat([[1, 2], [2, 1]]);                // self-adjoint, positive diagonal, eigenvalues 3 and −1 (PQP p. 201)
const Q = mat([[2, 1], [1, 2]]);                // positive: eigenvalues 3 and 1
const R = mat([[1, [0, 1]], [[0, -1], 1]]);     // positive: eigenvalues 2 and 0

/** Σᵢ |i⟩⟨i|: the effect i below the state i, summed over i (PQP (5.17)). */
const resolution = d => { add(d, NT.EFFECT, 200, 300, { label: 'i' }); add(d, NT.STATE, 200, 150, { label: 'i' }); d.setSumIndices(['i']); };
const plainWire = d => inWire(d, 200, 220);
/** The circle: a cup closed by a cap (PQP Cor. 5.33). */
const circle = d => { const c = add(d, NT.CUP, 200, 300), k = add(d, NT.CAP, 200, 150); wire(d, c, 0, k, 0); wire(d, c, 1, k, 1); };
/** ⟨e|M|s⟩: a basis state, M, a basis effect. */
const sandwich = (s, e) => d => {
  const st = add(d, NT.STATE, 200, 320, { label: s }), m = add(d, NT.MORPHISM, 200, 220, { label: 'M', tensor: M }), ef = add(d, NT.EFFECT, 200, 120, { label: e });
  wire(d, st, 0, m, 0); wire(d, m, 0, ef, 0);
};
const bellCircuit = (name, ins) => circuit(name, 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ins);

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp05-tour',
  anchor: 'playground',
  name: '5.0 Sums and matrices',
  description: "The workbook for Chapter 5’s walkthrough. It holds a box M with numbers in it, one of M’s matrix entries, ⟨1|M|0⟩ (PQP Def. 5.16), and the resolution of the identity, Σᵢ |i⟩⟨i| = 1, as a proof with a sum in it (Thm 5.31).",
  features: ['node-box', 'numbers-linked', 'numbers-matrix', 'numbers-colour-map', 'numbers-properties',
    'diagram-sum-over', 'dirac-generate', 'dirac-sum', 'link-hover', 'proof-check', 'rule-resolve'],
  build() {
    const m = diagram('M', boxOnWire('M', M));
    diagram('⟨1|M|0⟩', sandwich('0', '1'));
    const r = proof('Resolution of the identity (5.17)', [
      { build: plainWire },
      { build: resolution, relation: '=', note: 'resolution of the identity (PQP Thm 5.31)' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: m.id })),
      split('vertical', 0.55, leaf('Proof Editor', { proofId: r.id, selected: 1 }),
        leaf('Dirac Formula Editor', { docId: m.id })));
  },
});

demos.push({
  id: 'pqp05-calculus',
  anchor: 'sec-5-2',
  name: '5.1 Matrix calculus',
  description: "PQP §5.2. Here you can see that the cup is the column (1, 0, 0, 1) (Remark 5.57), that the circle is the dimension, 2 (Cor. 5.33), and that M ⊗ N is the Kronecker product of their matrices (Thm 5.53).",
  features: ['diagram-doc-select', 'node-cup', 'node-cap', 'numbers-linked', 'numbers-matrix'],
  build() {
    const cup = diagram('The cup', d => add(d, NT.CUP, 200, 240));
    diagram('The circle', circle);
    diagram('M ⊗ N', d => { boxOnWire('M', M)(d); const i = inWire(d, 320, 320), b = add(d, NT.MORPHISM, 320, 220, { label: 'N', tensor: N }); wire(d, i, 0, b, 0); });
    return split('horizontal', 0.5,
      leaf('Diagram Editor', { docId: cup.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: cup.id }));
  },
});

demos.push({
  id: 'pqp05-gates',
  anchor: 'sec-5-3',
  name: '5.2 Gates, the X basis and the Bell basis',
  description: "PQP §5.3. CNOT is built as COPY then XOR, using the Z and X spiders and a factor of √2 (equation (5.48), Prop. 5.88), and the circuit H then CNOT turns |ij⟩ into the Bell state B_{2i+j} (Exercise 5.97).",
  features: ['node-z-spider', 'node-x-spider', 'node-scalar', 'dirac-generate', 'gate-h', 'gate-x', 'circuit-control',
    'circuit-inputs', 'numbers-linked', 'numbers-matrix'],
  build() {
    const cn = diagram('CNOT from COPY and XOR', d => {
      const a = inWire(d, 150, 330), b = inWire(d, 250, 330);
      const z = add(d, NT.Z_SPIDER, 150, 230, { i: 1, o: 2 }), x = add(d, NT.X_SPIDER, 250, 160, { i: 2, o: 1 }), o = inWire(d, 150, 100);
      wire(d, a, 0, z, 0); wire(d, z, 0, o, 0); wire(d, z, 1, x, 0); wire(d, b, 0, x, 1); num(d, '√2', 340, 230);
    });
    const bell = bellCircuit('H, then CNOT', ['0', '0']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: cn.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: cn.id })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: bell.id }), leaf('Numbers Editor', { docId: bell.id })));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'Reading a matrix entry',
  level: 1,
  summary: "Sandwich M between a basis effect and a basis state, and you get one number of its matrix (Def. 5.16).",
  features: ['diagram-doc-select', 'diagram-copy-paste', 'diagram-add-node', 'diagram-draw-wire', 'diagram-label',
    'node-state', 'node-effect', 'numbers-matrix', 'exercise-submit', 'exercise-choice'],
  statement: "PQP Definition 5.16 tells you how to get a single number out of a process f: put the basis state i below f and the basis effect j above it, as in equation (5.6). The number you get is the matrix entry $f^j_i$. The **row** j comes from the output and the **column** i from the input, and like PQP, you count from 0.\n\n- (a) In the diagram **Row 1, column 0**, build the number $M^1_0$ out of M (copy it from the diagram M), a state and an effect.\n- (b) In **Row 0, column 1**, build $M^0_1$ the same way.\n- (c) Now find both numbers in M’s matrix in the Numbers Editor. Which way round would you have got them if you had put the state on top?",
  done: 'Both diagrams are the right entries of M.',
  checks: [
    { kind: 'diagram', doc: 'Row 1, column 0', equals: '3i', nodes: { state: ['0'], effect: ['1'], morphism: ['M'] }, label: '(a) “Row 1, column 0” is M’s entry in row 1, column 0' },
    { kind: 'diagram', doc: 'Row 0, column 1', equals: '2', nodes: { state: ['1'], effect: ['0'], morphism: ['M'] }, label: '(b) “Row 0, column 1” is M’s entry in row 0, column 1' },
  ],
  ungraded: ['(c) which way round'],
  build() {
    const m = diagram('M', boxOnWire('M', M));
    diagram('Row 1, column 0', () => {}); diagram('Row 0, column 1', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: m.id })));
  },
});

exercises.push({
  title: 'Resolving the identity',
  level: 1,
  summary: "Build Σᵢ |i⟩⟨i| with a sum and see that it is a wire (Thm 5.31), and that the circle is the dimension (Cor. 5.33).",
  features: ['diagram-add-node', 'diagram-label', 'node-state', 'node-effect', 'diagram-sum-over', 'dirac-generate',
    'dirac-sum', 'numbers-linked', 'numbers-matrix', 'node-cup', 'node-cap', 'proof-form-witness', 'proof-relation',
    'proof-insert', 'proof-goal', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: "PQP Theorem 5.31, the **resolution of the identity** (5.17), says that for an orthonormal basis, the plain wire is equal to the sum over i of the basis effect i followed by the basis state i. In this exercise, you will build that sum yourself.\n\n- (a) In the diagram **Σᵢ |i⟩⟨i|**, put an effect labelled i below a state labelled i, without connecting them, and type i in **Σ over** in the Diagram Editor’s bar. Generate its Dirac form, and check in the Numbers Editor that it is the identity.\n- (b) In **The circle**, close a cup with a cap. According to PQP Corollary 5.33, the circle is the dimension of the wire. What number is it here?\n- (c) The theorem needs a *basis*, and this part shows why. In the proof **Not a basis**, show that the sum over an orthonormal set that is not a basis, just |0⟩⟨0|, is not the plain wire. Draw |0⟩⟨0| as D₁ and the plain wire as D₂, and set the relation between them to ≠ (a counterexample, worked out exactly). Then answer the question below.",
  done: 'Σᵢ |i⟩⟨i| is the identity, the circle is a number, and the counterexample in (c) is solved.',
  checks: [
    { kind: 'diagram', doc: 'Σᵢ |i⟩⟨i|', equals: 'I', nodes: { state: ['i'], effect: ['i'] }, label: '(a) “Σᵢ |i⟩⟨i|” is a sum of |i⟩⟨i|, and the identity' },
    { kind: 'diagram', doc: 'The circle', equals: '2', nodes: { cup: [''], cap: [''] }, label: '(b) “The circle” is a cup closed by a cap' },
    { kind: 'goal', proof: 'Not a basis', label: '(c) |0⟩⟨0| ≠ the plain wire: a counterexample' },
    { kind: 'choice', id: 'p1', label: '(c) What |0⟩⟨0| is',
      question: 'Summed over the orthonormal set {|0⟩}, which is not a basis, Σᵢ |i⟩⟨i| is just |0⟩⟨0|. What is it?',
      options: ['The identity, as for a basis', 'Zero', 'The projector onto |0⟩: it keeps the |0⟩ part of a state and removes the rest', 'The cup'],
      answer: 2,
      explain: '|0⟩⟨0| is a projector (P ∘ P = P) of rank 1. Only a sum over a whole basis gives the identity.',
      why: ['That needs a whole basis: |1⟩ is sent to 0, not to |1⟩.', 'It sends |0⟩ to |0⟩, so it is not zero.', null, 'The cup is a state of two wires; |0⟩⟨0| is a process from one wire to one wire.'] },
  ],
  ungraded: [],
  build() {
    const r = diagram('Σᵢ |i⟩⟨i|', () => {});
    diagram('The circle', () => {});
    const nb = richProof('Not a basis', { form: 'witness' });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.55, leaf('Diagram Editor', { docId: r.id, orientation: 'pqp' }), leaf('Proof Editor', { proofId: nb.id, selected: 0 })),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: r.id }), leaf('Dirac Formula Editor', { docId: r.id }))));
  },
});

exercises.push({
  title: 'Side by side is Kronecker',
  level: 1,
  summary: "M ⊗ N and N ⊗ M as matrices: the Kronecker product, with the left wire first (Thm 5.53).",
  features: ['diagram-doc-select', 'diagram-copy-paste', 'numbers-linked', 'numbers-matrix', 'exercise-submit',
    'exercise-choice'],
  statement: "PQP Theorem 5.53 says that the matrix of f ⊗ g is the **Kronecker product** of their matrices, equation (5.32). Each entry of f, the left-hand box, multiplies a whole copy of g’s matrix.\n\n- (a) In **M ⊗ N**, put M on the left and N on the right (copy them from their diagrams). In **N ⊗ M**, put them the other way round.\n- (b) In the Numbers Editor, find M’s entries as the blocks of M ⊗ N’s matrix. Are M ⊗ N and N ⊗ M the same matrix?\n- (c) A state and an effect side by side make a process. What is the matrix of $|0\\rangle \\otimes \\langle 1|$? *Adapted from PQP Exercise 5.54.*",
  done: 'Both diagrams are the Kronecker products, in their orders.',
  checks: [
    { kind: 'matrix', doc: 'M ⊗ N', kronOf: ['M', 'N'], label: '(a) “M ⊗ N” is M ⊗ N' },
    { kind: 'matrix', doc: 'N ⊗ M', kronOf: ['N', 'M'], label: '(a) “N ⊗ M” is N ⊗ M' },
  ],
  ungraded: ['(b) the blocks', '(c) a state beside an effect'],
  build() {
    const m = diagram('M', boxOnWire('M', M));
    diagram('N', boxOnWire('N', N));
    diagram('M ⊗ N', () => {}); diagram('N ⊗ M', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: m.id })));
  },
});

exercises.push({
  title: 'The trace adds up the diagonal',
  level: 1,
  summary: "Loop M round with a cup and a cap, and its trace turns out to be the sum of its diagonal entries (5.26).",
  features: ['diagram-copy-paste', 'diagram-draw-wire', 'node-cup', 'node-cap', 'numbers-linked', 'numbers-matrix',
    'proof-add-step', 'diagram-sum-over', 'rule-resolve', 'rules-reference', 'rules-use-for-step', 'proof-rule-note',
    'proof-goal', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: "In Chapter 4, the trace was defined as a loop (PQP Def. 4.34). PQP §5.1.7 shows that in matrices, it is the sum of the diagonal entries, equation (5.26), whichever orthonormal basis you use. You will see that here, and then prove it.\n\n- (a) In **tr(M)**, loop M’s output back round to its input with a cap and a cup. Read the number in the Numbers Editor, and compare it with M’s diagonal.\n- (b) Why does the loop add up the diagonal? Prove it in the proof **tr(M) = Σᵢ ⟨i|M|i⟩** by putting Σᵢ |i⟩⟨i| (Exercise 5.2) into the loop, and sandwiching. You will find the rules you need in the Rule Reference (📖 beside each step).\n- (c) PQP §5.1.7 also shows that the partial trace of a two-wire process adds up diagonal *blocks*. Which ones, for $\\mathrm{tr}_A$?",
  done: "“tr(M)” is M looped round and is the right number, and the proof of (b) is solved.",
  checks: [
    { kind: 'diagram', doc: 'tr(M)', equals: '5', nodes: { cup: [''], cap: [''], morphism: ['M'] }, label: '(a) “tr(M)” is M looped round, and equals its trace' },
    { kind: 'goal', proof: 'tr(M) = Σᵢ ⟨i|M|i⟩', label: '(b) The loop is the sum of the diagonal: the proof is solved' },
  ],
  ungraded: ['(c) the partial trace'],
  build() {
    const m = diagram('M', boxOnWire('M', M));
    diagram('tr(M)', () => {});
    const p = richProof('tr(M) = Σᵢ ⟨i|M|i⟩', {
      given: d => { const c = add(d, NT.CUP, 230, 330), b = add(d, NT.MORPHISM, 200, 220, { label: 'M', tensor: M }), k = add(d, NT.CAP, 230, 110); wire(d, c, 0, b, 0); wire(d, b, 0, k, 0); wire(d, c, 1, k, 1); },
      goal: d => { const s = add(d, NT.STATE, 200, 320, { label: 'i' }), b = add(d, NT.MORPHISM, 200, 220, { label: 'M', tensor: M }), e = add(d, NT.EFFECT, 200, 120, { label: 'i' }); wire(d, s, 0, b, 0); wire(d, b, 0, e, 0); d.sumIndices = ['i']; },
    });
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5,
        leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: m.id }))));
  },
});

exercises.push({
  title: 'Cups and caps as matrices',
  level: 2,
  summary: "The cup is the column (1, 0, 0, 1), and a box bent into a state is its matrix laid out as a column.",
  features: ['diagram-doc-select', 'diagram-copy-paste', 'diagram-draw-wire', 'node-cup', 'node-cap',
    'numbers-linked', 'numbers-matrix', 'exercise-submit', 'exercise-choice'],
  statement: "PQP Remark 5.57 points out that in the basis |0⟩, |1⟩, the cup is $|00\\rangle + |11\\rangle$, which is the column (1, 0, 0, 1), unnormalised, and the cap is the row (1 0 0 1).\n\n- (a) Look at **The cup** in the Numbers Editor. Bend one of its legs back up with a cap. Which process do you get, and what is its matrix?\n- (b) In **M as a state**, bend M’s input down and round to the left with a cup (this is process–state duality, from Chapter 4). Compare its column of four amplitudes with M’s matrix. Which entry goes where?\n- (c) PQP Exercise 5.58 asks how the cup’s and the cap’s matrices relate to the identity matrix. Answer it using what you found in (a) and (b). *Adapted from PQP Exercise 5.58.*",
  done: '“M as a state” is M with its input bent round by a cup.',
  checks: [
    { kind: 'matrix', doc: 'M as a state', of: 'M', op: 'state', nodes: { cup: [''], morphism: ['M'] }, label: '(b) “M as a state” is M with its input bent left by a cup' },
  ],
  ungraded: ['(a) the cup bent back', '(c) the relation to the identity'],
  build() {
    const cup = diagram('The cup', d => add(d, NT.CUP, 200, 240));
    diagram('M', boxOnWire('M', M));
    diagram('M as a state', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: cup.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: cup.id })));
  },
});

exercises.push({
  title: 'The X basis',
  level: 2,
  summary: 'H turns |0⟩, |1⟩ into |+⟩, |−⟩; check they are orthonormal (§5.3.5).',
  features: ['diagram-doc-select', 'diagram-add-node', 'diagram-draw-wire', 'node-state', 'node-hadamard',
    'diagram-adjoint', 'dirac-linked', 'dirac-input', 'dirac-verify', 'proof-add-step', 'rewrite-hh', 'rule-hh',
    'rule-orthonormal', 'proof-rule-note', 'proof-goal', 'exercise-goal-progress', 'exercise-submit',
    'exercise-choice'],
  statement: "PQP §5.3.5 introduces the **X basis**, $|+\\rangle = \\tfrac{1}{\\sqrt2}(|0\\rangle + |1\\rangle)$ and $|-\\rangle = \\tfrac{1}{\\sqrt2}(|0\\rangle - |1\\rangle)$ (Remark 5.87). In this exercise, take the Hadamard H to be given by its matrix $\\tfrac{1}{\\sqrt2}\\begin{pmatrix}1&1\\\\1&-1\\end{pmatrix}$ (PQP p. 239). In the Playground, it is the yellow H box.\n\n- (a) In **H|0⟩** and **H|1⟩**, apply H to the basis states. Verify in the Dirac editor that you get |+⟩ and |−⟩.\n- (b) In **⟨+|−⟩**, build the inner product of your two states, H|1⟩ followed by H|0⟩ turned over. That means the effect 0, then H turned over (it is its own adjoint), on top of H|1⟩. What number is it? Prove it in the proof **⟨+|−⟩ = 0**, one rule per step, and answer the question below.\n- (c) PQP *defines* H as the map that takes the X basis to the Z basis (Def. 5.91). Why would proving (b) from “H is unitary” then go round in a circle?",
  done: 'H|0⟩ and H|1⟩ are |+⟩ and |−⟩, and their inner product is built and is 0.',
  checks: [
    { kind: 'diagram', doc: 'H|0⟩', equals: '|+\\rangle', nodes: { state: ['0'], hadamard: [''] }, label: '(a) “H|0⟩” is H applied to |0⟩, and is |+⟩' },
    { kind: 'diagram', doc: 'H|1⟩', equals: '|-\\rangle', nodes: { state: ['1'], hadamard: [''] }, label: '(a) “H|1⟩” is H applied to |1⟩, and is |−⟩' },
    { kind: 'diagram', doc: '⟨+|−⟩', equals: '0', nodes: { state: ['1'], effect: ['0'], hadamard: ['', ''] }, label: '(b) “⟨+|−⟩” is built from H twice, and is 0' },
    { kind: 'goal', proof: '⟨+|−⟩ = 0', label: '(b) ⟨+|−⟩ = 0: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) Why that means orthonormal',
      question: 'Why does ⟨+|−⟩ = 0 make |+⟩, |−⟩ an orthonormal basis (Def. 5.5)?',
      options: [
        'It doesn’t need anything else: orthogonal states are always a basis.',
        'With ⟨+|+⟩ = ⟨−|−⟩ = 1 too (each is normalised), they are orthonormal; and two orthonormal states on one wire, whose dimension is 2, are a basis.',
        'Because ⟨+|−⟩ = ⟨−|+⟩.',
        'Because H is its own adjoint.',
      ],
      answer: 1,
      explain: 'Orthonormal means ⟨i|j⟩ = 1 for i = j and 0 otherwise: the proof gives the 0; normalising gives the 1s. As many orthonormal states as the dimension make a basis.',
      why: ['Orthogonal is not enough: they must be normalised, and there must be as many as the dimension.', null, 'That is true (both are 0), but it says nothing about ⟨+|+⟩ or ⟨−|−⟩.', 'True, but it is how the proof goes, not what orthonormal means.'] },
  ],
  ungraded: ['(c) the circularity'],
  build() {
    const h = diagram('H|0⟩', () => {});
    const pm = richProof('⟨+|−⟩ = 0', {
      given: d => { const s = add(d, NT.STATE, 200, 340, { label: '1' }), a = add(d, NT.HADAMARD, 200, 260), b = add(d, NT.HADAMARD, 200, 180), e = add(d, NT.EFFECT, 200, 100, { label: '0' }); wire(d, s, 0, a, 0); wire(d, a, 0, b, 0); wire(d, b, 0, e, 0); },
      goal: d => num(d, '0', 200, 220),
    });
    diagram('H|1⟩', () => {}); diagram('⟨+|−⟩', () => {});
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: h.id, orientation: 'pqp' }), leaf('Proof Editor', { proofId: pm.id, selected: 0 })),
      leaf('Dirac Formula Editor', { docId: h.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'The Bell basis from a circuit',
  level: 2,
  summary: 'H then CNOT turns |ij⟩ into PQP’s Bell state B_{2i+j} (Exercise 5.97).',
  features: ['circuit-doc-select', 'circuit-inputs', 'numbers-linked', 'numbers-matrix', 'proof-for-all',
    'proof-add-step', 'proof-rule-note', 'proof-goal', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: "PQP numbers the **Bell basis** in equation (5.50): $B_0 = \\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$, $B_1 = \\tfrac{1}{\\sqrt2}(|01\\rangle + |10\\rangle)$, $B_2 = \\tfrac{1}{\\sqrt2}(|00\\rangle - |11\\rangle)$ and $B_3 = \\tfrac{1}{\\sqrt2}(|01\\rangle - |10\\rangle)$. Many books order them differently, as Φ⁺, Φ⁻, Ψ⁺, Ψ⁻, so be careful: PQP’s B₁ is Ψ⁺, and its B₂ is Φ⁻.\n\n- (a) The four circuits **B₀** … **B₃** each apply H to the top wire, then CNOT. Choose each one’s starting state (with the pickers on the left) so that it makes the Bell state with its number. *Adapted from PQP Exercise 5.97.*\n- (b) Why are the four orthonormal? Prove it in the proof **The Bell basis is orthonormal**. Here U is the circuit (H on the top wire, then CNOT) as one box, and the claim is ⟨kl| U† U |ij⟩ = ⟨kl|ij⟩ for every i, j, k, l. The proof checks each step for all sixteen values (for all i, j, k, l). Use the fact that the circuit is unitary, together with PQP Proposition 5.38.\n- (c) B₀ is the cup times a number. Which number?",
  done: 'Each circuit makes its Bell state, and the proof of (b) is solved.',
  checks: [
    { kind: 'diagram', doc: 'B₀', equals: '\\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)', label: '(a) B₀' },
    { kind: 'diagram', doc: 'B₁', equals: '\\frac{1}{\\sqrt{2}}(|01\\rangle + |10\\rangle)', label: '(a) B₁' },
    { kind: 'diagram', doc: 'B₂', equals: '\\frac{1}{\\sqrt{2}}(|00\\rangle - |11\\rangle)', label: '(a) B₂' },
    { kind: 'diagram', doc: 'B₃', equals: '\\frac{1}{\\sqrt{2}}(|01\\rangle - |10\\rangle)', label: '(a) B₃' },
    { kind: 'goal', proof: 'The Bell basis is orthonormal', label: '(b) ⟨B_kl|B_ij⟩ = ⟨kl|ij⟩ for all i, j, k, l: the proof is solved' },
  ],
  ungraded: ['(c) B₀ and the cup'],
  build() {
    const b0 = bellCircuit('B₀', []);   // inputs open: the student chooses them
    bellCircuit('B₁', []); bellCircuit('B₂', []); bellCircuit('B₃', []);
    const bo = richProof('The Bell basis is orthonormal', {
      forAll: ['i', 'j', 'k', 'l'],
      given: d => {
        const i = add(d, NT.STATE, 160, 360, { label: 'i' }), j = add(d, NT.STATE, 240, 360, { label: 'j' });
        const u = add(d, NT.MORPHISM, 200, 270, { label: 'U', i: 2, o: 2, tensor: BELL }), ud = add(d, NT.MORPHISM, 200, 170, { label: 'U', i: 2, o: 2, tensor: BELL });
        d.flipNode(ud, 'adj');
        const k = add(d, NT.EFFECT, 160, 80, { label: 'k' }), l = add(d, NT.EFFECT, 240, 80, { label: 'l' });
        wire(d, i, 0, u, 0); wire(d, j, 0, u, 1); wire(d, u, 0, ud, 0); wire(d, u, 1, ud, 1); wire(d, ud, 0, k, 0); wire(d, ud, 1, l, 0);
      },
      goal: d => {
        const i = add(d, NT.STATE, 160, 300, { label: 'i' }), j = add(d, NT.STATE, 240, 300, { label: 'j' });
        const k = add(d, NT.EFFECT, 160, 160, { label: 'k' }), l = add(d, NT.EFFECT, 240, 160, { label: 'l' });
        wire(d, i, 0, k, 0); wire(d, j, 0, l, 0);
      },
    });
    return withExercise(split('vertical', 0.45,
      leaf('Circuit Editor', { docId: b0.id }),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: b0.id }), leaf('Proof Editor', { proofId: bo.id, selected: 0 }))));
  },
});

exercises.push({
  title: 'Logic gates as linear maps',
  level: 2,
  summary: "CNOT is COPY then XOR (5.48), and the Toffoli gate makes AND reversible.",
  features: ['diagram-add-node', 'diagram-legs', 'diagram-draw-wire', 'node-z-spider', 'node-x-spider', 'node-scalar',
    'diagram-label', 'dirac-input', 'dirac-verify', 'circuit-doc-select', 'circuit-place-gates', 'circuit-control',
    'gate-x', 'numbers-linked', 'numbers-properties', 'exercise-submit', 'exercise-choice'],
  statement: "PQP §5.3.4 shows how to turn a logic gate into a linear map, by summing |output⟩⟨input| over its truth table. COPY is the Z spider with one input and two outputs, and XOR is the X spider with two inputs and one output, times √2 (PQP Prop. 5.88).\n\n- (a) In **COPY then XOR**, build CNOT the way equation (5.48) describes it: copy the first wire, then XOR one of the copies into the second wire. Add a number √2. Verify it in the Dirac editor against `\\operatorname{CNOT}`. *Adapted from PQP Exercise 5.86.*\n- (b) AND is not unitary, and it has no inverse (PQP p. 233). In fact, a gate is unitary exactly when it is invertible (Exercise 5.83). This part goes a little beyond PQP: in the circuit **Toffoli**, put controls on the first two wires and an X on the third. If the third wire starts at |0⟩, what does it end up holding? Check in the Numbers Editor that the gate is unitary.\n- (c) Why can’t a gate with fewer outputs than inputs be unitary?",
  done: 'Your COPY-then-XOR diagram is CNOT, and your Toffoli circuit is the Toffoli gate.',
  checks: [
    { kind: 'diagram', doc: 'COPY then XOR', equals: '\\operatorname{CNOT}', nodes: { 'z-spider': [''], 'x-spider': [''] }, label: '(a) “COPY then XOR” is built from a Z and an X spider, and is CNOT' },
    { kind: 'diagram', doc: 'Toffoli', equals: '|0\\rangle\\langle 0| \\otimes I \\otimes I + |1\\rangle\\langle 1| \\otimes \\operatorname{CNOT}', label: '(b) “Toffoli” is the Toffoli gate' },
  ],
  ungraded: ['(b) what the third wire holds', '(c) fewer outputs than inputs'],
  build() {
    const d = diagram('COPY then XOR', () => {});
    circuit('Toffoli', 3, [], []);
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: d.id, orientation: 'pqp' }),
      leaf('Dirac Formula Editor', { docId: d.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'Self-adjoint is not positive',
  level: 3,
  summary: "f†∘f is self-adjoint (a proof), and positivity can’t be read off the matrix entries, though the eigenvalues can tell you.",
  features: ['proof-strict', 'diagram-unfold', 'rule-fold', 'rule-adjoint', 'diagram-doc-select',
    'diagram-copy-paste', 'numbers-linked', 'numbers-properties', 'numbers-eigenvalues', 'proof-goal',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: "PQP Definition 4.60 says that f is positive if it is g† ∘ g. In matrices, a positive process is self-adjoint with non-negative diagonal entries. But PQP warns (p. 201) that you can’t decide positivity just by reading the entries. For a self-adjoint map, it is decided by the eigenvalues instead (the spectral theorem, Thm 5.71, with Prop. 5.44).\n\n- (a) Prove that f† ∘ f is self-adjoint, using what † does to a diagram, in the proof **f†∘f is self-adjoint**. It starts from (f† ∘ f)†, folded into a box and turned over. This proof is *strict*, which means it holds in every process theory, for any f.\n- (b) The diagrams **P**, **Q** and **R** hold three self-adjoint boxes, each with non-negative diagonal entries. Look at each one in the Numbers Editor, and copy the one that is **not** positive into **Self-adjoint, not positive**.\n- (c) Which eigenvalue gives it away? For the other two, write them as g† ∘ g for some g (you can describe g by its matrix).\n- (d) PQP Proposition 5.74 says that f† ∘ f is separable exactly when f is. Why is that a sign that † behaves like a norm?",
  done: 'The proof of (a) is solved, and “Self-adjoint, not positive” is self-adjoint with a non-negative diagonal, and not positive.',
  checks: [
    { kind: 'matrix', doc: 'Self-adjoint, not positive', is: ['selfAdjoint'], isNot: ['positive'], diagNonNeg: true, label: '(b) “Self-adjoint, not positive” is self-adjoint, has a non-negative diagonal, and is not positive' },
    { kind: 'goal', proof: 'f†∘f is self-adjoint', label: '(a) f†∘f is self-adjoint: the proof is solved' },
  ],
  ungraded: ['(c) the eigenvalue, and g', '(d) Prop. 5.74'],
  build() {
    const sa = richProof('f†∘f is self-adjoint', { strict: true, given: daggerOfGdg('f'), goal: gdg('f') });
    const p = diagram('P', boxOnWire('P', P));
    diagram('Q', boxOnWire('Q', Q)); diagram('R', boxOnWire('R', R));
    diagram('Self-adjoint, not positive', () => {});
    return withExercise(split('vertical', 0.45,
      leaf('Proof Editor', { proofId: sa.id, selected: 0 }),
      split('horizontal', 0.5,
        leaf('Diagram Editor', { docId: p.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: p.id }))));
  },
});

exercises.push({
  title: 'What a check is worth',
  level: 3,
  summary: 'Random substitution, completeness (Thm 5.104), and an equation of your own that fails.',
  features: ['proof-doc-select', 'proof-check', 'diagram-add-node', 'node-box', 'node-hadamard', 'node-state',
    'node-scalar', 'node-z-spider', 'exercise-submit', 'exercise-choice'],
  statement: "The checker tests an equation between diagrams with symbolic boxes by giving each box a random complex matrix, the same on both sides, and making its adjoint the conjugate transpose of that matrix. Each such choice is what PQP calls an *interpretation* in linear maps (Def. 5.102; Example 5.103 works one out). PQP Theorem 5.104, which is due to Selinger, says that two string diagrams are equal as diagrams exactly when they agree in **every** interpretation.\n\n- (a) Make a proof of your own, using ＋ New, between two diagrams with symbolic boxes (f, g, …) that are **not** the same diagram, so that its check **fails**. Read the counterexample in the step’s message.\n- (b) Now make another proof that checks only because of the particular maps in it (H, a basis state, a spider, a number). It should be true for those maps, but not a law about all boxes.\n- (c) A failed check proves that the equation is not a law. Why is a passed check only evidence? What does Theorem 5.104 add, and why does it matter that the random numbers are complex (PQP Thm 5.105 is about relations)?",
  done: 'You have a failing symbolic proof and a passing concrete one, and you can answer (c).',
  mayFail: ['An example: f ∘ g = g ∘ f?'],
  checks: [
    { kind: 'newProof', exclude: ['An example: f ∘ g = g ∘ f?'], symbolic: true, status: 'fail', label: '(a) A proof of yours with only symbolic boxes, whose check fails' },
    { kind: 'newProof', exclude: ['An example: f ∘ g = g ∘ f?'], symbolic: false, label: '(b) A proof of yours with concrete pieces, which checks' },
  ],
  ungraded: ['(c) evidence, completeness and complex numbers'],
  build() {
    const p = proof('An example: f ∘ g = g ∘ f?', [
      { build: d => { const i = inWire(d, 200, 340), g = add(d, NT.MORPHISM, 200, 250, { label: 'g' }), f = add(d, NT.MORPHISM, 200, 160, { label: 'f' }); wire(d, i, 0, g, 0); wire(d, g, 0, f, 0); } },
      { relation: '=', note: '', build: d => { const i = inWire(d, 200, 340), f = add(d, NT.MORPHISM, 200, 250, { label: 'f' }), g = add(d, NT.MORPHISM, 200, 160, { label: 'g' }); wire(d, i, 0, f, 0); wire(d, f, 0, g, 0); } },
    ], {}, { mayFail: true });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

export default {
  number: 5,
  title: 'Hilbert space from diagrams',
  page: 'ch05.html',
  demos,
  exercises,
};

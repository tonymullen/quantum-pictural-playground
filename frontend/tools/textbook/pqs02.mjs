/**
 * Chapter 2 (Part II) — The quantum circuit model (Picturing Quantum Software
 * ch. 2): Part II's first chapter, its demos and exercise starters.
 *
 * Text: textbook/pqs02.html. PQS numbers are checked against its HTML edition,
 * Preprint Version 1.4.0, and the PDF of the same text (printed page = PDF
 * page − 10). Bits and kets are written qubit by qubit, q0 first (the
 * circuits' ⊗ order is top wire first).
 *
 * The chapter's core is PQS §2.1.4–2.1.7, tensors as arrays, read with the
 * Numbers Editor's "As a tensor" section (js/editors/NumbersView/TensorArray.js):
 * an axis per leg, each of length 2, the outputs' legs first. A box with numbers
 * (a diagram node with a `tensor`) is how a tensor gets into a diagram here, so
 * that the Numbers Editor's hover can mark its legs; diagrams open in the
 * circuit view (time →), where a box's first leg is its top one.
 *
 * Nothing here uses ZX spiders: those are Chapter 3's. A circuit's generated
 * diagram draws a CNOT with them, and the text says only that Chapter 3
 * explains them.
 */
import { add, wire, NT, circuit, proof, goalProof, diagram, leaf, split, withExercise, derivedDiagram, inWire, mat, R2 } from '../demo-kit.mjs';

const demos = [];
const exercises = [];

/* ---------------- Tensors with numbers ---------------- */

const i = [0, 1], mi = [0, -1];
const CNOT = mat([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0]]);
const AND = mat([[1, 1, 1, 0], [0, 0, 0, 1]]);          // |xy⟩ ↦ |x·y⟩: two inputs, one output
const Y = mat([[0, mi], [i, 0]]);
const A = mat([[1, 2], [0, 1]]), B = mat([[1, 0], [3, 1]]);   // BA = (1 2) (3 7)
const M = mat([[2, 1], [0, 3]]);                         // tr M = 5
const PSI2 = mat([[R2], [R2], [0], [0]]);                // |0⟩ ⊗ |+⟩, as one state with two legs

/** Diagram panels open the way PQS draws: time left to right. */
const dview = id => leaf('Diagram Editor', { docId: id, orientation: 'circuit', view: { fitted: true } });
const box = (d, label, x, y, ins, outs, tensor) => add(d, NT.MORPHISM, x, y, { i: ins, o: outs, label, tensor });

/** The snake: in at the bottom left, round a cap and a cup, out at the top right (PQS (2.10)). */
const snake = d => {
  const a = inWire(d, 120, 330), c = add(d, NT.CUP, 220, 300), k = add(d, NT.CAP, 150, 160), o = inWire(d, 260, 120);
  wire(d, a, 0, k, 0); wire(d, c, 0, k, 1); wire(d, c, 1, o, 0);
};
/** The snake with a swap on the cup's legs: by (2.10) twice, a plain wire. */
const twisted = d => {
  const a = inWire(d, 120, 380), c = add(d, NT.CUP, 230, 380), s = add(d, NT.SWAP, 230, 280), k = add(d, NT.CAP, 160, 160), o = inWire(d, 290, 140);
  wire(d, c, 0, s, 0); wire(d, c, 1, s, 1); wire(d, a, 0, k, 0); wire(d, s, 0, k, 1); wire(d, s, 1, o, 0);
};
const plainWire = d => inWire(d, 200, 240);
/** A box looped round by a cup and a cap: its trace (PQS p. 36). */
const traceOf = (label, tensor) => d => {
  const c = add(d, NT.CUP, 180, 380), k = add(d, NT.CAP, 180, 100), b = box(d, label, 215, 240, 1, 1, tensor);
  wire(d, c, 1, b, 0); wire(d, b, 0, k, 1); wire(d, c, 0, k, 0);
};

/** A wire with a name (PQS's index names; drawn beside the wire, not part of the maths). */
const named = (d, a, ap, b, bp, label) => { wire(d, a, ap, b, bp); d.wires[d.wires.length - 1].label = label; };
/**
 * PQS's tensor network (2.6): Φ^{de}_{abc} = Σ f^{xd}_{ab} g^{ez}_{xy} h^{y}_{cz} (2.7), every wire named as PQS names
 * it. The open legs are Wire pieces, so that their wires can carry the names a, b, c (in) and d, e (out). The wire z
 * runs from g's output back to h's input: drawn as a feedback loop ('loop') or with a cup and a cap ('cupcap').
 */
const network26 = loop => d => {
  const a = inWire(d, 110, 440), b = inWire(d, 170, 440), c = inWire(d, 290, 440), od = inWire(d, 150, 90), oe = inWire(d, 230, 90);
  const f = box(d, 'f', 140, 330, 2, 2), h = box(d, 'h', 290, 330, 2, 1), g = box(d, 'g', 220, 210, 2, 2);
  named(d, a, 0, f, 0, 'a'); named(d, b, 0, f, 1, 'b'); named(d, c, 0, h, 0, 'c');
  named(d, f, 0, g, 0, 'x'); named(d, f, 1, od, 0, 'd'); named(d, h, 0, g, 1, 'y'); named(d, g, 0, oe, 0, 'e');
  if (loop === 'loop') named(d, g, 1, h, 1, 'z');
  else {
    const cu = add(d, NT.CUP, 370, 420), ca = add(d, NT.CAP, 330, 120);
    named(d, g, 1, ca, 0, 'z'); named(d, cu, 0, h, 1, 'z'); wire(d, cu, 1, ca, 1);
  }
};

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs02-tour',
  anchor: 'playground',
  name: '2.0 A circuit, its diagram and its numbers',
  description: 'The Playground’s three views of one thing. Top left, a circuit that makes a Bell state: H, then a CNOT, '
    + 'from |00⟩. Below it, the circuit’s own diagram, kept in step with it and drawn with time going right. On the '
    + 'right, the Numbers Editor: the state vector, and further down “As a tensor”, the same four numbers as a 2 × 2 '
    + 'array, one axis for each qubit; hover over an entry and the circuit marks each output with its index. Add a gate '
    + 'to the circuit and all three follow.',
  features: ['circuit-place-gates', 'circuit-inputs', 'circuit-control', 'gate-h', 'link-circuit-diagram', 'circuit-show-diagram', 'link-hover',
    'diagram-orientation', 'numbers-linked', 'numbers-state-vector-density', 'numbers-tensor', 'panel-editor-type'],
  build() {
    const c = circuit('A Bell state', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0']);
    c._undoStack = [];
    return split('horizontal', 0.55,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), dview(derivedDiagram(c).id)),
      leaf('Numbers Editor', { docId: c.id }));
  },
});

demos.push({
  id: 'pqs02-tensors',
  anchor: 'sec-2-1-4',
  name: '2.1 Tensors as arrays',
  description: 'PQS §2.1.4: a tensor is an array of numbers with one index for each wire. Four of them, each in its own '
    + 'diagram (switch with the diagram picker): a ket of one qubit (one leg, two numbers), a state of two qubits (two '
    + 'legs, a 2 × 2 array), a gate (two legs: rows for the output, columns for the input) and a CNOT as one box (four '
    + 'legs, sixteen numbers). In each Numbers Editor, “As a tensor” draws the array, one axis per leg in that leg’s color. '
    + 'Hover over an entry and its index appears beside each leg of the diagram. Flattened shows the same numbers as the '
    + 'vector or matrix above it.',
  features: ['numbers-tensor', 'numbers-linked', 'numbers-matrix', 'numbers-state-vector-density', 'link-hover',
    'diagram-doc-select', 'diagram-orientation', 'node-state', 'node-box', 'node-hadamard'],
  build() {
    diagram('A ket', d => add(d, NT.STATE, 200, 300, { label: '+' }));
    const two = diagram('A two-qubit state', d => add(d, NT.STATE, 200, 300, { o: 2, label: '\\psi', tensor: PSI2 }));
    diagram('A gate', d => add(d, NT.HADAMARD, 200, 260));
    const cx = diagram('CNOT as a box', d => box(d, 'CNOT', 200, 260, 2, 2, CNOT));
    return split('horizontal', 0.5,
      split('vertical', 0.4, dview(two.id), leaf('Numbers Editor', { docId: two.id })),
      split('vertical', 0.4, dview(cx.id), leaf('Numbers Editor', { docId: cx.id })));
  },
});

demos.push({
  id: 'pqs02-network',
  anchor: 'sec-2-1-6',
  name: '2.2 Plugging wires together',
  description: 'PQS §2.1.6: joining an output to an input sums over the index the two share. “B after A” is two boxes '
    + 'with numbers, A’s output plugged into B’s input; the Numbers Editor shows BA, two legs and four numbers. '
    + 'Delete the wire between them and it shows A ⊗ B instead: four legs, sixteen numbers. The other diagram is PQS’s '
    + 'tensor network (2.6), with its feedback loop drawn as a cup and a cap; the proof “The interchange law” shows '
    + 'that moving boxes along their wires changes nothing.',
  features: ['numbers-tensor', 'numbers-linked', 'numbers-matrix', 'diagram-draw-wire', 'diagram-delete', 'node-box',
    'node-cup', 'node-cap', 'proof-check', 'rule-deform', 'diagram-doc-select', 'diagram-wire-label'],
  build() {
    const ba = diagram('B after A', d => { const a = box(d, 'A', 200, 320, 1, 1, A), b = box(d, 'B', 200, 200, 1, 1, B); wire(d, a, 0, b, 0); });
    const net = diagram('(2.6) as a tensor network', network26('cupcap'));
    proof('The interchange law', [
      { build: d => { const a = box(d, 'A', 150, 320, 1, 1), c = box(d, 'C', 260, 320, 1, 1), b = box(d, 'B', 150, 200, 1, 1), e = box(d, 'D', 260, 200, 1, 1); wire(d, a, 0, b, 0); wire(d, c, 0, e, 0); } },
      { build: d => { const a = box(d, 'A', 150, 360, 1, 1), b = box(d, 'B', 150, 270, 1, 1), c = box(d, 'C', 260, 230, 1, 1), e = box(d, 'D', 260, 140, 1, 1); wire(d, a, 0, b, 0); wire(d, c, 0, e, 0); },
        note: 'only connectivity matters: BA ⊗ DC = (B ⊗ D)(A ⊗ C)' },
    ]);
    return split('horizontal', 0.5, dview(net.id),
      split('vertical', 0.45, dview(ba.id), leaf('Numbers Editor', { docId: ba.id })));
  },
});

demos.push({
  id: 'pqs02-cups',
  anchor: 'sec-2-1-7',
  name: '2.3 Cups and caps',
  description: 'PQS §2.1.7: the cup is the Bell state Σᵢ|ii⟩ and the cap its adjoint (2.9). The proof “Yanking” is (2.10): '
    + 'a snake is a plain wire. Below, the cup with its numbers: as a tensor it is a 2 × 2 array with 1s on the diagonal, '
    + 'the identity matrix bent round (2.11). The diagram “A trace” loops a box M round with a cup and a cap; its value '
    + 'is tr M = 5.',
  features: ['node-cup', 'node-cap', 'proof-check', 'rule-yank', 'numbers-tensor', 'numbers-linked', 'diagram-doc-select'],
  build() {
    const y = proof('Yanking', [{ build: snake }, { build: plainWire, note: 'yanking (2.10)' }]);
    proof('The cup is symmetric', [{ build: d => { const c = add(d, NT.CUP, 200, 340), s = add(d, NT.SWAP, 200, 220); wire(d, c, 0, s, 0); wire(d, c, 1, s, 1); } },
      { build: d => add(d, NT.CUP, 200, 300), note: 'the cup is symmetric (2.10)' }]);
    const cup = diagram('The cup', d => add(d, NT.CUP, 200, 300));
    diagram('A trace', traceOf('M', M));
    return split('vertical', 0.5, leaf('Proof Editor', { proofId: y.id, selected: 1 }),
      split('horizontal', 0.5, dview(cup.id), leaf('Numbers Editor', { docId: cup.id })));
  },
});

demos.push({
  id: 'pqs02-bloch',
  anchor: 'sec-2-2',
  name: '2.4 A qubit on the Bloch sphere',
  description: 'PQS §2.2.2: a qubit state, up to a global phase, is cos(θ/2)|0⟩ + e^{iα} sin(θ/2)|1⟩, a point on the Bloch '
    + 'sphere. Here H makes |+⟩ and T = Z(π/4) turns it an eighth of a turn about the Z axis. The Numbers Editor draws '
    + 'the point (drag to turn the sphere); the Amplitude Viewer shows the two amplitudes and the Born-rule '
    + 'probabilities, ½ each. Swap T for S or Z and watch the point move round the equator.',
  features: ['circuit-place-gates', 'gate-h', 'gate-t', 'gate-s', 'numbers-bloch', 'numbers-linked', 'amp-circles', 'amp-list'],
  build() {
    const c = circuit('One qubit', 1, [[0, 0, 'H'], [1, 0, 'T']], ['0']);
    c._undoStack = [];
    return split('vertical', 0.35, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })));
  },
});

demos.push({
  id: 'pqs02-gates',
  anchor: 'sec-2-3',
  name: '2.5 Classical gates',
  description: 'PQS §2.3.1: NOT, CNOT and Toffoli, the 0-, 1- and 2-controlled NOT gates. Each sends a basis state to '
    + 'a basis state, so the circuit’s 8 × 8 matrix (in the Numbers Editor) has one 1 in each row and each column: a '
    + 'permutation. Set the inputs to basis states and read the output from the matrix.',
  features: ['circuit-place-gates', 'circuit-control', 'gate-x', 'circuit-inputs', 'numbers-linked', 'numbers-matrix'],
  build() {
    const c = circuit('NOT, CNOT, Toffoli', 3, [[0, 0, 'X'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 0, 'ctrl'], [2, 1, 'ctrl'], [2, 2, 'X']], ['open', 'open', 'open']);
    c._undoStack = [];
    return split('vertical', 0.4, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id }));
  },
});

demos.push({
  id: 'pqs02-bv',
  anchor: 'sec-2-4',
  name: '2.6 Bernstein–Vazirani',
  description: 'PQS §2.4, circuit (2.23), for n = 3 and the secret string s = 101: H on three qubits, the oracle for '
    + 'f(x) = s·x (a CNOT from each qubit where s has a 1 onto the fourth qubit, which starts in |−⟩), H again, and '
    + 'measure. The Amplitude Viewer shows that the outcome is 101 every time: one query of f finds s.',
  features: ['circuit-place-gates', 'circuit-control', 'gate-h', 'gate-x', 'circuit-inputs', 'circuit-measure', 'amp-circles', 'amp-mixed'],
  build() {
    const H3 = t => [0, 1, 2].map(q => [t, q, 'H']);
    const c = circuit('Bernstein–Vazirani, s = 101', 4, [...H3(0), [1, 0, 'ctrl'], [1, 3, 'X'], [2, 2, 'ctrl'], [2, 3, 'X'], ...H3(3),
      [4, 0, 'measure'], [4, 1, 'measure'], [4, 2, 'measure']], ['0', '0', '0', '-']);
    c._undoStack = [];
    return split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 2.1 counting legs, counting numbers
exercises.push({
  title: 'Counting legs, counting numbers',
  level: 1,
  summary: 'A box with two inputs and one output: how many axes its array has, how many numbers, and how that fits with a vector’s dimension.',
  statement: 'PQS counts a tensor’s **inputs and outputs**, one index for each (§2.1.4). The dimension of a vector space '
    + 'counts something else: how many numbers a vector has. The diagram **AND** is one box with two inputs and one '
    + 'output, holding the numbers of the classical AND gate, |x y⟩ ↦ |x·y⟩. The Numbers Editor below it is linked to it: scroll '
    + 'down to **As a tensor**.\n\n'
    + '- (a) How many axes does AND’s array have, and how many numbers?\n'
    + '- (b) A state of three qubits is a vector in ℂ⁸, a space of dimension 8. Which descriptions of it as a tensor are right?\n'
    + '- (c) Hover over the entries of the array; each one writes its index beside the legs of the diagram. Which entry '
    + 'with output index 1 is 1?',
  done: 'All three questions are answered.',
  features: ['numbers-tensor', 'numbers-linked', 'link-hover', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'axes', label: '(a) Axes and numbers',
      question: 'How many axes does the array of AND have, and how many numbers does it hold?',
      options: ['Two axes, of lengths 2 and 4: eight numbers', 'Three axes, each of length 2: eight numbers',
        'Three axes, each of length 3: 27 numbers', 'One axis of length 8: eight numbers'],
      answer: 1,
      explain: 'One axis per leg, and each leg is a qubit wire, whose index is 0 or 1. Three legs give 2 × 2 × 2 = 8 numbers.',
      why: ['That is the Flattened view: the two input legs packed into one index of length 4 (the columns of a 2 × 4 '
        + 'matrix). The array keeps an axis for each leg.', null, 'Each wire carries a qubit, and a qubit’s index takes two '
        + 'values, 0 and 1.', 'That would be one leg of dimension 8. AND has three legs.'] },
    { kind: 'choice', id: 'dimension', label: '(b) Dimension and legs',
      question: 'A state of three qubits is a vector in ℂ⁸. Which of these describe it as a tensor? (Tick all that apply.)',
      options: ['Three outputs, each of dimension 2', 'Eight outputs, each of dimension 2', 'One output, of dimension 8',
        'Three inputs, each of dimension 2'],
      answer: [0, 2],
      explain: 'Both hold the same eight numbers: PQS notes that two indices of dimensions n and n′ carry the same data as one '
        + 'index of dimension nn′ (§2.1.4). A diagram of qubits draws one wire per qubit, so three legs; the vector in ℂ⁸ is '
        + 'the Flattened view, one leg of dimension 8.',
      why: [null, 'Eight is the number of entries, 2³, not the number of legs.', null,
        'A state has no inputs: it is a ket, all outputs (PQS p. 29).'] },
    { kind: 'choice', id: 'entry', label: '(c) Reading an entry',
      question: 'Indices are written output first, then a dot, then the two inputs (as in the array’s cells). Which entry with output index 1 is 1?',
      options: ['1·00', '1·01', '1·11', '0·11'],
      answer: 2,
      explain: 'The output of AND is 1 only when both inputs are 1.',
      why: ['With inputs 0 and 0, AND gives 0: the 1 is in entry 0·00.', 'With inputs 0 and 1, AND gives 0.', null,
        'That entry is 0: with both inputs 1, the output is 1, not 0.'] },
  ],
  ungraded: [],
  build() {
    const d = diagram('AND', dd => box(dd, '\\mathrm{AND}', 200, 260, 2, 1, AND));
    return withExercise(split('vertical', 0.4, dview(d.id), leaf('Numbers Editor', { docId: d.id })));
  },
});

// 2.2 a gate as an array
exercises.push({
  title: 'A gate is a two-axis array',
  level: 1,
  summary: 'Read the Pauli Y gate as a tensor: which leg indexes the rows, and when Array and Flattened differ.',
  statement: 'A one-qubit gate has one input and one output, so its array has two axes: a matrix. In PQS’s index '
    + 'notation the output index is written up and the input index down (§2.1.4). The diagram **Y** is the Pauli Y gate '
    + 'of (2.17) as a box with numbers.\n\n'
    + '- (a) In the Numbers Editor’s **As a tensor**, hover over the entries. Which number has output index 0 and input index 1?\n'
    + '- (b) Switch between **Array** and **Flattened**. For Y they look the same. For which of these would they differ?',
  done: 'Both questions are answered.',
  features: ['numbers-tensor', 'numbers-linked', 'link-hover', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'entry', label: '(a) An entry of Y',
      question: 'Which entry of Y has output index 0 and input index 1 (written 0·1 in the array)?',
      options: ['i', '0', '−i', '1'],
      answer: 2,
      explain: 'Y|1⟩ = −i|0⟩: input 1 goes to output 0 with the number −i. The output index picks the row, the input the column.',
      why: ['That is entry 1·0, output 1 and input 0: you have read the transpose.', 'The zeros of Y are on its diagonal, 0·0 and 1·1.',
        null, 'Y has no entry equal to 1; X does.'] },
    { kind: 'choice', id: 'differ', label: '(b) Array and Flattened',
      question: 'For which of these do the Array and Flattened views look different?',
      options: ['A ket of one qubit', 'A state of two qubits', 'A number', 'Any one-qubit gate'],
      answer: 1,
      explain: 'A two-qubit state has two legs, so its array is 2 × 2; flattened, it is the column of four amplitudes, as in PQS (2.4).',
      why: ['One leg: an axis of length 2 either way, a column of two numbers.', null, 'No legs at all: one number either way.',
        'One leg in and one out: the array is the matrix, the same as flattened.'] },
  ],
  ungraded: [],
  build() {
    const d = diagram('Y', dd => box(dd, 'Y', 200, 260, 1, 1, Y));
    return withExercise(split('vertical', 0.4, dview(d.id), leaf('Numbers Editor', { docId: d.id })));
  },
});

// 2.3 product or entangled (PQS Exercise 2.5)
exercises.push({
  title: 'Product or entangled',
  level: 2,
  summary: 'Make a two-qubit state that is not a product state, and spot product states from their 2 × 2 arrays (PQS Exercise 2.5).',
  statement: 'A product state |ψ⟩ ⊗ |φ⟩ has the amplitudes ψⁱφʲ (PQS (2.4)). As a 2 × 2 array, rows for the first qubit and '
    + 'columns for the second, row i is ψⁱ times the same row (φ⁰ φ¹). PQS Exercise 2.5 asks for a state of ℂ² ⊗ ℂ² that '
    + 'is not of this form.\n\n'
    + '- (a) In the circuit **Entangled**, which starts in |00⟩, add gates so that its state is not a product state. Watch its '
    + 'array in the Numbers Editor as you go.\n'
    + '- (b) Answer the question below. *Adapted from PQS Exercise 2.5.*',
  done: '“Entangled” makes a state that is not a product state, and the question is answered.',
  features: ['circuit-place-gates', 'circuit-control', 'gate-h', 'gate-x', 'numbers-tensor', 'numbers-linked', 'exercise-choice'],
  checks: [
    { kind: 'matrix', doc: 'Entangled', schmidtRank: 2, label: '(a) “Entangled” makes a state that is not a product state' },
    { kind: 'choice', id: 'product', label: '(b) Which is a product',
      question: 'Each array lists a two-qubit state’s amplitudes: (ψ⁰⁰ ψ⁰¹) on the first row, (ψ¹⁰ ψ¹¹) on the second. Which is a product state?',
      options: ['½ (1 1) (1 −1)', '½ (1 −1) (−1 1)', '1/√2 (1 0) (0 1)', '1/√2 (0 1) (1 0)'],
      answer: 1,
      explain: 'The second row is −1 times the first, so it is (1, −1)/√2 ⊗ (1, −1)/√2 = |−⟩ ⊗ |−⟩. In general a 2 × 2 array is '
        + 'a product exactly when ψ⁰⁰ψ¹¹ = ψ⁰¹ψ¹⁰, which is why the equation of Exercise 2.5 cannot always be solved.',
      why: ['The rows (1 1) and (1 −1) are not multiples of each other: ψ⁰⁰ψ¹¹ = −1 but ψ⁰¹ψ¹⁰ = 1.', null,
        'That is the Bell state: ψ⁰⁰ψ¹¹ = ½ but ψ⁰¹ψ¹⁰ = 0.', 'ψ⁰⁰ψ¹¹ = 0 but ψ⁰¹ψ¹⁰ = ½.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Entangled', 2, [], ['0', '0']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.4, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })));
  },
});

// 2.4 CNOT has four axes
exercises.push({
  title: 'CNOT has four axes',
  level: 2,
  summary: 'Read the CNOT gate as a tensor with four legs: where its 1s are, and how the nested grids are arranged.',
  statement: 'CNOT acts on two qubits, so it has two inputs and two outputs, and its array has four axes (PQS §2.1.4). '
    + 'The diagram **CNOT as a box** is CNOT as one box with numbers, its first leg on top (q0, the control). In its array, '
    + 'an index is written as the two output digits, a dot, then the two input digits: 10·11 is out 1 = 1, out 2 = 0, '
    + 'in 1 = 1, in 2 = 1.\n\n'
    + '- (a) Hover over the cells that hold a 1 and watch the indices on the diagram’s legs. Which entries are 1?\n'
    + '- (b) The array is drawn as a 2 × 2 grid of 2 × 2 grids. Which legs index the outer grid?\n'
    + '- (c) Now switch to **Flattened**. In which row and column is entry 10·11?',
  done: 'All three questions are answered.',
  features: ['numbers-tensor', 'numbers-linked', 'link-hover', 'node-box', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'ones', label: '(a) The 1s of CNOT',
      question: 'Which entries of CNOT are 1? (Tick all that apply.)',
      options: ['00·00', '11·11', '01·01', '11·10', '10·10', '10·11'],
      answer: [0, 2, 3, 5],
      explain: 'CNOT|x, y⟩ = |x, x ⊕ y⟩ (PQS §2.3.1), so the entry out·in is 1 exactly when out = (x, x ⊕ y) for in = (x, y): '
        + '00·00, 01·01, 11·10 and 10·11. Four 1s among sixteen numbers, one in each row and each column of the flattened matrix.',
      why: [null, 'Input 11 has control 1, so the target flips: the output is 10, not 11.', null, null,
        'Input 10 has control 1, so the target flips: the output is 11, not 10.', null] },
    { kind: 'choice', id: 'outer', label: '(b) The outer grid',
      question: 'Which legs index the outer 2 × 2 grid of the array?',
      options: ['The two inputs: in 1 down, in 2 across', 'The two outputs: out 1 down, out 2 across',
        'The first qubit’s legs: out 1 down, in 1 across', 'None: the outer grid is the flattened matrix'],
      answer: 1,
      explain: 'The legs go in order out 1, out 2, in 1, in 2, and the first leg is outermost. So each small grid holds the '
        + 'entries for one output, out 1 out 2, with the inputs varying inside it.',
      why: ['The inputs are the inner grids: hover over one cell of a small grid and see which legs change from cell to cell.',
        null, 'Hover over the colored tags at the edges of the grids: each names its leg by its color.',
        'Flattened is a 4 × 4 matrix without the nesting; the array keeps an axis per leg.'] },
    { kind: 'choice', id: 'flat', label: '(c) Flattened',
      question: 'In the Flattened view, the output digits make the row and the input digits the column. Where is entry 10·11?',
      options: ['Row |11⟩, column ⟨10|', 'Row |10⟩, column ⟨11|', 'Row |01⟩, column ⟨11|', 'Row |10⟩, column ⟨01|'],
      answer: 1,
      explain: 'Out 10 is the row |10⟩ and in 11 the column ⟨11|, the third row and fourth column: CNOT|11⟩ = |10⟩.',
      why: ['That swaps outputs and inputs: the transpose.', null, 'The row is the output digits in order, out 1 then out 2.',
        'The column is the input digits in order, in 1 then in 2.'] },
  ],
  ungraded: [],
  build() {
    const d = diagram('CNOT as a box', dd => box(dd, 'CNOT', 200, 260, 2, 2, CNOT));
    return withExercise(split('vertical', 0.4, dview(d.id), leaf('Numbers Editor', { docId: d.id })));
  },
});

// 2.5 plugging is summing
exercises.push({
  title: 'Plugging is summing',
  level: 2,
  summary: 'Join two boxes with numbers by a wire, watch two legs and twelve numbers disappear, and say which sum gives an entry.',
  statement: 'Composing two tensors joins an output of one to an input of the other and sums over the index they now share: '
    + 'for matrices, (BA)ᵢᵏ = Σⱼ aᵢʲ bⱼᵏ (PQS §2.1.4). The diagram **B after A** holds two one-qubit boxes with numbers, '
    + 'A = (1 2) (0 1) and B = (1 0) (3 1), not yet joined.\n\n'
    + 'A’s input wire is named i and B’s output wire k, as in that formula, and the Numbers Editor calls the legs by those names.\n\n'
    + '- (a) Look at the Numbers Editor first: with nothing joined, it shows A ⊗ B. Then draw a wire from A’s output to '
    + 'B’s input, so the diagram is B after A. Select your new wire and name it j in the inspector: it is the index the sum runs over.\n'
    + '- (b) and (c) Answer the questions below.',
  done: '“B after A” is the map BA, and both questions are answered.',
  features: ['diagram-draw-wire', 'diagram-wire-label', 'node-box', 'numbers-tensor', 'numbers-linked', 'numbers-matrix', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'B after A', equals: '|0\\rangle\\langle 0| + 2|0\\rangle\\langle 1| + 3|1\\rangle\\langle 0| + 7|1\\rangle\\langle 1|',
      nodes: { morphism: ['A', 'B'] }, label: '(a) “B after A” is A, then B' },
    { kind: 'choice', id: 'where', label: '(b) Where the numbers went',
      question: 'Before the wire, the Numbers Editor showed four legs and sixteen numbers; after it, two legs and four numbers. What happened?',
      options: ['The two legs the wire joins became one index that is summed over', 'The wire threw away the input’s numbers',
        'The sixteen numbers were added up in groups of four, in any order', 'Nothing: the four numbers were there all along'],
      answer: 0,
      explain: 'A joined wire is a bound index (PQS §2.1.6): its value is summed over, so it no longer labels an entry. The two '
        + 'free legs left, B’s output and A’s input, give 2 × 2 = 4 numbers.',
      why: [null, 'No number is thrown away: each entry of BA uses entries of both A and B.',
        'The groups are fixed: the terms that agree on the shared index, A’s output = B’s input.',
        'With nothing joined, the diagram is A ⊗ B, a different map with four legs.'] },
    { kind: 'choice', id: 'entry', label: '(c) One entry, as a sum',
      question: 'Write X[out, in] for the entry of X with that output and input index. Which sum is BA[1, 0]?',
      options: ['A[1, 0]·B[0, 0] + A[1, 1]·B[1, 0]', 'B[1, 0]·A[1, 0]', 'B[1, 0]·A[0, 0] + B[1, 1]·A[1, 0]', 'B[1, 0] + A[1, 0]'],
      answer: 2,
      explain: 'The shared wire’s index j runs over 0 and 1: BA[1, 0] = Σⱼ B[1, j]·A[j, 0] = 3·1 + 1·0 = 3. Check it by hovering over that entry.',
      why: ['That is AB[1, 0], A after B: the wire would run from B’s output to A’s input.',
        'There is no sum: the index on the wire between them has to run over both its values.', null,
        'Composing multiplies entries; adding entries is the sum of two maps, A + B.'] },
  ],
  ungraded: [],
  build() {
    const d = diagram('B after A', dd => {
      const i = inWire(dd, 200, 420), a = box(dd, 'A', 200, 330, 1, 1, A), b = box(dd, 'B', 200, 190, 1, 1, B), k = inWire(dd, 200, 100);
      named(dd, i, 0, a, 0, 'i'); named(dd, b, 0, k, 0, 'k');
    });
    return withExercise(split('vertical', 0.4, dview(d.id), leaf('Numbers Editor', { docId: d.id })));
  },
});

// 2.6 yanking
exercises.push({
  title: 'Yanking a snake',
  level: 1,
  summary: 'Pull a snake taut, then prove that a snake with a twist in its cup is a plain wire, using both equations of PQS (2.10).',
  statement: 'The cup and the cap satisfy the two equations of PQS (2.10): a snake, a cap after a cup, is a plain wire '
    + '(yanking), and a swap after a cup is the cup (the cup is symmetric).\n\n'
    + '- (a) In the diagram **A snake**, click the canvas and press **T** (Pull taut). The preview straightens the snake '
    + 'into a wire; **Enter** keeps it, **Esc** cancels.\n'
    + '- (b) The proof **A twisted snake is a wire** starts from a snake with a swap on its cup and ends with a plain wire. '
    + 'Fill in one step between them, so that each step uses one of the equations of (2.10), and name the equation in each '
    + 'step’s **rule…** box.',
  done: 'The Exercise Area shows ✓ Solved.',
  features: ['node-cup', 'node-cap', 'node-swap', 'diagram-pull-taut', 'proof-add-step', 'proof-edit-step', 'proof-rule-note',
    'rule-yank', 'rule-crossing', 'proof-goal', 'exercise-goal-progress'],
  checks: [{ kind: 'goal', proof: 'A twisted snake is a wire', label: '(b) The proof is solved, naming each equation' }],
  ungraded: ['(a) pulling the snake taut'],
  build() {
    const sn = diagram('A snake', snake);
    const p = goalProof('A twisted snake is a wire', { build: twisted }, { build: plainWire });
    return withExercise(split('vertical', 0.4, dview(sn.id), leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

// 2.7 trace and partial trace from cups and caps
exercises.push({
  title: 'Traces from cups and caps',
  level: 3,
  summary: 'Build the trace of a matrix and the partial trace of CNOT from cups and caps, and work out what the partial trace is.',
  statement: 'The partial trace Tr_X(f) sums f’s last input index together with its last output index (PQS §2.1.6). '
    + 'Drawn naively, it is a wire from an output back to an input; with a cup and a cap it is an ordinary diagram (§2.1.7).\n\n'
    + '- (a) The diagram **Trace of M** holds a box M = (2 1) (0 3). Add a cup and a cap and wire them so that the diagram is '
    + 'tr M, a number.\n'
    + '- (b) The diagram **Partial trace of CNOT** holds CNOT as a box, q0 (the control) on its first legs. Loop its '
    + '**second** output round to its second input with a cup and a cap, leaving a map from one qubit to one qubit.\n'
    + '- (c) Answer the question below.',
  done: 'Both diagrams are right, made with a cup and a cap each, and the question is answered.',
  features: ['node-cup', 'node-cap', 'node-box', 'diagram-add-node', 'diagram-draw-wire', 'numbers-linked', 'numbers-matrix', 'numbers-tensor', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Trace of M', equals: '5', nodes: { morphism: ['M'], cup: [''], cap: [''] },
      label: '(a) “Trace of M” is tr M, made with a cup and a cap' },
    { kind: 'diagram', doc: 'Partial trace of CNOT', equals: '2|0\\rangle\\langle 0|', nodes: { morphism: ['CNOT'], cup: [''], cap: [''] },
      label: '(b) “Partial trace of CNOT” traces out the second qubit, with a cup and a cap' },
    { kind: 'choice', id: 'why', label: '(c) What is left',
      question: 'Tracing out CNOT’s second qubit leaves 2|0⟩⟨0|. Why?',
      options: ['CNOT is |0⟩⟨0| ⊗ I + |1⟩⟨1| ⊗ X, and tr I = 2 while tr X = 0',
        'The cup and the cap each contribute a factor of √2',
        'The trace of any unitary is 2',
        'CNOT is its own inverse, so tracing it gives twice a projector'],
      answer: 0,
      explain: 'Sums distribute over diagrams (§2.1.5): trace each term. |0⟩⟨0| ⊗ I gives |0⟩⟨0| tr I = 2|0⟩⟨0|, and |1⟩⟨1| ⊗ X '
        + 'gives |1⟩⟨1| tr X = 0. Tracing out the first qubit instead would give I + X.',
      why: [null, 'The cup and cap of PQS (2.9) are unnormalized: Σᵢ|ii⟩ has no factor of 1/√2, and the snake is exactly a wire.',
        'tr X = 0 and tr Z = 0, yet both are unitary.', 'Being its own inverse says nothing about its trace: X is its own inverse and tr X = 0.'] },
  ],
  ungraded: [],
  build() {
    const t = diagram('Trace of M', d => box(d, 'M', 200, 240, 1, 1, M));
    const p = diagram('Partial trace of CNOT', d => box(d, 'CNOT', 200, 240, 2, 2, CNOT));
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, dview(t.id), dview(p.id)),
      leaf('Numbers Editor', { docId: p.id })));
  },
});

// 2.8 a state on the Bloch sphere (PQS Exercise 2.9)
exercises.push({
  title: 'A point on the Bloch sphere',
  level: 1,
  summary: 'Make |+i⟩ from |0⟩ with H and S, find it on the Bloch sphere, and work out a Born-rule probability (PQS Exercise 2.9, (2.14)).',
  statement: 'PQS Exercise 2.9 places |+⟩ and |−⟩ on the X axis of the Bloch sphere and |+i⟩ = (|0⟩ + i|1⟩)/√2 and |−i⟩ on '
    + 'the Y axis. A Z-phase gate Z(α) turns the sphere about the Z axis by α (§2.2.2).\n\n'
    + '- (a) In the circuit **Yours**, which starts in |0⟩, make |+i⟩ using only H and S gates. The Numbers Editor shows its '
    + 'point on the Bloch sphere.\n'
    + '- (b) and (c) Answer the questions below. *Adapted from PQS Exercise 2.9.*',
  done: '“Yours” makes |+i⟩ from H and S gates, and both questions are answered.',
  features: ['circuit-place-gates', 'gate-h', 'gate-s', 'numbers-bloch', 'numbers-linked', 'amp-list', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: '\\frac{1}{\\sqrt{2}}(|0\\rangle + i|1\\rangle)', only: ['H', 'S'],
      label: '(a) “Yours” makes |+i⟩, from H and S only' },
    { kind: 'choice', id: 'where', label: '(b) Where it is',
      question: 'Where is |+i⟩ on the Bloch sphere, and what did S do to get it there?',
      options: ['At the north pole: S rotated |+⟩ up to |0⟩', 'On the equator, on the X axis: S left |+⟩ where it was',
        'On the equator, on the Y axis: S turned |+⟩ a quarter turn about the Z axis', 'At the south pole: S flipped the state'],
      answer: 2,
      explain: 'S = Z(π/2) multiplies the amplitude of |1⟩ by i, adding π/2 to its phase: a quarter turn about the Z axis, from the X axis to the Y axis.',
      why: ['The north pole is |0⟩. A Z rotation never moves a state off its circle of latitude.', 'S changes the phase of |1⟩’s amplitude, so the point moves round the equator.', null,
        'The south pole is |1⟩; a Z rotation keeps the probabilities of 0 and 1 as they were.'] },
    { kind: 'choice', id: 'born', label: '(c) The Born rule',
      question: 'Measure |+i⟩ in the Z basis, M = {|0⟩⟨0|, |1⟩⟨1|}. By the Born rule (2.14), what is the probability of outcome 0?',
      options: ['1/√2', '1/2', 'i/√2', '1'],
      answer: 1,
      explain: '⟨+i|0⟩⟨0|+i⟩ = |⟨0|+i⟩|² = |1/√2|² = 1/2. The Amplitude Viewer shows the same.',
      why: ['That is the amplitude ⟨0|+i⟩; the probability is its absolute value squared.', null,
        'A probability is a real number between 0 and 1: ⟨ψ|M|ψ⟩ for a projector M always is.', 'Only a state at the north pole gives 0 for certain.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Yours', 1, [], ['0']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.35, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })));
  },
});

// 2.9 CZ from CNOT and H (PQS Exercise 2.13)
const CZ = '|00\\rangle\\langle 00| + |01\\rangle\\langle 01| + |10\\rangle\\langle 10| - |11\\rangle\\langle 11|';
exercises.push({
  title: 'The CZ gate',
  level: 2,
  summary: 'Build CZ from a CNOT and two Hadamards, both ways up, and read off its matrix (PQS Exercise 2.13); then a question on universality.',
  statement: 'CZ applies Z to the target when the control is |1⟩ (PQS Exercise 2.13). PQS builds it from a CNOT with a '
    + 'Hadamard on each side of the target.\n\n'
    + '- (a) In the circuit **CZ**, build CZ from H gates and one CNOT with its control on q0: at most three gates.\n'
    + '- (b) In **CZ, upside down**, do the same with the CNOT’s control on q1 instead.\n'
    + '- (c) and (d) Answer the questions below. *Adapted from PQS Exercise 2.13.*',
  done: 'Both circuits are CZ, built from H and CNOT, and both questions are answered.',
  features: ['circuit-place-gates', 'circuit-control', 'gate-h', 'gate-x', 'numbers-linked', 'numbers-matrix', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'CZ', equals: CZ, only: ['H', 'ctrl', 'X'], maxGates: 3, label: '(a) “CZ” is CZ, from H and a CNOT' },
    { kind: 'diagram', doc: 'CZ, upside down', equals: CZ, only: ['H', 'ctrl', 'X'], maxGates: 3, label: '(b) “CZ, upside down” is CZ too' },
    { kind: 'choice', id: 'matrix', label: '(c) The matrix of CZ',
      question: 'Which is the matrix of CZ, rows and columns in the order 00, 01, 10, 11?',
      options: ['diag(1, 1, 1, −1)', 'diag(1, −1, 1, −1)', 'the CNOT matrix with its 1s negated', 'diag(1, 1, −1, −1)'],
      answer: 0,
      explain: 'CZ|x, y⟩ = (−1)^{xy}|x, y⟩ (PQS §2.6): only |11⟩ picks up a sign. That formula treats x and y alike, which is why (b) works.',
      why: [null, 'That is I ⊗ Z: a Z on the second qubit whatever the first one is.', 'CZ is diagonal: it changes no basis state into another.',
        'That is Z ⊗ I.'] },
    { kind: 'choice', id: 'universal', label: '(d) Universality',
      question: 'Which of these finite gate sets is approximately universal (PQS Definition 2.3.3)?',
      options: ['{CNOT, H, S}', '{CNOT, H, CZ}', '{CNOT, H, T}', '{H, T}'],
      answer: 2,
      explain: 'Clifford+T is approximately universal (PQS §2.3.5); its T gate is what the Clifford set {CNOT, H, S} lacks.',
      why: ['That is the Clifford set: its circuits are a finite family on each number of qubits, so they cannot approximate every unitary.',
        'CZ is built from CNOT and H, so this is no more than {CNOT, H}, which cannot even make S.', null,
        'With no two-qubit gate it can never entangle two qubits.'] },
  ],
  ungraded: [],
  build() {
    const a = circuit('CZ', 2, [], ['open', 'open']);
    const b = circuit('CZ, upside down', 2, [], ['open', 'open']);
    a._undoStack = []; b._undoStack = [];
    return withExercise(split('vertical', 0.55,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: a.id }), leaf('Circuit Editor', { docId: b.id })),
      leaf('Numbers Editor', { docId: a.id })));
  },
});

// 2.10 Bernstein–Vazirani for s = 110
exercises.push({
  title: 'Bernstein–Vazirani',
  level: 3,
  summary: 'Build the oracle for f(x) = s·x with s = 110 inside the Bernstein–Vazirani circuit, so that one query finds s (PQS §2.4, (2.23)).',
  statement: 'In the Bernstein–Vazirani problem, f(x) = s·x (mod 2) for a secret bit string s, and the circuit (2.23) finds s '
    + 'with one use of the oracle U_f|x, y⟩ = |x, y ⊕ f(x)⟩ (PQS §2.4). The circuit **Bernstein–Vazirani** has three qubits '
    + 'in |0⟩ and a fourth in |−⟩, with the two layers of H already in place.\n\n'
    + '- (a) Between the two layers of H, build U_f for s = 110 from CNOTs. The first three qubits should end in |110⟩. Leave '
    + 'out the measurements: the Amplitude Viewer shows what they would give.\n'
    + '- (b) and (c) Answer the questions below.',
  done: 'The circuit leaves |110⟩ on the first three qubits, through an oracle of CNOTs, and both questions are answered.',
  features: ['circuit-place-gates', 'circuit-control', 'gate-x', 'gate-h', 'amp-circles', 'amp-list', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Bernstein–Vazirani', equals: '\\frac{1}{\\sqrt{2}}(|1100\\rangle - |1101\\rangle)',
      only: ['H', 'ctrl', 'X'], gates: { H: 6, ctrl: 1 }, label: '(a) The circuit finds s = 110' },
    { kind: 'choice', id: 'classical', label: '(b) Classically',
      question: 'Without a quantum computer, evaluating f on one input at a time, how many evaluations does it take to find s for n = 3?',
      options: ['1', '2', '3', '8'],
      answer: 2,
      explain: 'f(eᵢ) = sᵢ gives one bit of s per evaluation, and each evaluation can give at most one bit, so n = 3 (PQS §2.4).',
      why: ['One evaluation of f is one bit; s has three.', 'Two bits cannot tell eight possible strings s apart.', null,
        'There is no need to try every input: the three strings with a single 1 are enough.'] },
    { kind: 'choice', id: 'kickback', label: '(c) Why the fourth qubit is |−⟩',
      question: 'What does U_f do to |x⟩ ⊗ |−⟩ (PQS Exercise 2.15)?',
      options: ['It makes |x⟩ ⊗ |f(x)⟩', 'It gives (−1)^{f(x)} |x⟩ ⊗ |−⟩', 'It gives |x ⊕ s⟩ ⊗ |−⟩', 'It entangles x with the fourth qubit'],
      answer: 1,
      explain: 'y ⊕ f(x) swaps |0⟩ and |1⟩ when f(x) = 1, and that turns |−⟩ into −|−⟩. The sign lands on |x⟩, the fourth qubit '
        + 'is left alone, and the second layer of H turns the signs (−1)^{s·x} into |s⟩.',
      why: ['That is what happens with the fourth qubit in |0⟩.', null, 'U_f never changes x.', 'The fourth qubit stays |−⟩, a product with the rest.'] },
  ],
  ungraded: [],
  build() {
    const H3 = t => [0, 1, 2].map(q => [t, q, 'H']);
    const c = circuit('Bernstein–Vazirani', 4, [...H3(0), ...H3(1)], ['0', '0', '0', '-']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })));
  },
});

// 2.11 (2.6) as a formula, with ⊗, ∘, SWAP and Tr (PQS Exercise 2.6)
exercises.push({
  title: 'A tensor network as a formula',
  level: 3,
  summary: 'Write PQS’s tensor network (2.6) with ⊗, ∘, SWAP and a partial trace, and have the Playground check it (PQS Exercise 2.6).',
  statement: 'Any tensor network can be written with ∘, ⊗, swaps and partial traces (PQS §2.1.6). The diagram **(2.6)** is '
    + 'PQS’s network (2.6), with its wires named as PQS names them: inputs a, b, c, outputs d, e, and inner wires x, y and z. '
    + 'The wire z is a feedback loop, from an output of g back to an input of h. The Dirac Formula Editor below is linked to it.\n\n'
    + '- (a) Write (2.6) as one formula and press **Verify**. Use f, g and h for the boxes (each takes its inputs and outputs '
    + 'in the order of its legs, first leg on top), $I$ for a plain wire, $\\mathrm{SWAP}$ for a swap of two wires, and '
    + '$\\mathrm{Tr}_{k}(\\ldots)$ for the partial trace that joins output wire k to input wire k (wires counted from 1, '
    + 'in ⊗ order). The Playground checks it with random matrices for f, g and h. *Adapted from PQS Exercise 2.6.*',
  done: 'A formula with a partial trace for “(2.6)” verifies.',
  features: ['diagram-wire-label', 'dirac-linked', 'dirac-input', 'dirac-verify', 'dirac-partial-trace', 'node-box'],
  checks: [
    { kind: 'formula', doc: '(2.6)', uses: ['Tr'], label: '(a) Your formula, written with a partial trace, is (2.6)' },
  ],
  ungraded: [],
  build() {
    const d = diagram('(2.6)', network26('loop'));
    return withExercise(split('vertical', 0.55, dview(d.id), leaf('Dirac Formula Editor', { docId: d.id, autoGenerate: false })));
  },
});

export default {
  number: 2,
  prefix: 'pqs',
  part: 2,
  order: 13.2,
  title: 'The quantum circuit model',
  page: 'pqs02.html',
  demos,
  exercises,
};

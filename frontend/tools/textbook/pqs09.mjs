/**
 * Chapter 9 — Measurement-based quantum computation (Picturing Quantum
 * Software ch. 9): Part II's chapter on the one-way model, its demos and
 * exercise starters, centred on the Pattern Editor.
 *
 * Text: textbook/pqs09.html. PQS numbers are checked against its HTML edition,
 * Preprint Version 1.4.0, where this is Chapter 9 (after the Cheatsheets of
 * Chapter 8). In the October 2024 PDF (v1.1.0) it is Chapter 8, and §8.1 is
 * called “Measurement fragments”; the numbers inside follow the same pattern.
 *
 * The sign of a measurement angle: PQS draws an XY measurement at angle α as a
 * Z spider with phase α (+ the outcome’s π), (9.6), and so does the Pattern
 * Editor (js/core/Pattern.js). Every target here is computed from
 * Pattern.asGraph, so it follows the code whatever the convention.
 *
 * The Pattern Editor keeps its pattern in the workbook, and a 'pattern' check
 * grades it (9.6: a pattern of the student's own that implements a gate; 9.7:
 * the same with three vertices, one of them measured in the YZ plane). The
 * other graded parts are circuits (9.1, 9.4), choice questions (9.1–9.4) and a
 * goal proof (9.5).
 */
import { add, NT, wire, circuit, goalProof, rewriteProof, leaf, split, withExercise, diagram, DocumentStore } from '../demo-kit.mjs';
import CircuitDocument from '../../js/editors/CircuitEditor/CircuitDocument.js';
import { analyse } from '../../js/core/BooleanCircuit.js';
import { gflow, asGraph, qubitOrder } from '../../js/core/Pattern.js';
import { gradeExercise } from '../../js/core/ExerciseGrader.js';
import { circuitFromGraph, gatesToColumns } from '../../js/core/ZXOptimise.js';
import Phase from '../../js/core/Phase.js';
import { PATTERN_EXAMPLES } from '../../js/editors/PatternEditor/PatternEditor.js';

const demos = [];
const exercises = [];

/* ---------------- Patterns ---------------- */

/** PQS (9.3), a CNOT: vertex k here is PQS’s qubit k + 1. 0 is an input and an output, 1 internal, 2 an input that is measured, 3 an output. */
const CNOT = {
  vertices: [{ x: 90, y: 70, input: true, output: true }, { x: 190, y: 140, angle: '0' }, { x: 90, y: 210, input: true, angle: '0' }, { x: 290, y: 210, output: true }],
  edges: [[0, 1], [1, 2], [1, 3]],
};
/** A line of four measurements and an output, as in PQS (9.7)–(9.10): the tour’s angles. */
const line = angles => ({
  vertices: [...angles.map((a, k) => ({ x: 60 + 95 * k, y: 120, angle: a, ...(k === 0 ? { input: true } : {}) })), { x: 60 + 95 * angles.length, y: 120, output: true }],
  edges: angles.map((_, k) => [k, k + 1]),
});
const TOUR = line(['π/2', 'π/4', 'π/2', '0']);
const EULER = line(['π/4', 'π/2', 'π/2', '0']);           // Exercises 9.4 and 9.5
/** A gflow that is not a causal flow: g(1) = {2, 3}. */
const NOTFLOW = {
  vertices: [{ x: 90, y: 70, input: true, angle: '0' }, { x: 90, y: 200, input: true, angle: '0' }, { x: 270, y: 70, output: true }, { x: 270, y: 200, output: true }],
  edges: [[0, 2], [0, 3], [1, 3]],
};
/** PQS’s open graph with no gflow (§9.2.2): two inputs into one measured vertex, then one output. */
const NOGFLOW = {
  vertices: [{ x: 90, y: 70, input: true, angle: '0' }, { x: 90, y: 200, input: true, angle: '0' }, { x: 190, y: 135, angle: '0' }, { x: 290, y: 135, output: true }],
  edges: [[0, 2], [1, 2], [2, 3]],
};
/** Exercise 9.3’s four graphs, as the statement describes them. */
const GRAPHS = [
  NOGFLOW,
  { vertices: [{ x: 90, y: 135, input: true, angle: '0' }, { x: 190, y: 135, angle: '0' }, { x: 290, y: 70, output: true }, { x: 290, y: 200, output: true }], edges: [[0, 1], [1, 2], [1, 3]] },
  { vertices: [{ x: 90, y: 70, input: true, angle: '0' }, { x: 290, y: 70, output: true }, { x: 90, y: 200, input: true, angle: '0' }, { x: 290, y: 200, output: true }], edges: [[0, 1], [0, 3], [2, 1], [2, 3]] },
  NOTFLOW,
];

/** The qubits’ order, as the Pattern Editor takes it: top to bottom. */
const order = qubitOrder;
/** A phase in (−π, π], as the Pattern Editor labels its diagram. */
const signed = ph => { const m = ph.mod2(); return m.num / m.den > 1 ? m.sub(new Phase(2)) : m; };
/** The phases of the pattern’s diagram, measured vertices only, from the code (so they follow its sign convention). */
const phasesOf = p => asGraph(p).phases.map(signed);

/**
 * The pattern’s ZX-diagram, drawn as the Pattern Editor’s “◇ As a diagram”
 * draws it (time up the page: the pattern’s left at the bottom): a Z spider per
 * vertex, an H per edge, a measured vertex with its phase.
 */
function drawPattern(d, p) {
  const ph = phasesOf(p);
  const maxX = Math.max(...p.vertices.map(v => v.x));
  const at = v => ({ x: 80 + v.y * 1.2, y: 80 + (maxX - v.x) * 1.2 });
  const ins = p.vertices.map(v => (v.input ? 1 : 0)), outs = p.vertices.map(v => (v.output ? 1 : 0));
  const dir = p.edges.map(([a, b]) => (p.vertices[a].x <= p.vertices[b].x ? [a, b] : [b, a]));
  for (const [a, b] of dir) { outs[a]++; ins[b]++; }
  const nodes = p.vertices.map((v, i) => {
    const n = add(d, NT.Z_SPIDER, at(v).x, at(v).y, { i: ins[i], o: outs[i] });
    n.label = v.output || ph[i].isZero() ? '' : ph[i].toString();
    return n;
  });
  const nextIn = p.vertices.map(v => (v.input ? 1 : 0)), nextOut = p.vertices.map(v => (v.output ? 1 : 0));
  for (const [a, b] of dir) {
    const A = nodes[a], B = nodes[b];
    const h = add(d, NT.HADAMARD, (A.x + B.x) / 2, (A.y + B.y) / 2);
    wire(d, A, nextOut[a]++, h, 0); wire(d, h, 0, B, nextIn[b]++);
  }
}
const patternDiagram = (name, p) => diagram(name, d => drawPattern(d, p));

/** The circuit the Pattern Editor’s “▭ As a circuit” makes. */
function patternCircuit(name, p) {
  const ex = circuitFromGraph(asGraph(p, order(p)));
  if (ex.why) throw new Error(`pqs09: no circuit from the pattern for “${name}”: ${ex.why}`);
  const n = p.vertices.filter(v => v.input).length;
  const c = circuit(name, n, [], Array(n).fill('open'));
  c._edit(() => { c.columns = gatesToColumns(ex.gates, n); });
  c._undoStack = [];
  return c;
}

/** A circuit’s map as a Dirac formula, Σ_x |f(x)⟩⟨x| (bits q0 first), for a CNOT circuit. */
function mapFormula(n, cells) {
  const c = new CircuitDocument('m', n);
  c._edit(() => { for (const [t, q, gate] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = { gate }; } });
  const bits = v => Array.from({ length: n }, (_, q) => (v >> q) & 1).join('');
  return analyse(c).table.map(r => `|${bits(r.y)}\\rangle\\langle ${bits(r.x)}|`).join(' + ');
}
/** e^{iθ} for a phase, as the Dirac editor reads it. */
const expo = p => { const a = Math.abs(p.num), t = `${a === 1 ? '' : a}\\pi${p.den === 1 ? '' : '/' + p.den}`; return p.num < 0 ? `e^{-i ${t}}` : `e^{i ${t}}`; };
const zPhase = p => `(|0\\rangle\\langle 0| + ${expo(p)}|1\\rangle\\langle 1|)`;
const xPhase = p => `(|+\\rangle\\langle +| + ${expo(p)}|-\\rangle\\langle -|)`;

/* Checks on the patterns themselves, so the book’s claims about them hold */
{
  const has = p => !gflow(p).why;
  const f = gflow(CNOT);
  if (f.why || f.depth !== 2 || JSON.stringify(f.g.get(2)) !== '[1]' || JSON.stringify(f.g.get(1)) !== '[3]') throw new Error('pqs09: the CNOT pattern’s gflow is not g(2) = {1}, g(1) = {3}');
  const nf = gflow(NOTFLOW);
  if (nf.why || nf.depth !== 1 || JSON.stringify(nf.g.get(1)) !== '[2,3]') throw new Error('pqs09: NOTFLOW’s gflow is not g(1) = {2, 3}');
  if (has(NOGFLOW)) throw new Error('pqs09: NOGFLOW has a gflow');
  if (JSON.stringify(GRAPHS.map(has)) !== '[false,true,false,true]') throw new Error('pqs09: Exercise 9.3’s graphs are not as the answers say');
  if (!/as many/.test(circuitFromGraph(asGraph(GRAPHS[1], order(GRAPHS[1]))).why || '')) throw new Error('pqs09: graph (b) should give no circuit');
  if (circuitFromGraph(asGraph(GRAPHS[3], order(GRAPHS[3]))).why) throw new Error('pqs09: graph (d) should give a circuit');
  if (gflow(EULER).depth !== 4 || gflow(TOUR).depth !== 4) throw new Error('pqs09: a line of four measurements should take four rounds');
}

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs09-tour',
  anchor: 'playground',
  name: '9.0 Measurement patterns',
  description: 'PQS §9.1: a measurement pattern is an open graph whose non-output vertices are measured. The Pattern Editor '
    + 'draws one: a line of four measured qubits and an output, as in PQS (9.7)–(9.10). It says the pattern is '
    + 'deterministic (it has a gflow, PQS §9.2) and numbers the rounds it measures in. Beside it is the pattern’s '
    + 'ZX-diagram, which ◇ As a diagram makes: a Z spider per vertex, an H per edge, a phase per measurement.',
  features: ['pattern-editor', 'pattern-gflow', 'pattern-to-diagram', 'node-z-spider', 'node-hadamard', 'panel-editor-type'],
  build() {
    const d = patternDiagram('A line of measurements', TOUR);
    return split('horizontal', 0.55, leaf('Pattern Editor', { pattern: TOUR }), leaf('Diagram Editor', { docId: d.id }));
  },
});

demos.push({
  id: 'pqs09-gflow',
  anchor: 'sec-9-2',
  name: '9.1 A gflow, and no gflow',
  description: 'PQS §9.2: on the left, an open graph with a gflow that is not a causal flow: the second input is corrected '
    + 'by both outputs at once (hover over a vertex for its correction set). On the right, PQS’s graph with no gflow: two '
    + 'inputs into one measured vertex and one output, a map from two qubits to one, which no correction strategy can '
    + 'make deterministic.',
  features: ['pattern-editor', 'pattern-gflow'],
  build() {
    return split('horizontal', 0.5, leaf('Pattern Editor', { pattern: NOTFLOW }), leaf('Pattern Editor', { pattern: NOGFLOW }));
  },
});

demos.push({
  id: 'pqs09-cnot',
  anchor: 'sec-9-4',
  name: '9.2 A CNOT, measured',
  description: 'PQS (9.3): a pattern of four qubits that implements a CNOT. ▭ As a circuit extracts the circuit it computes '
    + '(PQS §9.4), here one CNOT; ◇ As a diagram gives its ZX-diagram, the branch where every outcome is 0.',
  features: ['pattern-editor', 'pattern-gflow', 'pattern-to-circuit', 'pattern-to-diagram', 'circuit-control'],
  build() {
    const d = patternDiagram('The CNOT pattern', CNOT);
    const c = patternCircuit('The CNOT pattern as a circuit', CNOT);
    return split('horizontal', 0.5, leaf('Pattern Editor', { pattern: CNOT }),
      split('vertical', 0.55, leaf('Diagram Editor', { docId: d.id }), leaf('Circuit Editor', { docId: c.id })));
  },
});

demos.push({
  id: 'pqs09-cluster',
  anchor: 'sec-9-1-1',
  name: '9.3 Cluster states',
  description: 'PQS §9.1.1: a 2D cluster state is a rectangular grid, and a family of them is a universal resource. On the left, the '
    + 'Pattern Editor’s 3 × 5 grid, with the left column as inputs and the right column as outputs: it has a gflow, measured in '
    + '4 rounds. On the right, the same grid carved down to one bent wire, as measurements in the YZ plane would carve it in PQS: '
    + 'a line of seven qubits, so a single-qubit gate. Both are in the editor’s Examples menu.',
  features: ['pattern-editor', 'pattern-gflow'],
  build() {
    const strip = ({ name, ...p }) => JSON.parse(JSON.stringify(p));
    const grid = strip(PATTERN_EXAMPLES.cluster), carved = strip(PATTERN_EXAMPLES.carved);
    if (gflow(grid).why || gflow(grid).depth !== 4 || gflow(carved).why) throw new Error('pqs09: the cluster examples are not as the text says');
    return split('horizontal', 0.5, leaf('Pattern Editor', { pattern: grid }), leaf('Pattern Editor', { pattern: carved }));
  },
});

/** PQS (9.29): a phase gadget on the output wire, its vertex measured in the given plane (as YZ, PQS (9.33)). */
const gadget = (a, b, plane) => ({
  vertices: [{ x: 80, y: 90, input: true, angle: a }, { x: 220, y: 90, output: true }, { x: 220, y: 210, angle: b, plane }],
  edges: [[0, 1], [1, 2]],
});
{
  const yz = gflow(gadget('π/4', 'π/3', 'YZ'));
  if (!gflow(gadget('π/4', 'π/3', 'XY')).why || yz.why || !yz.g.get(2).includes(2)) throw new Error('pqs09: the gadget pattern’s gflow is not as the text says');
}

demos.push({
  id: 'pqs09-planes',
  anchor: 'sec-9-5',
  name: '9.4 A phase gadget, measured',
  description: 'PQS (9.29) and (9.33): a phase gadget on the output wire is a vertex measured in the YZ plane. Top left, the '
    + 'pattern with that vertex set to YZ in the inspector: it has a 3-plane gflow (PQS Def. 9.5.2), and the vertex is in its '
    + 'own correction set. Bottom left, the same open graph measured in the XY plane only: no gflow. On the right, the circuit '
    + '▭ As a circuit extracts from the YZ pattern: J(π/4), then a Z(π/3) phase from the gadget.',
  features: ['pattern-editor', 'pattern-planes', 'pattern-gflow', 'pattern-to-circuit'],
  build() {
    const c = patternCircuit('The gadget pattern as a circuit', gadget('π/4', 'π/3', 'YZ'));
    return split('horizontal', 0.55,
      split('vertical', 0.5, leaf('Pattern Editor', { pattern: gadget('π/4', 'π/3', 'YZ') }), leaf('Pattern Editor', { pattern: gadget('π/4', 'π/3', 'XY') })),
      leaf('Circuit Editor', { docId: c.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 9.1: the CNOT pattern, read
exercises.push({
  title: 'Reading a pattern',
  level: 1,
  summary: 'Find the gate PQS’s four-qubit pattern (9.3) implements, and the order its qubits are measured in.',
  statement: 'The Pattern Editor holds PQS’s pattern (9.3). The editor numbers vertices from 0 and PQS from 1, so vertex k '
    + 'here is PQS’s qubit k + 1. Select a vertex to see its number in the bar above the canvas; the small number beside a measured vertex is its round, not its number. Vertex 0 is an input and an output, vertex 2 is an input that is measured, vertex 1 is '
    + 'measured, and vertex 3 is an output.\n\n'
    + '- (a) In the circuit **Yours**, build the two-qubit gate the pattern implements when every measurement outcome is 0 '
    + '(PQS (9.4)). The top wire is the qubit through vertex 0. You can check your answer with ▭ As a circuit.\n'
    + '- (b) Answer the question below. Hover over a vertex to see its correction set.',
  done: '“Yours” is the gate, and the question is answered.',
  features: ['pattern-editor', 'pattern-gflow', 'pattern-to-circuit', 'circuit-control', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: mapFormula(2, [[0, 0, 'ctrl'], [0, 1, 'X']]),
      label: '(a) “Yours” is the gate the pattern implements' },
    { kind: 'choice', id: 'order', label: '(b) The order of measurement',
      question: 'The editor measures this pattern in two rounds. Which vertex has to be measured first, and why?',
      options: [
        'Vertex 2: its correction set is {1}, so vertex 1’s angle may have to change after vertex 2’s outcome is known',
        'Vertex 1: its correction set is {3}, and vertex 3 is an output',
        'Vertex 0: it is the first input',
        'Either one: vertices 1 and 2 are not joined',
      ],
      answer: 0,
      explain: 'g(2) = {1}: a wrong outcome at vertex 2 is corrected by changing how vertex 1 is measured, so vertex 1 comes later. '
        + 'Vertex 1 is corrected at the output, vertex 3. (With both angles 0, PQS notes that the order does not in fact matter; '
        + 'gflow does not look at the angles. Exercise 9.4 comes back to this.)',
      why: [null, 'That is how vertex 1 is corrected, but it says nothing about vertex 2.', 'Vertex 0 is an output too: it is never measured.',
        'They are joined: look at the pattern again.'] },
  ],
  ungraded: [],
  build() {
    const y = circuit('Yours', 2, [], ['open', 'open']);
    y._undoStack = [];
    return withExercise(split('horizontal', 0.5, leaf('Pattern Editor', { pattern: CNOT }), leaf('Circuit Editor', { docId: y.id })));
  },
});

// 9.2: the correction game, by odd neighbourhoods
exercises.push({
  title: 'Two corrections at once',
  level: 2,
  summary: 'Work out a gflow’s correction sets with odd neighbourhoods, and see one that is not a causal flow (PQS Defs 9.2.1, 9.2.2).',
  statement: 'The Pattern Editor holds an open graph with two inputs, vertices 0 and 1, and two outputs, vertices 2 and 3. '
    + 'Vertex 0 is joined to both outputs, and vertex 1 only to vertex 3. Select a vertex to see its number in the bar above the canvas; the small number beside a measured vertex is its round, not its number. The **odd neighbourhood** Odd(A) of a set of '
    + 'vertices A is the set of vertices joined to an odd number of vertices in A (PQS Definition 9.2.1). A correction set '
    + 'g(u) must have u in Odd(g(u)), and everything else in g(u) and Odd(g(u)) must come after u (Definition 9.2.2).\n\n'
    + '- (a) Work out Odd({2, 3}) by hand.\n'
    + '- (b) Answer the three questions below, then hover over the vertices to check.',
  done: 'The questions are answered.',
  features: ['pattern-editor', 'pattern-gflow', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'odd', label: '(a) Odd({2, 3})',
      question: 'What is Odd({2, 3})?',
      options: ['{1}', '{0, 1}', '{0}', '{ } (the empty set)'],
      answer: 0,
      explain: 'Vertex 0 is joined to both 2 and 3, an even number; vertex 1 only to 3, an odd number. Equivalently, Odd({2, 3}) = N(2) Δ N(3) = {0} Δ {0, 1} = {1} (PQS Exercise 9.2).',
      why: [null, 'Count vertex 0’s neighbours in {2, 3}: there are two.', 'Vertex 0 has two neighbours in {2, 3}, an even number.', 'Vertex 1 has one neighbour in {2, 3}.'] },
    { kind: 'choice', id: 'whynot', label: '(b) Why not {3}?',
      question: 'Why can vertex 1 not be corrected by g(1) = {3} alone?',
      options: [
        'Odd({3}) = {0, 1} contains vertex 0, an input, and an input cannot come after vertex 1',
        'Vertex 3 is an output, and outputs cannot be in a correction set',
        'Odd({3}) does not contain vertex 1',
        'A correction set always has two vertices',
      ],
      answer: 0,
      explain: 'Flipping vertex 3 flips both of its neighbours, 0 and 1. Vertex 0 would need to be in the future of vertex 1, but the inputs are minimal in the order (Definition 9.2.2, condition 1).',
      why: [null, 'Outputs are allowed: g maps to the non-inputs, V ∖ I.', 'Vertex 1 is a neighbour of 3, so it is in Odd({3}).', 'Vertex 0’s correction set, {2}, has one.'] },
    { kind: 'choice', id: 'causal', label: '(c) A causal flow?',
      question: 'Is this gflow a causal flow (PQS Remark 9.2.7)?',
      options: ['No: g(1) has two vertices', 'Yes: every measured vertex can be corrected', 'Yes: it measures in one round', 'No: the graph has no gflow at all'],
      answer: 0,
      explain: 'A causal flow is a gflow whose correction sets each have one vertex. Here g(1) = {2, 3}.',
      why: [null, 'Every gflow corrects every measured vertex; a causal flow asks more.', 'The number of rounds is not what makes a flow causal.', 'The editor says it is deterministic.'] },
  ],
  ungraded: ['(a) the working by hand'],
  build() {
    return withExercise(leaf('Pattern Editor', { pattern: NOTFLOW }));
  },
});

// 9.3: which graphs have gflow, and which make circuits
exercises.push({
  title: 'Deterministic or not',
  level: 2,
  summary: 'Build four small open graphs in the Pattern Editor, find which have a gflow, and which of those give a circuit (PQS §9.2, Thm 9.4.2).',
  statement: 'Build each of these open graphs in the Pattern Editor. Double-click to add a vertex, set its role in the '
    + 'inspector, and drag from a selected vertex’s handle to another vertex to join them. The angles do not matter here.\n\n'
    + '- **(A)** Two inputs, both joined to one measured vertex, which is joined to one output.\n'
    + '- **(B)** One input, joined to a measured vertex, which is joined to two outputs.\n'
    + '- **(C)** Two inputs and two outputs, each input joined to both outputs.\n'
    + '- **(D)** Two inputs and two outputs: the first input joined to both outputs, the second only to the second output.\n\n'
    + 'Answer the two questions below.',
  done: 'Both questions are answered.',
  features: ['pattern-editor', 'pattern-gflow', 'pattern-to-circuit', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'gflow', label: '(a) Which have a gflow',
      question: 'Which of the open graphs have a gflow? Tick all that do.',
      options: ['(A)', '(B)', '(C)', '(D)'],
      answer: [1, 3],
      explain: '(B) and (D) do. In (A) two qubits go into one, which no correction strategy can make deterministic (PQS §9.2.2). '
        + 'In (C) both outputs have the same neighbours, so no set of them has an odd neighbourhood holding just one input.',
      why: ['(A) is PQS’s example of a graph with no gflow: it maps two qubits to one.', null,
        '(C): every set of outputs flips both inputs or neither.', null] },
    { kind: 'choice', id: 'circuit', label: '(b) Which make a circuit',
      question: 'Of those with a gflow, which can ▭ As a circuit turn into a circuit?',
      options: ['(B) only', '(D) only', 'Both (B) and (D)', 'Neither'],
      answer: 1,
      explain: 'Extraction needs as many inputs as outputs (PQS Theorem 9.4.2); (B) has one input and two outputs. A pattern '
        + 'with gflow and as many inputs as outputs implements a unitary (Corollary 9.4.3).',
      why: ['(B) has one input and two outputs.', null, '(B) has one input and two outputs.', 'Try ▭ As a circuit on (D).'] },
  ],
  ungraded: [],
  build() {
    return withExercise(leaf('Pattern Editor', { pattern: { vertices: [], edges: [] } }));
  },
});

// 9.4: a line of measurements as a single-qubit gate; Clifford measurements first
const EPH = phasesOf(EULER);
exercises.push({
  title: 'A line of measurements',
  level: 2,
  summary: 'Read off the single-qubit unitary a line of measurements implements (PQS (9.7)–(9.10)), and find the measurements that need not wait (Prop. 9.3.1).',
  statement: 'The Pattern Editor holds a line of five qubits, as in PQS (9.7)–(9.10): an input, three more measured '
    + 'qubits and an output. When every outcome is 0, it implements a single-qubit unitary.\n\n'
    + '- (a) Make the pattern’s diagram with ◇ As a diagram, and read the unitary off it. Then build it in the circuit '
    + '**Yours** with Z(θ) and X(θ) gates only, at most three of them. The check wants the same matrix exactly, so read the '
    + 'phases from the diagram.\n'
    + '- (b) Answer the question below.',
  done: '“Yours” is the pattern’s unitary, in at most three Z(θ) and X(θ) gates, and the question is answered.',
  features: ['pattern-editor', 'pattern-to-diagram', 'pattern-gflow', 'gate-z-phase', 'gate-x-phase', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: `${zPhase(EPH[2])}${xPhase(EPH[1])}${zPhase(EPH[0])}`, only: ['P', 'XP'], maxGates: 3,
      label: '(a) “Yours” is the pattern’s unitary, in at most three Z(θ) and X(θ) gates' },
    { kind: 'choice', id: 'clifford', label: '(b) Clifford measurements',
      question: 'The editor measures this line in four rounds, one qubit after another, because gflow does not look at the angles. '
        + 'Which of the measured qubits does PQS Proposition 9.3.1 let you measure at the start, all at once, because of their angles? Tick all of them.',
      options: ['The first, the input', 'The second', 'The third', 'The fourth'],
      answer: [1, 2, 3],
      explain: 'Their angles are multiples of π/2, Clifford angles. A Clifford measurement can absorb any correction it would '
        + 'have waited for (Proposition 9.3.1), so all of them can be made at the start. Only the input’s angle is not a multiple of π/2. An angle of 0 counts too.',
      why: ['The input’s angle is not a multiple of π/2.', null, null, null] },
  ],
  ungraded: [],
  build() {
    const y = circuit('Yours', 1, [], ['open']);
    y._undoStack = [];
    return withExercise(split('horizontal', 0.55, leaf('Pattern Editor', { pattern: EULER }), leaf('Circuit Editor', { docId: y.id })));
  },
});

// 9.5: the same line, proved: a graph-like diagram is a circuit (PQS (9.11))
const zxzGoal = d => {
  const a = add(d, NT.Z_SPIDER, 200, 500, { i: 1, o: 1, label: EPH[0].toString() });
  const b = add(d, NT.X_SPIDER, 200, 380, { i: 1, o: 1, label: EPH[1].toString() });
  const c = add(d, NT.Z_SPIDER, 200, 260, { i: 1, o: 1, label: EPH[2].toString() });
  wire(d, a, 0, b, 0); wire(d, b, 0, c, 0);
};
// a vertical line: the pattern’s qubits from the bottom, as ◇ As a diagram draws a line of measurements
const lineGiven = d => {
  const labs = EPH.map((p, k) => (k === EPH.length - 1 || p.isZero() ? '' : p.toString()));
  const ns = labs.map((l, k) => add(d, NT.Z_SPIDER, 200, 600 - k * 110, { i: 1, o: 1, label: l }));
  for (let k = 0; k + 1 < ns.length; k++) { const h = add(d, NT.HADAMARD, 200, 545 - k * 110); wire(d, ns[k], 0, h, 0); wire(d, h, 0, ns[k + 1], 0); }
};
/** The goal can be reached one rule a step: two colour changes and two identities (a proof made and thrown away). */
function checkLineProof() {
  const near = (d, key, y) => [...d.nodes.values()].filter(n => n.type.key === key).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y)).slice(0, 1);
  const p = rewriteProof('pqs09 check', lineGiven, [
    { rule: 'colour', pick: d => near(d, 'z-spider', 490) },
    { rule: 'colour', pick: d => near(d, 'z-spider', 270) },
    { rule: 'identity', pick: d => near(d, 'x-spider', 270) },
    { rule: 'identity', pick: d => near(d, 'z-spider', 160) },
  ]);
  const last = p.steps[p.steps.length - 1].diagram;
  const kinds = [...last.nodes.values()].filter(n => n.type.key !== 'identity').map(n => `${n.type.key}:${n.label}`).sort().join(' ');
  const want = [`z-spider:${EPH[0]}`, `x-spider:${EPH[1]}`, `z-spider:${EPH[2]}`].sort().join(' ');
  DocumentStore.remove(p.id);
  if (kinds !== want) throw new Error(`pqs09: the line rewrites to ${kinds}, not ${want}`);
}
exercises.push({
  title: 'A line of measurements is a circuit',
  level: 3,
  summary: 'Prove with the ZX rules that the diagram of Exercise 9.4’s pattern is Z, X and Z phase gates (PQS (9.11), §9.2.1).',
  statement: 'A graph-like diagram is the branch of a measurement pattern where every outcome is 0, and back again (PQS §9.2.1, '
    + '(9.11) and (9.12)). In the Proof Editor, the first step is the diagram of the line of measurements in Exercise 9.4, as ◇ As '
    + 'a diagram draws it, and the last step is a Z, an X and a Z spider in a row.\n\n'
    + '- (a) Fill in the steps between, each one rewrite. You need the colour change (a spider with an H on every leg changes '
    + 'colour) and identity removal (a spider with no phase and two legs is a wire).\n',
  done: 'The proof is solved: every step checks, and each is one rule.',
  features: ['proof-goal', 'proof-check', 'rule-colour', 'rule-identity', 'rules-reference', 'node-hadamard'],
  checks: [{ kind: 'goal', proof: 'A line of measurements', label: '(a) The line is Z, X and Z phases: the proof is solved' }],
  ungraded: [],
  build() {
    checkLineProof();
    const p = goalProof('A line of measurements', { build: lineGiven }, { build: zxzGoal }, { minSteps: 3 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'colour' })));
  },
});

// 9.6: a pattern of your own, graded as a pattern
const DESIGN_CHECK = { kind: 'pattern', gflow: true, inputs: 1, outputs: 1, unitary: 'Target',
  label: '(a) A pattern with a gflow that implements “Target”' };
/** The intended answer passes and the angles the wrong way round fail (checked at build time). */
function checkDesign() {
  const g = p => gradeExercise([DESIGN_CHECK], { store: DocumentStore, formulas: [], patterns: [p] }).passed === 1;
  if (!g(line(['π/4', 'π/2']))) throw new Error('pqs09: Exercise 9.6’s intended pattern does not pass');
  if (g(line(['π/2', 'π/4']))) throw new Error('pqs09: Exercise 9.6 passes with the angles swapped');
}
exercises.push({
  title: 'Design a pattern',
  level: 3,
  summary: 'Build a measurement pattern of your own that implements a given single-qubit gate, as a line of measurements (PQS (9.7)).',
  statement: 'The circuit **Target** is a Z(π/4) gate followed by an X(π/2) gate. Build a measurement pattern in the '
    + 'Pattern Editor that implements it: one input, one output, a gflow, and the right angles. Submit checks the pattern '
    + 'itself. It works out the map the pattern implements and compares it with Target up to a global phase.\n\n'
    + '- (a) Build the pattern.\n',
  done: 'The pattern has a gflow and implements Target.',
  features: ['pattern-editor', 'pattern-gflow', 'pattern-to-circuit', 'gate-z-phase', 'gate-x-phase', 'exercise-pattern'],
  checks: [DESIGN_CHECK],
  ungraded: [],
  build() {
    const t = circuit('Target', 1, [[0, 0, 'P', 'π/4'], [1, 0, 'XP', 'π/2']], ['open']);
    t._undoStack = [];
    checkDesign();
    return withExercise(split('horizontal', 0.55, leaf('Pattern Editor', { pattern: { vertices: [], edges: [] } }), leaf('Circuit Editor', { docId: t.id })));
  },
});

// 9.7: three vertices are enough, with a YZ measurement (PQS §9.5)
const GADGET_CHECK = { kind: 'pattern', gflow: true, inputs: 1, outputs: 1, maxVertices: 3, unitary: 'Target',
  label: '(a) A pattern of at most three vertices, with a gflow, that implements “Target”' };
/** The intended answer passes; no line of three, in any plane, and no gadget measured XY or XZ does (checked at build time). */
function checkGadget() {
  const g = p => gradeExercise([GADGET_CHECK], { store: DocumentStore, formulas: [], patterns: [p] }).passed === 1;
  if (!g(gadget('π/2', 'π/4', 'YZ'))) throw new Error('pqs09: Exercise 9.7’s intended pattern does not pass');
  const A = ['0', 'π/4', 'π/2', '3π/4', 'π', '-3π/4', '-π/2', '-π/4'];
  for (const a of A) for (const b of A) for (const plane of ['XY', 'XZ', 'YZ']) {
    const l = line([a, b]); l.vertices[1].plane = plane;
    if (g(l)) throw new Error(`pqs09: Exercise 9.7 passes with a line (${a}, ${b}, ${plane})`);
    if (plane !== 'YZ' && g(gadget(a, b, plane))) throw new Error(`pqs09: Exercise 9.7 passes with a ${plane} gadget`);
  }
}
exercises.push({
  title: 'Three vertices, three planes',
  level: 2,
  summary: 'Implement a gate with a pattern of three vertices, which needs a measurement in the YZ plane: a phase gadget (PQS (9.29), (9.33)).',
  statement: 'The circuit **Target** is a Z(π/2) gate, then H, then a Z(π/4) gate. A line of three vertices computes '
    + 'J(β) J(α) = H Z(β) H Z(α), which ends with an H, so it cannot implement Target. Build a pattern that does, with at most '
    + 'three vertices: one input, one output, and a gflow. The inspector sets a vertex’s measurement plane. Submit checks the '
    + 'pattern itself, and compares its map with Target up to a global phase.\n\n'
    + '- (a) Build the pattern.\n',
  done: 'Three vertices: J(π/2), then a phase gadget on the output, a YZ vertex at angle π/4.',
  features: ['pattern-editor', 'pattern-planes', 'pattern-gflow', 'gate-z-phase', 'gate-h', 'exercise-pattern'],
  checks: [GADGET_CHECK],
  ungraded: [],
  build() {
    const t = circuit('Target', 1, [[0, 0, 'P', 'π/2'], [1, 0, 'H'], [2, 0, 'P', 'π/4']], ['open']);
    t._undoStack = [];
    checkGadget();
    return withExercise(split('horizontal', 0.55, leaf('Pattern Editor', { pattern: { vertices: [], edges: [] } }), leaf('Circuit Editor', { docId: t.id })));
  },
});

export default {
  number: 9,
  prefix: 'pqs',
  part: 2,
  order: 19,
  title: 'Measurement-based quantum computation',
  page: 'pqs09.html',
  demos,
  exercises,
};

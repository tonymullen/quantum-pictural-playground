/**
 * Chapter 5 (Part II) — Clifford circuits and diagrams (Picturing Quantum
 * Software ch. 5): its demos and exercise starters.
 *
 * Text: textbook/pqs05.html. PQS numbers are checked against its HTML edition,
 * Preprint Version 1.4.0, and the October 2024 PDF (v1.1.0, ir.cwi.nl/pub/34646):
 * every number cited here is the same in both. Bits and kets are written qubit
 * by qubit, q0 first (the circuits' ⊗ order is top wire first).
 *
 * The local complementation of a graph state (PQS (5.4), written there with ∝)
 * holds on the nose in the Playground: X(−π/2) on u and Z(π/2) on its
 * neighbours turn |path⟩ into exactly |triangle⟩, so Exercise 5.4 can check it
 * exactly. Exercise 5.6's Given circuit is one whose Optimiser circuit is
 * exactly the same map, global phase included; the build checks that it still is.
 */
import { add, wire, NT, circuit, goalProof, leaf, split, withExercise, derivedDiagram, inWire, CircuitDocument, copyInto } from '../demo-kit.mjs';
import { circuitTensor } from '../../js/core/CircuitGates.js';
import { optimise, gatesToColumns } from '../../js/core/ZXOptimise.js';
import DiagramDocument from '../../js/editors/DiagramEditor/DiagramDocument.js';
import { rulesFor, applyRewrite } from '../../js/editors/DiagramEditor/Rewrites.js';

const demos = [];
const exercises = [];

/* ---------------- Little circuits and their formulas ---------------- */

const OPEN3 = ['open', 'open', 'open'], ZERO3 = ['0', '0', '0'];
const C = (name, n, cells, inputs) => circuit(name, n, cells, inputs);
/** CZ cells at step t between a and b. */
const cz = (t, a, b) => [[t, a, 'ctrl'], [t, b, 'Z']];
/** The graph state of a graph on n vertices: H on every qubit from |0…0⟩, then a CZ per edge (PQS §5.1.2). */
const graphCells = (n, edges) => [...Array.from({ length: n }, (_, q) => [0, q, 'H']), ...edges.flatMap(([a, b], k) => cz(k + 1, a, b))];

/** A Clifford coefficient as LaTeX: r e^{ikπ/4} with r = 2^(−m/2), or null if it is not one. */
function cliffordCoeff(re, im) {
  const r = Math.hypot(re, im);
  const m = Math.round(-2 * Math.log2(r));
  if (Math.abs(r - 2 ** (-m / 2)) > 1e-9) return null;
  const k = ((Math.round(Math.atan2(im, re) / (Math.PI / 4)) % 8) + 8) % 8;
  if (Math.abs(Math.atan2(im, re) - k * Math.PI / 4) > 1e-9 && Math.abs(Math.atan2(im, re) - (k - 8) * Math.PI / 4) > 1e-9) return null;
  const size = m === 0 ? '' : m === 1 ? '\\frac{1}{\\sqrt{2}}' : m % 2 ? `\\frac{1}{${2 ** ((m - 1) / 2)}\\sqrt{2}}` : `\\frac{1}{${2 ** (m / 2)}}`;
  const phase = ['', 'e^{i\\pi/4}', 'i', 'e^{3i\\pi/4}', '-', '-e^{i\\pi/4}', '-i', '-e^{3i\\pi/4}'][k];
  return { k, m, size, phase };
}
/** A matrix (a state, or a map) as a Dirac formula, every entry a Clifford coefficient. */
function diracOf(T, n) {
  const bits = i => i.toString(2).padStart(n, '0');
  const terms = [];
  for (let i = 0; i < T.rows; i++) for (let j = 0; j < T.cols; j++) {
    const [re, im] = T.get(i, j);
    if (Math.hypot(re, im) < 1e-9) continue;
    const c = cliffordCoeff(re, im);
    if (!c) throw new Error(`pqs05: entry ${re} + ${im}i is not a Clifford amplitude`);
    const ket = `|${bits(i)}\\rangle` + (T.cols > 1 ? `\\langle ${bits(j)}|` : '');
    const ph = c.phase === '-' ? '(-1)' : c.phase.startsWith('-') ? `(${c.phase})` : c.phase;
    terms.push(`${c.size}${ph}${ket}`);
  }
  return terms.join(' + ');
}
/** The state a circuit makes (inputs fixed) or the map it is (inputs open), as a Dirac formula. */
const detached = (n, cells, inputs) => {     // not in the workbook's store
  const c = new CircuitDocument('(formula)', n);
  c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } });
  (inputs || []).forEach((st, q) => c.setInput(q, st));
  return c;
};
const formulaOf = (n, cells, inputs) => diracOf(circuitTensor(detached(n, cells, inputs)), n);

/* ---------------- Demos ---------------- */

// A Clifford circuit of 24 gates (H, S, CNOT) that the Optimiser shortens; generated once by a seeded random walk.
const TOUR = [[0, 2, 'H'], [1, 0, 'S'], [2, 0, 'ctrl'], [2, 1, 'X'], [3, 1, 'H'], [4, 2, 'S'], [5, 1, 'ctrl'], [5, 2, 'X'],
  [6, 0, 'H'], [7, 2, 'H'], [8, 1, 'S'], [9, 2, 'ctrl'], [9, 0, 'X'], [10, 0, 'S'], [11, 1, 'H'], [12, 0, 'ctrl'], [12, 2, 'X'],
  [13, 2, 'S'], [14, 1, 'ctrl'], [14, 0, 'X'], [15, 0, 'H'], [16, 2, 'H'], [17, 1, 'S'], [18, 0, 'ctrl'], [18, 1, 'X'],
  [19, 2, 'S'], [20, 0, 'S'], [21, 1, 'H'], [22, 2, 'ctrl'], [22, 1, 'X'], [23, 0, 'H']];

demos.push({
  id: 'pqs05-tour',
  anchor: 'playground',
  name: '5.0 A Clifford circuit, simplified',
  description: 'PQS §5.2–5.3: a circuit of H, S and CNOT gates is a Clifford circuit, and its ZX-diagram can be simplified '
    + 'by local complementation and pivoting until no internal spiders are left. The Optimiser does this and extracts a '
    + 'shorter circuit; it says how many local complementations and pivots it used, and checks that the new circuit is '
    + 'the same map up to a global phase. Change the circuit and watch the counts follow.',
  features: ['optimiser-view', 'optimiser-level', 'optimiser-open', 'gate-h', 'gate-s', 'circuit-control', 'gate-x', 'circuit-place-gates'],
  build() {
    const c = C('Clifford circuit', 3, TOUR, OPEN3);
    return split('vertical', 0.42, leaf('Circuit Editor', { docId: c.id }), leaf('Optimiser', { docId: c.id }));
  },
});

const STAR = [[0, 1], [0, 2]];
demos.push({
  id: 'pqs05-graph',
  anchor: 'sec-5-1-2',
  name: '5.1 Graph states',
  description: 'PQS §5.1.2: the graph state of a graph is |+⟩ on every vertex and a CZ for every edge. Here the graph is a '
    + 'star: q0 joined to q1 and q2. As a ZX-diagram, each vertex is a phase-free Z spider and each edge a Hadamard edge. '
    + 'With H on the two outer qubits it becomes the GHZ state (|000⟩ + |111⟩)/√2 (PQS (5.3)): look at its amplitudes.',
  features: ['gate-h', 'gate-z', 'circuit-control', 'link-circuit-diagram', 'diagram-orientation', 'amp-list', 'amp-circles'],
  build() {
    const g = C('Star graph state', 3, graphCells(3, STAR), ZERO3);
    const ghz = C('GHZ from the star', 3, [...graphCells(3, STAR), [3, 1, 'H'], [3, 2, 'H']], ZERO3);
    return split('horizontal', 0.5,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: g.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(g).id, orientation: 'circuit', view: { fitted: true } })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: ghz.id }), leaf('Amplitude Viewer', { docId: ghz.id })));
  },
});

const PATH = [[0, 1], [1, 2]], TRIANGLE = [[0, 1], [1, 2], [0, 2]];
// local complementation about q1 (PQS (5.4)): X(−π/2) on q1, Z(π/2) = S on its neighbours q0 and q2
const LC1 = [[3, 1, 'XP', '-\\pi/2'], [3, 0, 'S'], [3, 2, 'S']];
demos.push({
  id: 'pqs05-lc',
  anchor: 'sec-5-2-1',
  name: '5.2 Local complementation',
  description: 'PQS §5.2.1, (5.4): local complementation about a vertex u joins every two neighbours of u that were not '
    + 'joined, and parts every two that were. On a graph state it takes only single-qubit gates: X(−π/2) on u and '
    + 'Z(π/2) on each neighbour. Here u is q1 of the path q0 – q1 – q2, and the path becomes the triangle: the two '
    + 'circuits make the same state.',
  features: ['gate-x-phase', 'gate-s', 'gate-h', 'circuit-control', 'gate-z', 'amp-list', 'numbers-linked', 'numbers-matrix'],
  build() {
    const lc = C('Path, then local Cliffords on q1', 3, [...graphCells(3, PATH), ...LC1], ZERO3);
    const tri = C('Triangle graph state', 3, graphCells(3, TRIANGLE), ZERO3);
    return split('horizontal', 0.5,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: lc.id }), leaf('Amplitude Viewer', { docId: lc.id })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: tri.id }), leaf('Amplitude Viewer', { docId: tri.id })));
  },
});

// weak vs strong simulation (PQS §5.4.2): measuring every qubit of a Clifford state
const SAMPLE = [[0, 0, 'H'], [0, 1, 'H'], [0, 3, 'X'], [1, 0, 'ctrl'], [1, 2, 'X'], [2, 1, 'ctrl'], [2, 2, 'X'], [3, 1, 'S']];
demos.push({
  id: 'pqs05-sample',
  anchor: 'sec-5-4-2',
  name: '5.3 Weak and strong simulation',
  description: 'PQS §5.4.2: strong simulation computes the probabilities of measurement outcomes, and any marginal '
    + 'probability; weak simulation draws outcomes with the right distribution, as running the circuit would. The '
    + 'circuit makes a Clifford state on four qubits. The Stabiliser View (Chapter 6’s tool) reads off the parities '
    + 'its outcomes obey: x₂ = x₀ ⊕ x₁ and x₃ = 1, so four outcomes, each with probability ¼. Press Sample outcomes '
    + 'to draw shots the way PQS Proposition 5.4.10 does, and compare the counts with the exact values. The Amplitude '
    + 'Viewer shows the amplitudes themselves, phases included; the phases make no difference to the outcomes.',
  features: ['stabiliser-view', 'stabiliser-sample', 'stabiliser-state', 'circuit-inputs', 'gate-h', 'gate-s', 'circuit-control', 'amp-list'],
  build() {
    const c = C('A Clifford state', 4, SAMPLE, ['0', '0', '0', '0']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })),
      leaf('Stabiliser View', { docId: c.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 5.1: Clifford states (PQS Exercise 5.2 (c)–(e))
const BELL = '\\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)';
const PSI = '\\frac{1}{\\sqrt{2}}(|01\\rangle + |10\\rangle)';
const GHZ = '\\frac{1}{\\sqrt{2}}(|000\\rangle + |111\\rangle)';
const CLIFFORD = ['H', 'S', 'ctrl', 'X'];
exercises.push({
  title: 'Clifford states',
  level: 1,
  summary: 'Build three Clifford states from |0⋯0⟩ with H, S and CNOT gates only (PQS Exercise 5.2 (c)–(e)).',
  statement: 'A **Clifford circuit** is made of CNOT, Hadamard and S gates (PQS Definition 5.1.2), and a **Clifford state** '
    + 'is one that a Clifford circuit makes from |0⋯0⟩ (Definition 5.1.3). Each circuit below starts from |0⋯0⟩. Build '
    + 'each state using only H, S and CNOT gates (an X with a control on another wire is a CNOT).\n\n'
    + '- (a) In **Bell**, make $\\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)$.\n'
    + '- (b) In **Other Bell**, make $\\frac{1}{\\sqrt{2}}(|01\\rangle + |10\\rangle)$.\n'
    + '- (c) In **GHZ**, make $\\frac{1}{\\sqrt{2}}(|000\\rangle + |111\\rangle)$.',
  done: 'All three circuits make their states, with H, S and CNOT gates only.',
  features: ['gate-h', 'gate-s', 'circuit-control', 'gate-x', 'circuit-place-gates', 'circuit-inputs', 'amp-list'],
  checks: [
    { kind: 'diagram', doc: 'Bell', equals: BELL, only: CLIFFORD, label: '(a) “Bell” makes the Bell state, from H, S and CNOTs' },
    { kind: 'diagram', doc: 'Other Bell', equals: PSI, only: CLIFFORD, label: '(b) “Other Bell” makes (|01⟩ + |10⟩)/√2, from H, S and CNOTs' },
    { kind: 'diagram', doc: 'GHZ', equals: GHZ, only: CLIFFORD, label: '(c) “GHZ” makes the GHZ state, from H, S and CNOTs' },
  ],
  ungraded: [],
  build() {
    const b = C('Bell', 2, [], ['0', '0']), o = C('Other Bell', 2, [], ['0', '0']), g = C('GHZ', 3, [], ZERO3);
    for (const c of [b, o, g]) c._undoStack = [];
    return withExercise(split('vertical', 0.55, leaf('Circuit Editor', { docId: b.id }), leaf('Amplitude Viewer', { docId: b.id })));
  },
});

// 5.2: parallel Hadamard edges cancel (PQS Lemma 5.1.5), with the number the Playground keeps
const twoEdges = d => {
  const i = inWire(d, 200, 440);
  const a = add(d, NT.Z_SPIDER, 200, 360, { i: 1, o: 2, label: '' });
  const h1 = add(d, NT.HADAMARD, 150, 270), h2 = add(d, NT.HADAMARD, 250, 270);
  const b = add(d, NT.Z_SPIDER, 200, 180, { i: 2, o: 1, label: '' });
  const o = inWire(d, 200, 100);
  wire(d, i, 0, a, 0); wire(d, a, 0, h1, 0); wire(d, a, 1, h2, 0); wire(d, h1, 0, b, 0); wire(d, h2, 0, b, 1); wire(d, b, 0, o, 0);
};
const apart = d => {
  const i = inWire(d, 200, 440);
  const a = add(d, NT.Z_SPIDER, 200, 360, { i: 1, o: 0, label: '' });
  const b = add(d, NT.Z_SPIDER, 200, 180, { i: 0, o: 1, label: '' });
  const o = inWire(d, 200, 100);
  wire(d, i, 0, a, 0); wire(d, b, 0, o, 0);
  add(d, NT.SCALAR, 300, 270, { label: '1/2' });
};
exercises.push({
  title: 'Two Hadamard edges cancel',
  level: 2,
  summary: 'Prove that two spiders joined by two Hadamard edges come apart (PQS Lemma 5.1.5), keeping track of the number.',
  statement: 'In a graph-like diagram every wire between spiders carries a Hadamard, a **Hadamard edge** (PQS '
    + 'Definition 5.1.4). Two Hadamard edges between the same two spiders cancel, so there is never a need for more than '
    + 'one (Lemma 5.1.5). PQS ignores the number this introduces; the Playground keeps it.\n\n'
    + '- (a) In the Proof Editor, the first step is two Z spiders joined by two Hadamard edges, and the last is the two '
    + 'spiders apart, times ½. Fill in the steps between, each one rewrite. You will need a colour change, H·H '
    + 'cancellation and complementarity (disconnect).\n',
  done: 'The proof is solved: every step checks, and each is one rule.',
  features: ['proof-goal', 'proof-check', 'rule-colour', 'rule-hh', 'rule-hopf', 'diagram-rewrite-buttons'],
  checks: [{ kind: 'goal', proof: 'Two Hadamard edges cancel', label: '(a) The two Hadamard edges are gone: the proof is solved' }],
  ungraded: [],
  build() {
    const p = goalProof('Two Hadamard edges cancel', { build: twoEdges }, { build: apart }, { minSteps: 4 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'colour' })));
  },
});

// 5.3: graph states, and GHZ from one (PQS Exercise 5.4, (5.3))
const TRI_STATE = formulaOf(3, graphCells(3, TRIANGLE), ZERO3);
exercises.push({
  title: 'Graph states',
  level: 1,
  summary: 'Build a graph state from its graph, and the GHZ state from a graph state and Hadamards (PQS §5.1.2, Exercise 5.4, (5.3)).',
  statement: 'The **graph state** of a graph G is $|+\\rangle$ on every vertex followed by a CZ for every edge (PQS §5.1.2). '
    + 'As a ZX-diagram, each vertex is a phase-free Z spider with an output, and each edge a Hadamard edge (5.2). In '
    + 'the Playground, a CZ is a Z gate with a control on the other wire. Both circuits start from |000⟩.\n\n'
    + '- (a) In **Triangle**, make the graph state of the triangle, the graph with all three edges q0–q1, q1–q2 and q0–q2, '
    + 'using only H and CZ gates. (Like PQS Exercise 5.4, this shows that a graph state is a Clifford state.)\n'
    + '- (b) The GHZ state is not a graph state, but it is one away from a graph state by a few Hadamards (PQS (5.3)). '
    + 'In **GHZ from a graph**, make $\\frac{1}{\\sqrt{2}}(|000\\rangle + |111\\rangle)$, again with only H and CZ gates.\n',
  done: 'Both circuits make their states, with H and CZ gates only.',
  features: ['gate-h', 'gate-z', 'circuit-control', 'circuit-place-gates', 'amp-list', 'amp-circles'],
  checks: [
    { kind: 'diagram', doc: 'Triangle', equals: TRI_STATE, only: ['H', 'ctrl', 'Z'], label: '(a) “Triangle” makes the triangle’s graph state, from H and CZs' },
    { kind: 'diagram', doc: 'GHZ from a graph', equals: GHZ, only: ['H', 'ctrl', 'Z'], label: '(b) “GHZ from a graph” makes the GHZ state, from H and CZs' },
  ],
  ungraded: [],
  build() {
    const t = C('Triangle', 3, [], ZERO3), g = C('GHZ from a graph', 3, [], ZERO3);
    t._undoStack = []; g._undoStack = [];
    return withExercise(split('vertical', 0.55, leaf('Circuit Editor', { docId: t.id }), leaf('Amplitude Viewer', { docId: t.id })));
  },
});

// 5.4: local complementation, on a graph and on a graph state (PQS Def. 5.2.1, (5.4))
exercises.push({
  title: 'Local complementation',
  level: 2,
  summary: 'Complement a graph about a vertex by hand, then do it to a graph state with single-qubit gates only (PQS Definition 5.2.1, (5.4)).',
  statement: 'The **local complementation** of a graph G about a vertex u, written G ⋆ u, keeps every vertex and edge of G '
    + 'except between the neighbours of u: two neighbours of u are joined in G ⋆ u exactly when they are not joined in G '
    + '(PQS Definition 5.2.1). On a graph state it costs only single-qubit gates: X(−π/2) on u and Z(π/2) on each '
    + 'neighbour of u turn |G⟩ into |G ⋆ u⟩ (5.4).\n\n'
    + '- (a) Answer the question below.\n'
    + '- (b) The circuit **Path** starts in |+++⟩ and applies CZs for the path q0–q1–q2. Add single-qubit gates only, '
    + 'after the CZs, so that it makes the graph state of the triangle. Use an X(θ) gate for X(−π/2): place the '
    + 'X(π/4) gate, select it, and change its Phase to -\\pi/2. Which vertex do you complement about?',
  done: 'The question is answered, and “Path” makes the triangle’s graph state with the two CZs it started with and single-qubit gates.',
  features: ['gate-x-phase', 'gate-z-phase', 'gate-s', 'circuit-place-gates', 'circuit-control', 'amp-list', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'lc', label: '(a) A local complementation by hand',
      question: 'G has vertices 0, 1, 2, 3 and edges 0–1, 0–2, 0–3 and 1–2. What are the edges of G ⋆ 0?',
      options: [
        '0–1, 0–2, 0–3, 1–3, 2–3',
        '0–1, 0–2, 0–3, 1–2, 1–3, 2–3',
        '0–1, 0–2, 0–3',
        '1–3, 2–3',
      ],
      answer: 0,
      explain: 'The neighbours of 0 are 1, 2 and 3. Among them, 1–2 was an edge, so it goes; 1–3 and 2–3 were not, so they '
        + 'come. The edges at 0 itself stay as they are.',
      why: [null,
        'Complementing removes the edges that were there, too: 1–2 was an edge, so it is not one in G ⋆ 0.',
        'That removes 1–2 but forgets to add the edges that were missing between the neighbours.',
        'The edges at 0 itself are not part of its neighbourhood’s edges: they stay.'] },
    { kind: 'diagram', doc: 'Path', equals: TRI_STATE, gates: { XP: 1 }, maxGates: 5,
      label: '(b) “Path” makes the triangle’s graph state, by single-qubit gates after its two CZs' },
  ],
  ungraded: [],
  build() {
    const c = C('Path', 3, PATH.flatMap(([a, b], k) => cz(k, a, b)), ['+', '+', '+']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.55, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })));
  },
});

// 5.5: what a Clifford state looks like: an affine subspace, and phases (PQS §5.3.1, Def. 5.3.4, (5.13)–(5.14))
const AFFINE = [[0, 0, 'H'], [0, 1, 'H'], [1, 0, 'ctrl'], [1, 2, 'X'], [2, 1, 'S'], [3, 1, 'ctrl'], [3, 2, 'X'], [4, 2, 'X']];
exercises.push({
  title: 'What a Clifford state looks like',
  level: 2,
  summary: 'Read off the affine subspace and the phases of a Clifford state, and see why its support is always a power of 2 (PQS §5.3.1).',
  statement: 'Simplifying a Clifford state as far as local complementation and pivoting go leaves it in **affine with '
    + 'phases** (AP) form (PQS Definition 5.3.1, Proposition 5.3.2). Such a state is an equal superposition of the bit '
    + 'strings x that solve a system of equations M x = b over 𝔽₂, an **affine subspace** (Definition 5.3.4), each with '
    + 'a phase given by a phase polynomial (5.14). The circuit **Mystery** makes one, from |000⟩.\n\n'
    + '- (a) Look at its amplitudes in the Amplitude Viewer, and answer the first question below.\n'
    + '- (b) Answer the second question below.',
  done: 'Both questions are answered.',
  features: ['amp-list', 'amp-circles', 'gate-s', 'gate-h', 'circuit-control', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'eqn', label: '(a) The affine subspace',
      question: 'Which equation, over 𝔽₂, picks out exactly the bit strings x₀x₁x₂ with a non-zero amplitude in Mystery’s state?',
      options: ['x₀ ⊕ x₁ ⊕ x₂ = 1', 'x₀ ⊕ x₁ ⊕ x₂ = 0', 'x₀ ⊕ x₂ = 1', 'x₂ = 1'],
      answer: 0,
      explain: 'The CNOTs put x₀ ⊕ x₁ on q2 and the X flips it, so x₂ = x₀ ⊕ x₁ ⊕ 1. The four strings 001, 010, 100 and 111 '
        + 'all have amplitude of size ½; the S gives the ones with x₁ = 1 a phase i.',
      why: [null,
        'That is the subspace before the last X gate. Check 000: it has amplitude 0.',
        'Check 010 in the Amplitude Viewer: it has a non-zero amplitude, but 0 ⊕ 0 = 0.',
        'Check 010 again: its last bit is 0.'] },
    { kind: 'choice', id: 'sizes', label: '(b) How many non-zero amplitudes',
      question: 'Tick every number that can be how many basis states have a non-zero amplitude in a three-qubit Clifford state.',
      options: ['1', '2', '3', '4', '5', '6', '7', '8'],
      answer: [0, 1, 3, 7],
      explain: 'The support is a non-empty affine subspace of 𝔽₂³, a shifted linear subspace, so it has 2ᵏ elements for some '
        + 'k between 0 and 3.',
      why: [null, null, 'An affine subspace is a linear subspace shifted, and a linear subspace of 𝔽₂³ has 2ᵏ elements.', null,
        'An affine subspace is a linear subspace shifted, and a linear subspace of 𝔽₂³ has 2ᵏ elements.',
        'An affine subspace is a linear subspace shifted, and a linear subspace of 𝔽₂³ has 2ᵏ elements.',
        'An affine subspace is a linear subspace shifted, and a linear subspace of 𝔽₂³ has 2ᵏ elements.', null] },
  ],
  ungraded: [],
  build() {
    const c = C('Mystery', 3, AFFINE, ZERO3);
    c._undoStack = [];
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })));
  },
});

// 5.6: shrink a Clifford circuit with the Optimiser (PQS §5.3.3, Thm 5.3.11, Cor. 5.3.13)
const LONG = [[0, 1, 'H'], [1, 2, 'S'], [2, 2, 'S'], [3, 0, 'H'], [4, 0, 'ctrl'], [4, 1, 'X'], [5, 2, 'S'], [6, 1, 'S'],
  [7, 0, 'ctrl'], [7, 2, 'X'], [8, 2, 'S'], [9, 0, 'H'], [10, 0, 'S'], [11, 2, 'S'], [12, 0, 'S'], [13, 1, 'ctrl'], [13, 0, 'X'],
  [14, 1, 'ctrl'], [14, 2, 'X'], [15, 1, 'ctrl'], [15, 0, 'X'], [16, 1, 'H'], [17, 2, 'S'], [18, 2, 'S'], [19, 2, 'ctrl'], [19, 0, 'X'],
  [20, 0, 'S'], [21, 0, 'S'], [22, 1, 'ctrl'], [22, 0, 'X'], [23, 2, 'ctrl'], [23, 0, 'X']];
const LONG_MAP = formulaOf(3, LONG, OPEN3);
const SHORT = (() => {
  const g = detached(3, LONG, OPEN3);
  const res = optimise(g, { level: 'clifford' });
  const cols = gatesToColumns(res.gates, 3);
  const A = circuitTensor(g), B = circuitTensor({ ...g, columns: cols });
  if (!A.d.every((z, k) => Math.abs(z[0] - B.d[k][0]) < 1e-9 && Math.abs(z[1] - B.d[k][1]) < 1e-9)) {
    throw new Error('pqs05: the Optimiser’s circuit for Exercise 5.6 is no longer exactly the same map: choose another Given');
  }
  return { gates: res.after.total, cells: cols.flatMap((col, t) => col.map((x, q) => x && [t, q, x.gate, x.param]).filter(Boolean)), before: res.before.total };
})();
exercises.push({
  title: 'Shrink a Clifford circuit',
  level: 3,
  summary: `Use the Optimiser to turn a ${SHORT.before}-gate Clifford circuit into one of at most ${SHORT.gates} gates, and see why every Clifford circuit can be shrunk (PQS §5.3.3).`,
  statement: `The circuit **Given** has ${SHORT.before} gates, all of them H, S or CNOT. Simplified as a ZX-diagram, any `
    + 'Clifford circuit comes down to GSLC form, and a circuit of eight layers can be read back off it (PQS Theorem 5.3.11). '
    + 'The Optimiser extracts its circuit in its own way (PQS §3.4), not in those eight layers, but it too makes a long '
    + 'Clifford circuit much shorter.\n\n'
    + `- (a) The Optimiser beside Given is linked to it. In the circuit **Yours**, build a circuit of at `
    + `most ${SHORT.gates} gates that is exactly the same map as Given. You can copy the Optimiser’s circuit: `
    + 'open it as a new circuit, select its gates and paste them into Yours.\n'
    + '- (b) Answer the question below.',
  done: `“Yours” is the same map as “Given”, with at most ${SHORT.gates} gates, and the question is answered.`,
  features: ['optimiser-view', 'optimiser-open', 'circuit-select-copy', 'link-shared-clipboard', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: LONG_MAP, maxGates: SHORT.gates,
      label: `(a) “Yours” is the same map as Given, in at most ${SHORT.gates} gates` },
    { kind: 'choice', id: 'finite', label: '(b) Why it always works',
      question: 'Theorem 5.3.11 writes every Clifford unitary as eight layers: Had – S – CZ – CNOT – Had – CZ – S – Had. What follows?',
      options: [
        'For each number of qubits there are only finitely many Clifford unitaries (Corollary 5.3.13)',
        'Every unitary on n qubits is a Clifford unitary',
        'The Optimiser can make every Clifford circuit shorter',
        'Clifford circuits cannot make entangled states',
      ],
      answer: 0,
      explain: 'Each layer has a bounded number of gates (at most 4n(n + 3/2) − 1 in all, Proposition 5.3.12), so there are only '
        + 'finitely many circuits of this shape, and every Clifford unitary is one of them.',
      why: [null,
        'A T gate is not Clifford: its phase π/4 is not a multiple of π/2.',
        'A circuit that is already short need not get shorter: the theorem bounds the length, it does not promise to cut it.',
        'The Bell and GHZ states of Exercise 5.1 are entangled, and Clifford.'] },
  ],
  ungraded: [],
  build() {
    const g = C('Given', 3, LONG, OPEN3), y = C('Yours', 3, [], OPEN3);
    g._undoStack = []; y._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: g.id }), leaf('Optimiser', { docId: g.id })),
      leaf('Circuit Editor', { docId: y.id })));
  },
});

// 5.7: weak and strong simulation: a state with given outcomes, and what samples can tell you (PQS §5.4.2)
const TARGET = ['0001', '0010', '1101', '1110'];
exercises.push({
  title: 'Sampling outcomes',
  level: 2,
  summary: 'Build a Clifford state whose measurement outcomes are four given bit strings, and see what weak simulation (samples) can and cannot tell you compared with strong simulation (PQS §5.4.2).',
  statement: 'When you measure every qubit of a Clifford state, the outcomes are the solutions of a system of parity '
    + 'equations A x = b over 𝔽₂, and every solution is equally likely (PQS §5.4.2, Proposition 5.4.10). The Stabiliser '
    + 'View beside the circuit lists those equations under **Measuring every qubit**, with the exact probability of each '
    + 'outcome, and **Sample outcomes** draws shots from the same distribution.\n\n'
    + '- (a) In the circuit **Yours**, which starts from |0000⟩, build a circuit from H, S, CNOT and X gates whose outcomes, '
    + 'written q0 first, are exactly 0001, 0010, 1101 and 1110, each with probability ¼.\n'
    + '- (b) and (c) Answer the questions below.',
  done: 'Yours gives exactly the four outcomes, and both questions are answered.',
  features: ['stabiliser-view', 'stabiliser-sample', 'stabiliser-state', 'gate-h', 'gate-x', 'circuit-control', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'outcomes', doc: 'Yours', support: TARGET, only: CLIFFORD,
      label: '(a) “Yours” gives exactly 0001, 0010, 1101 and 1110, from H, S, CNOT and X gates' },
    { kind: 'choice', id: 'shots', label: '(b) What samples can show',
      question: 'You press Sample outcomes for 1000 shots of some Clifford state and see only 0001, 0010, 1101 and 1110, '
        + 'about 250 times each. Which of these do the shots alone establish for certain?',
      options: [
        'That 0001 has a non-zero probability',
        'That 0001 has probability exactly ¼',
        'That 0000 has probability 0',
        'That the state has exactly four outcomes',
      ],
      answer: 0,
      explain: 'Seeing an outcome even once shows its probability is not zero. Everything else is only likely: a probability '
        + 'of ¼ and one of 0.26 give much the same counts, and an outcome with a tiny probability may never turn up in 1000 '
        + 'shots. That is why weak simulation, which only produces samples, is the weaker notion (PQS Definitions 5.4.5 and 5.4.6).',
      why: [null,
        'Would 0.26 give noticeably different counts from ¼ in 1000 shots?',
        'An outcome with probability 1/10000 would most likely not turn up in 1000 shots either.',
        'A fifth outcome with a very small probability could hide among the shots that never came.'] },
    { kind: 'choice', id: 'strong', label: '(c) Strong and weak',
      question: 'The Stabiliser View also lists each outcome’s exact probability and each qubit’s probability of giving 1. In PQS’s terms, what is that?',
      options: [
        'Strong simulation: it computes probabilities, marginals included, rather than drawing samples',
        'Weak simulation: it draws bit strings with the right distribution',
        'Neither: exact probabilities need the full 2ⁿ amplitudes',
      ],
      answer: 0,
      explain: 'Computing a marginal, such as the probability that one qubit gives 1, is what strong simulation asks for '
        + '(Definition 5.4.6). For a Clifford state it is cheap: the outcomes are a uniform affine subspace, so every '
        + 'probability follows from the equations A x = b, without writing out the 2ⁿ amplitudes.',
      why: [null,
        'Drawing samples is what Sample outcomes does. The list gives the probabilities themselves.',
        'For a Clifford state the equations A x = b determine every probability, without the amplitudes.'] },
  ],
  ungraded: [],
  build() {
    const c = C('Yours', 4, [], ['0', '0', '0', '0']);
    c._undoStack = [];
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })));
  },
});

// 5.8: removing internal spiders by hand: local complementation (Lemma 5.2.9) and pivoting (Lemma 5.2.11)
// a (input) and d (output) are boundary spiders; m (π/2), u (π) and v (0) are internal. Edges: a–m, m–d, a–d, a–u, u–v, v–d.
const internal = d => {
  const i = inWire(d, 200, 560), o = inWire(d, 200, 60);
  const a = add(d, NT.Z_SPIDER, 200, 470, { i: 1, o: 3, label: '' });
  const m = add(d, NT.Z_SPIDER, 80, 310, { i: 1, o: 1, label: 'π/2' });
  const u = add(d, NT.Z_SPIDER, 320, 380, { i: 1, o: 1, label: 'π' });
  const v = add(d, NT.Z_SPIDER, 320, 230, { i: 1, o: 1, label: '' });
  const dd = add(d, NT.Z_SPIDER, 200, 150, { i: 3, o: 1, label: '' });
  const h = (x, y) => add(d, NT.HADAMARD, x, y);
  const hm = h(130, 400), hmd = h(130, 220), had = h(200, 310), hau = h(270, 430), huv = h(320, 305), hvd = h(270, 185);
  wire(d, i, 0, a, 0); wire(d, dd, 0, o, 0);
  wire(d, a, 0, hm, 0); wire(d, hm, 0, m, 0);
  wire(d, m, 0, hmd, 0); wire(d, hmd, 0, dd, 0);
  wire(d, a, 1, had, 0); wire(d, had, 0, dd, 1);
  wire(d, a, 2, hau, 0); wire(d, hau, 0, u, 0);
  wire(d, u, 0, huv, 0); wire(d, huv, 0, v, 0);
  wire(d, v, 0, hvd, 0); wire(d, hvd, 0, dd, 2);
};
/** The goal: the given diagram with m removed by local complementation and u, v by pivoting (as the rewrites do it), tidied. */
const INTERNAL_GOAL = (() => {
  const d = new DiagramDocument('goal'); internal(d);
  const z = label => [...d.nodes.values()].find(n => n.type === NT.Z_SPIDER && n.label === label && n.inputs + n.outputs === 2);
  const lc = rulesFor(d, [z('π/2').id]).find(r => r.id === 'lc-remove');
  if (!lc || !applyRewrite(d, lc).ok) throw new Error('pqs05: Exercise 5.8’s local complementation no longer applies');
  const u = z('π'), v = [...d.nodes.values()].find(n => n.type === NT.Z_SPIDER && n !== u && n.x === 320);
  const pv = rulesFor(d, [u.id, v.id]).find(r => r.id === 'pivot-remove');
  if (!pv || !applyRewrite(d, pv).ok) throw new Error('pqs05: Exercise 5.8’s pivot no longer applies');
  // tidy: the two spiders and their Hadamard edge in a column, the numbers beside them
  const spiders = [...d.nodes.values()].filter(n => n.type === NT.Z_SPIDER).sort((p, q) => q.y - p.y);
  const hs = [...d.nodes.values()].filter(n => n.type === NT.HADAMARD);
  if (spiders.length !== 2 || hs.length !== 1) throw new Error('pqs05: Exercise 5.8’s goal is not two spiders and one Hadamard edge');
  spiders[0].x = 200; spiders[0].y = 420; spiders[1].x = 200; spiders[1].y = 200; hs[0].x = 200; hs[0].y = 310;
  [...d.nodes.values()].filter(n => n.type === NT.SCALAR).forEach((n, k) => { n.x = 320; n.y = 260 + 60 * k; });
  return d;
})();
exercises.push({
  title: 'Removing internal spiders',
  level: 2,
  summary: 'Remove the internal spiders of a graph-like diagram by hand: one by local complementation and two by pivoting (PQS Lemmas 5.2.9 and 5.2.11).',
  statement: 'A graph-like diagram is Z spiders joined by Hadamard edges. An **internal** spider is one with no input or '
    + 'output of its own. An internal spider with phase ±π/2 can be removed by **local complementation** (PQS Lemma 5.2.9), '
    + 'and two joined internal spiders with phases 0 or π can be removed together by **pivoting** (Lemma 5.2.11). In '
    + 'the Playground, both are under **Graph-like ▾** in the Diagram Editor’s row of rewrites, which appears when you '
    + 'select spiders they apply to.\n\n'
    + '- (a) In the Proof Editor, the first step has two boundary spiders, joined to the input and the output, and three '
    + 'internal ones: π/2 on the left, and π and 0 on the right. The last step has the internal spiders gone. Fill in the '
    + 'steps between: remove the π/2 spider by local complementation, and the π and 0 spiders by pivoting.\n',
  done: 'The proof is solved: every step checks, and each is one rule.',
  features: ['proof-goal', 'proof-check', 'diagram-graph-menu', 'rule-lc-remove', 'rule-pivot-remove', 'diagram-rewrite-buttons'],
  checks: [{ kind: 'goal', proof: 'Removing internal spiders', label: '(a) The internal spiders are gone: the proof is solved' }],
  ungraded: [],
  build() {
    const p = goalProof('Removing internal spiders', { build: internal }, { build: copyInto(INTERNAL_GOAL) }, { minSteps: 2 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'graph-like' })));
  },
});

export default {
  number: 5,
  prefix: 'pqs',
  part: 2,
  order: 15,
  title: 'Clifford circuits and diagrams',
  page: 'pqs05.html',
  demos,
  exercises,
};

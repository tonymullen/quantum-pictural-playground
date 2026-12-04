/**
 * Chapter 7 — Quantum measurement (PQP ch. 7): its demos and exercise starters.
 *
 * Text: textbook/ch07.html. PQP numbers are checked against the authors' PDF
 * (printed pages 381–447). PQP writes a measurement as a family of branches
 * {Φᵢ}ᵢ (Chapter 6's non-deterministic processes); the Playground can show a
 * branch as a doubled diagram, or the whole family as one process whose thin
 * (classical) output wire carries i: the white dot with a thick leg in and a
 * thin leg out (PQP §8.3.1, (8.56)). In circuits, Measure does the same. The
 * Bell basis is PQP's B₀ = Φ⁺, B₁ = Ψ⁺, B₂ = Φ⁻, B₃ = Ψ⁻ (5.50).
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, NT, DocumentStore, derivedDiagram,
} from '../demo-kit.mjs';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';

/* ---------------- Little diagrams ---------------- */

/** A thick (doubled) node. */
const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A white dot; legs 'q' (thick, quantum) or 'c' (thin, classical). */
const dot = (d, x, y, ins, outs) => {
  const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
const num = (d, label, x, y) => add(d, NT.SCALAR, x, y, { label });
const qWire = (d, x, y) => T(d, NT.IDENTITY, x, y);
/** A demo proof checked for every basis value of `vars` (demo-kit's proof() has no forAll). */
const proofForAll = (name, vars, steps) => {
  const p = proof(name, steps, {}, { mayFail: true });
  p.forAll = [...vars];
  const r = p.checkAll();
  if (r.status !== 'ok') throw new Error(`Demo proof "${name}" does not check for all ${vars.join(', ')}`);
  return p;
};

/** Demolition ONB measurement, branch i: the doubled effect i (PQP Def. 7.1). */
const demolitionBranch = (lab = 'i') => d => T(d, NT.EFFECT, 200, 220, { label: lab });
/** Non-demolition ONB measurement, branch i: doubled effect i, then doubled state i (PQP (7.5)). */
const nonDemolitionBranch = (lab = 'i') => d => { T(d, NT.EFFECT, 200, 290, { label: lab }); T(d, NT.STATE, 200, 170, { label: lab }); };
/** The whole measurement as one process: a white dot, thick in; thin out (demolition) or thick and thin out. */
const measureDot = d => { const w = qWire(d, 200, 310), m = dot(d, 200, 210, ['q'], ['c']); wire(d, w, 0, m, 0); };
const nonDemolitionDot = d => { const w = qWire(d, 200, 310), m = dot(d, 200, 210, ['q'], ['q', 'c']); wire(d, w, 0, m, 0); };
/** Decoherence: a white dot with one thick leg in and one out (measure, then encode; PQP Def. 8.61). */
const decoherence = d => { const w = qWire(d, 200, 310), m = dot(d, 200, 210, ['q'], ['q']); wire(d, w, 0, m, 0); };
/** Σᵢ î ∘ î: the branches of a non-demolition measurement, added up (PQP (7.18)). */
const decoherenceSum = d => { nonDemolitionBranch('i')(d); d.sumIndices = ['i']; };
/** The thick cup (the doubled, unnormalised Bell state) with the doubled effect i on its left leg. */
const cupWithEffect = d => { const c = T(d, NT.CUP, 200, 300), e = T(d, NT.EFFECT, 170, 190, { label: 'i' }); wire(d, c, 0, e, 0); };
/** Two cups joined by a cap in the middle: entanglement swapping's equation (PQP Remark 7.15). */
const threeBends = d => {
  const c1 = add(d, NT.CUP, 150, 300), c2 = add(d, NT.CUP, 270, 300), k = add(d, NT.CAP, 210, 190);
  wire(d, c1, 1, k, 0); wire(d, c2, 0, k, 1);
};

/* ---------------- Circuits ---------------- */

const BELL = [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']];
/** Teleportation with the gate H encoded in the resource (on q2): PQP §7.2.2. `fixed`: the corrections for H. */
const gateTeleport = (name, fixed) => {
  const c = circuit(name, 3, [
    [0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'],          // a Bell pair on q1, q2 …
    [2, 2, 'H'],                                       // … with H applied to Bob's half: H as a state
    [3, 0, 'ctrl'], [3, 1, 'X'], [4, 0, 'H'],          // Aleks's Bell-basis measurement …
    [5, 0, 'measure'], [5, 1, 'measure'],
    ...(fixed ? [[6, 1, 'ctrl'], [6, 2, 'Z'], [7, 0, 'ctrl'], [7, 2, 'X']]      // H X = Z H, H Z = X H
      : [[6, 1, 'ctrl'], [6, 2, 'X'], [7, 0, 'ctrl'], [7, 2, 'Z']]),           // teleportation's own corrections
  ], ['open', '0', '0']);
  c.setOutput(0, 'discard'); c.setOutput(1, 'discard');
  c._undoStack = [];
  return c;
};
/** Two Bell pairs (q0, q1) and (q2, q3), a Bell measurement on q1, q2 and Bob's corrections on q3: PQP §7.2.4. */
const swapCells = [
  [0, 0, 'H'], [0, 2, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 2, 'ctrl'], [2, 3, 'X'],
  [3, 1, 'ctrl'], [3, 2, 'X'], [4, 1, 'H'], [5, 1, 'measure'], [5, 2, 'measure'],
  [6, 2, 'ctrl'], [6, 3, 'X'], [7, 1, 'ctrl'], [7, 3, 'Z'],
];
/** The tomography exercise's unknown state, as a collapsed group: a biased coin (q1) decides whether q0 is |+⟩ or S|+⟩. */
const mysteryPrep = [[0, 1, 'XP', '\\pi/3'], [1, 0, 'H'], [2, 1, 'ctrl'], [2, 0, 'S']];
const mystery = (name, extra = []) => {
  const c = circuit(name, 2, [...mysteryPrep, ...extra], ['0', '0']);
  c.setOutput(1, 'discard');
  const g = c.groupSteps(0, 2, 'ρ ?');
  g.id = 'mystery';                       // a fixed id, so the generated workbook does not change from build to build
  c._undoStack = [];
  return c;
};

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp07-tour',
  anchor: 'playground',
  name: '7.0 Measuring in the Playground',
  description: 'The workbook for Chapter 7’s walkthrough: |+⟩ measured in the Z basis, with the outcome probabilities '
    + 'in the Numbers Editor; a Bell pair with one half measured, split by outcome in the Amplitude Viewer '
    + '(backaction, PQP Def. 7.12); and a measurement drawn as a white dot, thick wire in, thin wire out.',
  features: ['circuit-measure', 'circuit-inputs', 'numbers-outcomes', 'amp-split-outcome', 'amp-circles',
    'node-white-dot', 'diagram-leg-thin-thick', 'diagram-thick', 'circuit-show-diagram'],
  build() {
    const plus = circuit('Measuring |+⟩', 1, [[0, 0, 'measure']], ['+']);
    const bell = circuit('A Bell pair, half measured', 2, [...BELL, [2, 0, 'measure']], ['0', '0']);
    const m = diagram('Measurement as a white dot', measureDot);
    diagram('Non-demolition measurement as a white dot', nonDemolitionDot);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: plus.id }), leaf('Numbers Editor', { docId: plus.id })),
      split('vertical', 0.5,
        split('horizontal', 0.5, leaf('Circuit Editor', { docId: bell.id }), leaf('Amplitude Viewer', { docId: bell.id, split: true })),
        leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } })));
  },
});

demos.push({
  id: 'pqp07-onb',
  anchor: 'sec-7-1',
  name: '7.1 ONB measurements',
  description: 'PQP §7.1: a branch of a demolition ONB measurement (Def. 7.1) and of a non-demolition one (Def. 7.6); '
    + 'discarding the outcome state gives the demolition one back, (7.6); the Born rule as a doubled diagram; measuring '
    + 'in the X basis is Ĥ then the Z measurement (Prop. 7.4); and interference: H then H against H, a which-path '
    + 'record, then H ((7.10)–(7.12)).',
  features: ['diagram-thick', 'node-state', 'node-effect', 'node-discard', 'proof-for-all', 'proof-check', 'proof-rule-note',
    'circuit-measure', 'circuit-outputs', 'gate-h', 'circuit-control', 'numbers-outcomes'],
  build() {
    diagram('Demolition ONB measurement: branch i', demolitionBranch('i'));
    diagram('Non-demolition ONB measurement: branch i', nonDemolitionBranch('i'));
    const p76 = proofForAll('(7.6) Discarding the outcome state', ['i'], [
      { build: d => { nonDemolitionBranch('i')(d); add(d, NT.DISCARD, 200, 90); const ns = [...d.nodes.values()]; wire(d, ns[1], 0, ns[2], 0); } },
      { build: demolitionBranch('i'), relation: '=', note: 'a doubled normalised state, discarded, is 1 (causality)' },
    ]);
    proof('The Born rule: P(0 | +) = ½', [
      { build: d => { const s = T(d, NT.STATE, 200, 290, { label: '+' }), e = T(d, NT.EFFECT, 200, 170, { label: '0' }); wire(d, s, 0, e, 0); } },
      { build: d => num(d, '1/2', 200, 230), relation: '=', note: '|⟨0|+⟩|² = ½' },
    ]);
    proof('Prop. 7.4: the X basis is Ĥ then the Z basis', [
      { build: d => { const w = qWire(d, 200, 320), h = T(d, NT.HADAMARD, 200, 240), e = T(d, NT.EFFECT, 200, 150, { label: '0' }); wire(d, w, 0, h, 0); wire(d, h, 0, e, 0); } },
      { build: d => { const w = qWire(d, 200, 300), e = T(d, NT.EFFECT, 200, 190, { label: '+' }); wire(d, w, 0, e, 0); }, relation: '=', note: '⟨0|H = ⟨+|, doubled' },
    ]);
    const hh = circuit('H, then H', 1, [[0, 0, 'H'], [1, 0, 'H'], [2, 0, 'measure']], ['0']);
    const wp = circuit('H, which path, H', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 0, 'H'], [3, 0, 'measure']], ['0', '0']);
    wp.setOutput(1, 'discard'); wp._undoStack = [];
    return split('horizontal', 0.5,
      leaf('Proof Editor', { proofId: p76.id, selected: 1 }),
      split('vertical', 0.5,
        split('horizontal', 0.5, leaf('Circuit Editor', { docId: hh.id }), leaf('Numbers Editor', { docId: hh.id })),
        split('horizontal', 0.5, leaf('Circuit Editor', { docId: wp.id }), leaf('Numbers Editor', { docId: wp.id }))));
  },
});

demos.push({
  id: 'pqp07-dynamics',
  anchor: 'sec-7-2',
  name: '7.2 Backaction, collapse and protocols',
  description: 'PQP §7.2: backaction — the doubled effect i on one half of the (unnormalised) doubled Bell state leaves the '
    + 'doubled state i on the other (Def. 7.12); decoherence is the outcomes of a non-demolition measurement added up, '
    + '(7.18); gate teleportation of H, with its corrections, is Ĥ (§7.2.2); entanglement swapping leaves the end qubits '
    + 'in a Bell state (§7.2.4); and its equation, two cups and a cap (Remark 7.15).',
  features: ['diagram-thick', 'node-cup', 'node-cap', 'node-white-dot', 'diagram-sum-over', 'proof-for-all', 'proof-check',
    'circuit-measure', 'circuit-classical-control', 'circuit-outputs', 'amp-split-outcome', 'circuit-show-diagram', 'proof-insert'],
  build() {
    const ba = proofForAll('Backaction: branch i', ['i'], [
      { build: cupWithEffect },
      { build: d => T(d, NT.STATE, 230, 240, { label: 'i' }), relation: '=', note: 'the effect bends round the cup' },
    ]);
    proof('(7.18) Decoherence is the branches added up', [
      { build: decoherence },
      { build: decoherenceSum, relation: '=', note: 'measure then encode, as a sum over i' },
    ]);
    const gt = gateTeleport('Gate teleportation of H', true);
    const gtd = derivedDiagram(gt);
    proof('Gate teleportation applies H', [
      { from: gtd },
      { build: d => { const w = qWire(d, 200, 320), h = T(d, NT.HADAMARD, 200, 220); wire(d, w, 0, h, 0); }, relation: '=',
        note: 'measure, correct, discard the bits = Ĥ' },
    ]);
    const es = circuit('Entanglement swapping', 4, swapCells, ['0', '0', '0', '0']);
    es.setOutput(1, 'discard'); es.setOutput(2, 'discard'); es._undoStack = [];
    proof('Entanglement swapping makes a Bell pair', [
      { from: derivedDiagram(es) },
      { build: d => { T(d, NT.CUP, 200, 260); num(d, '1/2', 300, 260); }, relation: '=', note: 'q0 and q3 end in B₀ (½ × the doubled cup)' },
    ]);
    proof('Remark 7.15: three bends', [
      { build: threeBends },
      { build: d => add(d, NT.CUP, 210, 250), relation: '=', note: 'yanking' },
    ]);
    const unc = circuit('Entanglement swapping, uncorrected', 4, swapCells.slice(0, 11), ['0', '0', '0', '0']);
    return split('horizontal', 0.5,
      leaf('Proof Editor', { proofId: ba.id, selected: 1 }),
      split('vertical', 0.5,
        leaf('Circuit Editor', { docId: gt.id }),
        split('horizontal', 0.5, leaf('Circuit Editor', { docId: unc.id }), leaf('Amplitude Viewer', { docId: unc.id, split: true }))));
  },
});

demos.push({
  id: 'pqp07-general',
  anchor: 'sec-7-3',
  name: '7.3 von Neumann measurements and POVMs',
  description: 'PQP §7.3: measuring one of two qubits is a von Neumann measurement with rank-2 projectors |i⟩⟨i| ⊗ 1 '
    + '(§7.3.1); and an unsharp measurement — a controlled X(π/2) onto a helper qubit, which is then measured — gives the '
    + 'POVM E₀ = |0⟩⟨0| + ½|1⟩⟨1|, E₁ = ½|1⟩⟨1|, already in Naimark form (Thm 7.31).',
  features: ['circuit-measure', 'circuit-control', 'gate-x-phase', 'numbers-outcomes', 'numbers-properties', 'amp-split-outcome',
    'node-state', 'node-effect', 'node-scalar', 'numbers-matrix'],
  build() {
    const one = circuit('Measuring one of two qubits', 2, [[0, 0, 'measure']], ['+', '+']);
    const unsharp = circuit('An unsharp measurement', 2, [[0, 0, 'ctrl'], [0, 1, 'XP', '\\pi/2'], [1, 1, 'measure']], ['open', '0']);
    diagram('P₀ = |0⟩⟨0| ⊗ 1', d => {
      add(d, NT.EFFECT, 150, 290, { label: '0' }); add(d, NT.STATE, 150, 170, { label: '0' }); add(d, NT.IDENTITY, 250, 230);
    });
    const e1 = diagram('E₁ = ½|1⟩⟨1|', d => { add(d, NT.EFFECT, 200, 290, { label: '1' }); add(d, NT.STATE, 200, 170, { label: '1' }); num(d, '1/2', 300, 230); });
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: one.id }), leaf('Amplitude Viewer', { docId: one.id, split: true })),
      split('vertical', 0.5, leaf('Circuit Editor', { docId: unsharp.id }),
        split('horizontal', 0.5, leaf('Diagram Editor', { docId: e1.id, orientation: 'pqp', view: { fitted: true } }), leaf('Numbers Editor', { docId: e1.id }))));
  },
});

demos.push({
  id: 'pqp07-tomography',
  anchor: 'sec-7-4',
  name: '7.4 Tomography',
  description: 'PQP §7.4: the state TH|0⟩, measured in the Z, X and Y bases (Example 7.35). The three pairs of '
    + 'probabilities give its Bloch vector, (1/√2, 1/√2, 0); compare the Bloch ball.',
  features: ['circuit-measure', 'gate-h', 'gate-t', 'gate-s', 'numbers-outcomes', 'numbers-bloch', 'numbers-state-vector-density'],
  build() {
    const st = circuit('The state TH|0⟩', 1, [[0, 0, 'H'], [1, 0, 'T']], ['0']);
    const z = circuit('Z measurement', 1, [[0, 0, 'H'], [1, 0, 'T'], [2, 0, 'measure']], ['0']);
    circuit('X measurement', 1, [[0, 0, 'H'], [1, 0, 'T'], [2, 0, 'H'], [3, 0, 'measure']], ['0']);
    circuit('Y measurement', 1, [[0, 0, 'H'], [1, 0, 'T'], [2, 0, 'Sdg'], [3, 0, 'H'], [4, 0, 'measure']], ['0']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: z.id }), leaf('Numbers Editor', { docId: z.id })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: st.id }), leaf('Numbers Editor', { docId: st.id, stateView: 'density' })));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];
const HALF_HALF = '\\frac{1}{2}|0\\rangle\\langle 0| + \\frac{1}{2}|1\\rangle\\langle 1|';
const circuitLayout = (c, extra) => split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }),
  extra || leaf('Numbers Editor', { docId: c.id }));

exercises.push({
  title: 'Measuring |+⟩',
  level: 1,
  summary: 'The Born rule: |+⟩ measured in the Z basis and in the X basis, in a circuit and as a doubled diagram.',
  statement: 'PQP §7.1.4: the probability of outcome i when an ONB measurement is made on ρ is the Born rule, '
    + 'ρ followed by the doubled effect î. Proposition 7.4: measuring in another ONB is a unitary followed by the '
    + 'measurement you have.\n\n'
    + '- (a) In the circuit **Z measurement of |+⟩**, start the qubit in |+⟩ (the picker on the left) and measure it '
    + '(Measure in the gate palette). Read the two outcome probabilities in the Numbers Editor.\n'
    + '- (b) The same number as a doubled diagram: in **P(0 | +)**, put a state labelled + below an effect labelled 0, '
    + 'wire them, and tick **Thick** on both (the doubled state and effect). What number is it? What would it be '
    + 'with the two left thin?\n'
    + '- (c) The circuit **X measurement of |+⟩** starts in |+⟩. Make it measure in the X basis instead: rotate the '
    + 'X basis onto the Z basis with one gate, then measure. Read the probabilities.\n'
    + '- (d) Answer the question below.',
  done: 'Both circuits measure as asked, and “P(0 | +)” is the doubled Born rule.',
  checks: [
    { kind: 'diagram', doc: 'Z measurement of |+⟩', equals: HALF_HALF, label: '(a) “Z measurement of |+⟩” gives 0 and 1 with probability ½ each' },
    { kind: 'diagram', doc: 'P(0 | +)', equals: '\\frac{1}{2}', nodes: { state: ['+'], effect: ['0'] }, label: '(b) “P(0 | +)” is the doubled + under the doubled 0, and is ½' },
    { kind: 'circuit', doc: 'X measurement of |+⟩', minColumns: 2, label: '(c) “X measurement of |+⟩” has a gate before the measurement' },
    { kind: 'diagram', doc: 'X measurement of |+⟩', equals: '|0\\rangle\\langle 0|', label: '(c) “X measurement of |+⟩” gives outcome 0 for certain' },
    { kind: 'choice', id: 'q1', label: '(d) Eigenstates',
      question: 'PQP Definition 7.7 calls the doubled basis states the eigenstates of an ONB measurement. In (a) and (c), for which measurement is |+⟩ an eigenstate, and what does that mean?',
      options: [
        'The Z measurement: it gives ½ and ½, the most even result.',
        'Both: every state is an eigenstate of some measurement, so of every one.',
        'The X measurement: it gives its outcome with certainty, and its non-demolition version would leave |+⟩ unchanged.',
        'Neither: only |0⟩ and |1⟩ are eigenstates.',
      ],
      answer: 2,
      explain: 'An eigenstate is sent to itself with certainty by the non-demolition measurement (Def. 7.7). For the Z measurement |+⟩ is a superposition state.',
      why: ['Even probabilities are the sign of a superposition state, not an eigenstate.', 'Every state is an eigenstate of some ONB measurement, but not of all of them: compare (a) and (c).', null, 'That is so for the Z measurement only; each ONB has its own eigenstates.'] },
  ],
  ungraded: ['(b) the thin version'],
  features: ['circuit-inputs', 'circuit-measure', 'circuit-place-gates', 'gate-h', 'numbers-outcomes', 'node-state', 'node-effect',
    'diagram-draw-wire', 'diagram-thick', 'diagram-label', 'exercise-choice'],
  build() {
    const z = circuit('Z measurement of |+⟩', 1, [], []);
    circuit('X measurement of |+⟩', 1, [], ['+']);
    const b = diagram('P(0 | +)', () => {});
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: z.id }), leaf('Numbers Editor', { docId: z.id })),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: b.id, orientation: 'pqp' }), leaf('Numbers Editor', { docId: b.id }))));
  },
});

exercises.push({
  title: 'Demolition and non-demolition',
  level: 1,
  summary: 'A branch of each kind of ONB measurement, the whole measurement as a white dot, and (7.6) as a proof.',
  statement: 'PQP Definition 7.1: a **demolition** ONB measurement has branches $\\hat i$, the doubled basis effects; '
    + 'nothing is left afterwards. Definition 7.6: a **non-demolition** one has branches $\\hat i$ followed by the doubled '
    + 'basis state i, the outcome state. The Playground can also draw the whole family as one process, a white dot whose '
    + 'thin (classical) output carries the outcome i (PQP introduces this in §8.3.1).\n\n'
    + '- (a) In **Branch 0**, build branch 0 of the non-demolition measurement: a thick effect 0, and above it, not '
    + 'connected, a thick state 0. Check its formula, ρ ↦ |0⟩⟨0| ρ |0⟩⟨0|, in the Dirac editor.\n'
    + '- (b) In **Non-demolition measurement**, draw the whole measurement as a white dot with one leg in and two out: '
    + 'the input and the left output **Thick**, the right output **Thin** (select a leg to set it). Generate its formula.\n'
    + '- (c) Equation (7.6): discarding the outcome state turns each non-demolition branch into the demolition one. Prove '
    + 'it, for every i, in the proof **(7.6) Forgetting the outcome state**.\n'
    + '- (d) Answer the question below.',
  done: 'Branch 0 and the white dot are right, and the proof of (c) is solved.',
  checks: [
    { kind: 'diagram', doc: 'Branch 0', equals: '\\rho \\mapsto |0\\rangle\\langle 0| \\rho |0\\rangle\\langle 0|', nodes: { state: ['0'], effect: ['0'] },
      label: '(a) “Branch 0” is the doubled effect 0 followed by the doubled state 0' },
    { kind: 'diagram', doc: 'Non-demolition measurement', equals: '\\rho \\mapsto |00\\rangle\\langle 0| \\rho |0\\rangle\\langle 00| + |11\\rangle\\langle 1| \\rho |1\\rangle\\langle 11|',
      nodes: { dot: [''] }, label: '(b) “Non-demolition measurement” is one white dot: thick in, thick and thin out' },
    { kind: 'goal', proof: '(7.6) Forgetting the outcome state', label: '(c) (7.6): the proof is solved' },
    { kind: 'choice', id: 'q1', label: '(d) What the two kinds do to a state',
      question: 'A qubit in the state |+⟩ goes through the non-demolition Z measurement and outcome 1 happens. What is left, and what would the demolition measurement have left?',
      options: [
        'The qubit, now in |1⟩ (the state collapses to the outcome state, (7.7)); the demolition measurement leaves no system at all, only the outcome.',
        'The qubit, still in |+⟩: a non-demolition measurement does not disturb the state.',
        'The qubit, in |1⟩, in both cases.',
        'Nothing in either case; “non-demolition” only means the outcome is recorded.',
      ],
      answer: 0,
      explain: 'Non-demolition keeps the system but not its state: each branch sends every state to its outcome state (7.7), unless the state was already an eigenstate (Def. 7.7).',
      why: [null, '“Non-demolition” keeps the system, not its state. Only an eigenstate is left unchanged (Def. 7.7).', 'After a demolition measurement there is no output wire: compare (a) with the demolition branch, a doubled effect alone.', 'The non-demolition measurement has a thick output: a quantum system is left.'] },
  ],
  ungraded: [],
  features: ['node-state', 'node-effect', 'diagram-thick', 'diagram-label', 'dirac-verify', 'dirac-generate', 'dirac-familiar-pqp',
    'node-white-dot', 'diagram-legs', 'diagram-leg-thin-thick', 'node-discard', 'proof-goal', 'proof-for-all', 'proof-add-step',
    'proof-edit-step', 'proof-rule-note', 'exercise-choice'],
  build() {
    const b = diagram('Branch 0', () => {});
    diagram('Non-demolition measurement', () => {});
    const p = richProof('(7.6) Forgetting the outcome state', {
      forAll: ['i'],
      given: d => { T(d, NT.EFFECT, 200, 300, { label: 'i' }); const s = T(d, NT.STATE, 200, 200, { label: 'i' }), ds = add(d, NT.DISCARD, 200, 110); wire(d, s, 0, ds, 0); },
      goal: demolitionBranch('i'),
    });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: b.id, orientation: 'pqp' }), leaf('Dirac Formula Editor', { docId: b.id, autoGenerate: false })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Interference and which path',
  level: 1,
  summary: 'H then H always gives 0; record which path and the interference is gone. Decoherence is not the wire.',
  statement: 'PQP §7.1.4: a superposition (7.10) and a mixture (7.12) of the same two states give the same probabilities '
    + 'one at a time, but not together: the phases interfere in the superposition, and recording which slit the photon took '
    + 'turns it into the mixture, and the fringes vanish. Here H plays the double slit.\n\n'
    + '- (a) In the circuit **H, then H**, apply H twice to |0⟩ and measure. Read the probabilities.\n'
    + '- (b) In **Which path?**, apply H to q0, then record its path on q1 with a CNOT (q0 the control, q1 the target; q1 '
    + 'starts in |0⟩), then H on q0 again, and measure q0. Set q1’s output to ⏚ (nobody looks at the record). Read the '
    + 'probabilities now.\n'
    + '- (c) Forgetting the record is decoherence: measure, then encode (PQP Def. 8.61). In **Decohered |+⟩**, put a thick '
    + 'state + into a white dot with one thick leg in and one thick leg out. What density matrix is it?\n'
    + '- (d) PQP (7.18): decoherence is the branches of a non-demolition measurement, added up. Prove it in the proof '
    + '**(7.18) Decoherence as a sum**. *Adapted from PQP Exercise 7.13.*\n'
    + '- (e) Answer the question below.',
  done: 'Both circuits give the right probabilities, “Decohered |+⟩” is right, and the proof of (d) is solved.',
  checks: [
    { kind: 'circuit', doc: 'H, then H', minColumns: 3, label: '(a) “H, then H” has two gates and a measurement' },
    { kind: 'diagram', doc: 'H, then H', equals: '|0\\rangle\\langle 0|', label: '(a) “H, then H” gives 0 for certain' },
    { kind: 'circuit', doc: 'Which path?', minColumns: 4, label: '(b) “Which path?” has H, the CNOT, H and the measurement' },
    { kind: 'diagram', doc: 'Which path?', equals: HALF_HALF, label: '(b) “Which path?” measures q0, discards q1, and gives ½ and ½' },
    { kind: 'diagram', doc: 'Decohered |+⟩', equals: '\\frac{1}{2} I', nodes: { state: ['+'], dot: [''] }, label: '(c) “Decohered |+⟩” is |+⟩ through a white dot, and is ½ · 1' },
    { kind: 'goal', proof: '(7.18) Decoherence as a sum', label: '(d) (7.18): the proof is solved' },
    { kind: 'choice', id: 'q1', label: '(e) Why the interference goes',
      question: 'After the first H, q0 is in |+⟩ in both circuits. Why does the second H give 0 for certain in (a), but ½ and ½ in (b)?',
      options: [
        'The CNOT changes q0’s state from |+⟩ to |−⟩.',
        'In (a) the two paths |0⟩ and |1⟩ are added with their phases, and H turns that sum back into |0⟩. In (b) the record makes q0 a mixture of |0⟩ and |1⟩, as in (c); a mixture has no phases between the paths to interfere, and H of either path gives ½ and ½.',
        'Discarding q1 measures q0 in the X basis.',
        'Measurement is random, so the two circuits just happened to come out differently.',
      ],
      answer: 1,
      explain: 'This is PQP’s two-slit story (7.10)–(7.12): doubling does not preserve sums, so the mixture loses the cross terms (the coherences) that the superposition has.',
      why: ['The CNOT leaves q0’s basis value alone; what changes is that q0 is now correlated with q1.', null, 'Discarding q1 is the trace: it forgets the record, which leaves q0 decohered in the Z basis (c).', 'The probabilities are exact: (a) never gives 1, and (b) gives each outcome half the time.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'gate-h', 'gate-x', 'circuit-control', 'circuit-measure', 'circuit-outputs', 'numbers-outcomes',
    'node-state', 'diagram-thick', 'node-white-dot', 'diagram-leg-thin-thick', 'numbers-state-vector-density', 'diagram-sum-over',
    'proof-goal', 'proof-add-step', 'proof-edit-step', 'proof-rule-note', 'exercise-choice'],
  build() {
    const hh = circuit('H, then H', 1, [], ['0']);
    circuit('Which path?', 2, [], ['0', '0']);
    const dc = diagram('Decohered |+⟩', () => {});
    const p = richProof('(7.18) Decoherence as a sum', { given: decoherence, goal: decoherenceSum });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: hh.id }), leaf('Numbers Editor', { docId: hh.id })),
      split('horizontal', 0.5,
        split('vertical', 0.5, leaf('Diagram Editor', { docId: dc.id, orientation: 'pqp' }), leaf('Numbers Editor', { docId: dc.id, stateView: 'density' })),
        leaf('Proof Editor', { proofId: p.id, selected: 0 }))));
  },
});

exercises.push({
  title: 'Backaction',
  level: 2,
  summary: 'Measure half of a Bell pair: the other half becomes the effect seen (Def. 7.12), in a circuit and as a proof.',
  statement: 'PQP §7.2.1: when Aleks measures his half of a Bell pair, Bob’s half instantly becomes the state matching '
    + 'the effect Aleks’s outcome was. PQP calls this instant change **backaction** (Def. 7.12).\n\n'
    + '- (a) The circuits **Bell pair, Z measured** and **Bell pair, X measured** prepare a Bell pair on q0 (Aleks) and '
    + 'q1 (Bob). In the first, measure q0. In the second, measure q0 in the X basis (Proposition 7.4). Open the Amplitude '
    + 'Viewer with **Split by outcome**: which state does Bob hold after each outcome?\n'
    + '- (b) Prove the backaction of one branch in the proof **Backaction: branch i**: the doubled effect i on the left leg '
    + 'of the doubled cup (the Bell state, unnormalised) is the doubled state i, for every i.\n'
    + '- (c) and (d): answer the questions below.',
  done: 'Both circuits measure as asked, the proof is solved, and both questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Bell pair, Z measured', equals: '\\frac{1}{2}|0\\rangle\\langle 0| \\otimes |0\\rangle\\langle 0| + \\frac{1}{2}|1\\rangle\\langle 1| \\otimes |1\\rangle\\langle 1|',
      label: '(a) “Bell pair, Z measured”: outcome i leaves Bob with |i⟩' },
    { kind: 'diagram', doc: 'Bell pair, X measured', equals: '\\frac{1}{2}|0\\rangle\\langle 0| \\otimes |+\\rangle\\langle +| + \\frac{1}{2}|1\\rangle\\langle 1| \\otimes |-\\rangle\\langle -|',
      label: '(a) “Bell pair, X measured”: outcomes 0 and 1 leave Bob with |+⟩ and |−⟩' },
    { kind: 'goal', proof: 'Backaction: branch i', label: '(b) The backaction of branch i: the proof is solved' },
    { kind: 'choice', id: 'q1', label: '(c) Can Bob tell?',
      question: 'Aleks chooses to measure in the Z basis or the X basis. Bob does not know the outcome. Can Bob tell, from his qubit alone, which basis Aleks chose?',
      options: [
        'Yes: his qubit is |0⟩ or |1⟩ after a Z measurement and |+⟩ or |−⟩ after an X one.',
        'Yes, but only if he measures in the same basis.',
        'No: without the outcome, Bob’s qubit is ½|0⟩⟨0| + ½|1⟩⟨1| = ½|+⟩⟨+| + ½|−⟩⟨−| = ½ · 1 either way, so backaction cannot be used to signal (PQP §6.3.2).',
        'No, because the measurement destroys Bob’s qubit too.',
      ],
      answer: 2,
      explain: 'Averaged over Aleks’s outcomes, Bob holds the maximally mixed state whichever basis was used. Discard q0 in either circuit and compare.',
      why: ['Those are Bob’s states for each outcome, but Bob does not know the outcome: average over it.', 'Measuring the maximally mixed state gives ½ and ½ in every basis.', null, 'Aleks’s demolition measurement acts on q0 only; Bob’s qubit is still there.'] },
    { kind: 'choice', id: 'q2', label: '(d) Envelopes',
      question: 'PQP compares backaction with two sealed envelopes holding the same message: opening one tells you the other (p. 402). What is the difference PQP draws?',
      options: [
        'There is none: backaction is only Bayesian updating.',
        'With envelopes only our knowledge changes, not the message; in the standard view of quantum theory the state of Bob’s system itself changes, and non-locality (Chapter 11) rules out a local explanation by knowledge.',
        'The envelopes can be used to signal faster than light, and the qubits cannot.',
        'The qubits are perfectly correlated in one basis only, the envelopes in every basis.',
      ],
      answer: 1,
      explain: 'PQP §7.2.1 (p. 402): classically, what changes is what we know; quantum mechanically, the pure state of the system itself changes.',
      why: ['PQP draws a sharp difference: see p. 402.', null, 'Neither can be used to signal.', 'The Bell pair is perfectly correlated in the X basis too, as (a) shows; but that is not the difference PQP draws.'] },
  ],
  ungraded: [],
  features: ['circuit-measure', 'circuit-place-gates', 'gate-h', 'amp-split-outcome', 'amp-circles', 'node-cup', 'diagram-thick',
    'proof-goal', 'proof-for-all', 'proof-add-step', 'proof-edit-step', 'rewrite-bend', 'proof-rule-note', 'exercise-choice'],
  build() {
    const z = circuit('Bell pair, Z measured', 2, BELL, ['0', '0']);
    circuit('Bell pair, X measured', 2, BELL, ['0', '0']);
    const p = richProof('Backaction: branch i', { forAll: ['i'], given: cupWithEffect, goal: d => T(d, NT.STATE, 230, 240, { label: 'i' }) });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: z.id }), leaf('Amplitude Viewer', { docId: z.id, split: true })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Entanglement swapping',
  level: 2,
  summary: 'Two Bell pairs, a Bell measurement in the middle, corrections: the ends are entangled (§7.2.4).',
  statement: 'PQP §7.2.4: start with two Bell pairs, (q0, q1) and (q2, q3). Measure q1 and q2 in the Bell basis and '
    + 'correct q3: then q0 and q3, which never met, share a Bell state — “entangling without touching”.\n\n'
    + '- (a) The circuit **Entanglement swapping** prepares the two pairs. Add the Bell-basis measurement on q1 and q2 '
    + '(as in teleportation: CNOT from q1 to q2, H on q1, then measure both), then Bob’s corrections on q3: an X controlled '
    + 'by q2’s outcome and a Z controlled by q1’s. Set the outputs of q1 and q2 to ⏚. Check in the Numbers Editor that q0 and '
    + 'q3 are left in $B_0 = \\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$.\n'
    + '- (b) Remove the corrections for a moment (or copy the circuit) and use the Amplitude Viewer, split by outcome, to '
    + 'answer the first question below.\n'
    + '- (c) PQP Remark 7.15: teleportation rests on the snake equation, with two bends; entanglement swapping on the '
    + 'equation with three. Prove it in the strict proof **Three bends**.\n'
    + '- (d) PQP Exercise 7.14: with n short Bell pairs in a row, how would you make one long one? Which corrections are '
    + 'needed, and can they wait until the end?',
  done: 'The circuit leaves q0 and q3 in B₀, the proof of (c) is solved, and the question is answered.',
  checks: [
    { kind: 'diagram', doc: 'Entanglement swapping', equals: '\\frac{1}{2}(|00\\rangle + |11\\rangle)(\\langle 00| + \\langle 11|)',
      label: '(a) “Entanglement swapping” leaves q0 and q3 in B₀, with q1 and q2 discarded' },
    { kind: 'choice', id: 'q1', label: '(b) Before the corrections',
      question: 'Without the corrections, suppose q1’s outcome is 1 and q2’s is 0. Which Bell state are q0 and q3 in (PQP’s numbering, (5.50))?',
      options: ['B₀ = (|00⟩ + |11⟩)/√2', 'B₁ = (|01⟩ + |10⟩)/√2', 'B₂ = (|00⟩ − |11⟩)/√2', 'B₃ = (|01⟩ − |10⟩)/√2'],
      answer: 2,
      explain: 'q1’s outcome (after the H) records a phase error, so a Z on q3 fixes it: B₂ is B₀ with a Z on one qubit.',
      why: ['That is outcome (0, 0), when no correction is needed.', 'B₁ is B₀ with a bit flip: that is q2’s outcome, not q1’s.', null, 'B₃ needs both corrections.'] },
    { kind: 'goal', proof: 'Three bends', label: '(c) Two cups and a cap make a cup: the strict proof is solved' },
  ],
  ungraded: ['(d) PQP Exercise 7.14'],
  features: ['circuit-place-gates', 'circuit-control', 'gate-h', 'gate-x', 'gate-z', 'circuit-measure', 'circuit-classical-control',
    'circuit-outputs', 'numbers-state-vector-density', 'amp-split-outcome', 'circuit-select-copy', 'proof-goal', 'proof-add-step', 'proof-edit-step', 'proof-strict',
    'rule-yank', 'rules-reference', 'proof-rule-note', 'exercise-choice'],
  build() {
    const c = circuit('Entanglement swapping', 4, swapCells.slice(0, 6), ['0', '0', '0', '0']);
    const p = richProof('Three bends', { strict: true, given: threeBends, goal: d => add(d, NT.CUP, 210, 250) });
    return withExercise(split('vertical', 0.55,
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id, stateView: 'density' })),
      split('horizontal', 0.5, leaf('Amplitude Viewer', { docId: c.id, split: true }), leaf('Proof Editor', { proofId: p.id, selected: 0 }))));
  },
});

exercises.push({
  title: 'The parity measurement',
  level: 2,
  summary: 'A von Neumann measurement with rank-2 projectors: it tells even from odd and keeps the superposition inside each.',
  statement: 'PQP §7.3.1: coarse-graining an ONB measurement, by grouping outcomes, gives a **von Neumann measurement**, '
    + 'whose branches are orthogonal projectors (Def. 7.16, Prop. 7.17, (7.23)). The two-qubit **parity measurement** groups '
    + '{00, 11} (even) and {01, 10} (odd).\n\n'
    + '- (a) In **P_even**, build $P_{\\text{even}} = \\sum_i |ii\\rangle\\langle ii|$: two effects labelled i side by side, '
    + 'two states labelled i above them (not connected), and i in **Σ over**. Check in the Numbers Editor that it is a '
    + 'projector of rank 2.\n'
    + '- (b) In the circuit **Parity measurement**, the inputs are |+⟩|+⟩ and a helper qubit q2 in |0⟩. Add a CNOT from q0 '
    + 'to q2 and one from q1 to q2, then measure q2 only. Look at q0 and q1 for each outcome in the Amplitude Viewer.\n'
    + '- (c) and (d): answer the questions below.',
  done: 'P_even is a rank-2 projector built as a sum, the circuit measures the parity, and both questions are answered.',
  checks: [
    { kind: 'matrix', doc: 'P_even', is: ['projector'], rank: 2, nodes: { state: ['i', 'i'], effect: ['i', 'i'] },
      label: '(a) “P_even” is Σᵢ |ii⟩⟨ii|, a projector of rank 2' },
    { kind: 'diagram', doc: 'Parity measurement',
      equals: '\\frac{1}{4}(|000\\rangle + |110\\rangle)(\\langle 000| + \\langle 110|) + \\frac{1}{4}(|011\\rangle + |101\\rangle)(\\langle 011| + \\langle 101|)',
      label: '(b) “Parity measurement” measures q0 ⊕ q1 on q2 and leaves q0, q1 in place' },
    { kind: 'choice', id: 'q1', label: '(c) What is left',
      question: 'With outcome “even” in (b), what state are q0 and q1 left in, and what would measuring both qubits in the Z basis have left?',
      options: [
        '|00⟩ or |11⟩, at random, in both cases.',
        'B₀ = (|00⟩ + |11⟩)/√2, an entangled state: the measurement only learns the parity, and keeps the superposition inside {00, 11}. Measuring both qubits would leave |00⟩ or |11⟩.',
        '|++⟩ again: a parity measurement does not change a product state.',
        'The maximally mixed state of two qubits.',
      ],
      answer: 1,
      explain: 'PQP p. 413: a coarse-grained measurement learns less, and does less damage. Here it even makes an entangled state out of a product one.',
      why: ['That is what the full ONB measurement does. The projector P_even keeps the superposition of 00 and 11.', null, 'P_even applied to |++⟩ is (|00⟩ + |11⟩)/2, not a multiple of |++⟩.', 'Each outcome leaves a pure state: look at the Amplitude Viewer.'] },
    { kind: 'choice', id: 'q2', label: '(d) Which ONB?',
      question: 'PQP Exercise 7.20: one von Neumann measurement can coarse-grain several ONBs. Which other ONB of two qubits, grouped in pairs, also gives the parity measurement?',
      options: [
        'The X basis on both qubits, |±±⟩, grouped by the number of minuses.',
        'No other: the coarse-graining is unique.',
        'The ONB |0+⟩, |0−⟩, |1+⟩, |1−⟩.',
        'The Bell basis, grouped as {B₀, B₂} (even) and {B₁, B₃} (odd).',
      ],
      answer: 3,
      explain: 'B₀ and B₂ span the same plane as |00⟩ and |11⟩, and B₁, B₃ the same as |01⟩, |10⟩: the projectors are the same.',
      why: ['Grouped that way they give the X-parity measurement, a different one: |++⟩ is certain to be even for it.', 'PQP Exercise 7.20 shows it is not unique.', 'Those states are not in the even or the odd plane.', null] },
  ],
  ungraded: [],
  features: ['node-state', 'node-effect', 'diagram-label', 'diagram-sum-over', 'numbers-properties', 'numbers-matrix',
    'circuit-place-gates', 'circuit-control', 'gate-x', 'circuit-measure', 'amp-split-outcome', 'amp-wires', 'exercise-choice'],
  build() {
    const pe = diagram('P_even', () => {});
    const c = circuit('Parity measurement', 3, [], ['+', '+', '0']);
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: pe.id, orientation: 'pqp' }), leaf('Numbers Editor', { docId: pe.id })),
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id, split: true }))));
  },
});

exercises.push({
  title: 'A four-outcome POVM',
  level: 2,
  summary: 'Toss a coin, then measure in Z or X: four effects ½0̂, ½1̂, ½+̂, ½−̂ that add up to ⏚ but are not projectors.',
  statement: 'PQP Definition 7.27: a demolition **POVM measurement** is any family of effects that is causal as a whole: '
    + 'its operators $E_i = f_i^\\dagger f_i$ are positive (7.26) and add up to the identity (7.27), and $P(i|\\rho) = '
    + '\\mathrm{tr}(E_i\\rho)$ (Remark 7.28). Here: toss a fair coin, then measure in the Z basis or the X basis. The four '
    + 'branches are $\\tfrac12\\hat 0$, $\\tfrac12\\hat 1$, $\\tfrac12\\hat +$ and $\\tfrac12\\hat -$.\n\n'
    + '- (a) In **P(+ | 0)**, build the probability of the branch ½+̂ on the state |0⟩: a thick state 0, a thick effect + '
    + 'and a number ½.\n'
    + '- (b) The operator of that branch is $E_+ = \\tfrac12|+\\rangle\\langle +|$. Build it in **E₊** (thin: an effect + '
    + 'below a state +, not connected, and a number ½). Is it positive? A projector? Compare it with **E₀**, **E₁** and **E₋**.\n'
    + '- (c) In the Mix & Superpose Editor, add **E₀**, **E₁**, **E₊** and **E₋** to the sum **E₀ + E₁ + E₊ + E₋** '
    + '(Superpose, weights 1) and look at it in the Numbers Editor: what is it, and which equation of PQP is that?\n'
    + '- (d) Answer the question below.',
  done: '“P(+ | 0)” is ¼, “E₊” is a positive operator of rank 1 that is not a projector, and the question is answered.',
  checks: [
    { kind: 'diagram', doc: 'P(+ | 0)', equals: '\\frac{1}{4}', nodes: { state: ['0'], effect: ['+'] }, label: '(a) “P(+ | 0)” is ½ · the doubled + on the doubled 0, and is ¼' },
    { kind: 'matrix', doc: 'E₊', is: ['positive'], isNot: ['projector'], rank: 1, nodes: { state: ['+'], effect: ['+'] },
      label: '(b) “E₊” is ½|+⟩⟨+|: positive, rank 1, not a projector' },
    { kind: 'choice', id: 'q1', label: '(d) Not von Neumann',
      question: 'Why is this POVM not a von Neumann measurement (Def. 7.16)?',
      options: [
        'Its effects do not add up to ⏚, so it is not causal.',
        'It has four outcomes and a qubit has dimension 2, so its Eᵢ cannot be orthogonal projectors: each is half a projector, and E₀E₊ ≠ 0.',
        'It uses a coin, and von Neumann measurements are deterministic.',
        'Its probabilities on |0⟩ do not add up to 1.',
      ],
      answer: 1,
      explain: 'Orthogonal projectors on a qubit come at most two at a time (their ranks add up to 2). On |0⟩ the four probabilities are ½, 0, ¼, ¼.',
      why: ['They do add up: that is (c).', null, 'Every measurement is non-deterministic; the question is whether the branches are orthogonal projectors.', 'On |0⟩ they are ½, 0, ¼ and ¼.'] },
  ],
  ungraded: ['(c) the sum of the Eᵢ'],
  features: ['node-state', 'node-effect', 'node-scalar', 'diagram-thick', 'diagram-label', 'numbers-properties', 'numbers-matrix',
    'numbers-eigenvalues', 'mix-editor', 'mix-mode-superpose', 'numbers-linked', 'exercise-choice'],
  build() {
    const E = (name, l) => diagram(name, d => { add(d, NT.EFFECT, 200, 290, { label: l }); add(d, NT.STATE, 200, 170, { label: l }); num(d, '1/2', 300, 230); });
    E('E₀', '0'); E('E₁', '1'); E('E₋', '-');
    const ep = diagram('E₊', () => {});
    const pr = diagram('P(+ | 0)', () => {});
    const s = DocumentStore.add(new SumDocument('E₀ + E₁ + E₊ + E₋'));
    s.mode = 'superpose';
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: pr.id, orientation: 'pqp' }), leaf('Diagram Editor', { docId: ep.id, orientation: 'pqp' })),
      split('horizontal', 0.5, leaf('Mix & Superpose Editor', { docId: s.id }), leaf('Numbers Editor', { docId: ep.id }))));
  },
});

exercises.push({
  title: 'Gate teleportation',
  level: 3,
  summary: 'Teleport through a state that has H in it: the corrections must change, and then the circuit is Ĥ (§7.2.2).',
  statement: 'PQP §7.2.2: by process–state duality a map Φ can be put into the shared state, and teleporting through it '
    + 'applies Φ — but the error $\\hat B_i$ lands behind Φ. It can be fixed when there are unitaries $\\beta_i$ with '
    + '$\\Phi \\circ B_i = \\beta_i \\circ \\Phi$; then $\\beta_i$ is the new correction.\n\n'
    + '- (a) The circuit **Gate teleportation** is teleportation (Chapter 6) with an H on Bob’s half of the Bell pair, so the '
    + 'shared state holds H. It still has teleportation’s own corrections, and it is not Ĥ yet: check its formula in the '
    + 'Dirac editor against ρ ↦ H ρ H. Change the corrections (keep them controlled by Aleks’s two outcomes) until it is.\n'
    + '- (b) and (c): answer the questions below.',
  done: 'The circuit is the process ρ ↦ HρH, and both questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Gate teleportation', equals: '\\rho \\mapsto H \\rho H', label: '(a) “Gate teleportation” applies H to the input' },
    { kind: 'choice', id: 'q1', label: '(b) Why the corrections change',
      question: 'Why does the correction controlled by q1’s outcome become a Z, and the one controlled by q0’s an X?',
      options: [
        'Because H is its own inverse.',
        'Because the errors X and Z commute past H only by changing into each other: H X = Z H and H Z = X H. So βᵢ is the error with X and Z swapped.',
        'Because measuring after H swaps the two outcomes.',
        'It is a matter of convention: any assignment of X and Z works.',
      ],
      answer: 1,
      explain: 'PQP’s condition Φ ∘ Bᵢ = βᵢ ∘ Φ with Φ = H gives βᵢ = H Bᵢ H, which turns X into Z and Z into X.',
      why: ['True, but the point is how the errors pass through H.', null, 'The measurement is the same as in teleportation; what changes is where the error lands.', 'The wrong assignment is what the starter had, and it is not Ĥ.'] },
    { kind: 'choice', id: 'q2', label: '(c) A harder gate',
      question: 'Put T instead of H into the shared state. Bob’s X error then satisfies T X = e^{−iπ/4} S X T. What does that mean for the correction?',
      options: [
        'Nothing: the same Pauli corrections work for every gate.',
        'T cannot be teleported at all.',
        'The correction for that outcome is S X (up to a phase), not a Pauli: it needs an S gate, which is why measurement-based computing must adapt later steps to earlier outcomes (PQP §12.3).',
        'The correction is T† X.',
      ],
      answer: 2,
      explain: 'Gate teleportation still works, but the corrections leave the Pauli group; PQP takes this up in measurement-based quantum computation (§12.3).',
      why: ['Compare (b): for H they already changed.', 'It can: βᵢ = SX is unitary.', null, 'T† X T is not what the condition asks for: it is T Bᵢ T† that must be the correction.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'circuit-classical-control', 'circuit-measure', 'circuit-outputs', 'gate-x', 'gate-z', 'gate-h',
    'dirac-input', 'dirac-verify', 'dirac-familiar-pqp', 'exercise-choice'],
  build() {
    const c = gateTeleport('Gate teleportation', false);
    return withExercise(circuitLayout(c, leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'Naimark dilation',
  level: 3,
  summary: 'The coin-toss POVM of this chapter’s Exercise 7.7 (not a PQP exercise) as a helper qubit, a controlled H and an ONB measurement of both (Thm 7.31).',
  statement: 'PQP Theorem 7.31 (Naimark dilation): every POVM measurement is an isometry followed by an ONB measurement. '
    + 'Lemma 7.30 builds the isometry as $U = \\sum_i |i\\rangle \\otimes f_i$, and Remark 7.32 says this is the one thing '
    + 'to remember from §7.3: all the probabilities of any process come from an isometry and an ONB measurement.\n\n'
    + '- (a) Realise the POVM of this chapter’s Exercise 7.7 (not a PQP exercise) in the circuit **Naimark dilation**. q0 is the system (its input is open); '
    + 'q1 is the coin. Start q1 in |+⟩, apply H to q0 controlled by q1, then measure both. (Preparing q1 and applying the '
    + 'controlled H is the isometry.) Check with the Numbers Editor that, on any input state you choose for q0, the four '
    + 'outcome probabilities are those of ½0̂, ½1̂, ½+̂, ½−̂ — then set q0’s input back to open.\n'
    + '- (b) and (c): answer the questions below.\n'
    + '- (d) PQP Theorem 7.33 (Ozawa dilation) adds a discarded output, for processes whose branches are not pure. Prove it, '
    + 'following PQP Exercise 7.34: combine Theorem 7.31 with Stinespring dilation (Chapter 6).',
  done: 'The circuit is the four-outcome POVM, and both questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Naimark dilation',
      equals: '\\rho \\mapsto \\frac{1}{2}|00\\rangle\\langle 0|\\rho|0\\rangle\\langle 00| + \\frac{1}{2}|01\\rangle\\langle +|\\rho|+\\rangle\\langle 01| + \\frac{1}{2}|10\\rangle\\langle 1|\\rho|1\\rangle\\langle 10| + \\frac{1}{2}|11\\rangle\\langle -|\\rho|-\\rangle\\langle 11|',
      label: '(a) “Naimark dilation” measures the four-outcome POVM, q0 open' },
    { kind: 'choice', id: 'q1', label: '(b) Which outcome is which',
      question: 'The outcomes are pairs (q0, q1). Which pair is the branch ½+̂, with E₊ = ½|+⟩⟨+|?',
      options: ['(0, 0)', '(1, 0)', '(0, 1)', '(1, 1)'],
      answer: 2,
      explain: 'q1 = 1 means the coin chose the X basis (the controlled H ran), and then q0’s outcome 0 is |+⟩.',
      why: ['With q1 = 0 no H runs: (0, 0) is ½0̂.', 'With q1 = 0 no H runs: (1, 0) is ½1̂.', null, '(1, 1) is ½−̂.'] },
    { kind: 'choice', id: 'q2', label: '(c) Why an isometry',
      question: 'Lemma 7.30: why is U = Σᵢ |i⟩ ⊗ fᵢ an isometry (U†U = 1)?',
      options: [
        'Because every fᵢ is unitary.',
        'Because the |i⟩ are orthonormal, so U†U = Σᵢ fᵢ†fᵢ = Σᵢ Eᵢ, and that is 1 exactly because the POVM is causal (7.27).',
        'Because isometries are closed under sums.',
        'Because the fᵢ are projectors.',
      ],
      answer: 1,
      explain: 'Causality of the measurement and the isometry condition are the same equation, read two ways.',
      why: ['Here fᵢ = (1/√2)⟨i|H^c is an effect, not a unitary.', null, 'Sums of isometries are not isometries in general (1 + 1 = 2).', 'They are not: Eᵢ = ½|+⟩⟨+| is not a projector (Exercise 7.7).'] },
  ],
  ungraded: ['(d) Ozawa dilation'],
  features: ['circuit-inputs', 'circuit-control', 'gate-h', 'circuit-measure', 'numbers-outcomes', 'numbers-process', 'dirac-generate',
    'dirac-familiar-pqp', 'exercise-choice'],
  build() {
    const c = circuit('Naimark dilation', 2, [], ['open', '0']);
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: c.id }), leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false }))));
  },
});

exercises.push({
  title: 'State tomography',
  level: 3,
  summary: 'An unknown qubit state, measured in the Z, X and Y bases: rebuild ρ from three expectation values (Example 7.35).',
  statement: 'PQP §7.4.1: one ONB measurement cannot fix a state, but measurements in the Z, X and Y bases can '
    + '(Example 7.35). The expectation value of a Pauli measurement (Remark 7.25) is $\\langle\\sigma\\rangle = P(0) - P(1)$, '
    + 'and then $\\rho = \\tfrac12(1 + \\langle\\sigma_X\\rangle X + \\langle\\sigma_Y\\rangle Y + \\langle\\sigma_Z\\rangle Z)$.\n\n'
    + 'Each circuit here starts with the same unknown state of q0, made inside the box **ρ ?** (please don’t open it until the end).\n\n'
    + '- (a) In **Measure Z**, **Measure X** and **Measure Y**, add after the box what each needs, and measure q0: nothing '
    + 'for Z; H for X; S† then H for Y (S† takes the Y basis to the X basis). Read the probabilities.\n'
    + '- (b) Work out the three expectation values and write ρ in the Dirac editor linked to **Mystery** (for example '
    + '`\\frac{1}{2}(I + a X + b Y + c Z)` with your numbers). Press Verify, then ＋ Save.\n'
    + '- (c) Now open the box and the Bloch ball. Answer the question below.',
  done: 'The three circuits measure in the three bases, your ρ verifies, and the question is answered.',
  checks: [
    { kind: 'diagram', doc: 'Measure Z', equals: HALF_HALF, label: '(a) “Measure Z” measures q0 in the Z basis' },
    { kind: 'diagram', doc: 'Measure X', equals: '\\frac{7}{8}|0\\rangle\\langle 0| + \\frac{1}{8}|1\\rangle\\langle 1|', label: '(a) “Measure X” measures q0 in the X basis' },
    { kind: 'diagram', doc: 'Measure Y', equals: '\\frac{5}{8}|0\\rangle\\langle 0| + \\frac{3}{8}|1\\rangle\\langle 1|', label: '(a) “Measure Y” measures q0 in the Y basis' },
    { kind: 'formula', doc: 'Mystery', label: '(b) Your formula for ρ verifies against “Mystery”' },
    { kind: 'choice', id: 'q1', label: '(c) Why three bases',
      question: 'PQP Proposition 7.36: tomography of a qubit by ONB measurements needs at least three bases. Why are two not enough?',
      options: [
        'Each measurement gives only one number, ⟨σ⟩, and the Bloch vector has three coordinates: with Z and X only, a state and its mirror image through the ZX-plane (Y coordinate +y and −y) give exactly the same probabilities.',
        'Two measurements disturb the state too much.',
        'Because the Y measurement is the only one that sees the phases.',
        'Two would be enough for a pure state; three are needed only because this state is mixed.',
      ],
      answer: 0,
      explain: 'PQP’s proof is the same geometry: two antipodal pairs span a plane, and the two points of the sphere perpendicular to it look alike to both measurements.',
      why: [null, 'Each measurement is made on a fresh copy of the state.', 'X sees phases too (it told |+⟩ from |−⟩); what matters is the number of independent directions.', 'Even for pure states: |+i⟩ and |−i⟩ give ½ and ½ in both Z and X.'] },
  ],
  ungraded: [],
  features: ['circuit-group', 'circuit-place-gates', 'gate-h', 'gate-s', 'circuit-measure', 'numbers-outcomes', 'numbers-bloch',
    'numbers-state-vector-density', 'dirac-input', 'dirac-verify', 'dirac-saved-formulas', 'exercise-choice'],
  build() {
    const z = mystery('Measure Z');
    mystery('Measure X'); mystery('Measure Y');
    const m = mystery('Mystery');
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: z.id }), leaf('Numbers Editor', { docId: z.id })),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: m.id, autoGenerate: false }), leaf('Numbers Editor', { docId: m.id, stateView: 'density' }))));
  },
});

export default {
  number: 7,
  title: 'Quantum measurement',
  page: 'ch07.html',
  demos,
  exercises,
};

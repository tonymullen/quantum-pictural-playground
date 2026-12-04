/**
 * Chapter 11 — Quantum foundations (PQP ch. 11): its demos and exercise starters.
 *
 * Text: textbook/ch11.html. PQP numbers are checked against the authors' PDF
 * (printed pages 714–740). PQP draws its GHZ–Mermin argument with the *grey*
 * spider: the GHZ state is a grey (X) spider, the measurement settings are grey
 * phases (0 for "Z", π/2 for "Y"), and the outcomes are read by white (Z basis)
 * measurement. In the Playground grey is red. The familiar GHZ state
 * (|000⟩ + |111⟩)/√2 measured in X and Y is the same picture with H on every
 * wire (colour change, Chapter 9).
 *
 * The refined (local) model of §11.1.3 lives on thin wires: six predetermined
 * values in PQP's order (11.1) z_A, y_A, z_B, y_B, z_C, y_C — here a, p, b, q, c, r —
 * copied by Z spiders into the four scenarios' parities (X spiders). Each X
 * spider with k inputs and one output is 2^{-(k−1)/2} times XOR, so the numbers
 * 16 and 2√2 make the parities exact. Keep spiders small: the checker's cost
 * grows fast with the number of legs on one spider (12 legs take seconds).
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, NT, DiagramDocument, derivedDiagram,
} from '../demo-kit.mjs';

/* ---------------- Little diagrams ---------------- */

const num = (d, label, x, y) => add(d, NT.SCALAR, x, y, { label });
const thick = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A white dot that measures: a thick (quantum) leg in, a thin (classical) leg out. */
const measure = (d, x, y) => { const n = add(d, NT.DOT, x, y, { i: 1, o: 1 }); n.legThick = { in: [true], out: [false] }; return n; };

/**
 * PQP's GHZ–Mermin picture (§11.1.2): the doubled GHZ state (a thick red spider
 * with one leg per party), a thick red phase on each leg (the setting), and a
 * white measurement on top. phases: one label per party ('' is phase 0).
 */
export const ghzScenario = (phases, { measured = true } = {}) => d => {
  const n = phases.length;
  const g = thick(d, NT.X_SPIDER, 200, 330, { i: 0, o: n });
  phases.forEach((p, i) => {
    const x = 200 + (i - (n - 1) / 2) * 75;
    const s = thick(d, NT.X_SPIDER, x, 240, { i: 1, o: 1, label: p });
    wire(d, g, i, s, 0);
    if (measured) { const m = measure(d, x, 150); wire(d, s, 0, m, 0); }
  });
};
/** The doubled GHZ spider with one phase, measured on every leg. */
const ghzFused = (phase, n = 3) => d => {
  const g = thick(d, NT.X_SPIDER, 200, 280, { i: 0, o: n, label: phase });
  for (let i = 0; i < n; i++) { const m = measure(d, 200 + (i - (n - 1) / 2) * 75, 150); wire(d, g, i, m, 0); }
};
/** The classical (thin) parity spider fed by a basis state: the even (0) or odd (1) parity state. */
const parityState = (bit, n = 3) => d => {
  const s = add(d, NT.STATE, 200, 300, { label: bit }), x = add(d, NT.X_SPIDER, 200, 200, { i: 1, o: n });
  wire(d, s, 0, x, 0);
};

/* The refined (local) model, §11.1.3 */
export const VALUES = ['a', 'p', 'b', 'q', 'c', 'r'];                                // z_A y_A z_B y_B z_C y_C
export const SCENARIOS = [['a', 'b', 'c'], ['a', 'q', 'r'], ['p', 'b', 'r'], ['p', 'q', 'c']];  // ZZZ, ZYY, YZY, YYZ
const vx = i => 70 + 62 * i;
/**
 * The six values copied (Z spiders) into the four scenarios' parities (X spiders,
 * three inputs each), times 16 so that each parity is exactly XOR. src: 'inputs'
 * (the values are the process's inputs) or 'lambda' (a hidden state λ, (11.2)).
 */
export function scenarioParities(d, src) {
  let feed;
  if (src === 'lambda') { const l = add(d, NT.STATE, 225, 470, { o: 6, label: 'λ' }); feed = (i, n) => wire(d, l, i, n, 0); }
  else feed = (i, n) => { const w = add(d, NT.IDENTITY, vx(i), 460); wire(d, w, 0, n, 0); };
  const used = {};
  const cp = VALUES.map((v, i) => { const z = add(d, NT.Z_SPIDER, vx(i), 380, { i: 1, o: 2 }); feed(i, z); used[v] = 0; return z; });
  const xs = SCENARIOS.map((s, j) => {
    const x = add(d, NT.X_SPIDER, 100 + 85 * j, 240, { i: 3, o: 1 });
    s.forEach((v, port) => { const i = VALUES.indexOf(v); wire(d, cp[i], used[v]++, x, port); });
    return x;
  });
  num(d, '16', 460, 240);
  return xs;
}
/** The overall parity of the four scenarios' predetermined outcomes (PQP p. 720). */
export function overallParity(d, src) {
  const xs = scenarioParities(d, src);
  const top = add(d, NT.X_SPIDER, 228, 110, { i: 4, o: 1 });
  xs.forEach((x, j) => wire(d, x, 0, top, j));
  num(d, '2√2', 460, 110);
  return top;
}
/** Each value deleted (a Z spider with one leg); from λ, or on open inputs. */
const deleted = src => d => {
  const l = src === 'lambda' ? add(d, NT.STATE, 225, 470, { o: 6, label: 'λ' }) : null;
  VALUES.forEach((v, i) => {
    const z = add(d, NT.Z_SPIDER, vx(i), 380, { i: 1, o: 0 });
    if (l) wire(d, l, i, z, 0); else { const w = add(d, NT.IDENTITY, vx(i), 460); wire(d, w, 0, z, 0); }
  });
};
const bits = (d, bs, y = 240) => bs.map((b, j) => add(d, NT.STATE, 100 + 85 * j, y, { label: b }));
const basis = b => d => add(d, NT.STATE, 200, 240, { label: b });

/** Phase states (red, one output) into a red spider with one output: phase arithmetic. */
const phasesInto = (groups) => d => {
  // groups: [[labels…], …] — each group into its own spider, the group spiders into one on top
  if (groups.length === 1) {
    const top = add(d, NT.X_SPIDER, 200, 130, { i: groups[0].length, o: 1 });
    groups[0].forEach((p, i) => { const s = add(d, NT.X_SPIDER, 200 + (i - (groups[0].length - 1) / 2) * 70, 280, { i: 0, o: 1, label: p }); wire(d, s, 0, top, i); });
    return;
  }
  const top = add(d, NT.X_SPIDER, 240, 90, { i: groups.length, o: 1 });
  groups.forEach((g, j) => {
    const cx = 75 + 110 * j, mid = add(d, NT.X_SPIDER, cx, 200, { i: g.length, o: 1 });
    wire(d, mid, 0, top, j);
    g.forEach((p, i) => { const s = add(d, NT.X_SPIDER, cx + (i - 1) * 32, 320, { i: 0, o: 1, label: p }); wire(d, s, 0, mid, i); });
  });
};
const phaseState = p => d => add(d, NT.X_SPIDER, 200, 220, { i: 0, o: 1, label: p });
/** A column of one-in one-out red spiders on a wire. */
const xColumn = labels => d => {
  let prev = add(d, NT.IDENTITY, 200, 380);
  labels.forEach((l, k) => { const s = add(d, NT.X_SPIDER, 200, 310 - 65 * k, { i: 1, o: 1, label: l }); wire(d, prev, 0, s, 0); prev = s; });
};
const plainWire = d => add(d, NT.IDENTITY, 200, 220);

const GHZ_CELLS = [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 1, 'ctrl'], [2, 2, 'X']];
const ghzCircuit = (name, extra = []) => circuit(name, 3, [...GHZ_CELLS, ...extra], ['0', '0', '0']);

const ODD3 = '\\frac{1}{2}(|001\\rangle\\langle 001| + |010\\rangle\\langle 010| + |100\\rangle\\langle 100| + |111\\rangle\\langle 111|)';
const ODD4 = '\\frac{1}{4}(|0001\\rangle\\langle 0001| + |0010\\rangle\\langle 0010| + |0100\\rangle\\langle 0100| + |1000\\rangle\\langle 1000| + |0111\\rangle\\langle 0111| + |1011\\rangle\\langle 1011| + |1101\\rangle\\langle 1101| + |1110\\rangle\\langle 1110|)';
const ODD_MEASURED = '\\frac{1}{4}(|001\\rangle\\langle 001| + |010\\rangle\\langle 010| + |100\\rangle\\langle 100| + |111\\rangle\\langle 111|)';
const GHZ = '\\frac{1}{\\sqrt{2}}(|000\\rangle + |111\\rangle)';

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp11-tour',
  anchor: 'playground',
  name: '11.0 The GHZ–Mermin toolkit',
  description: 'The workbook for Chapter 11’s walkthrough: the GHZ circuit, the same circuit measured in Mermin’s '
    + 'X, Y, Y setting (the Numbers Editor shows its outcome probabilities: always an odd number of 1s), and PQP’s '
    + 'own picture of a GHZ–Mermin scenario, the doubled red GHZ spider with a phase on each leg, measured (§11.1.2).',
  features: ['circuit-doc-select', 'circuit-measure', 'gate-h', 'gate-s', 'numbers-linked', 'numbers-outcomes',
    'amp-circles', 'amp-split-outcome', 'diagram-thick', 'node-x-spider', 'node-white-dot', 'diagram-label'],
  build() {
    ghzCircuit('GHZ');
    const m = ghzCircuit('Measure X, Y, Y', [[3, 0, 'H'], [3, 1, 'Sdg'], [3, 2, 'Sdg'], [4, 1, 'H'], [4, 2, 'H'],
      [5, 0, 'measure'], [5, 1, 'measure'], [5, 2, 'measure']]);
    diagram('A GHZ–Mermin scenario', ghzScenario(['α', 'β', 'γ']));
    diagram('Scenario ZYY', ghzScenario(['', 'π/2', 'π/2']));
    return split('vertical', 0.5,
      leaf('Circuit Editor', { docId: m.id }),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: m.id }), leaf('Amplitude Viewer', { docId: m.id })));
  },
});

demos.push({
  id: 'pqp11-nonlocality',
  anchor: 'sec-11-1',
  name: '11.1 GHZ–Mermin scenarios',
  description: 'PQP §11.1.1–11.1.2: a Bell state measured with phases α and −α gives perfectly correlated outcomes '
    + '(phase spider fusion); the GHZ state measured with all phases 0 gives the even-parity state ((10.61), (10.69)); '
    + 'and the overall parity of the four scenarios ZZZ, ZYY, YZY, YYZ, drawn as one picture.',
  features: ['proof-check', 'diagram-thick', 'node-x-spider', 'node-white-dot', 'rewrite-fuse', 'rule-fuse',
    'node-state', 'node-cup', 'proof-relation'],
  build() {
    const bell = proof('Perfect correlations (§11.1.1)', [
      { build: ghzScenario(['α', '-α']) },
      { relation: '=', note: 'Fuse spiders: α − α = 0', build: ghzFused('', 2) },
      { relation: '=', note: 'measuring both halves of the doubled cup: the outcomes are equal (a thin cup)',
        build: d => add(d, NT.CUP, 200, 220) },
    ]);
    proof('Scenario ZZZ is even (p. 718)', [
      { build: ghzScenario(['', '', '']) },
      { relation: '=', note: 'Fuse spiders: 0 + 0 + 0 = 0', build: ghzFused('') },
      { relation: '≈', note: '(10.61) with (10.69): the even-parity state', build: parityState('0') },
    ]);
    const op = diagram('The overall parity (p. 719)', d => {
      const top = add(d, NT.X_SPIDER, 470, 40, { i: 12, o: 1 });
      [['', '', ''], ['', 'π/2', 'π/2'], ['π/2', '', 'π/2'], ['π/2', 'π/2', '']].forEach((phs, j) => {
        const cx = 110 + 245 * j, g = thick(d, NT.X_SPIDER, cx, 330, { i: 0, o: 3 });
        phs.forEach((p, i) => {
          const x = cx + (i - 1) * 70, s = thick(d, NT.X_SPIDER, x, 250, { i: 1, o: 1, label: p }), m = measure(d, x, 170);
          wire(d, g, i, s, 0); wire(d, s, 0, m, 0); wire(d, m, 0, top, 3 * j + i);
        });
      });
    });
    return split('horizontal', 0.6,
      leaf('Proof Editor', { proofId: bell.id, selected: 1 }),
      leaf('Diagram Editor', { docId: op.id, orientation: 'pqp', view: { fitted: true } }));
  },
});

demos.push({
  id: 'pqp11-local',
  anchor: 'sec-11-1-3',
  name: '11.2 A refined, local model',
  description: 'PQP §11.1.3: a local-realistic refinement fixes in advance the outcome of every measurement — six '
    + 'values zA, yA, zB, yB, zC, yC (11.1), here a, p, b, q, c, r — and its state is a probability distribution λ over '
    + 'them (11.2). Each scenario’s outcomes are copies of three of the values; their overall parity is the “locality '
    + 'Spaghetti Monster”.',
  features: ['node-z-spider', 'node-x-spider', 'node-state', 'node-scalar', 'diagram-doc-select'],
  build() {
    diagram('The scenarios of a local model', d => scenarioParities(d, 'lambda'));
    const sp = diagram('The locality Spaghetti Monster', d => overallParity(d, 'lambda'));
    return leaf('Diagram Editor', { docId: sp.id, orientation: 'pqp', view: { fitted: true } });
  },
});

demos.push({
  id: 'pqp11-quantumlike',
  anchor: 'sec-11-2',
  name: '11.3 Spiders in other theories',
  description: 'PQP §11.2: the phase-free red spider’s matrix has non-negative entries, non-zero exactly where the '
    + 'bits have even parity — PQP’s relational parity spider (§11.2.1); and the phase π/2 added to itself is π '
    + '(fusion), the step that the phase group Z₂ × Z₂ of Spekkens’ toy theory cannot take (§11.2.3).',
  features: ['node-x-spider', 'numbers-linked', 'numbers-colour-map', 'numbers-matrix', 'rewrite-fuse', 'rule-fuse'],
  build() {
    const x = diagram('A red spider, 1 in, 2 out', d => { const w = add(d, NT.IDENTITY, 200, 320); const s = add(d, NT.X_SPIDER, 200, 220, { i: 1, o: 2 }); wire(d, w, 0, s, 0); });
    proof('π/2 + π/2 = π', [
      { build: xColumn(['π/2', 'π/2']) },
      { relation: '=', note: 'Fuse spiders', build: xColumn(['π']) },
    ]);
    return split('horizontal', 0.5,
      leaf('Diagram Editor', { docId: x.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: x.id }));
  },
});


/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'GHZ is one spider',
  level: 1,
  summary: 'The GHZ circuit’s diagram simplifies to a single green spider with three legs.',
  features: ['circuit-show-diagram', 'link-circuit-diagram', 'proof-goal', 'rewrite-colour-change',
    'rewrite-fuse', 'rewrite-identity-spider', 'rule-colour', 'rule-fuse', 'rule-identity', 'diagram-rewrite-buttons',
    'node-z-spider', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'The circuit **GHZ** (H on the top wire, then two CNOTs, on |000⟩) prepares the GHZ state '
    + '$\\tfrac{1}{\\sqrt2}(|000\\rangle + |111\\rangle)$, on which PQP §11.1.2 builds its argument. Chapter 9 drew each CNOT '
    + 'as a green and a red spider.\n\n'
    + '- (a) In the proof **GHZ is a spider**, simplify the circuit’s diagram to one green spider with three outputs and the number 1/√2. Select pieces and use the rewrites (colour change, fuse, remove identity); each rewrite adds the number it needs.\n'
    + '- (b) Answer the question below.',
  done: 'The proof is solved.',
  checks: [
    { kind: 'goal', proof: 'GHZ is a spider', label: '(a) The circuit’s diagram is one spider: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) What a spider with three legs says',
      question: 'Read the GHZ state as a green spider with three outputs. What does that picture tell you at once?',
      options: [
        'The three qubits are in a product state.',
        'Measured in the Z basis, the three outcomes are always equal: a spider copies a basis state onto all its legs.',
        'Measured in the Z basis, the outcomes are independent coin flips.',
        'The state is the same as three Bell pairs.',
      ],
      answer: 1,
      explain: 'A Z basis effect on one leg copies through the spider to the others (the copy rule): 0 on one leg forces 0 on all, and likewise 1.',
      why: ['A product state would be three separate states; the spider connects all three legs.', null,
        'The legs are joined by one spider: they are perfectly correlated, not independent.', 'Three qubits cannot hold three Bell pairs (six qubits).'] },
  ],
  build() {
    const c = ghzCircuit('GHZ');
    const g = derivedDiagram(c);
    const p = richProof('GHZ is a spider', {
      given: d => { const cc = DiagramDocument.copyOf(g); d.nodes = cc.nodes; d.wires = cc.wires; d.tensorOrder = cc.tensorOrder; },
      goal: d => { add(d, NT.Z_SPIDER, 200, 220, { i: 0, o: 3 }); num(d, '1/√2', 320, 220); },
    });
    return withExercise(split('vertical', 0.4,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Mermin’s operators',
  level: 1,
  summary: 'X⊗Y⊗Y sends the GHZ state to minus itself, X⊗X⊗X to itself; measured, the parities follow.',
  features: ['circuit-doc-select', 'circuit-place-gates', 'gate-x', 'gate-y', 'gate-h', 'gate-s', 'circuit-measure',
    'numbers-linked', 'numbers-outcomes', 'dirac-linked', 'dirac-verify', 'exercise-submit', 'exercise-choice'],
  statement: 'The familiar form of the argument (Mermin 1990): on $|GHZ\\rangle = \\tfrac{1}{\\sqrt2}(|000\\rangle + |111\\rangle)$, '
    + 'the products of Pauli operators $X \\otimes Y \\otimes Y$, $Y \\otimes X \\otimes Y$, $Y \\otimes Y \\otimes X$ and '
    + '$X \\otimes X \\otimes X$ each give a definite value. Each circuit below already prepares the GHZ state.\n\n'
    + '- (a) In **XYY**, add X on the top wire and Y on the other two, in one new step. Verify in the Dirac editor what it makes.\n'
    + '- (b) In **XXX**, add X on all three wires.\n'
    + '- (c) In **Measure X, Y, Y**, measure the top qubit in the X basis (H, then measure) and the others in the Y basis (S†, then H, then measure). The Numbers Editor shows the outcome probabilities. Which outcomes occur?\n'
    + '- (d) Answer the question below.',
  done: 'XYY makes −|GHZ⟩, XXX makes |GHZ⟩, and the measured circuit gives only odd parities.',
  checks: [
    { kind: 'diagram', doc: 'XYY', equals: `-${GHZ}`, label: '(a) “XYY” is X⊗Y⊗Y applied to GHZ: −|GHZ⟩' },
    { kind: 'diagram', doc: 'XXX', equals: GHZ, gates: { X: 5 }, /* the GHZ preparation's two CNOT targets, plus three */ label: '(b) “XXX” has an X on all three wires, and still makes |GHZ⟩' },
    { kind: 'diagram', doc: 'Measure X, Y, Y', equals: ODD_MEASURED, label: '(c) “Measure X, Y, Y” gives only outcomes with an odd number of 1s' },
    { kind: 'choice', id: 'p1', label: '(d) Mermin’s contradiction',
      question: 'Suppose each qubit carried predetermined values ±1 for X and for Y, and a product of outcomes '
        + 'were the product of those values. XYY, YXY and YYX are −1 each, XXX is +1. What goes wrong?',
      options: [
        'Nothing: the four products can all be met by suitable ±1 values.',
        'Multiplying the XYY, YXY and YYX values gives the product of the three X values (each Y value appears twice, and squares to 1), so XXX would be −1, not +1.',
        'The values would have to be complex numbers.',
        'Only the XXX setting is ever measured.',
      ],
      answer: 1,
      explain: '(x_A y_B y_C)(y_A x_B y_C)(y_A y_B x_C) = x_A x_B x_C because every y appears twice. Predetermined values force x_A x_B x_C = (−1)³ = −1, but quantum theory says +1. PQP’s parity argument (§11.1.3) is the same computation: a value used twice cancels.',
      why: ['Try it: multiply the first three products together.', null, 'The outcomes of measurements are ±1, real.', 'All four settings are measured, in different runs; that is the point.'] },
  ],
  build() {
    const a = ghzCircuit('XYY');
    ghzCircuit('XXX'); ghzCircuit('Measure X, Y, Y');
    return withExercise(split('vertical', 0.5,
      leaf('Circuit Editor', { docId: a.id }),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: a.id }), leaf('Dirac Formula Editor', { docId: a.id, autoGenerate: false }))));
  },
});

exercises.push({
  title: 'The overall parity is odd',
  level: 1,
  summary: 'Fuse the four scenarios’ parity phases 0, π, π, π into one: π, odd (PQP p. 719).',
  features: ['proof-goal', 'rewrite-fuse', 'rule-fuse', 'node-x-spider', 'diagram-rewrite-buttons',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.1.2: in the four scenarios ZZZ, ZYY, YZY and YYZ the outcomes have definite parity — even, '
    + 'odd, odd, odd — drawn as red phase states 0, π, π, π. Their **overall parity** is a red spider joining all four '
    + '(p. 719).\n\n'
    + '- (a) In the proof **The overall parity is odd**, fuse the four phase states into the spider, one at a time, until one red state is left.\n'
    + '- (b) Answer the questions below.',
  done: 'The proof is solved and both questions are answered.',
  checks: [
    { kind: 'goal', proof: 'The overall parity is odd', label: '(a) The phases add up: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) Reading the phase as a bit',
      question: 'A red phase state with one leg and phase π is which bit, as a classical value?',
      options: ['0, up to a number', '1, up to a number', 'The uniform mixture of 0 and 1', 'It is not a basis state'],
      answer: 1,
      explain: 'The red spider with phase π and one leg is |+⟩ − |−⟩ = √2 |1⟩: phases 0 and π are the classical subgroup (10.69), the even and odd values.',
      why: ['That is the phase 0 state: |+⟩ + |−⟩ = √2 |0⟩.', null, 'It is a pure state, and a basis state up to √2.', 'Phases 0 and π give basis states; it is phases like π/2 that do not.'] },
    { kind: 'choice', id: 'p2', label: '(b) Another convention for Y',
      question: 'Some books measure Y with the phase −π/2 instead of π/2. Is the overall parity still odd?',
      options: ['No: it becomes even', 'Yes: the six Y phases add to −3π, which is π (mod 2π)', 'It depends on the GHZ state', 'The parities are no longer definite'],
      answer: 1,
      explain: 'Each odd scenario has two Y phases, −π/2 − π/2 = −π ≡ π, still odd; the total over the four scenarios is 0 + π + π + π ≡ π.',
      why: ['Add the phases: −π/2 twice is −π, and −π is π.', null, 'The GHZ state is the same; only the measurement phases changed.', 'Two Y phases still add to a multiple of π.'] },
  ],
  build() {
    const p = richProof('The overall parity is odd', { given: phasesInto([['', 'π', 'π', 'π']]), goal: phaseState('π') });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Phases on the GHZ legs',
  level: 2,
  summary: 'The settings’ phases fuse into the GHZ spider: only α + β + γ matters (§11.1.2).',
  features: ['proof-goal', 'rewrite-fuse', 'rule-fuse', 'diagram-thick', 'node-x-spider', 'node-white-dot',
    'diagram-label', 'dirac-linked', 'dirac-verify', 'diagram-doc-select', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.1.2 measures the doubled GHZ state (a thick red spider) on each leg after a thick red phase: '
    + 'α, β, γ. Phase 0 is PQP’s Z-measurement and π/2 its Y-measurement (p. 718).\n\n'
    + '- (a) In the proof **The phases fuse**, fuse the three phases into the GHZ spider.\n'
    + '- (b) The diagram **Scenario ZYY** is scenario ZZZ for now. Make it ZYY: type π/2 (as `π/2` or `pi/2`) as the phase of the second and third legs. Verify in the Dirac editor that only odd outcomes occur: '
    + '$\\tfrac12(|001\\rangle\\langle001| + |010\\rangle\\langle010| + |100\\rangle\\langle100| + |111\\rangle\\langle111|)$ (the doubled GHZ spider is not normalised).\n'
    + '- (c) Answer the question below.',
  done: 'The proof is solved, Scenario ZYY gives only odd outcomes, and the question is answered.',
  checks: [
    { kind: 'goal', proof: 'The phases fuse', label: '(a) The three phases fuse into one: the proof is solved' },
    { kind: 'diagram', doc: 'Scenario ZYY', equals: ODD3, nodes: { dot: ['', '', ''] }, label: '(b) “Scenario ZYY” is measured on all three legs, and every outcome has odd parity' },
    { kind: 'choice', id: 'p1', label: '(c) When the parity is definite',
      question: 'Take the setting Y, Z, Z: phases π/2, 0, 0. What can you say about its outcomes?',
      options: [
        'Their parity is always even.',
        'Their parity is always odd.',
        'The phases add to π/2, which is not 0 or π: the parity is not definite (each parity has probability ½).',
        'All three outcomes are equal.',
      ],
      answer: 2,
      explain: 'Only α + β + γ matters (a). The parity is definite exactly when the sum is in the classical subgroup {0, π} ((10.69)); π/2 is not.',
      why: ['That needs α + β + γ = 0.', 'That needs α + β + γ = π.', null, 'That is the Z basis picture of the green GHZ state, not this red one.'] },
  ],
  build() {
    const p = richProof('The phases fuse', { given: ghzScenario(['α', 'β', 'γ']), goal: ghzFused('α+β+γ') });
    const s = diagram('Scenario ZYY', ghzScenario(['', '', '']));
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5,
        leaf('Diagram Editor', { docId: s.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: s.id, autoGenerate: false }))));
  },
});

exercises.push({
  title: 'Four parties',
  level: 2,
  summary: 'A GHZ state of four qubits: which settings give odd parity, and which scenarios make a contradiction?',
  features: ['diagram-thick', 'node-x-spider', 'node-white-dot', 'diagram-label', 'dirac-linked', 'dirac-verify',
    'exercise-submit', 'exercise-choice'],
  statement: 'The GHZ–Mermin argument works for more parties. The diagram **Four parties** is the doubled red GHZ '
    + 'spider with four legs, a phase on each and a measurement on top, all phases 0 for now.\n\n'
    + '- (a) Choose Z (phase 0) or Y (phase π/2) on each leg so that every outcome has an **odd** number of 1s. Verify it in the Dirac editor against '
    + '$\\tfrac14(|0001\\rangle\\langle0001| + |0010\\rangle\\langle0010| + |0100\\rangle\\langle0100| + |1000\\rangle\\langle1000| + |0111\\rangle\\langle0111| + |1011\\rangle\\langle1011| + |1101\\rangle\\langle1101| + |1110\\rangle\\langle1110|)$.\n'
    + '- (b) Answer the questions below.',
  done: 'Four parties gives only odd outcomes, and both questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Four parties', equals: ODD4, nodes: { dot: ['', '', '', ''] }, label: '(a) “Four parties”: every outcome has odd parity' },
    { kind: 'choice', id: 'p1', label: '(b) Four Y’s',
      question: 'With Y on all four legs, what is the parity of the outcomes?',
      options: ['Always odd', 'Always even: 4 · π/2 = 2π = 0', 'Not definite', 'Always 0000'],
      answer: 1,
      explain: 'Four phases π/2 add to 2π, which is 0: the even-parity state.',
      why: ['Add the four phases: 2π is the same as 0.', null, 'The sum 2π is in the classical subgroup.', 'Even parity allows 0011, 1111, … too.'] },
    { kind: 'choice', id: 'p2', label: '(b) A four-party contradiction',
      question: 'A local model fixes z and y values for each of the four parties. Which set of four scenarios gives a GHZ contradiction, like PQP’s three-party one?',
      options: [
        'ZZZZ, YYYY, ZZYY, YYZZ',
        'ZZZZ, ZYYZ, YZYZ, YYZZ',
        'ZZYY, ZYZY, ZYYZ, YYYY',
        'Any four scenarios will do',
      ],
      answer: 1,
      explain: 'In ZZZZ, ZYYZ, YZYZ, YYZZ every value is used an even number of times (so a local model’s overall parity is even), while the quantum parities are even, odd, odd, odd: overall odd. It is PQP’s argument with Z always on the fourth party.',
      why: ['Every value is used twice, but the quantum parities are even, even, odd, odd: overall even. No contradiction.', null,
        'Count the uses: z_A appears in ZZYY, ZYZY and ZYYZ, three times. A value used an odd number of times does not cancel.',
        'The argument needs every value used an even number of times and an odd overall quantum parity.'] },
  ],
  build() {
    const s = diagram('Four parties', ghzScenario(['', '', '', '']));
    return withExercise(split('vertical', 0.55,
      leaf('Diagram Editor', { docId: s.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Dirac Formula Editor', { docId: s.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'The locality Spaghetti Monster',
  level: 2,
  summary: 'In a local model every value feeds the overall parity twice, so complementarity makes it even (§11.1.3).',
  features: ['proof-goal', 'rewrite-fuse', 'rewrite-hopf', 'rule-fuse', 'rule-hopf', 'rule-numbers', 'rule-evaluate',
    'proof-rule-note', 'node-z-spider', 'node-x-spider', 'diagram-rewrite-buttons', 'exercise-goal-progress',
    'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.1.3, the refined model (11.1): six predetermined values $z_A, y_A, z_B, y_B, z_C, y_C$ — here the six '
    + 'inputs, in that order — are copied (green spiders) into the four scenarios’ outcomes, whose parities (red spiders) '
    + 'go into the overall parity (the red spider on top). The numbers 16 and 2√2 make each red spider exactly XOR. '
    + 'PQP’s observation: every green spider has exactly two legs into the red ones.\n\n'
    + '- (a) In the proof **The overall parity of a local model is even**, show that the overall parity is 0 whatever the values. Fuse the top spider with one scenario’s spider at a time, and as soon as a green spider has two wires into it, disconnect them (complementarity, (10.49)). At the end, work out the numbers.\n'
    + '- (b) Answer the question below.',
  done: 'The proof is solved and the question is answered.',
  checks: [
    { kind: 'goal', proof: 'The overall parity of a local model is even', label: '(a) The overall parity is even: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) Why it is even',
      question: 'In bits, what does the disconnection by complementarity say?',
      options: [
        'A value XORed with itself is 0: each value enters the overall parity twice, so it drops out.',
        'Every value is 0.',
        'The values are random, so their parity averages to 0.',
        'The Y values are the negatives of the Z values.',
      ],
      answer: 0,
      explain: 'Copying v and XORing both copies gives v ⊕ v = 0. In the overall parity every one of the six values appears twice, so the result is 0 for every choice of values — for every hidden state.',
      why: [null, 'The values can be anything; the parity is 0 for all of them.', 'Nothing is random here: the parity is 0 for every single choice of values.', 'There is no such relation between them.'] },
  ],
  build() {
    const p = richProof('The overall parity of a local model is even', {
      given: d => overallParity(d, 'inputs'),
      goal: d => { deleted('inputs')(d); add(d, NT.STATE, 228, 200, { label: '0' }); },
      minSteps: 3,
    });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Drawing a contradiction',
  level: 3,
  summary: 'Suppose a local model reproduces the quantum parities; reach “odd = even” (§11.1.3).',
  features: ['proof-form-contradiction', 'proof-hypotheses', 'proof-premises', 'rule-hyp', 'rule-evaluate',
    'rule-numbers', 'proof-rule-note', 'proof-edit-step', 'proof-add-step', 'node-state', 'node-x-spider',
    'node-z-spider', 'proof-goal', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.1.3. A local model’s state is a probability distribution λ over the six values (11.2). Suppose it '
    + 'agrees with quantum theory:\n\n'
    + '- **H₁**: the four scenarios’ parities, computed from the copied values, are even, odd, odd, odd: |0⟩|1⟩|1⟩|1⟩ (quantum theory predicts these with certainty);\n'
    + '- **H₂**: λ is normalised: deleting all six values gives the number 1.\n\n'
    + '- (a) In the proof **Drawing a contradiction**, start from the first line, the state |1⟩ (the overall parity is odd, Exercise 11.3), and reach |0⟩, which the premise says cannot be: write |1⟩ as the overall parity of |0⟩|1⟩|1⟩|1⟩ (with the number 2√2), use H₁ backwards (select the four states, Use H₁ ←), then use Exercise 11.6 (a step checked with numbers, named), and finally H₂.\n'
    + '- (b) Answer the questions below.',
  done: 'The contradiction is reached and both questions are answered.',
  checks: [
    { kind: 'goal', proof: 'Drawing a contradiction', label: '(a) The contradiction is reached' },
    { kind: 'choice', id: 'p1', label: '(b) What was assumed',
      question: 'The contradiction shows that H₁ and H₂ cannot both hold. Which assumption of local realism is built into the picture rather than into H₁ or H₂?',
      options: [
        'That the outcome of each measurement on a system is a copy of a value fixed in advance on that system alone, whatever is measured on the others (locality and realism).',
        'That quantum theory is wrong.',
        'That the measurements are made in the Z basis only.',
        'That λ is a pure state.',
      ],
      answer: 0,
      explain: 'Each scenario’s outcome on system A is z_A or y_A, the same value whatever B and C measure: that is what the copy spiders say (PQP’s “common cause in the past”).',
      why: [null, 'The argument uses quantum theory’s predictions as true (H₁).', 'Z and Y are both measured, in different scenarios.', 'λ is any probability distribution; the proof never uses more than H₂.'] },
    { kind: 'choice', id: 'p2', label: '(b) Why steps by numbers are safe',
      question: 'H₁ is false. Why can the steps that do not use it still be checked with numbers?',
      options: [
        'Because H₁ is never used.',
        'Those steps are true equations for every λ: checking them by random substitution says nothing about H₁. The steps that use H₁ are checked as rule applications, picture for picture.',
        'Because numbers are always right.',
        'They cannot: the proof is unsound.',
      ],
      answer: 1,
      explain: 'Under a false supposition anything follows, so a step that uses H₁ is checked by replaying the rule; the other steps are ordinary equations of linear maps, and hold for every λ.',
      why: ['H₁ is used, once, backwards.', null, 'Random substitution is evidence for an equation that holds for all values; it is not about H₁.', 'Each step is a valid equation or a valid use of a hypothesis, so the reasoning is sound.'] },
  ],
  build() {
    const p = richProof('Drawing a contradiction', {
      form: 'contradiction', given: basis('1'),
      hypotheses: [[d => scenarioParities(d, 'lambda'), d => bits(d, ['0', '1', '1', '1'])],
        [deleted('lambda'), d => num(d, '1', 200, 240)]],
      premises: [{ name: 'Odd is not even', text: 'a bit that is certainly 1 is not a bit that is certainly 0', lhs: basis('1'), rhs: basis('0') }],
    });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Spiders in relations',
  level: 1,
  summary: 'The red spider’s non-zero entries are PQP’s relational parity spider (§11.2.1). Adapted from PQP Exercise 11.1.',
  features: ['diagram-doc-select', 'diagram-add-node', 'diagram-legs', 'diagram-draw-wire', 'node-x-spider', 'node-z-spider',
    'numbers-linked', 'numbers-colour-map', 'numbers-matrix', 'proof-goal', 'rewrite-hopf', 'rule-hopf',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.2.1: in the theory of relations there is only one ONB on a two-element set, yet there are spiders '
    + 'of two colours. The grey (here red) one relates bit strings with an **even** number of 1s. The Playground computes '
    + 'only with complex matrices, but going beyond PQP: the phase-free red spider’s matrix has non-negative entries, '
    + 'non-zero exactly where PQP’s relation holds.\n\n'
    + '- (a) In **XOR**, put a red spider with two inputs and one output. Look at its matrix: which entries are non-zero?\n'
    + '- (b) In **Parity state**, a red spider with no inputs and three outputs.\n'
    + '- (c) In the proof **Complementarity**, disconnect the green copy spider from the red one (complementarity, (10.49)). This is half of PQP Exercise 11.1, in linear maps.\n'
    + '- (d) Answer the questions below.',
  done: 'Both diagrams are built, the proof is solved and both questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'XOR', equals: '\\frac{1}{\\sqrt{2}}(|0\\rangle\\langle 00| + |0\\rangle\\langle 11| + |1\\rangle\\langle 01| + |1\\rangle\\langle 10|)', label: '(a) “XOR” is the red spider, two in, one out' },
    { kind: 'diagram', doc: 'Parity state', equals: '\\frac{1}{\\sqrt{2}}(|000\\rangle + |011\\rangle + |101\\rangle + |110\\rangle)', label: '(b) “Parity state” is the red spider with three outputs' },
    { kind: 'goal', proof: 'Complementarity', label: '(c) The copy and the parity disconnect: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(d) The relation',
      question: 'Reading the non-zero amplitudes of “Parity state”, which subset of three bits is PQP’s relational parity state?',
      options: ['{000, 111}', '{000, 011, 101, 110}', '{001, 010, 100, 111}', 'all eight strings'],
      answer: 1,
      explain: 'The strings with an even number of 1s: PQP p. 723.',
      why: ['That is the green (copy) spider’s state, GHZ.', null, 'Those have an odd number of 1s: that is the red spider with phase π.', 'The zero entries are part of the relation’s meaning: they are the pairs not related.'] },
    { kind: 'choice', id: 'p2', label: '(d) Why equations carry over',
      question: 'Why does an equation between phase-free green and red spiders, true for matrices (up to a positive number), stay true when each matrix is replaced by its pattern of non-zero entries?',
      options: [
        'Because every matrix is a relation.',
        'The entries are non-negative, so a sum of products is zero only if every product is zero: the non-zero pattern of a composite is the relational composite of the patterns.',
        'Because relations have complex numbers too.',
        'It does not carry over.',
      ],
      answer: 1,
      explain: 'With no negative or complex entries nothing can cancel. This is the book’s own observation, not PQP’s; it does not work once phases bring in minus signs — which is why PQP needs a separate theory, spek, to talk about phases.',
      why: ['A matrix is not a relation; its non-zero pattern is.', null, 'The numbers of relations are just “related or not”, the booleans.', 'Check one case: the copy then XOR in (c), as relations.'] },
  ],
  build() {
    const x = diagram('XOR', () => {}); diagram('Parity state', () => {});
    const p = richProof('Complementarity', {
      given: d => { const w = add(d, NT.IDENTITY, 200, 340); const z = add(d, NT.Z_SPIDER, 200, 270, { i: 1, o: 2 }); const r = add(d, NT.X_SPIDER, 200, 160, { i: 2, o: 1 }); wire(d, w, 0, z, 0); wire(d, z, 0, r, 0); wire(d, z, 1, r, 1); },
      goal: d => { const w = add(d, NT.IDENTITY, 200, 340); const z = add(d, NT.Z_SPIDER, 200, 280, { i: 1, o: 0 }); wire(d, w, 0, z, 0); add(d, NT.X_SPIDER, 200, 150, { i: 0, o: 1 }); num(d, '1/2', 300, 220); },
    });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: x.id, orientation: 'pqp' }), leaf('Numbers Editor', { docId: x.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Two phase groups',
  level: 2,
  summary: 'The phase π/2 has order 4 (Z₄); in spek every phase is its own inverse (Z₂ × Z₂), §11.2.3.',
  features: ['proof-goal', 'proof-form-witness', 'proof-relation', 'proof-add-step', 'rewrite-fuse', 'rewrite-identity-spider',
    'rule-fuse', 'rule-identity', 'node-x-spider', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.2.3 and Theorem 11.12: Clifford maps and Spekkens’ toy theory (spek) differ only in their phase '
    + 'group. The Clifford phases 0, π/2, π, −π/2 form $\\mathbb{Z}_4$; spek’s phases are pairs (a, b) with a, b ∈ {0, π}, '
    + 'added elementwise: $\\mathbb{Z}_2 \\times \\mathbb{Z}_2$.\n\n'
    + '- (a) In the proof **Four quarter turns**, fuse the four red π/2 spiders and remove what is left: X(π/2) four times is the plain wire.\n'
    + '- (b) In the witness **Not order 2**, D₁ is X(π/2) twice. Add D₂, the plain wire (＋ Step, then delete the spiders), and set the relation to ≠: a concrete counterexample to “π/2 + π/2 = 0”.\n'
    + '- (c) Answer the questions below.',
  done: 'Both proofs are solved and both questions are answered.',
  checks: [
    { kind: 'goal', proof: 'Four quarter turns', label: '(a) X(π/2)⁴ is the plain wire: the proof is solved' },
    { kind: 'goal', proof: 'Not order 2', label: '(b) The witness checks' },
    { kind: 'proof', proof: 'Not order 2', status: 'ok', first: 'X', label: '(b) … and its first diagram is still X(π/2) twice (the X gate)' },
    { kind: 'choice', id: 'p1', label: '(c) spek arithmetic',
      question: 'In spek, what is (0, π) + (0, π)?',
      options: ['(0, π)', '(0, 2π), a new phase', '(0, 0)', '(π, π)'],
      answer: 2,
      explain: 'Elementwise: 0 + 0 = 0 and π + π = 2π = 0. Every element of Z₂ × Z₂ added to itself gives (0, 0).',
      why: ['Add the second entries: π + π.', 'Each entry lives in {0, π}, with 2π = 0.', null, 'The first entries are 0 + 0.'] },
    { kind: 'choice', id: 'p2', label: '(c) The difference',
      question: 'What does Z₄ have that Z₂ × Z₂ lacks?',
      options: ['More elements', 'An element y with y + y ≠ 0 (π/2 + π/2 = π): an element of order 4', 'A zero element', 'Commutativity'],
      answer: 1,
      explain: 'Both have four elements and are commutative. In Z₂ × Z₂ every element has order 1 or 2; in Z₄ the element π/2 has order 4 — (a) and (b).',
      why: ['Both have four.', null, 'Both have one.', 'Both are commutative (PQP p. 729).'] },
  ],
  build() {
    const a = richProof('Four quarter turns', { given: xColumn(['π/2', 'π/2', 'π/2', 'π/2']), goal: plainWire });
    const w = richProof('Not order 2', { form: 'witness', given: xColumn(['π/2', 'π/2']) });
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: a.id, selected: 0 }),
      leaf('Proof Editor', { proofId: w.id, selected: 0 })));
  },
});

exercises.push({
  title: 'No contradiction in spek',
  level: 3,
  summary: 'The overall parity is 6y for the Y phase y: π in quantum theory, (0, 0) in spek (§11.2.5).',
  features: ['proof-goal', 'rewrite-fuse', 'rule-fuse', 'node-x-spider', 'diagram-label', 'diagram-rewrite-buttons',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §11.2.5 replays the GHZ–Mermin argument in spek, with the Y-measurement phase (0, π). Write y for the '
    + 'Y phase of whichever theory. By (10.61), each scenario’s parity phase is the sum of its three measurement phases; the '
    + 'overall parity is the sum of all twelve.\n\n'
    + '- (a) In the proof **The overall parity is 6y**, the twelve phases of the scenarios ZZZ, ZYY, YZY, YYZ (0 for Z, the symbol y for Y) feed one red spider per scenario, and those the overall parity. Fuse until one phase state is left: 6y. The proof is checked for every value of y.\n'
    + '- (b) Answer the questions below.',
  done: 'The proof is solved and all three questions are answered.',
  checks: [
    { kind: 'goal', proof: 'The overall parity is 6y', label: '(a) The twelve phases add to 6y: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) In spek',
      question: 'In spek, y = (0, π). What is 6y, and what does it mean?',
      options: ['(0, π): odd, a contradiction', '(0, 0): even — exactly what a local model gives, so no contradiction', '(π, π): undefined', '6y cannot be formed in spek'],
      answer: 1,
      explain: 'Pairs of (0, π) cancel, so 6y = (0, 0) (PQP p. 736): the overall parity is even, as the Spaghetti Monster says any local model gives.',
      why: ['(0, π) + (0, π) is already (0, 0).', null, 'It is defined: add elementwise.', 'Phases add in spek too (Z₂ × Z₂).'] },
    { kind: 'choice', id: 'p2', label: '(b) What the argument needs',
      question: 'For a GHZ–Mermin contradiction the odd scenarios need 2y = π (definite, odd parity), so that 6y = 3π = π. Which phase group allows that?',
      options: ['Only one with an element y of order 4, like Z₄ (y = π/2)', 'Any group of four elements', 'Z₂ × Z₂', 'No group: the argument is wrong'],
      answer: 0,
      explain: 'In Z₂ × Z₂, 2y = 0 for every y, so no scenario with two Y’s is odd. PQP’s summary point 5: non-locality is tied to the phase group containing Z₄.',
      why: [null, 'Z₂ × Z₂ also has four elements.', 'There 2y = (0, 0) for every y.', 'It is a sound proof in quantum theory (Exercise 11.7).'] },
    { kind: 'choice', id: 'p3', label: '(b) Why spek is local',
      question: 'Why could no argument at all show spek to be non-local (PQP p. 736)?',
      options: [
        'Its states are knowledge (epistemic states: sets of possible ontic states, like Dave hidden in one of four boxes); the ontic states themselves are hidden variables that fix every outcome locally.',
        'Because spek has no entangled states.',
        'Because spek has no measurements.',
        'Because spek’s numbers are booleans.',
      ],
      answer: 0,
      explain: 'spek is built so that a local realistic refinement always exists: the underlying ontic state.',
      why: [null, 'spek has non-separable states (PQP p. 737).', 'Doubling spek encodes measurements (Example 11.9).', 'That difference can be adjusted away (Remark 11.4).'] },
  ],
  build() {
    const groups = [['', '', ''], ['', 'y', 'y'], ['y', '', 'y'], ['y', 'y', '']];
    const p = richProof('The overall parity is 6y', { given: phasesInto(groups), goal: phaseState('6y') });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

export default {
  number: 11,
  title: 'Quantum foundations',
  page: 'ch11.html',
  demos,
  exercises,
};

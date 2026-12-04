/**
 * Chapter 12 — Quantum computation (PQP ch. 12): its demos and exercise starters.
 *
 * Text: textbook/ch12.html. PQP numbers are checked against the authors' PDF
 * (printed pages 741–803; the citation sheet is pqp-ch12-notes.md). PQP draws
 * Z spiders white and X spiders grey; the Playground draws them green and red.
 * In the Circuit Editor, P(α) is PQP's Z-phase α, |0⟩⟨0| + e^{iα}|1⟩⟨1|, and
 * XP(α) its X-phase α, H P(α) H.
 *
 * Most of this chapter is circuits. A circuit that measures or discards is a
 * quantum process (doubled), so a check of it ignores global phases: measured
 * outcomes are checked as a probability distribution (|11⟩, ½|00⟩ + ½|10⟩),
 * and a process with open inputs as ρ ↦ U ρ U†. Symbolic phases (α, β) are
 * checked for random values.
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, copyInto,
  NT, Tensor, derivedDiagram,
} from '../demo-kit.mjs';

/* ---------------- Little pieces ---------------- */

const mat = rows => Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));
const NOT = mat([[0, 1], [1, 0]]);            // f(x) = 1 − x
const ONE = mat([[0, 0], [1, 1]]);            // f(x) = 1 for both x (rows are outputs)
const num = (d, label, x, y) => add(d, NT.SCALAR, x, y, { label });
const inWire = (d, x, y) => add(d, NT.IDENTITY, x, y);

/** Group steps start…end of a circuit into one collapsed, labelled box (a stable id, no undo step). */
function group(c, start, end, label, id) {
  const g = c.groupSteps(start, end, label);
  g.id = id;
  c.groups = c.groups.map(x => (x === g ? g : x));
  c._undoStack = [];
  return g;
}

/**
 * PQP's oracle U_f (Prop. 12.15, p. 764): the Z spider copies the input; one copy goes out, the other
 * into the box f; f's output is XORed (the X spider, times √2) into the second input.
 * s0, s1: states plugged into the two inputs (or open wires).
 */
const oracle = (tensor, s0, s1) => d => {
  const x = s0 ? add(d, NT.STATE, 140, 390, { label: s0 }) : inWire(d, 140, 390);
  const y = s1 ? add(d, NT.STATE, 270, 390, { label: s1 }) : inWire(d, 270, 390);
  const z = add(d, NT.Z_SPIDER, 140, 310, { i: 1, o: 2 }), f = add(d, NT.MORPHISM, 200, 235, { label: 'f', tensor });
  const xs = add(d, NT.X_SPIDER, 270, 160, { i: 2, o: 1 }), o = inWire(d, 140, 80), o2 = inWire(d, 270, 80);
  wire(d, x, 0, z, 0); wire(d, z, 0, o, 0); wire(d, z, 1, f, 0); wire(d, f, 0, xs, 0); wire(d, y, 0, xs, 1); wire(d, xs, 0, o2, 0);
  num(d, '√2', 350, 235);
};

/** CZ as PQP Def. 12.3 draws it: a Z spider on each wire, joined through an H; times √2 to match the circuit gate. */
const czZX = d => {
  const i0 = inWire(d, 140, 330), i1 = inWire(d, 260, 330);
  const z0 = add(d, NT.Z_SPIDER, 140, 220, { i: 1, o: 2 }), h = add(d, NT.HADAMARD, 200, 220), z1 = add(d, NT.Z_SPIDER, 260, 220, { i: 2, o: 1 });
  const o0 = inWire(d, 140, 110), o1 = inWire(d, 260, 110);
  wire(d, i0, 0, z0, 0); wire(d, z0, 0, o0, 0); wire(d, z0, 1, h, 0); wire(d, h, 0, z1, 0); wire(d, i1, 0, z1, 1); wire(d, z1, 0, o1, 0);
  num(d, '√2', 340, 220);
};
/** The same CZ with the two wires swapped before and after (it is symmetric). */
const czSwapped = d => {
  const i0 = inWire(d, 140, 400), i1 = inWire(d, 260, 400), s1 = add(d, NT.SWAP, 200, 320);
  const z0 = add(d, NT.Z_SPIDER, 140, 220, { i: 1, o: 2 }), h = add(d, NT.HADAMARD, 200, 220), z1 = add(d, NT.Z_SPIDER, 260, 220, { i: 2, o: 1 });
  const s2 = add(d, NT.SWAP, 200, 120), o0 = inWire(d, 140, 40), o1 = inWire(d, 260, 40);
  wire(d, i0, 0, s1, 0); wire(d, i1, 0, s1, 1); wire(d, s1, 0, z0, 0); wire(d, s1, 1, z1, 1);
  wire(d, z0, 1, h, 0); wire(d, h, 0, z1, 0); wire(d, z0, 0, s2, 0); wire(d, z1, 0, s2, 1); wire(d, s2, 0, o0, 0); wire(d, s2, 1, o1, 0);
  num(d, '√2', 340, 220);
};
const twoWires = d => { inWire(d, 140, 220); inWire(d, 260, 220); };

/** A graph state on a line of three, drawn as PQP Def. 9.120 does: phase-free Z spiders, one output each, an H on each edge. */
const lineGraphZX = d => {
  const z0 = add(d, NT.Z_SPIDER, 120, 330, { i: 0, o: 2 }), h01 = add(d, NT.HADAMARD, 170, 280);
  const z1 = add(d, NT.Z_SPIDER, 220, 230, { i: 1, o: 2 }), h12 = add(d, NT.HADAMARD, 270, 180), z2 = add(d, NT.Z_SPIDER, 320, 130, { i: 1, o: 1 });
  const o0 = inWire(d, 120, 60), o1 = inWire(d, 220, 60), o2 = inWire(d, 320, 60);
  wire(d, z0, 0, o0, 0); wire(d, z0, 1, h01, 0); wire(d, h01, 0, z1, 0); wire(d, z1, 0, o1, 0); wire(d, z1, 1, h12, 0); wire(d, h12, 0, z2, 0); wire(d, z2, 0, o2, 0);
  num(d, '1/√2', 400, 200);
};

/* Formulas the checks compare with (Dirac LaTeX, as the Dirac Formula Editor reads it) */
const ZA = '(|0\\rangle\\langle 0| + e^{i\\alpha}|1\\rangle\\langle 1|)';                 // Z(α), PQP's Z-phase α
const XB = '(|+\\rangle\\langle +| + e^{i\\beta}|-\\rangle\\langle -|)';                   // X(β) = H Z(β) H
const LINE3 = '\\frac{1}{2\\sqrt{2}}(|000\\rangle + |001\\rangle + |010\\rangle - |011\\rangle + |100\\rangle + |101\\rangle - |110\\rangle + |111\\rangle)';
const TRIANGLE = '\\frac{1}{2\\sqrt{2}}(|000\\rangle + |001\\rangle + |010\\rangle - |011\\rangle + |100\\rangle - |101\\rangle - |110\\rangle - |111\\rangle)';

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp12-tour',
  anchor: 'playground',
  name: '12.0 A first quantum algorithm',
  description: 'The workbook for Chapter 12’s walkthrough: Deutsch’s algorithm on one bit. The oracle U_f is a group '
    + '(one labelled box; double-click to look inside), a bookmark π₁ shows the state just after it, the top wire is '
    + 'measured in the X basis and the bottom one discarded. The Numbers Editor shows the outcome’s probability, the '
    + 'Amplitude Viewer the state at the bookmark, and the Diagram Editor the circuit as a (doubled) ZX diagram (PQP §12.2).',
  features: ['circuit-group', 'circuit-bookmark', 'circuit-measure', 'circuit-outputs', 'circuit-inputs', 'circuit-show-diagram',
    'link-circuit-diagram', 'numbers-outcomes', 'amp-follows-bookmark', 'amp-circles', 'gate-h', 'gate-x', 'circuit-control'],
  build() {
    // f(x) = NOT x: U_f |x⟩|y⟩ = |x⟩|y ⊕ x ⊕ 1⟩ — balanced, so the measured bit is 1
    const c = circuit('Deutsch’s algorithm', 2, [[0, 0, 'ctrl'], [0, 1, 'X'], [1, 1, 'X'], [2, 0, 'H'], [3, 0, 'measure']], ['+', '-']);
    c.setOutput(1, 'discard');
    group(c, 0, 1, 'U_f', 'g-tour-uf');
    c.addBookmark(2); c.showBookmark(null); c._undoStack = [];
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(c).id, orientation: 'pqp', view: { fitted: true } })),
      split('vertical', 0.5, leaf('Numbers Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })));
  },
});

demos.push({
  id: 'pqp12-gates',
  anchor: 'sec-12-1',
  name: '12.1 Gates as ZX diagrams',
  description: 'PQP §12.1: the CZ gate as a Z spider, an H and a Z spider (Def. 12.3), which is plainly symmetric in its '
    + 'two wires (a proof); and the controlled phase CZ(α) built from two CNOTs and phase gates α/2, α/2 and −α/2 '
    + '(PQP (12.9), Exercise 12.8), checked against diag(1, 1, 1, e^{iα}) for random α.',
  features: ['node-z-spider', 'node-hadamard', 'node-swap', 'proof-check', 'gate-z-phase', 'circuit-control', 'gate-x',
    'dirac-verify', 'numbers-matrix'],
  build() {
    const cz = diagram('CZ (Def. 12.3)', czZX);
    proof('CZ is symmetric', [
      { build: czZX },
      { build: czSwapped, relation: '=', note: 'swap the wires before and after: the spiders don’t care which leg is which' },
    ]);
    const cza = circuit('CZ(α) from CNOTs (12.9)', 2,
      [[0, 0, 'P', 'α/2'], [0, 1, 'P', 'α/2'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 1, 'P', '-α/2'], [3, 0, 'ctrl'], [3, 1, 'X']], []);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: cz.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: cz.id })),
      split('vertical', 0.5, leaf('Circuit Editor', { docId: cza.id }), leaf('Dirac Formula Editor', { docId: cza.id })));
  },
});

demos.push({
  id: 'pqp12-algorithms',
  anchor: 'sec-12-2',
  name: '12.2 Oracles and quantum search',
  description: 'PQP §12.2: the oracle U_f for the constant function f(x) = 1, drawn as PQP draws it (Prop. 12.15): copy, '
    + 'f, XOR. With |i⟩ and |0⟩ in it computes f(i); with |+⟩ and |−⟩ in, f’s value comes out as a sign on the input '
    + '(phase kickback). And Grover’s search on three qubits, with the marked string 101: bookmarks after one and two '
    + 'rounds show the probability of the marked string growing.',
  features: ['node-box', 'node-z-spider', 'node-x-spider', 'node-state', 'dirac-verify', 'circuit-bookmark', 'circuit-group',
    'circuit-measure', 'numbers-outcomes', 'amp-follows-bookmark', 'amp-circles'],
  build() {
    const u = diagram('The oracle U_f', oracle(ONE));
    diagram('U_f on |1⟩ and |0⟩', oracle(ONE, '1', '0'));
    diagram('Phase kickback', oracle(ONE, '+', '-'));
    // Grover, n = 3, marked 101; the ancilla q3 starts in |−⟩ (PQP's X-π state) and is discarded
    const H3 = t => [[t, 0, 'H'], [t, 1, 'H'], [t, 2, 'H']];
    const X3 = t => [[t, 0, 'X'], [t, 1, 'X'], [t, 2, 'X']];
    const round = t => [
      [t, 0, 'ctrl'], [t, 1, 'actrl'], [t, 2, 'ctrl'], [t, 3, 'X'],                         // the oracle: marks 101
      ...H3(t + 1), ...X3(t + 2), [t + 3, 0, 'ctrl'], [t + 3, 1, 'ctrl'], [t + 3, 2, 'Z'], ...X3(t + 4), ...H3(t + 5),   // d
    ];
    const g = circuit('Grover, three qubits', 4, [...H3(0), ...round(1), ...round(7), [13, 0, 'measure'], [13, 1, 'measure'], [13, 2, 'measure']], ['0', '0', '0', '-']);
    g.setOutput(3, 'discard');
    group(g, 1, 1, 'U_f', 'g-grover-uf1'); group(g, 2, 6, 'd', 'g-grover-d1');
    group(g, 7, 7, 'U_f', 'g-grover-uf2'); group(g, 8, 12, 'd', 'g-grover-d2');
    g.addBookmark(7); g.addBookmark(13); g.showBookmark(7); g._undoStack = [];
    return split('horizontal', 0.5,
      split('vertical', 0.55, leaf('Diagram Editor', { docId: u.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: u.id })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: g.id }),
        split('horizontal', 0.5, leaf('Amplitude Viewer', { docId: g.id }), leaf('Numbers Editor', { docId: g.id }))));
  },
});

demos.push({
  id: 'pqp12-mbqc',
  anchor: 'sec-12-3',
  name: '12.3 Graph states and measurement',
  description: 'PQP §12.3: a graph state on a line of three qubits, made by a circuit (|+⟩ on every wire, a CZ for each '
    + 'edge) and drawn as PQP Def. 9.120 draws it; and one step of measurement-based computing, not yet corrected: the '
    + 'first qubit is measured in the Xα basis (a phase P(α), then H, then measure). The Amplitude Viewer, split by '
    + 'outcome, shows what is left on the second qubit for each outcome: the two differ by an X, the “error” of PQP §12.3.2.',
  features: ['circuit-inputs', 'circuit-control', 'gate-z', 'gate-z-phase', 'gate-h', 'circuit-measure', 'circuit-show-diagram',
    'node-z-spider', 'node-hadamard', 'amp-split-outcome', 'amp-circles', 'dirac-verify'],
  build() {
    const line = circuit('Graph state on a line', 3, [[0, 0, 'ctrl'], [0, 1, 'Z'], [1, 1, 'ctrl'], [1, 2, 'Z']], ['+', '+', '+']);
    diagram('Graph state on a line (Def. 9.120)', lineGraphZX);
    const step = circuit('One step, uncorrected', 2, [[0, 0, 'ctrl'], [0, 1, 'Z'], [1, 0, 'P', 'π/4'], [2, 0, 'H'], [3, 0, 'measure']], ['+', '+']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: line.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(line).id, orientation: 'pqp', view: { fitted: true } })),
      split('vertical', 0.5, leaf('Circuit Editor', { docId: step.id }), leaf('Amplitude Viewer', { docId: step.id })));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'A circuit as a ZX diagram',
  level: 1,
  summary: 'Two CNOTs in a row, as spiders: fuse, disconnect, and they are two plain wires (§12.1.1).',
  statement: 'PQP §12.1.1: a circuit is a ZX diagram, and once it is one you may forget which spiders came from which '
    + 'gate. A CNOT is a Z spider on the control joined to an X spider on the target (with a number √2).\n\n'
    + '- (a) Open the circuit **CNOT, then CNOT** and press ◇ Diagram to see its ZX diagram.\n'
    + '- (b) The proof **Two CNOTs are nothing** starts from that diagram and ends with two plain wires. Fill in the steps with the one-click rewrites in the step’s rewrite row (select spiders and see which rules apply).\n'
    + '- (c) PQP’s own example in §12.1.1 is bigger, and it needs one rule the rewrite row does not have yet. Answer the question below.',
  done: 'The proof’s chain is all ✓, and (c) is answered.',
  checks: [
    { kind: 'goal', proof: 'Two CNOTs are nothing', label: '(b) CNOT ∘ CNOT = two wires: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(c) The missing rule',
      question: 'PQP simplifies the circuit of §12.1.1 by spotting a 4-cycle of spiders and rewriting it. Which rule is that (PQP §12.1.1, p. 745)?',
      options: ['Spider fusion', 'Strong complementarity (the bialgebra rule)', 'Colour change', 'Complementarity: two wires between a Z and an X spider disconnect'],
      answer: 1,
      explain: 'Strong complementarity turns a square of alternating Z and X spiders into a Z–X pair, or back. You used plain complementarity in (b); its stronger cousin is not one of the Playground’s rewrites yet.',
      why: ['Fusion joins spiders of one colour; a 4-cycle alternates colours.', null, 'Colour change swaps green and red with H on every leg; it does not shrink a cycle.', 'That is the rule you used in (b): it removes a double wire, not a cycle of four.'] },
  ],
  ungraded: [],
  features: ['circuit-show-diagram', 'link-circuit-diagram', 'proof-goal', 'proof-edit-step', 'proof-add-step', 'diagram-rewrite-buttons',
    'rewrite-fuse', 'rewrite-hopf', 'rewrite-identity-spider', 'rewrite-numbers', 'exercise-choice'],
  build() {
    const c = circuit('CNOT, then CNOT', 2, [[0, 0, 'ctrl'], [0, 1, 'X'], [1, 0, 'ctrl'], [1, 1, 'X']], []);
    const p = richProof('Two CNOTs are nothing', { given: copyInto(derivedDiagram(c)), goal: twoWires });
    return withExercise(split('vertical', 0.4,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'CZ from a CNOT',
  level: 1,
  summary: 'H on both sides of a CNOT’s target is CZ: a colour change in pictures (Def. 12.3).',
  statement: 'PQP §12.1.2 builds the **CZ gate** from a CNOT by putting an H on the target wire before and after it, and '
    + 'then uses colour change to turn the red spider green: the result is a green spider on each wire, joined through '
    + 'an H (Def. 12.3).\n\n'
    + '- (a) In the circuit **CZ, from a CNOT**, add the two H gates to the target wire. Check in the Dirac editor that it is `\\operatorname{CZ}`.\n'
    + '- (b) Prove it in pictures, in the proof **H, CNOT, H = CZ**: change the red spider’s colour, then cancel the H pairs.\n'
    + '- (c) Which of the two wires is the control of a CZ?',
  done: 'The circuit is CZ, the proof is solved through a colour change, and (c) is answered.',
  checks: [
    { kind: 'diagram', doc: 'CZ, from a CNOT', equals: '\\operatorname{CZ}', label: '(a) “CZ, from a CNOT” is the CZ gate' },
    { kind: 'diagram', doc: 'CZ, from a CNOT · diagram', equals: '\\operatorname{CZ}', nodes: { hadamard: ['', ''], 'x-spider': [''] }, label: '(a) … made from the CNOT and two H gates' },
    { kind: 'goal', proof: 'H, CNOT, H = CZ', stepHas: { 'z-spider': 2, hadamard: 3 },
      stepHint: 'Solved, but not through a colour change: one of your steps should have two green spiders and the H boxes it brings',
      label: '(b) H, CNOT, H = CZ: the proof is solved, by colour change' },
    { kind: 'choice', id: 'p1', label: '(c) Control and target',
      question: 'In the ZX picture of CZ, which wire is the control?',
      options: ['The left one: the circuit drew the control there', 'The right one: it had the CNOT’s target', 'Either: the picture is the same with the wires swapped, so CZ acts on both alike', 'Neither: CZ is not controlled'],
      answer: 2,
      explain: 'Two green spiders and an H between them look the same either way round, so CZ is symmetric; the circuit’s control dot is just a way of drawing it. The demo 12.1 proves it.',
      why: ['Swap the wires in the picture: does anything change?', 'Swap the wires in the picture: does anything change?', null, 'On |1⟩|1⟩ it gives −1: it does something only when both wires are 1.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'gate-h', 'dirac-verify', 'proof-goal', 'diagram-rewrite-buttons', 'rewrite-colour-change', 'rewrite-hh',
    'proof-edit-step', 'exercise-choice'],
  build() {
    const c = circuit('CZ, from a CNOT', 2, [[0, 0, 'ctrl'], [0, 1, 'X']], []);
    const given = circuit('H, CNOT, H (for the proof)', 2, [[0, 1, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 1, 'H']], []);
    const p = richProof('H, CNOT, H = CZ', { given: copyInto(derivedDiagram(given)), goal: czZX });
    return withExercise(split('vertical', 0.4,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'An oracle, and phase kickback',
  level: 1,
  summary: 'PQP’s oracle U_f (copy, f, XOR): it computes f, and with |−⟩ in it writes f as a sign (Prop. 12.15).',
  statement: 'PQP §12.2.1 turns a function f into a unitary, the **oracle** $U_f$ (Prop. 12.15): copy the input with a '
    + 'Z spider, feed one copy to f, and XOR f’s answer into a second input with an X spider. The diagram **U_f** is this '
    + 'oracle for the one-bit function f(x) = NOT x (the box f holds its matrix).\n\n'
    + '- (a) In **U_f on 0 and 0**, plug the states 0 and 0 into the two inputs of a copy of U_f. Which number does the second output carry?\n'
    + '- (b) In **U_f on + and −**, plug in + and − instead. Verify in the Dirac editor what comes out: where has f’s value gone?\n'
    + '- (c) Why must the two spiders be of different colours? Answer below.',
  done: 'Both diagrams are U_f with the asked-for states plugged in, and (c) is answered.',
  checks: [
    { kind: 'diagram', doc: 'U_f on 0 and 0', equals: '|0\\rangle \\otimes |1\\rangle', nodes: { state: ['0', '0'], morphism: ['f'] }, label: '(a) “U_f on 0 and 0” is U_f with 0 and 0 plugged in' },
    { kind: 'diagram', doc: 'U_f on + and −', equals: '-|-\\rangle \\otimes |-\\rangle', nodes: { state: ['+', '-'], morphism: ['f'] }, label: '(b) “U_f on + and −” is U_f with + and − plugged in' },
    { kind: 'choice', id: 'p1', label: '(c) Why complementary spiders',
      question: 'PQP Prop. 12.15: the map built this way is unitary for every function f exactly when its two spiders are complementary. Why does that matter?',
      options: ['It doesn’t: any two spiders would do', 'A unitary is what a quantum computer can run, and most functions f are not unitary themselves; complementary spiders are what makes U_f unitary for every f', 'It makes U_f symmetric', 'It makes U_f its own transpose'],
      answer: 1,
      explain: 'f itself, as a linear map, is unitary only if it is a bijection (p. 762). The oracle adds an extra input and output so that it is always unitary, and Prop. 12.15 says that works exactly with a complementary pair, such as Z and X.',
      why: ['Try f a plain wire with two green spiders: you get a map that is not unitary (the proof of Prop. 12.15).', null, 'Unitarity, not symmetry, is the point.', 'Unitarity, not transposes, is the point.'] },
  ],
  ungraded: ['(a) the number on the second output', '(b) where f’s value went'],
  features: ['diagram-copy-paste', 'node-state', 'diagram-draw-wire', 'diagram-label', 'node-box', 'dirac-verify', 'numbers-matrix', 'exercise-choice'],
  build() {
    const u = diagram('U_f', oracle(NOT));
    diagram('U_f on 0 and 0', () => {}); diagram('U_f on + and −', () => {});
    return withExercise(split('vertical', 0.55,
      leaf('Diagram Editor', { docId: u.id, orientation: 'pqp', view: { fitted: true } }),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: u.id, autoGenerate: false }), leaf('Numbers Editor', { docId: u.id }))));
  },
});

exercises.push({
  title: 'Any one-qubit gate from phases',
  level: 2,
  summary: 'The Euler decomposition: H is an X phase, a Z phase and an X phase (Prop. 9.99); with CNOT, everything (Thm 12.14).',
  statement: 'PQP Prop. 9.99, used in §12.1.2–12.1.3: every single-qubit unitary, as a *quantum* map (so up to a global '
    + 'phase), is an X phase α, then a Z phase β, then an X phase γ. In the Circuit Editor the X phase is **X(θ)** and the '
    + 'Z phase **Z(θ)**.\n\n'
    + '- (a) In the circuit **H from phases**, put an X(α), a Z(β) and an X(γ) on the top wire, in that order, so that it is the Hadamard. The bottom wire is there only to be discarded: that makes the circuit a quantum process, which does not see global phases, as Prop. 9.99 needs. Verify in the Dirac editor with `\\rho \\mapsto H \\rho H`.\n'
    + '- (b) Is there a choice of the three angles in which one of them is 0? Why can a gate never need more than three?\n'
    + '- (c) Answer the question below about Theorem 12.14.',
  done: 'The circuit is ρ ↦ HρH, built from three phase gates, and (c) is answered.',
  checks: [
    { kind: 'diagram', doc: 'H from phases', equals: '\\rho \\mapsto H \\rho H', label: '(a) “H from phases” is the Hadamard, as a quantum process' },
    // the circuit's own diagram (it follows the circuit): no H box in it, so it is made of phase gates
    { kind: 'diagram', doc: 'H from phases · diagram', equals: '\\rho \\mapsto H \\rho H', nodes: { hadamard: [] }, label: '(a) … and it is built from phase gates, with no H gate' },
    { kind: 'choice', id: 'p1', label: '(c) What universality needs',
      question: 'Theorem 12.14 says every n-qubit unitary can be built from phase gates and one more gate. Which, and why can’t one-qubit gates alone do it?',
      options: ['H: one-qubit gates are enough', 'CNOT: gates on one qubit each can never entangle, and most unitaries do', 'SWAP: it lets one-qubit gates reach every wire', 'Measurement'],
      answer: 1,
      explain: 'Gates that each act on one wire make a product of one-wire gates, which sends product states to product states. CNOT (or CZ) entangles, and with the phases it is enough (PQP §12.1.3, Thm 12.14).',
      why: ['H is one of the one-qubit gates (and itself made of phases, as in (a)).', null, 'A swap of product states is still a product state: no entanglement.', 'Theorem 12.14 is about unitaries, which a measurement is not.'] },
  ],
  ungraded: ['(b) a zero angle, and why three'],
  features: ['circuit-place-gates', 'gate-x-phase', 'gate-z-phase', 'diagram-label', 'circuit-outputs', 'dirac-verify', 'dirac-familiar-pqp', 'exercise-choice'],
  build() {
    const c = circuit('H from phases', 2, [], ['open', '0']);
    c.setOutput(1, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.5,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false })));
  },
});

/** Deutsch–Jozsa starters: an oracle on q0, q1 (inputs) and q2 (the answer wire), as a group. */
const djOracles = {
  A: [[0, 2, 'X']],                                           // constant: f = 1
  B: [[0, 0, 'ctrl'], [0, 2, 'X'], [1, 1, 'ctrl'], [1, 2, 'X']], // balanced: f = x₀ ⊕ x₁
  C: [[0, 1, 'ctrl'], [0, 2, 'X']],                            // balanced: f = x₁
};

exercises.push({
  title: 'Deutsch–Jozsa on two bits',
  level: 2,
  summary: 'One query tells a constant f from a balanced one: build the algorithm round three oracles (§12.2.2).',
  statement: 'PQP §12.2.2, the **Deutsch–Jozsa algorithm**: f takes n bits to one bit and is promised to be either '
    + '*constant* or *balanced* (0 on exactly half the inputs). Feed $|+\\rangle$ into every input of the oracle and '
    + '$|-\\rangle$ (PQP’s X-π state) into its answer wire, then measure the inputs in the X basis (H, then measure). '
    + 'The outcome 0…0 means constant (12.16); any other outcome, balanced (12.17).\n\n'
    + '- (a) The circuits **DJ with f_A**, **DJ with f_B** and **DJ with f_C** each hold an oracle for a two-bit function (the box U_f). Around each, build the algorithm: the inputs start at |0⟩, |0⟩ and |1⟩, and the answer wire is already discarded. Build it once, then copy the gates (⌘C, ⌘V) to the other two.\n'
    + '- (b) Read each outcome in the Numbers Editor. Which f is constant? Answer below.\n'
    + '- (c) Classically, how many queries of f would you need to be sure, with two input bits? (PQP p. 770.)',
  done: 'All three circuits run the algorithm (each gives its outcome with certainty), and (b) is answered.',
  checks: [
    { kind: 'diagram', doc: 'DJ with f_A', equals: '|00\\rangle', label: '(a) “DJ with f_A” runs Deutsch–Jozsa' },
    { kind: 'diagram', doc: 'DJ with f_B', equals: '|11\\rangle', label: '(a) “DJ with f_B” runs Deutsch–Jozsa' },
    { kind: 'diagram', doc: 'DJ with f_C', equals: '|01\\rangle', label: '(a) “DJ with f_C” runs Deutsch–Jozsa' },
    { kind: 'choice', id: 'p1', label: '(b) Which is constant',
      question: 'Which of the three functions is constant?',
      options: ['f_A', 'f_B', 'f_C', 'None of them'],
      answer: 0,
      explain: 'Only f_A gives 00 every time. For a constant f the oracle’s first output comes apart from f (PQP p. 767), so it is still |+⟩|+⟩, and the X measurement gives 00.',
      why: [null, 'f_B never gives 00, so by (12.17) it is balanced.', 'f_C never gives 00, so by (12.17) it is balanced.', 'The promise says each is constant or balanced, and one of them gives 00.'] },
  ],
  ungraded: ['(c) the classical number of queries'],
  features: ['circuit-place-gates', 'gate-h', 'circuit-measure', 'circuit-outputs', 'circuit-group', 'circuit-select-copy', 'circuit-doc-select',
    'numbers-outcomes', 'exercise-choice'],
  build() {
    let first = null;
    for (const [k, cells] of Object.entries(djOracles)) {
      const c = circuit(`DJ with f_${k}`, 3, cells, ['0', '0', '1']);
      c.setOutput(2, 'discard');
      group(c, 0, cells[cells.length - 1][0], 'U_f', `g-dj-${k}`);
      first = first || c;
    }
    return withExercise(split('vertical', 0.55,
      leaf('Circuit Editor', { docId: first.id }),
      leaf('Numbers Editor', { docId: first.id })));
  },
});

exercises.push({
  title: 'Grover’s search on two qubits',
  level: 2,
  summary: 'One oracle call and one d: with one marked string in four, the search succeeds every time (§12.2.3).',
  statement: 'PQP §12.2.3: with $|-\\rangle$ on its answer wire, the oracle puts a minus sign on each marked string i '
    + '(f(i) = 1), equation (12.19). The map $d = \\lambda\\,(\\text{Z state})(\\text{Z effect}) - 1$ then cancels the unmarked '
    + 'part. PQP shows this finds a marked string with certainty when exactly one string in four is marked: two qubits '
    + 'and one marked string.\n\n'
    + '- (a) In the circuit **Grover**, the box U_f marks one string of the top two qubits (q2 starts in |−⟩ and is discarded). Before it, put both top qubits in |+⟩. After it, build d: H on both, X on both, a CZ, X on both, H on both. Then measure both top qubits. The Numbers Editor should show one outcome with probability 1.\n'
    + '- (b) Put a bookmark just after U_f and look at the Amplitude Viewer. Answer the first question below.\n'
    + '- (c) PQP Exercise 12.18: for d to be unitary, λ must be 2/N. Answer the second question.',
  done: 'The circuit finds the marked string with certainty, and both questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Grover', equals: '|10\\rangle', label: '(a) “Grover” finds the marked string every time' },
    { kind: 'choice', id: 'p1', label: '(b) After the oracle',
      question: 'Just after U_f, before d, what would measuring the top two qubits give?',
      options: ['The marked string, always', 'Each string with probability 1/4: the oracle only changed a sign, which a measurement cannot see', 'Nothing: the state is zero', 'The marked string with probability 1/2'],
      answer: 1,
      explain: 'The marked amplitude is −1/2 and the others +1/2: the same sizes. All the information is in the phase, and d turns it into size.',
      why: ['Look at the circle sizes at the bookmark: are they different?', null, 'A unitary never sends a normalised state to zero.', 'Look at the circle sizes at the bookmark.'] },
    { kind: 'choice', id: 'p2', label: '(c) λ for two qubits',
      question: 'With two qubits, N = 4. What is λ, and what is d on the uniform superposition |+⟩|+⟩?',
      options: ['λ = 1/2, and d leaves |+⟩|+⟩ alone', 'λ = 2, and d doubles it', 'λ = 1/4, and d kills it', 'λ = 1/2, and d sends it to −|+⟩|+⟩'],
      answer: 0,
      explain: 'λ = 2/N = 1/2. The unnormalised Z state is 2|+⟩|+⟩, so λ (Z state)(Z effect) = 2|++⟩⟨++|, and d = 2|++⟩⟨++| − 1 fixes |++⟩ and flips the sign of everything orthogonal to it: a reflection.',
      why: [null, 'λ = 2/N (Exercise 12.18).', 'λ = 2/N (Exercise 12.18).', 'Check the sign: 2|++⟩⟨++| − 1 on |++⟩ is 2|++⟩ − |++⟩.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'gate-h', 'gate-x', 'gate-z', 'circuit-control', 'circuit-measure', 'circuit-group', 'circuit-bookmark',
    'amp-follows-bookmark', 'amp-circles', 'numbers-outcomes', 'exercise-choice'],
  build() {
    const c = circuit('Grover', 3, [[0, 0, 'ctrl'], [0, 1, 'actrl'], [0, 2, 'X']], ['0', '0', '-']);
    c.setOutput(2, 'discard');
    group(c, 0, 0, 'U_f', 'g-grover-uf');
    return withExercise(split('vertical', 0.5,
      leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Amplitude Viewer', { docId: c.id }), leaf('Numbers Editor', { docId: c.id }))));
  },
});

exercises.push({
  title: 'A hidden subgroup',
  level: 2,
  summary: 'Simon’s problem in its smallest case: the outcomes lie in the annihilator H^⊥, and give back H (§12.2.4).',
  statement: 'PQP §12.2.4, the **hidden subgroup problem**: f is defined on a commutative group G, and is promised to be '
    + 'f′ ∘ q for a quotient map q : G → G/H and an injective f′ (12.26). Here G is two bits under XOR, so its subgroups '
    + 'are {00}, {00, 01}, {00, 10}, {00, 11} and G itself. (With bits this is Simon’s problem.) The algorithm (p. 782): '
    + 'feed the oracle the Z state, measure the input system; every outcome g lies in the annihilator H^⊥, the g with '
    + 'g · h = 0 for every h in H (12.31).\n\n'
    + '- (a) In the circuit **Hidden subgroup**, the box U_f is the oracle; q2 holds f’s value and is discarded. Put both input qubits in |+⟩ (H) before it, measure them in the X basis (H, then measure) after it.\n'
    + '- (b) Read the outcomes in the Numbers Editor: they are H^⊥. Which subgroup H is hidden? (PQP Exercise 12.20: (H^⊥)^⊥ = H.) Answer below.\n'
    + '- (c) PQP Exercise 12.22 says the one-bit Deutsch–Jozsa problem is a hidden subgroup problem. Which subgroup is hidden when f is constant? when f is balanced?',
  done: 'The circuit runs the algorithm, and (b) is answered.',
  checks: [
    { kind: 'diagram', doc: 'Hidden subgroup', equals: '\\frac{1}{2}|00\\rangle + \\frac{1}{2}|10\\rangle', label: '(a) “Hidden subgroup” runs the algorithm' },
    { kind: 'choice', id: 'p1', label: '(b) Which subgroup',
      question: 'The outcomes are 00 and 10, each half the time. Which subgroup H is f hiding?',
      options: ['{00, 10}', '{00, 11}', '{00, 01}', 'G itself'],
      answer: 2,
      explain: 'H^⊥ = {00, 10}: the strings g with g · h = 0 for every h in H. The h with 00 · h = 10 · h = 0 are 00 and 01, so H = {00, 01}: f does not depend on the second bit, f(x₀x₁) = f(x₀(1 − x₁)).',
      why: ['That is H^⊥, what you measured. H is the set of h with g · h = 0 for both outcomes g.', 'Check 10 · 11: it is 1, not 0.', null, 'Then H^⊥ would be {00} alone.'] },
  ],
  ungraded: ['(c) Deutsch–Jozsa as a hidden subgroup problem'],
  features: ['circuit-place-gates', 'gate-h', 'circuit-measure', 'circuit-group', 'circuit-outputs', 'numbers-outcomes', 'exercise-choice'],
  build() {
    const c = circuit('Hidden subgroup', 3, [[0, 0, 'ctrl'], [0, 2, 'X']], ['0', '0', '0']);
    c.setOutput(2, 'discard');
    group(c, 0, 0, 'U_f', 'g-hsp-uf');
    return withExercise(split('vertical', 0.55,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Numbers Editor', { docId: c.id })));
  },
});

exercises.push({
  title: 'Graph states',
  level: 2,
  summary: 'A line of three as a circuit, a triangle as a ZX diagram (§12.3.1, Def. 9.120).',
  statement: 'PQP §12.3.1: a graph state is made by putting every qubit in $|+\\rangle$ and applying a CZ for each edge of '
    + 'a graph. As a ZX diagram (PQP Def. 9.120) it is one phase-free Z spider per qubit, each with one output, and an H '
    + 'on each edge.\n\n'
    + '- (a) In the circuit **Line of three**, make the graph state of the line 1 — 2 — 3: inputs |+⟩, a CZ (a control and a Z) for each edge.\n'
    + '- (b) In the diagram **Triangle**, draw the graph state of the triangle (three qubits, every pair joined) as PQP draws it: three green spiders, one output each, and an H on each of the three edges. (Spider legs can point down as well as up: give each spider the inputs and outputs it needs.)\n'
    + '- (c) Answer the question below.',
  done: 'Both are the right graph states, and (c) is answered.',
  checks: [
    { kind: 'diagram', doc: 'Line of three', equals: LINE3, label: '(a) “Line of three” is the graph state of a line' },
    { kind: 'diagram', doc: 'Triangle', equals: TRIANGLE, nodes: { hadamard: ['', '', ''] }, label: '(b) “Triangle” is the triangle’s graph state, with an H on each edge' },
    { kind: 'choice', id: 'p1', label: '(c) Order of the CZs',
      question: 'Does it matter in which order the CZ gates are applied?',
      options: ['Yes: CZs on overlapping wires don’t commute', 'No: as spiders, every CZ’s green spiders fuse with the qubits’ green spiders, and fusion does not care about order', 'Only for the triangle', 'Only if a qubit starts in |0⟩'],
      answer: 1,
      explain: 'PQP p. 785: the spiders all fuse, so any order gives the same graph state. In matrices: CZs are all diagonal, and diagonal matrices commute.',
      why: ['Try it: swap the two CZs of (a) and verify again.', null, 'The triangle’s three CZs can go in any order too.', 'The CZs commute whatever the input.'] },
  ],
  ungraded: [],
  features: ['circuit-inputs', 'circuit-place-gates', 'circuit-control', 'gate-z', 'diagram-add-node', 'node-z-spider', 'node-hadamard',
    'diagram-legs', 'diagram-draw-wire', 'dirac-verify', 'circuit-show-diagram', 'exercise-choice'],
  build() {
    const c = circuit('Line of three', 3, [], []);
    const t = diagram('Triangle', () => {});
    return withExercise(split('vertical', 0.45,
      leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.6, leaf('Diagram Editor', { docId: t.id, orientation: 'pqp' }), leaf('Dirac Formula Editor', { docId: t.id, autoGenerate: false }))));
  },
});

exercises.push({
  title: 'A gate by measurement',
  level: 3,
  summary: 'Measure one qubit of a graph state in the Xα basis, correct the other: H Z(α), deterministically (§12.3.2–12.3.3).',
  statement: 'PQP §12.3.2: an **Xα-measurement** is a Z phase α followed by an X measurement. On the first qubit of a '
    + 'graph state with two qubits, outcome 0 leaves $H\\,Z(\\alpha)$ applied to the input on the second qubit; outcome 1 '
    + 'leaves the phase α + π instead, an “error” (p. 787). PQP §12.3.3 corrects errors by feed-forward: a gate on a later '
    + 'qubit, controlled by the outcome.\n\n'
    + '- (a) The circuit **One step** has the input on q0 (open), q1 in |+⟩, and a CZ: a graph state with an input. Measure q0 in the Xα basis: a Z(θ) gate with the phase **α** (type `\\alpha`), H, then measure. q0’s outcome is discarded at the end.\n'
    + '- (b) Look at the Amplitude Viewer, split by the outcome (give q0 the input |0⟩ for a moment). How do the two branches on q1 differ?\n'
    + '- (c) Add the correction: a gate on q1, controlled by the measured q0 (a control on a classical wire). Then the whole circuit should be $\\rho \\mapsto H Z(\\alpha)\\, \\rho\\, (H Z(\\alpha))^\\dagger$ for every α.',
  done: 'The circuit is the channel ρ ↦ H Z(α) ρ (H Z(α))†, checked for random α.',
  checks: [
    { kind: 'diagram', doc: 'One step', equals: `\\rho \\mapsto H ${ZA} \\rho (H ${ZA})^\\dagger`, label: '(c) “One step” is H Z(α), deterministically, for every α' },
    { kind: 'choice', id: 'p1', label: '(b) The two branches',
      question: 'Without the correction, what does q1 hold after outcome 1, compared with outcome 0?',
      options: ['The same state', 'H Z(α + π) applied, which is X applied after H Z(α): an X error', 'Nothing: outcome 1 never happens', 'Z applied after H Z(α)'],
      answer: 1,
      explain: 'Z(α + π) = Z Z(α) and H Z = X H, so H Z(α + π) = X H Z(α). An X controlled by the outcome undoes it.',
      why: ['Compare the circles of the two panels.', null, 'Each outcome has probability 1/2 (PQP p. 794).', 'Push the extra Z(π) through the H: which colour does it come out?'] },
  ],
  ungraded: ['(b) what the Amplitude Viewer shows'],
  features: ['circuit-place-gates', 'gate-z-phase', 'diagram-label', 'gate-h', 'circuit-measure', 'circuit-classical-control', 'gate-x',
    'circuit-outputs', 'circuit-inputs', 'amp-split-outcome', 'dirac-verify', 'dirac-familiar-pqp', 'exercise-choice'],
  build() {
    const c = circuit('One step', 2, [[0, 0, 'ctrl'], [0, 1, 'Z']], ['open', '+']);
    c.setOutput(0, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.45,
      leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Amplitude Viewer', { docId: c.id }), leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false }))));
  },
});

exercises.push({
  title: 'Two measurements: X(β) after Z(α)',
  level: 3,
  summary: 'A line of three, two Xα-measurements and feed-forward: Z(α), then X(β), for every α and β (12.34)–(12.35).',
  statement: 'Chain two steps of the previous exercise on a graph state on a line of three: q0 is the input, q1 and q2 start in '
    + '$|+\\rangle$, and CZs join q0–q1 and q1–q2 (already in the circuit **Two steps**). Measuring q0 with angle α and q1 '
    + 'with angle β should leave $X(\\beta)\\,Z(\\alpha)$ on q2: H Z(α) from the first step, H Z(β) from the second, and '
    + '$H Z(\\beta) H = X(\\beta)$. (PQP (12.32) does three steps and gets a whole Euler decomposition.)\n\n'
    + '- (a) Add the two Xα-measurements, with phases **α** and **β**, and corrections controlled by the outcomes, so that the circuit is $\\rho \\mapsto X(\\beta) Z(\\alpha)\\, \\rho\\, (X(\\beta) Z(\\alpha))^\\dagger$ for every α and β. Careful: q1 is already joined to q2 when you correct it. Where does PQP (12.34) say an error on the first qubit ends up?\n'
    + '- (b) Answer the question below.\n'
    + '- (c) PQP p. 791 corrects the first error differently, by changing the *angle* of the second measurement. Which angle replaces β?',
  done: 'The circuit is X(β) Z(α) as a channel, checked for random α and β, and (b) is answered.',
  checks: [
    { kind: 'diagram', doc: 'Two steps', equals: `\\rho \\mapsto ${XB} ${ZA} \\rho (${XB} ${ZA})^\\dagger`, label: '(a) “Two steps” is X(β) ∘ Z(α), deterministically, for every α and β' },
    { kind: 'choice', id: 'p1', label: '(b) Where the first error goes',
      question: 'Outcome 1 on q0 puts an X on q1 (the previous exercise). Why is an X on q1 not enough to correct it here?',
      options: ['It is enough', 'q1 is joined to q2 by a CZ, and an X pushed through a CZ comes out as an X on its own wire and a Z on the other: the π error spreads to q2 (PQP (12.34))', 'Because q1 is measured later', 'Because X and Z commute'],
      answer: 1,
      explain: 'CZ (X ⊗ 1) = (X ⊗ Z) CZ. In spiders: the red π copies through the green spider of the edge and, through the H, turns green on the next qubit. So the first outcome controls an X on q1 and a Z on q2 (PQP (12.35)).',
      why: ['Try it: the check fails with only an X on q1.', null, 'Measuring q1 later is the reason a correction there can be folded into its angle (p. 791), not the reason it spreads.', 'They anticommute: XZ = −ZX.'] },
  ],
  ungraded: ['(c) the adapted angle'],
  features: ['circuit-place-gates', 'gate-z-phase', 'diagram-label', 'gate-h', 'circuit-measure', 'circuit-classical-control', 'gate-x', 'gate-z',
    'circuit-outputs', 'amp-split-outcome', 'dirac-verify', 'exercise-choice'],
  build() {
    const c = circuit('Two steps', 3, [[0, 0, 'ctrl'], [0, 1, 'Z'], [1, 1, 'ctrl'], [1, 2, 'Z']], ['open', '+', '+']);
    c.setOutput(0, 'discard'); c.setOutput(1, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.45,
      leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Amplitude Viewer', { docId: c.id }), leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false }))));
  },
});

export default {
  number: 12,
  title: 'Quantum computation',
  page: 'ch12.html',
  demos,
  exercises,
};

/**
 * Chapter 12 (Part II) — Fault-tolerant quantum computation (Picturing Quantum Software ch. 12): its demos and
 * exercise starters, centred on the Code Editor.
 *
 * Text: textbook/pqs12.html. PQS numbers are those of its HTML edition, Preprint Version 1.4.0. In the October
 * 2024 PDF (v1.1.0, ir.cwi.nl/pub/34646) this is Chapter 11: online §12.1.1 is its §11.1, §12.1.2–12.1.6 its §11.2
 * and §11.2.1–11.2.4, §12.2 its §11.3, §12.3.1 its §11.4.1, §12.3.2–12.3.3 its §11.4.2, §12.3.4 its §11.4.3, §12.3.5
 * its §11.5, and online §12.4 has no counterpart. Qubits are numbered from 1 in Pauli strings (PQS's X1X5X6X7) and
 * the Code Editor's lattice, and from 0 in circuits (q0, q1, …).
 *
 * Every claim the demos and exercises stand on is checked when the workbooks are built: the codes' ⟦n,k,d⟧, the
 * bit-flip correction circuit, the encoders, the 35 undetectable triples of the ⟦15,1,3⟧ code, the lattice-surgery
 * CNOT, and that each exercise has an answer that passes and a starter that does not.
 */
import { circuit, leaf, split, withExercise, diagram, add, wire, NT, DocumentStore, CircuitDocument } from '../demo-kit.mjs';
import { circuitTensor } from '../../js/core/CircuitGates.js';
import { evaluateDiagram } from '../../js/core/ProcessDirac.js';
import diagramToIR from '../../js/core/DiagramToIR.js';
import * as SC from '../../js/core/StabiliserCode.js';
import { encoderDiagram } from '../../js/editors/CodeEditor/CodeEditor.js';
import { gradeExercise } from '../../js/core/ExerciseGrader.js';

const demos = [];
const exercises = [];

/* ---------------- Codes ---------------- */

/** A preset as a Code Editor's state, with anything else (an error, powers of T) added. */
const codeState = (key, extra = {}) => {
  const p = SC.PRESETS[key];
  return { gens: p.gens.join('\n'), logicals: p.logicals.join('\n'), ...(p.layout ? { layout: p.layout } : {}), ...extra };
};
const read = st => SC.readCode(st);
const params = st => { const r = read(st), d = SC.distance(r.code); return `${r.code.n},${r.code.k},${d.d}`; };
for (const [k, want] of Object.entries({ ghz: '3,1,1', '422': '4,2,2', '513': '5,1,3', steane: '7,1,3', color8: '8,3,2', rm15: '15,1,3', surface3: '9,1,3', surface5: '25,1,5' }))
  if (params(codeState(k)) !== want) throw new Error(`pqs12: ${k} is not ⟦${want}⟧`);

/** PQS Exercise 12.3's code: GHZ in X (|+⟩ ↦ |+++⟩), then each qubit in GHZ again (|0⟩ ↦ |000⟩). */
const SHOR = ['ZZIIIIIII', 'IZZIIIIII', 'IIIZZIIII', 'IIIIZZIII', 'IIIIIIZZI', 'IIIIIIIZZ', 'XXXXXXIII', 'IIIXXXXXX'];
{
  const r = read({ gens: SHOR.join('\n') }), d = SC.distance(r.code);
  if (!r.code.ok || r.code.k !== 1 || d.d !== 3) throw new Error('pqs12: the doubled GHZ code is not ⟦9,1,3⟧');
}

/** The ⟦15,1,3⟧ code: how many weight-3 Z errors it cannot see (PQS §12.3.5: 35). */
{
  const r = read(codeState('rm15'));
  let n3 = 0;
  for (let a = 0; a < 15; a++) for (let b = a + 1; b < 15; b++) for (let c = b + 1; c < 15; c++) {
    const E = SC.plain(0, (1 << a) | (1 << b) | (1 << c));
    if (SC.syndrome(r.code, E).every(s => !s) && SC.outcome(r.code, r.L, E, SC.plain(0, 0)).kind === 'logical') n3++;
  }
  if (n3 !== 35) throw new Error(`pqs12: the ⟦15,1,3⟧ code has ${n3} undetectable weight-3 Z errors, not 35`);
  const t = SC.transversal(r.code, r.L);
  if (t.T.name !== 'T†' || !t.triorthogonal.strong) throw new Error('pqs12: T on the ⟦15,1,3⟧ code is not a logical T†');
}
/** The ⟦8,3,2⟧ colour code: T on the even corners of the cube, T† on the odd ones, is a logical CCZ. */
const CUBE_POWERS = [...Array(8).keys()].map(q => (q.toString(2).replace(/0/g, '').length % 2 ? 7 : 1)).join(' ');
{
  const r = read(codeState('color8'));
  if (SC.transversal(r.code, r.L, { tPowers: SC.parseTPowers(CUBE_POWERS, 8) }).T.name !== 'CCZ') throw new Error('pqs12: the cube pattern of T and T† is not a CCZ');
}

/* ---------------- Circuits ---------------- */

const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']];
/**
 * Bit-flip correction with the GHZ code (PQS §12.1.2): q0 holds |ψ⟩; q1, q2 are encoded with it; an X error on q1;
 * the syndrome Z0Z1, Z1Z2 copied onto q3, q4; each syndrome fixes its qubit (anti-controls for the 0s); decoded again.
 */
const BITFLIP = [
  ...cx(0, 0, 1), ...cx(1, 0, 2),
  [2, 1, 'X'],
  ...cx(3, 0, 3), ...cx(4, 1, 3), ...cx(5, 1, 4), ...cx(6, 2, 4),
  [7, 3, 'ctrl'], [7, 4, 'actrl'], [7, 0, 'X'],
  [8, 3, 'ctrl'], [8, 4, 'ctrl'], [8, 1, 'X'],
  [9, 3, 'actrl'], [9, 4, 'ctrl'], [9, 2, 'X'],
  ...cx(10, 0, 2), ...cx(11, 0, 1),
];
const BITFLIP_IN = ['open', '0', '0', '0', '0'];
{
  const c = new CircuitDocument('(check)', 5);
  c._edit(() => { for (const [t, q, gate] of BITFLIP) { while (c.columns.length <= t) c.columns.push(Array(5).fill(null)); c.columns[t][q] = { gate }; } });
  const U = circuitTensor(c);
  for (const a of [0, 1]) {   // |a 0 0 0 0⟩ ↦ |a 0 0 1 1⟩: ψ back on q0, the syndrome 11 on q3 q4
    const col = a << 4, row = (a << 4) | 3;
    if (Math.hypot(U.get(row, col)[0] - 1, U.get(row, col)[1]) > 1e-9) throw new Error('pqs12: the bit-flip correction circuit does not correct');
  }
}

/** An encoder circuit from the Code Editor's own construction, as a circuit of the workbook. */
function encoderOf(name, key) {
  const r = read(codeState(key)), e = SC.encoderCircuit(r.code, r.L);
  if (e.why) throw new Error(`pqs12: no encoder for ${key}: ${e.why}`);
  const c = DocumentStore.add(new CircuitDocument(name, r.code.n));
  c._edit(() => { c.columns = e.circuit.columns; });
  e.circuit.inputs.forEach((s, q) => c.setInput(q, s));
  c._undoStack = [];
  return c;
}

/** A CSS code's encoder as a ZX-diagram (as “◇ Encoder as diagram” makes it). */
const encoderDiagramOf = (name, key, form) => { const r = read(codeState(key)); return diagram(name, d => encoderDiagram(d, r.code, r.L, form)); };

/** Lattice surgery's CNOT (PQS §12.3.4): a Z split of the control, one copy X-merged with the target. */
function surgery(d) {
  const z = add(d, NT.Z_SPIDER, 160, 240, { i: 1, o: 2 }), x = add(d, NT.X_SPIDER, 260, 160, { i: 2, o: 1 });
  wire(d, z, 1, x, 0);
}
{
  const d = diagram('(check)', surgery);
  const D = evaluateDiagram(diagramToIR(d)).tensor;
  const c = new CircuitDocument('(cnot)', 2); c._edit(() => { c.columns = [[{ gate: 'ctrl' }, { gate: 'X' }]]; });
  const U = circuitTensor(c);
  const z = D.d.map((v, i) => [v, U.d[i]]).find(([, u]) => Math.hypot(...u) > 0.5);
  const s = z[0][0] / z[1][0];
  if (!D.d.every((v, i) => Math.hypot(v[0] - s * U.d[i][0], v[1] - s * U.d[i][1]) < 1e-9)) throw new Error('pqs12: split then merge is not a CNOT');
}

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs12-tour',
  anchor: 'playground',
  name: '12.0 The Steane code',
  description: 'PQS Example 12.1.5 in the Code Editor: six generators on seven qubits, so k = 1, and the editor finds d = 3. '
    + 'It lists the logical operators X̄ = X4X5X6 and Z̄ = Z4Z5Z6, and a Z error on qubit 2 has been typed in: its syndrome, '
    + 'a least-weight decoding, and the error is corrected. The transversal gates follow: H on every qubit is a logical H '
    + 'and S a logical S†. Below, the encoder in X-form, PQS (12.21), as “◇ Encoder as diagram” draws it.',
  features: ['code-editor', 'code-logicals', 'code-decode', 'code-transversal', 'code-encoder', 'node-z-spider', 'node-x-spider'],
  build() {
    const d = encoderDiagramOf('Steane encoder, X-form', 'steane', 'X');
    return split('vertical', 0.6, leaf('Code Editor', codeState('steane', { error: 'IZIIIII' })), leaf('Diagram Editor', { docId: d.id }));
  },
});
demos.push({
  id: 'pqs12-ghz',
  anchor: 'sec-12-1-2',
  name: '12.1 Correcting a bit flip',
  description: 'PQS §12.1.2: the GHZ code, ZZI and IZZ, which encodes |0⟩ as |000⟩ and |1⟩ as |111⟩. In the circuit, q0 holds '
    + 'a qubit |ψ⟩, two CNOTs encode it on q0, q1, q2, and an X error hits q1. Four CNOTs copy the two parities onto q3 '
    + 'and q4, and each pattern of the syndrome fixes its own qubit (the open circles are anti-controls, firing on 0). '
    + 'Then the encoding is undone. The Numbers Editor shows that |ψ⟩ comes back unharmed on q0, with the syndrome 1 1 '
    + 'left on q3 and q4. The Code Editor beside it has the same code with the same error, and shows why a Z error would '
    + 'get through.',
  features: ['code-editor', 'code-decode', 'circuit-control', 'circuit-inputs', 'gate-x', 'numbers-linked', 'numbers-matrix'],
  build() {
    const c = circuit('Bit-flip correction', 5, BITFLIP, BITFLIP_IN);
    return split('vertical', 0.5,
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Code Editor', codeState('ghz', { error: 'IXI' })));
  },
});
demos.push({
  id: 'pqs12-css',
  anchor: 'sec-12-2-3',
  name: '12.2 Encoders of CSS codes',
  description: 'PQS §12.2.3 and Example 12.2.5: the ⟦4,2,2⟧ code with PQS’s logical operators, and its encoder in X-form and '
    + 'Z-form (12.23). In the X-form an X spider sits on each qubit, a Z spider with an input for each X̄, and an internal Z '
    + 'spider for the X check XXXX; the Z-form is built the same way from the Z̄s and ZZZZ, colours reversed. The two '
    + 'diagrams are the same map, and the Code Editor shows why H on every qubit is H on both logical qubits and then a '
    + 'swap: it turns the X-form into the Z-form with the logical qubits exchanged.',
  features: ['code-editor', 'code-logicals', 'code-encoder', 'code-transversal', 'node-z-spider', 'node-x-spider', 'numbers-linked'],
  build() {
    const x = encoderDiagramOf('⟦4,2,2⟧ encoder, X-form', '422', 'X'), z = encoderDiagramOf('⟦4,2,2⟧ encoder, Z-form', '422', 'Z');
    return split('vertical', 0.5, leaf('Code Editor', codeState('422')),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: x.id }), leaf('Diagram Editor', { docId: z.id })));
  },
});
demos.push({
  id: 'pqs12-surface',
  anchor: 'sec-12-2-4',
  name: '12.3 The surface code',
  description: 'PQS §12.2.4: the rotated surface code on a 5 × 5 lattice, d = 5. Red tiles are X checks and green tiles Z '
    + 'checks, with the weight-2 blobs on the boundary, as in PQS (12.24). Two X errors have been put on the lattice: the Z '
    + 'checks they light up are outlined, and the dashed rings show the correction that minimum-weight perfect matching '
    + 'chooses (§12.2.4.1). Click any qubit to cycle its error through X, Z and Y, and watch the syndrome and the '
    + 'matching change.',
  features: ['code-editor', 'code-surface', 'code-decode'],
  build() {
    return leaf('Code Editor', codeState('surface5', { error: SC.pauliString(SC.plain((1 << 6) | (1 << 12), 0), 25) }));
  },
});
demos.push({
  id: 'pqs12-transversal',
  anchor: 'sec-12-3-1',
  name: '12.4 Transversal gates',
  description: 'PQS §12.3.1. Left, the ⟦15,1,3⟧ quantum Reed–Muller code of Example 12.3.12: its matrix (I L_X ; 0 S_X) is '
    + 'strongly 3-even, so T on all fifteen qubits is a logical T† (Theorem 12.3.11). Right, the ⟦8,3,2⟧ colour code of '
    + 'Example 12.3.15: T on every qubit keeps the code too, and the editor names the logical gate it makes. Type other '
    + 'powers of T under the T line to try them.',
  features: ['code-editor', 'code-transversal'],
  build() {
    return split('horizontal', 0.5, leaf('Code Editor', codeState('rm15')), leaf('Code Editor', codeState('color8')));
  },
});
demos.push({
  id: 'pqs12-encoder',
  anchor: 'sec-12-1-5',
  name: '12.5 An encoder is a code',
  description: 'PQS §12.1.5: the ⟦5,1,3⟧ code of Example 12.1.7, and the encoder circuit the Code Editor’s “▭ Encoder as '
    + 'circuit” made for it. The logical qubit comes in on q0, and the other wires start in |0⟩. The Stabiliser View reads '
    + 'the circuit back: under **As a code** it finds ⟦5,1,3⟧, its generators the |0⟩ inputs’ Z pushed through, and its '
    + 'logical operators X and Z on q0 pushed through. **Open in the Code Editor** sends that code to the editor.',
  features: ['code-editor', 'code-encoder', 'stabiliser-view', 'stabiliser-code', 'stabiliser-tableau', 'circuit-inputs'],
  build() {
    const c = encoderOf('Encoder (⟦5,1,3⟧)', '513');
    return split('vertical', 0.5, split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })),
      leaf('Code Editor', codeState('513')));
  },
});
demos.push({
  id: 'pqs12-surgery',
  anchor: 'sec-12-3-4',
  name: '12.6 A CNOT by lattice surgery',
  description: 'PQS §12.3.4 on the logical level: a Z split copies the control into two logical qubits, and an X merge '
    + 'joins one copy with the target. As a ZX-diagram that is a Z spider and an X spider, the CNOT of Chapter 3. The '
    + 'Numbers Editor shows it is the CNOT up to a number. On the surface code a split measures XX checks down a column and a '
    + 'merge measures checks across the seam, and a merge outcome of 1 adds a π, a Pauli to correct later.',
  features: ['node-z-spider', 'node-x-spider', 'numbers-linked', 'numbers-matrix'],
  build() {
    const d = diagram('Split, then merge', surgery);
    return split('horizontal', 0.55, leaf('Diagram Editor', { docId: d.id }), leaf('Numbers Editor', { docId: d.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 12.1: parameters (PQS §12.1.2–12.1.3, Def. 12.1.3, Thm 12.1.4)
exercises.push({
  title: 'Counting qubits and errors',
  level: 1,
  summary: 'What k and d say about a code, and why the GHZ code is a distance-1 code (PQS §12.1.2–12.1.3, Def. 12.1.3, Thm 12.1.4).',
  statement: 'A stabiliser code on n qubits with m independent generators encodes k = n − m logical qubits, and its distance '
    + 'd is the weight of the lightest Pauli that commutes with every generator but is not a stabiliser (PQS Definition '
    + '12.1.3). The Code Editor holds the GHZ code of §12.1.2. Try errors on it before you answer.',
  done: 'All three questions are answered.',
  features: ['code-editor', 'code-decode', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'k', label: '(a) Logical qubits',
      question: 'A stabiliser code on 10 qubits has 6 independent, commuting generators. How many logical qubits does it encode?',
      options: ['4', '6', '16', '2⁴ = 16'],
      answer: 0,
      explain: 'Each independent generator halves the space, so the code space has dimension 2¹⁰⁻⁶ = 2⁴, which is k = 4 qubits.',
      why: [null, 'That is the number of generators, m. The logical qubits are what is left over: n − m.', 'The code space has dimension 16, which is 4 qubits.', 'That is the dimension of the code space; the number of qubits is its log.'] },
    { kind: 'choice', id: 'correct', label: '(b) Errors corrected',
      question: 'A code has distance 5. On how many qubits can an error be and still always be corrected (Theorem 12.1.4)?',
      options: ['2', '4', '5', '1'],
      answer: 0,
      explain: 'Errors on up to ⌊(d − 1)/2⌋ = 2 qubits are fixed by their syndrome, up to a stabiliser. Errors on up to d − 1 = 4 '
        + 'qubits are detected.',
      why: [null, 'Up to 4 errors are detected, but two different errors of weight 3 can share a syndrome.', 'An error of weight 5 can be a logical operator, which no syndrome sees.', 'A distance-3 code corrects 1; distance 5 does better.'] },
    { kind: 'choice', id: 'ghz', label: '(c) The GHZ code',
      question: 'The GHZ code has generators ZZI and IZZ. Why is its distance 1?',
      options: ['A Z on one qubit commutes with both generators and is not a stabiliser', 'An X on one qubit commutes with both generators',
        'It has only two generators', 'Its logical X̄ = XXX has weight 3'],
      answer: 0,
      explain: 'Z on any one qubit, say ZII, commutes with ZZI and IZZ, so its syndrome is 00, yet it is not a product of them: it '
        + 'is a logical Z̄. A phase flip goes straight through.',
      why: [null, 'XII anti-commutes with ZZI: the syndrome 10 sees it. That is why the code corrects bit flips.', 'Codes with few generators can still have large distance; what matters is the lightest undetectable error.',
        'The distance is the weight of the lightest logical operator, and Z̄ = ZII is lighter.'] },
  ],
  ungraded: [],
  build() {
    return withExercise(leaf('Code Editor', codeState('ghz')));
  },
});
// 12.2: PQS Exercise 12.3 — the doubled GHZ code
exercises.push({
  title: 'The doubled GHZ code',
  level: 2,
  summary: 'Find the eight generators and the logical operators of a nine-qubit code made from the GHZ code twice over (PQS Exercise 12.3, Exercise 12.5).',
  statement: 'PQS Exercise 12.3 doubles up the GHZ code. First encode one qubit with the GHZ code in the X basis, |+⟩ ↦ |+++⟩ and '
    + '|−⟩ ↦ |−−−⟩. Then encode each of those three qubits again with the GHZ code, |0⟩ ↦ |000⟩ and |1⟩ ↦ |111⟩, qubits 1–3, '
    + '4–6 and 7–9.\n\n'
    + '- (a) Type the code’s eight generators into the Code Editor, one a line. Any eight independent generators of the right '
    + 'group will do, and the editor tells you its ⟦n,k,d⟧.\n'
    + '- (b) Type a logical X̄ and Z̄ for it in the second box, as X = … and Z = …, so that the editor accepts them.',
  done: 'The Code Editor holds the doubled GHZ code, with logical operators of your own that pass the checks.',
  features: ['code-editor', 'code-logicals', 'exercise-code'],
  checks: [
    { kind: 'code', group: SHOR, label: '(a) The Code Editor holds the doubled GHZ code' },
    { kind: 'code', group: SHOR, ownLogicals: true, label: '(b) …with a logical X̄ and Z̄ typed in, and right' },
  ],
  ungraded: [],
  build() {
    return withExercise(leaf('Code Editor', { gens: '', logicals: '' }));
  },
});
// 12.3: the surface code fooled (PQS §12.2.4.1)
exercises.push({
  title: 'Fooling the matching decoder',
  level: 2,
  summary: 'Find a two-qubit error on the d = 3 surface code that minimum-weight matching turns into a logical error (PQS §12.2.4.1, Thm 12.1.4).',
  statement: 'The d = 3 surface code corrects every error on one qubit. Matching decodes the X errors from the Z checks and the '
    + 'Z errors from the X checks, joining the checks that fire along shortest paths (PQS §12.2.4.1).\n\n'
    + '- (a) Put an error on two qubits of the lattice that matching gets wrong: after its correction, a logical error is left. '
    + 'Click qubits to place errors, or type the error into the box.\n'
    + '- (b) Answer the question below.',
  done: 'The Code Editor holds a two-qubit error that matching turns into a logical error, and the question is answered.',
  features: ['code-editor', 'code-surface', 'code-decode', 'exercise-code', 'exercise-choice'],
  checks: [
    { kind: 'code', error: { maxWeight: 2, decoder: 'matching', logical: true }, label: '(a) A two-qubit error that matching turns into a logical error' },
    { kind: 'choice', id: 'why', label: '(b) Why two is the least',
      question: 'Why can no error on a single qubit fool the decoder on the d = 3 surface code?',
      options: ['Errors of weight ≤ ⌊(d − 1)/2⌋ = 1 are fixed by their syndrome, up to a stabiliser', 'A single error never makes any check fire',
        'Matching always finds the error itself', 'The surface code has no logical operators of weight 3'],
      answer: 0,
      explain: 'Two errors of weight 1 with the same syndrome differ by a Pauli of weight at most 2 that commutes with every check, '
        + 'and with d = 3 that must be a stabiliser (Theorem 12.1.4). A weight-2 error can share its syndrome with a weight-1 '
        + 'one that completes it into a logical operator, and matching prefers the lighter one.',
      why: [null, 'Every single error on the surface code makes one or two checks fire.', 'It finds an error with that syndrome, which may differ from the real one by a stabiliser — harmless.',
        'X̄ along a row has weight 3: that is the distance.'] },
  ],
  ungraded: [],
  build() {
    return withExercise(leaf('Code Editor', codeState('surface3')));
  },
});
// 12.4: transversal gates (PQS §12.3.1)
exercises.push({
  title: 'Transversal gates',
  level: 2,
  summary: 'Which codes have transversal H and T, and powers of T on the ⟦8,3,2⟧ colour code that make a logical CCZ (PQS §12.3.1, Thm 12.3.9, Thm 12.3.11, Example 12.3.15).',
  statement: 'A transversal gate acts on each physical qubit separately (PQS Definition 12.3.4), so it cannot spread an error '
    + 'from one qubit to another.\n\n'
    + '- (a) Answer the question below.\n'
    + '- (b) The Code Editor holds the ⟦8,3,2⟧ colour code of PQS Example 12.3.15. T on every qubit keeps the code, but the '
    + 'logical gate is not quite a CCZ. Under **Powers of T**, give a power of T for each of the eight qubits (1 for T, 7 for '
    + 'T†) so that the editor reports a logical CCZ.',
  done: 'The question is answered, and the Code Editor’s powers of T make a logical CCZ on the colour code.',
  features: ['code-editor', 'code-transversal', 'exercise-code', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'h', label: '(a) Transversal H',
      question: 'For which of these codes is H on every qubit a logical gate (PQS Theorem 12.3.9)?',
      options: ['The Steane code, which is self-dual', 'The ⟦15,1,3⟧ code', 'The d = 3 surface code, with no change of lattice', 'Every CSS code'],
      answer: 0,
      explain: 'The Steane code’s X checks and Z checks are the same, so H on every qubit swaps them and keeps the code; with '
        + 'X̄ and Z̄ on the same qubits it is a logical H.',
      why: [null, 'It has 4 X checks and 10 Z checks, so H on every qubit cannot swap them.', 'H on every qubit turns the lattice 90°: a different code, as PQS remarks in §12.3.1.1.', 'Only self-dual CSS codes, where the X and Z checks agree.'] },
    { kind: 'code', tGate: 'CCZ', label: '(b) Powers of T on the ⟦8,3,2⟧ code that are a logical CCZ' },
  ],
  ungraded: [],
  build() {
    return withExercise(leaf('Code Editor', codeState('color8')));
  },
});
// 12.5: magic state distillation (PQS §12.3.5)
exercises.push({
  title: 'Distilling magic states',
  level: 2,
  summary: 'An error the ⟦15,1,3⟧ code cannot see, and what 35p³ means for distilling |T⟩ states (PQS §12.3.5).',
  statement: 'In the 15-to-1 protocol of PQS §12.3.5, fifteen noisy |T⟩ states are injected into the ⟦15,1,3⟧ code and decoded. A faulty '
    + '|T⟩ is Z|T⟩, a Z error, and the output is kept only when the syndrome is 0.\n\n'
    + '- (a) In the Code Editor, type a Z error on three qubits that the code does not detect and that is not a stabiliser.\n'
    + '- (b) Answer the questions below.',
  done: 'The Code Editor holds an undetectable three-qubit Z error, and both questions are answered.',
  features: ['code-editor', 'code-decode', 'exercise-code', 'exercise-choice'],
  checks: [
    { kind: 'code', error: { maxWeight: 3, undetected: true }, label: '(a) An undetected, harmful error on at most three qubits' },
    { kind: 'choice', id: 'rate', label: '(b) One round',
      question: 'The fifteen |T⟩ states each have error rate p = 10⁻³. About what error rate does the distilled |T⟩ have?',
      options: ['3.5 · 10⁻⁸', '1.5 · 10⁻²', '10⁻⁹', '4.6 · 10⁻⁷'],
      answer: 0,
      explain: 'Only 35 of the triples of Z errors go unseen, so the rate is about 35p³ = 35 · 10⁻⁹ = 3.5 · 10⁻⁸.',
      why: [null, 'That is about 15p, the chance that the protocol sees an error and starts again.', 'That would be p³: it leaves out how many triples go unseen.',
        'That is C(15, 3) p³ = 455p³, as if every triple went unseen.'] },
    { kind: 'choice', id: 'when', label: '(c) When it helps',
      question: 'For which error rates p does one round of the protocol make |T⟩ states better?',
      options: ['p < 1/√35 ≈ 0.17', 'p < 1/35 ≈ 0.03', 'p < 1/15 ≈ 0.07', 'Any p < 1'],
      answer: 0,
      explain: 'The round helps when 35p³ < p, that is p² < 1/35, so p < 1/√35 ≈ 0.17.',
      why: [null, 'Solve 35p³ < p: it is p², not p, that must be below 1/35.', 'Solve 35p³ < p.', 'For p near 1, 35p³ is far bigger than p.'] },
  ],
  ungraded: [],
  build() {
    return withExercise(leaf('Code Editor', codeState('rm15')));
  },
});
// 12.6: fault-tolerant measurement (PQS §12.3.3, Exercise 12.17)
exercises.push({
  title: 'Measuring a stabiliser safely',
  level: 1,
  summary: 'Why measuring ZZZZ with one ancilla is not fault-tolerant, and what a cat state fixes (PQS §12.3.3, (12.58)–(12.60), Exercise 12.17).',
  statement: 'The naive way to measure Z ⊗ Z ⊗ Z ⊗ Z prepares one ancilla in |0⟩, applies a CNOT from each data qubit onto '
    + 'it, and measures it (PQS (12.58)). The circuit beside the Exercise Area does this for four data qubits q0–q3 and the '
    + 'ancilla q4.',
  done: 'All three questions are answered.',
  features: ['exercise-choice', 'circuit-control'],
  checks: [
    { kind: 'choice', id: 'spread', label: '(a) What goes wrong',
      question: 'Which single fault on the ancilla can put errors on more than one data qubit?',
      options: ['A Z error on the ancilla between the CNOTs', 'An X error on the ancilla between the CNOTs', 'An X error on the ancilla just before it is measured', 'None: a single fault never spreads'],
      answer: 0,
      explain: 'A Z on the target of a CNOT is copied onto its control, so a Z on the ancilla after the second CNOT comes out as Z '
        + 'errors on the data qubits of the remaining CNOTs. It does not change the outcome either, so nobody notices.',
      why: [null, 'An X on the ancilla only flips the outcome, a wrong syndrome bit. It cannot reach the data qubits.', 'That flips the outcome, but touches no data qubit.',
        'Try a Z error on the ancilla: CNOTs copy Z from target to control.'] },
    { kind: 'choice', id: 'cat', label: '(b) The cat state',
      question: 'Shor’s measurement (12.59) uses a cat state, |+⟩⊗⁴ + |−⟩⊗⁴, with one CNOT from each data qubit to its own ancilla. What does it fix?',
      options: ['A single Z on an ancilla now reaches at most one data qubit', 'The outcome can no longer be flipped by an X error', 'It no longer needs repeating', 'It needs no ancilla qubits at all'],
      answer: 0,
      explain: 'Each ancilla touches one data qubit, so a Z on it can only reach that one. X errors still flip the outcome, so '
        + 'the measurement is repeated and the majority taken, and the cat state itself must be checked as it is made.',
      why: [null, 'X errors on the ancillas still flip the XOR of the outcomes; that is why PQS repeats it d times.', 'Because X errors can still flip the outcome, it is repeated and the majority taken.', 'It uses four ancillas, one for each data qubit.'] },
    { kind: 'choice', id: 'small', label: '(c) Exercise 12.17',
      question: 'For which weights do the naive circuits already keep every single fault to at most one data error (PQS Exercise 12.17)?',
      options: ['Weights 2 and 3', 'Weight 2 only', 'Weights up to 4', 'Every weight'],
      answer: 0,
      explain: 'With three CNOTs, a Z on the ancilla reaches at most the two data qubits after it, and a ZZ on two of the three '
        + 'is the stabiliser ZZZ times a single Z. With two CNOTs it reaches one. So weight 4 is the smallest that needs a cat state.',
      why: [null, 'A weight-3 measurement also works: two data errors from the ancilla are a stabiliser times one error.', 'At weight 4 a Z between the second and third CNOT gives two data errors that are not a stabiliser times one.', 'The point of the cat state is that large weights need it.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Naive ZZZZ measurement', 5, [...cx(0, 0, 4), ...cx(1, 1, 4), ...cx(2, 2, 4), ...cx(3, 3, 4)], ['open', 'open', 'open', 'open', '0']);
    return withExercise(leaf('Circuit Editor', { docId: c.id }));
  },
});

/* ---------------- Every exercise can be passed, and none is passed by its starter ---------------- */
{
  const g = (checks, codes) => gradeExercise(checks, { store: DocumentStore, formulas: [], answers: {}, codes }).results.map(r => r.ok);
  const surface = codeState('surface3');
  const solved = [
    [exercises[1].checks, [{ gens: SHOR.join('\n'), logicals: 'X = XXXIIIIII\nZ = ZIIZIIZII' }]],
    [exercises[2].checks.slice(0, 1), [{ ...surface, error: 'XXIIIIIII' }]],
    [exercises[3].checks.slice(1), [codeState('color8', { tPowers: CUBE_POWERS })]],
    [exercises[4].checks.slice(0, 1), [codeState('rm15', { error: SC.pauliString(SC.plain(0, 0b111), 15) })]],
  ];
  for (const [checks, codes] of solved) if (!g(checks, codes).every(Boolean)) throw new Error(`pqs12: an intended answer fails: ${checks[0].label}`);
  const starters = [[exercises[1].checks, [{ gens: '', logicals: '' }]], [exercises[2].checks.slice(0, 1), [surface]], [exercises[3].checks.slice(1), [codeState('color8')]], [exercises[4].checks.slice(0, 1), [codeState('rm15')]]];
  for (const [checks, codes] of starters) if (g(checks, codes).some(Boolean)) throw new Error(`pqs12: a starter already passes: ${checks[0].label}`);
}

export default {
  number: 12,
  prefix: 'pqs',
  part: 2,
  order: 22,
  title: 'Fault-tolerant quantum computation',
  page: 'pqs12.html',
  demos,
  exercises,
};

export const SOLUTIONS = { SHOR, CUBE_POWERS };

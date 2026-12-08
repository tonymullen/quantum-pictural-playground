/**
 * Chapter 8 — Picturing classical-quantum processes (PQP ch. 8): its demos and exercise starters.
 *
 * Text: textbook/ch08.html. PQP numbers are checked against the authors' PDF
 * (printed pages 448–546). PQP's classical spiders are the Playground's white
 * dots: thin legs are classical, thick legs quantum, so a dot with a thick
 * input and a thin output measures, the reverse encodes, and one with thick
 * legs only is a "bastard" spider (decoherence, discarding). A thick phase-free
 * Z spider is PQP's quantum spider (the doubled classical spider, Def. 8.68).
 *
 * The one-click spider rewrites (fuse, identity, copy) act on the green and red
 * spiders only, so every step with white dots here is drawn by hand and checked
 * with numbers (see the chapter report, Gaps).
 */
import {
  add, wire, proof, richProof, rewriteProof, diagram, circuit, leaf, split, withExercise, NT, Tensor,
  DocumentStore, ProofDocument, derivedDiagram,
} from '../demo-kit.mjs';
import { dephasingDilation, fuseEnvironment, nodesOf } from './ch06.mjs';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';
import * as KG from '../../js/core/KnownGates.js';

/* ---------------- Pieces of the doubled picture ---------------- */

/** A white dot; ins/outs list its legs, 'q' thick (quantum) or 'c' thin (classical). */
const dot = (d, x, y, ins, outs) => {
  const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** A doubled (thick) piece. */
const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A general (not necessarily pure) quantum process box, legs thin or thick. */
const proc = (d, type, x, y, label, ins, outs) => {
  const n = add(d, type, x, y, { label, i: ins.length, o: outs.length });
  n.thick = true; n.process = true;
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
const num = (d, label, x, y) => add(d, NT.SCALAR, x, y, { label });
const thin = (d, x, y) => add(d, NT.IDENTITY, x, y);
const thick = (d, x, y) => T(d, NT.IDENTITY, x, y);
const discard = (d, x, y) => add(d, NT.DISCARD, x, y);

const measure = d => dot(d, 200, 220, ['q'], ['c']);
const encode = d => dot(d, 200, 220, ['c'], ['q']);
const copy = d => dot(d, 200, 220, ['c'], ['c', 'c']);
const del = d => dot(d, 200, 220, ['c'], []);
const decoherence = d => dot(d, 200, 220, ['q'], ['q']);
/** Measuring, then encoding (Def. 8.61's definition of decoherence). */
const measureEncode = d => { const m = dot(d, 200, 270, ['q'], ['c']), e = dot(d, 200, 170, ['c'], ['q']); wire(d, m, 0, e, 0); };
/** The non-demolition ONB measurement (8.80): a bastard spider, thick in, thick and thin out. */
const nonDemolition = (d, x = 200, y = 260) => dot(d, x, y, ['q'], ['q', 'c']);

/** The unitary that turns the Bell basis into the computational one: CNOT, then H on the first wire. */
const I2 = Tensor.fromRows([[[1, 0], [0, 0]], [[0, 0], [1, 0]]]);
const BELL_DAG = Tensor.mul(Tensor.kron(KG.H, I2), KG.CNOT);

/**
 * Û, the classically controlled X (PQP §8.4.2), from spiders: the bit is encoded
 * (a thin-in, thick-out dot) into a leg of a thick X spider on the quantum wire;
 * the number 2 normalises it. Returns the encode dot (its input is the control)
 * and the spider (input 1 is the quantum input, output 0 the quantum output).
 */
const controlledX = (d, x, y) => {
  const e = dot(d, x - 45, y + 55, ['c'], ['q']), xs = T(d, NT.X_SPIDER, x, y, { i: 2, o: 1 });
  wire(d, e, 0, xs, 0); num(d, '2', x + 60, y);
  return { e, xs };
};
/** Û† for the same Û: the thick X spider splits off a leg, which is measured (the bit comes out). */
const controlledXdag = (d, x, y) => {
  const xs = T(d, NT.X_SPIDER, x, y, { i: 1, o: 2 }), m = dot(d, x - 45, y - 55, ['q'], ['c']);
  wire(d, xs, 0, m, 0); num(d, '2', x + 60, y);
  return { xs, m };
};

/** A proof checked for every basis value of its variables (like proof(), which it extends). */
function forAllProof(name, vars, steps) {
  const p = DocumentStore.add(new ProofDocument(name));
  p.forAll = [...vars];
  steps.forEach((st, k) => {
    p.addEmptyStep(); st.build(p.steps[k].diagram);
    if (k > 0) { p.steps[k].relation = st.relation || '='; p.steps[k].note = st.note || ''; }
  });
  p._undoStack = [];
  const r = p.checkAll();
  if (r.status !== 'ok') throw new Error(`Demo proof "${name}" does not check at step ${r.firstBad}: ${r.results[r.firstBad].hint}`);
  return p;
}

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp08-tour',
  anchor: 'playground',
  name: '8.0 Classical wires and white dots',
  description: 'The workbook for Chapter 8’s walkthrough. Thin wires are classical, thick ones quantum. White dots with '
    + 'thin and thick legs measure, encode, copy and delete; measuring the thick state |+⟩ gives a fair coin '
    + '(PQP §8.1.3); measuring then encoding is decoherence (Def. 8.61); and a green spider on a thin wire next to '
    + 'thick ones is shown as an error (strict typing).',
  features: ['node-white-dot', 'diagram-leg-thin-thick', 'diagram-thick', 'diagram-legs', 'diagram-strict-typing',
    'node-state', 'numbers-linked', 'numbers-process', 'numbers-outcomes', 'proof-check', 'diagram-doc-select'],
  build() {
    const mp = diagram('Measuring |+⟩', d => { const s = T(d, NT.STATE, 200, 300, { label: '+' }), m = dot(d, 200, 200, ['q'], ['c']); wire(d, s, 0, m, 0); });
    diagram('Measure', measure); diagram('Encode', encode); diagram('Copy', copy); diagram('Delete', del);
    diagram('Decoherence', decoherence);
    diagram('Mistyped: a green spider on a classical wire', d => {
      const m = dot(d, 200, 300, ['q'], ['c']), z = add(d, NT.Z_SPIDER, 200, 200);
      wire(d, m, 0, z, 0);
    });
    const p = proof('Measure, then encode = decoherence', [
      { build: measureEncode },
      { build: decoherence, relation: '=', note: 'Fuse spiders: the two white dots are one (PQP (8.63))' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.55, leaf('Diagram Editor', { docId: mp.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: mp.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqp08-classical',
  anchor: 'sec-8-1',
  name: '8.1 Classical wires, cq-maps and deleting',
  description: 'PQP §8.1: encoding a classical value gives the doubled basis state (8.6); encoding then discarding is '
    + 'deleting (8.15); measuring is causal, worked out with a sum (8.14); and causal cq-maps compose to causal ones '
    + '(PQP p. 466), assumed of the symbols Φ and Ψ.',
  features: ['node-white-dot', 'node-discard', 'diagram-process-kind', 'diagram-leg-thin-thick', 'proof-for-all',
    'proof-assumptions', 'diagram-sum-over', 'proof-check', 'proof-rule-note', 'rule-sum'],
  build() {
    const phi = diagram('A cq-map Φ', d => {
      const c = thin(d, 150, 330), q = thick(d, 230, 330);
      const f = proc(d, NT.MORPHISM, 200, 230, 'Φ', ['c', 'q'], ['q', 'c']);
      wire(d, c, 0, f, 0); wire(d, q, 0, f, 1);
    });
    const p = forAllProof('Encoding a classical value (8.6)', ['i'], [
      { build: d => { const s = add(d, NT.STATE, 200, 300, { label: 'i' }), e = dot(d, 200, 200, ['c'], ['q']); wire(d, s, 0, e, 0); } },
      { build: d => T(d, NT.STATE, 200, 250, { label: 'i' }), relation: '=', note: 'encode sends the value i to the doubled basis state i (8.6)' },
    ]);
    proof('Encode, then discard = delete (8.15)', [
      { build: d => { const e = dot(d, 200, 260, ['c'], ['q']), x = discard(d, 200, 170); wire(d, e, 0, x, 0); } },
      { build: d => { d.setSumIndices(['i']); add(d, NT.EFFECT, 200, 220, { label: 'i' }); }, relation: '=', note: 'encode = Σᵢ |i⟩ doubled ⟨i|, and the discard of a doubled basis state is 1 (8.6), (5.37)' },
      { build: del, relation: '=', note: 'delete = Σᵢ ⟨i| (8.14)' },
    ]);
    proof('Measuring is causal', [
      { build: d => { const m = dot(d, 200, 260, ['q'], ['c']), x = dot(d, 200, 170, ['c'], []); wire(d, m, 0, x, 0); } },
      { build: d => { d.setSumIndices(['i']); const m = dot(d, 200, 260, ['q'], ['c']), e = add(d, NT.EFFECT, 200, 170, { label: 'i' }); wire(d, m, 0, e, 0); },
        relation: '=', note: 'delete = Σᵢ ⟨i| (8.14)' },
      { build: d => { d.setSumIndices(['i']); T(d, NT.EFFECT, 200, 220, { label: 'i' }); }, relation: '=', note: 'measuring, then testing for i, is the doubled effect i (8.6)' },
      { build: d => discard(d, 200, 220), relation: '=', note: 'Σᵢ of the doubled effects i is the discard (5.37)' },
    ]);
    proof('Causal cq-maps compose', [
      { build: d => { const f = proc(d, NT.MORPHISM, 200, 330, 'Φ', ['q'], ['q', 'c']), g = proc(d, NT.MORPHISM, 188, 220, 'Ψ', ['q'], ['q']);
        const x = discard(d, 188, 130), y = dot(d, 250, 230, ['c'], []); wire(d, f, 0, g, 0); wire(d, g, 0, x, 0); wire(d, f, 1, y, 0); } },
      { build: d => { const f = proc(d, NT.MORPHISM, 200, 330, 'Φ', ['q'], ['q', 'c']); const x = discard(d, 188, 230), y = dot(d, 250, 230, ['c'], []);
        wire(d, f, 0, x, 0); wire(d, f, 1, y, 0); }, relation: '=', note: 'Ψ is causal (8.16)' },
      { build: d => discard(d, 200, 280), relation: '=', note: 'Φ is causal (8.16)' },
    ], { 'Φ': 'causal', 'Ψ': 'causal' });
    return split('horizontal', 0.58,
      leaf('Proof Editor', { proofId: p.id, selected: 1 }),
      leaf('Diagram Editor', { docId: phi.id, orientation: 'pqp', view: { fitted: true } }));
  },
});

demos.push({
  id: 'pqp08-spiders',
  anchor: 'sec-8-2',
  name: '8.2 Spiders',
  description: 'PQP §8.2: the classical maps copy, delete, match, the uniform state and the cup and cap are all white '
    + 'dots (Def. 8.31). Copy copies basis states (8.21) and is an isometry (8.22); copying then deleting a copy does '
    + 'nothing (8.26); and two connected spiders fuse into one (Thm 8.34).',
  features: ['node-white-dot', 'diagram-spider-legs', 'diagram-legs', 'proof-for-all', 'proof-check', 'proof-rule-note',
    'rule-fuse', 'numbers-linked', 'numbers-matrix', 'dirac-generate'],
  build() {
    const cp = diagram('Copy', copy);
    diagram('Delete', del);
    diagram('Match', d => dot(d, 200, 220, ['c', 'c'], ['c']));
    diagram('The uniform state (unnormalised)', d => dot(d, 200, 220, [], ['c']));
    diagram('Correlate: the cup as a spider', d => dot(d, 200, 220, [], ['c', 'c']));
    diagram('A spider with two inputs and three outputs', d => dot(d, 200, 220, ['c', 'c'], ['c', 'c', 'c']));
    const p = forAllProof('Copying a basis state (8.21)', ['i'], [
      { build: d => { const s = add(d, NT.STATE, 200, 300, { label: 'i' }), c = dot(d, 200, 200, ['c'], ['c', 'c']); wire(d, s, 0, c, 0); } },
      { build: d => { add(d, NT.STATE, 170, 250, { label: 'i' }); add(d, NT.STATE, 230, 250, { label: 'i' }); }, relation: '=', note: 'copy: Σⱼ |jj⟩⟨j| applied to |i⟩ (8.21)' },
    ]);
    proof('Copying is an isometry (8.22)', [
      { build: d => { const w = thin(d, 200, 360), a = dot(d, 200, 280, ['c'], ['c', 'c']), b = dot(d, 200, 160, ['c', 'c'], ['c']);
        wire(d, w, 0, a, 0); wire(d, a, 0, b, 0); wire(d, a, 1, b, 1); } },
      { build: d => thin(d, 200, 250), relation: '=', note: 'Fuse spiders: one spider with one input and one output is a wire (8.39)' },
    ]);
    proof('Copy, then delete a copy = a wire (8.26)', [
      { build: d => { const w = thin(d, 200, 340), a = dot(d, 200, 260, ['c'], ['c', 'c']), x = dot(d, 240, 170, ['c'], []);
        wire(d, w, 0, a, 0); wire(d, a, 1, x, 0); } },
      { build: d => thin(d, 200, 250), relation: '=', note: 'Fuse spiders (8.42), then (8.39)' },
    ]);
    proof('Two spiders fuse (8.42)', [
      { build: d => { const a = dot(d, 200, 300, ['c'], ['c', 'c']), b = dot(d, 240, 200, ['c'], ['c', 'c']); wire(d, a, 1, b, 0); } },
      { build: d => dot(d, 200, 250, ['c'], ['c', 'c', 'c']), relation: '=', note: 'Fuse spiders (Thm 8.34)' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: cp.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: cp.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqp08-quantum',
  anchor: 'sec-8-3',
  name: '8.3 Measuring, encoding and decoherence as spiders',
  description: 'PQP §8.3: measuring then deleting is discarding (8.60), encoding then discarding is deleting (8.61); '
    + 'decoherence, a white dot with thick legs, sends |+⟩ to the maximally mixed state; the thick green spider with '
    + 'two legs (a quantum spider) is a plain wire, while the white one is decoherence (Def. 8.71); measuring all of '
    + 'a GHZ state gives a classical spider (Example 8.75); decoherence on half of a Bell state disentangles it '
    + '(Thm 8.82); and the dephasing dilation, a CNOT onto an environment in |0⟩ that is discarded, is decoherence, '
    + 'proved with the Playground’s rewrites: ⏚ fuses into the doubled copy spider (8.70), Thm 8.72.',
  features: ['node-white-dot', 'node-discard', 'node-z-spider', 'diagram-thick', 'diagram-leg-thin-thick',
    'numbers-linked', 'numbers-process', 'numbers-state-vector-density', 'numbers-bloch', 'proof-check', 'proof-rule-note',
    'rule-fuse', 'rule-identity', 'rule-discard-leg', 'link-circuit-diagram', 'circuit-outputs'],
  build() {
    const dp = diagram('Decoherence of |+⟩', d => { const s = T(d, NT.STATE, 200, 300, { label: '+' }), x = dot(d, 200, 200, ['q'], ['q']); wire(d, s, 0, x, 0); });
    diagram('Decoherence', decoherence);
    diagram('The GHZ state (a quantum spider)', d => T(d, NT.Z_SPIDER, 200, 220, { i: 0, o: 3 }));
    const p = proof('Measure, then delete = discard (8.60)', [
      { build: d => { const m = dot(d, 200, 260, ['q'], ['c']), x = dot(d, 200, 170, ['c'], []); wire(d, m, 0, x, 0); } },
      { build: d => dot(d, 200, 220, ['q'], []), relation: '=', note: 'Fuse spiders' },
      { build: d => discard(d, 200, 220), relation: '=', note: 'a white dot with one thick leg is the discard (8.70)' },
    ]);
    proof('Encode, then discard = delete (8.61)', [
      { build: d => { const e = dot(d, 200, 260, ['c'], ['q']), x = discard(d, 200, 170); wire(d, e, 0, x, 0); } },
      { build: d => { const e = dot(d, 200, 260, ['c'], ['q']), x = dot(d, 200, 170, ['q'], []); wire(d, e, 0, x, 0); }, relation: '=', note: 'the discard is a white dot with one thick leg (8.70)' },
      { build: del, relation: '=', note: 'Fuse spiders' },
    ]);
    proof('A quantum spider with two legs is a wire', [
      { build: d => T(d, NT.Z_SPIDER, 200, 220) },
      { build: d => thick(d, 200, 220), relation: '=', note: 'the doubled spider with one input and one output is the doubled wire (8.39), (8.66)' },
    ]);
    proof('Measuring all of a GHZ state (Example 8.75)', [
      { build: d => { const g = T(d, NT.Z_SPIDER, 200, 300, { i: 0, o: 3 }); for (let k = 0; k < 3; k++) { const m = dot(d, 150 + 50 * k, 200, ['q'], ['c']); wire(d, g, k, m, 0); } } },
      { build: d => dot(d, 200, 250, [], ['c', 'c', 'c']), relation: '=', note: 'measuring a doubled spider’s legs leaves one classical spider (Thm 8.72)' },
    ]);
    proof('Decoherence destroys entanglement (Thm 8.82)', [
      { build: d => { const c = T(d, NT.CUP, 200, 300), x = dot(d, 220, 210, ['q'], ['q']); wire(d, c, 1, x, 0); } },
      { build: d => dot(d, 200, 250, [], ['q', 'q']), relation: '=', note: 'Fuse spiders: the cup is a spider too (8.39)' },
    ]);
    const deph = dephasingDilation('Dephasing, as a dilation');
    rewriteProof('A dilation of decoherence', derivedDiagram(deph), [
      ...fuseEnvironment,
      { rule: 'discard-leg', pick: d => nodesOf(d, 'discard'),
        note: 'fuse ⏚ into a spider: ⏚ is a white dot (8.70), so the doubled copy spider with an output discarded is one white dot (Thm 8.72): decoherence' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: dp.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: dp.id, stateView: 'density' })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqp08-protocols',
  anchor: 'sec-8-4',
  name: '8.4 Measurements and controlled gates with spiders',
  description: 'PQP §8.4: the non-demolition measurement (8.80) is one white dot, with a thick input and a thick and a '
    + 'thin output; discarding its quantum output gives the measurement, deleting its outcome gives decoherence (8.81), '
    + 'and measuring twice is measuring once and copying the outcome (Example 8.93). A classically controlled X, built '
    + 'in the Circuit Editor, appears in its diagram as a dot that copies the bit and encodes it into a thick X spider.',
  features: ['node-white-dot', 'node-discard', 'circuit-measure', 'circuit-classical-control', 'circuit-show-diagram',
    'link-circuit-diagram', 'diagram-generated-readonly', 'node-x-spider', 'diagram-thick', 'proof-check', 'proof-rule-note'],
  build() {
    const c = circuit('Measure, then a controlled X', 2, [[0, 0, 'measure'], [1, 0, 'ctrl'], [1, 1, 'X']], ['open', 'open']);
    const gen = derivedDiagram(c);
    diagram('The non-demolition measurement (8.80)', d => nonDemolition(d, 200, 220));
    diagram('Û: a controlled X from spiders', d => { const ci = thin(d, 140, 360), q = thick(d, 220, 360), u = controlledX(d, 220, 240); wire(d, ci, 0, u.e, 0); wire(d, q, 0, u.xs, 1); });
    const p = proof('Non-demolition, quantum output discarded = measure', [
      { build: d => { const a = nonDemolition(d), b = discard(d, 180, 170); wire(d, a, 0, b, 0); } },
      { build: measure, relation: '=', note: 'Fuse spiders: the discard is a white dot (8.70)' },
    ]);
    proof('Non-demolition, outcome deleted = decoherence (8.81)', [
      { build: d => { const a = nonDemolition(d), b = dot(d, 230, 170, ['c'], []); wire(d, a, 1, b, 0); } },
      { build: decoherence, relation: '=', note: 'Fuse spiders' },
    ]);
    proof('Measuring twice = measuring once and copying (Example 8.93)', [
      { build: d => { const a = nonDemolition(d, 200, 300), b = nonDemolition(d, 190, 200); wire(d, a, 0, b, 0); } },
      { build: d => { const a = nonDemolition(d, 200, 300), b = dot(d, 240, 200, ['c'], ['c', 'c']); wire(d, a, 1, b, 0); }, relation: '=', note: 'Fuse spiders (bastard-spider fusion, Thm 8.72)' },
    ]);
    return split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }),
        leaf('Diagram Editor', { docId: gen.id, orientation: 'pqp', view: { fitted: true } })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'Copying basis states',
  level: 1,
  summary: 'A basis state copies through the copy spider; |+⟩ does not (Thm 8.18).',
  features: ['node-white-dot', 'node-state', 'proof-for-all', 'proof-goal', 'proof-add-step', 'proof-edit-step',
    'proof-rule-note', 'proof-form-witness', 'proof-relation', 'diagram-label', 'dirac-generate', 'exercise-goal-progress',
    'exercise-choice', 'exercise-submit'],
  statement: 'PQP Definition 8.17: the **copy** spider is $\\sum_i |ii\\rangle\\langle i|$, a white dot with one thin input '
    + 'and two thin outputs. It copies basis states, equation (8.21); Theorem 8.18 says the non-zero states it copies are '
    + 'exactly the basis states.\n\n'
    + '- (a) Prove (8.21) in the proof **i is copied**: it is checked for i = 0 and i = 1 at once (for all i). Add a step between the given ends, drawn by hand (＋ Step, then edit the copy), and name its rule.\n'
    + '- (b) In the proof **Is + copied?**, D₁ is |+⟩ fed into the copy spider. Add D₂, two |+⟩ side by side, and set the relation to ≠: a counterexample.\n'
    + '- (c) Generate the Dirac form of D₁ in (b), and answer the questions below.',
  done: 'Both proofs are solved and the questions answered.',
  checks: [
    { kind: 'goal', proof: 'i is copied', label: '(a) The basis state i copies, for every i' },
    { kind: 'goal', proof: 'Is + copied?', label: '(b) |+⟩ is not copied: a counterexample' },
    { kind: 'choice', id: 'p1', label: '(c) What copying |+⟩ gives',
      question: 'What does the copy spider make from |+⟩ = (|0⟩ + |1⟩)/√2?',
      options: ['|+⟩ ⊗ |+⟩', '(|00⟩ + |11⟩)/√2, the Bell state: a superposition of two copies of each basis state', '|0⟩ ⊗ |0⟩', 'Nothing: copy is zero on |+⟩'],
      answer: 1,
      explain: 'Copy is linear, so it copies |0⟩ and |1⟩ separately and adds: (|00⟩ + |11⟩)/√2. That is entangled, and not |+⟩ ⊗ |+⟩.',
      why: ['That is what a cloner would give; D₁ ≠ D₂ in (b) says copy does not.', null, 'Only |0⟩ copies to that.', 'Generate D₁’s formula: it is not zero.'] },
    { kind: 'choice', id: 'p2', label: '(c) Why only basis states',
      question: 'PQP’s proof of Theorem 8.18 uses that copy is an isometry (8.22). Why does that rule out copying any normalised state other than a basis state?',
      options: [
        'Because an isometry cannot change the norm.',
        'Because copy is not linear on superpositions.',
        'An isometry can clone two normalised states only if they are equal or orthogonal (Thm 4.85); a state copied as well as every basis state would have to be orthogonal to all of them, so it would be 0.',
        'Because |+⟩ is not normalised.',
      ],
      answer: 2,
      explain: 'Copying is an isometry, and isometries clone only orthogonal (or equal) states. A non-zero state orthogonal to a whole basis does not exist.',
      why: ['True of isometries, but it does not say which states can be copied.', 'Copy is a linear map: that is exactly why it cannot copy superpositions.', null, '|+⟩ is normalised.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('i is copied', { forAll: ['i'],
      given: d => { const s = add(d, NT.STATE, 200, 300, { label: 'i' }), c = dot(d, 200, 200, ['c'], ['c', 'c']); wire(d, s, 0, c, 0); },
      goal: d => { add(d, NT.STATE, 170, 250, { label: 'i' }); add(d, NT.STATE, 230, 250, { label: 'i' }); } });
    richProof('Is + copied?', { form: 'witness',
      given: d => { const s = add(d, NT.STATE, 200, 300, { label: '+' }), c = dot(d, 200, 200, ['c'], ['c', 'c']); wire(d, s, 0, c, 0); } });
    return withExercise(split('vertical', 0.62,
      leaf('Proof Editor', { proofId: a.id, selected: 0 }),
      leaf('Dirac Formula Editor', {})));
  },
});

exercises.push({
  title: 'Spiders fuse',
  level: 1,
  summary: 'A connected tangle of white dots is one spider (Cor. 8.35); yanking is fusion (8.36); the spider with no legs is 2.',
  features: ['node-white-dot', 'diagram-spider-legs', 'diagram-legs', 'diagram-add-node', 'diagram-draw-wire',
    'proof-goal', 'proof-add-step', 'proof-edit-step', 'proof-rule-note', 'rule-fuse', 'diagram-paste-replace',
    'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP Theorem 8.34: two spiders joined by at least one wire **fuse** into one, keeping all their other legs. '
    + 'So any connected diagram of spiders is a single spider, fixed by its numbers of inputs and outputs '
    + '(Cor. 8.35).\n\n'
    + '- (a) In the proof **A tangle is one spider**, fuse the white dots one pair at a time until one is left. Each step is drawn by hand: copy the step (＋ Step), delete two joined dots and put one dot with their outside legs in their place. Name the rule (*Fuse spiders*).\n'
    + '- (b) The cup and the cap are spiders too (8.39). Prove **Yanking is spider fusion** (8.36) the same way.\n'
    + '- (c) In the diagram **The spider with no legs**, put one white dot with no inputs and no outputs. What number is it? PQP Exercise 8.37 asks you to show it is the circle, the dimension.',
  done: 'Both proofs are solved, the spider with no legs is drawn, and the question answered.',
  checks: [
    { kind: 'goal', proof: 'A tangle is one spider', label: '(a) The tangle fuses to one spider' },
    { kind: 'goal', proof: 'Yanking is spider fusion', label: '(b) Yanking, by fusion' },
    { kind: 'diagram', doc: 'The spider with no legs', equals: '2', nodes: { dot: [''] }, label: '(c) “The spider with no legs” is one white dot, and is the dimension' },
    { kind: 'choice', id: 'p1', label: 'Counting legs',
      question: 'A connected diagram of white dots on thin wires has three loose inputs and one loose output (and some wires between the dots). By Corollary 8.35, what is it?',
      options: ['It depends on how the dots are wired.', 'The spider with three inputs and one output.', 'Zero: matching three things never works.', 'Three copies of the wire.'],
      answer: 1,
      explain: 'Fusion squashes a connected diagram of spiders into one, so only the numbers of inputs and outputs are left.',
      why: ['Only connectivity matters, and for spiders even less: just whether they are connected, and the loose legs.', null, 'It sends |iii⟩ to |i⟩, so it is not zero.', 'Three wires have three outputs.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('A tangle is one spider', {
      given: d => {
        const w = thin(d, 200, 420), a1 = dot(d, 200, 360, ['c'], ['c', 'c']), b = dot(d, 160, 260, ['c'], ['c', 'c']), c = dot(d, 240, 180, ['c', 'c'], ['c']);
        wire(d, w, 0, a1, 0); wire(d, a1, 0, b, 0); wire(d, a1, 1, c, 1); wire(d, b, 1, c, 0);
      },
      goal: d => { const w = thin(d, 200, 320), c = dot(d, 200, 230, ['c'], ['c', 'c']); wire(d, w, 0, c, 0); },
    });
    richProof('Yanking is spider fusion', {
      given: d => {
        const w = thin(d, 140, 340), k = dot(d, 170, 200, ['c', 'c'], []), u = dot(d, 230, 290, [], ['c', 'c']);
        wire(d, w, 0, k, 0); wire(d, u, 0, k, 1);
      },
      goal: d => thin(d, 200, 250),
    });
    diagram('The spider with no legs', () => {});
    return withExercise(leaf('Proof Editor', { proofId: a.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Decoherence',
  level: 1,
  summary: 'Encoding then measuring is nothing (8.58); measuring then encoding, decoherence, is a projector but not the identity.',
  features: ['node-white-dot', 'diagram-leg-thin-thick', 'diagram-thick', 'node-state', 'proof-goal', 'proof-add-step',
    'proof-edit-step', 'proof-rule-note', 'proof-form-witness', 'proof-relation', 'numbers-linked', 'numbers-process',
    'numbers-state-vector-density', 'numbers-bloch', 'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP Definition 8.61: **decoherence** is measuring, then encoding. Measuring and encoding are white dots, so '
    + 'decoherence is one white dot with a thick input and a thick output (8.63). In the other order, encoding then '
    + 'measuring is a plain classical wire (Prop. 8.58, (8.58)).\n\n'
    + '- (a) Prove (8.58) in the proof **Encode, then measure**.\n'
    + '- (b) Prove PQP Lemma 8.63 in **Decoherence is a projector**: decoherence twice is decoherence once.\n'
    + '- (c) In the proof **Decoherence is not the identity**, add D₂, a thick wire, with ≠.\n'
    + '- (d) In the diagram **Decohered |+⟩**, feed the thick state |+⟩ into decoherence. Look at it in the Numbers Editor, as a density matrix and on the Bloch ball, and answer the question below (PQP Exercise 8.65).',
  done: 'The three proofs are solved, “Decohered |+⟩” is built, and the question answered.',
  checks: [
    { kind: 'goal', proof: 'Encode, then measure', label: '(a) Encoding, then measuring, is a classical wire' },
    { kind: 'goal', proof: 'Decoherence is a projector', label: '(b) Decoherence twice is decoherence once' },
    { kind: 'goal', proof: 'Decoherence is not the identity', label: '(c) Decoherence is not the thick wire: a counterexample' },
    { kind: 'diagram', doc: 'Decohered |+⟩', equals: '\\frac{1}{2}(|0\\rangle\\langle 0| + |1\\rangle\\langle 1|)', nodes: { state: ['+'], dot: [''] }, label: '(d) “Decohered |+⟩” is |+⟩ through decoherence' },
    { kind: 'choice', id: 'p1', label: '(d) What decoherence does to a density matrix',
      question: 'What does decoherence do to the density matrix of a state, written in its basis?',
      options: ['Nothing: it is causal, so it keeps the state.', 'It keeps the diagonal (the outcome probabilities) and sets every off-diagonal entry to 0.', 'It replaces the state by the maximally mixed state, whatever it was.', 'It transposes the matrix.'],
      answer: 1,
      explain: 'PQP §8.3.2: measuring keeps only ρᵢᵢ = P(i|ρ), and encoding puts them back on the diagonal. On the Bloch ball, every state drops onto the axis through |0⟩ and |1⟩ (8.65). |+⟩ has no Z component, so it lands in the centre.',
      why: ['Causal means it preserves the trace (discarding), not that it does nothing: (c) shows it changes states.', null, 'That is true of |+⟩ only; |0⟩ decoheres to itself.', 'Transposing is a different map; check it on |+⟩ with a phase.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('Encode, then measure', {
      given: d => { const e = dot(d, 200, 270, ['c'], ['q']), m = dot(d, 200, 170, ['q'], ['c']); wire(d, e, 0, m, 0); },
      goal: d => thin(d, 200, 220),
    });
    richProof('Decoherence is a projector', {
      given: d => { const x = dot(d, 200, 280, ['q'], ['q']), y = dot(d, 200, 170, ['q'], ['q']); wire(d, x, 0, y, 0); },
      goal: decoherence,
    });
    richProof('Decoherence is not the identity', { form: 'witness', given: decoherence });
    const dp = diagram('Decohered |+⟩', () => {});
    return withExercise(split('vertical', 0.55,
      leaf('Proof Editor', { proofId: a.id, selected: 0 }),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: dp.id, orientation: 'pqp' }),
        leaf('Numbers Editor', { docId: dp.id, stateView: 'density' }))));
  },
});

// Dense coding: Aleks's bits on q0, q1 (measured at once, so classical); a Bell pair on q2, q3; Bob's Bell
// measurement. Aleks's classically controlled gates go in new steps between the Bell pair and Bob's CNOT.
const DENSE = '\\rho \\mapsto |00\\rangle\\langle 00| \\rho |00\\rangle\\langle 00| + |01\\rangle\\langle 01| \\rho |01\\rangle\\langle 01| '
  + '+ |10\\rangle\\langle 10| \\rho |10\\rangle\\langle 10| + |11\\rangle\\langle 11| \\rho |11\\rangle\\langle 11|';

exercises.push({
  title: 'Dense coding',
  level: 2,
  summary: 'Two classical bits through one qubit, with a shared Bell pair (§8.1.2, §8.4.4).',
  features: ['circuit-place-gates', 'circuit-measure', 'circuit-classical-control', 'circuit-control', 'gate-x', 'gate-z',
    'circuit-inputs', 'circuit-outputs', 'numbers-linked', 'numbers-outcomes', 'circuit-show-diagram', 'exercise-choice',
    'exercise-submit'],
  statement: 'PQP §8.1.2: with a Bell state shared in advance, Aleks can send Bob **two** classical bits by sending him '
    + '**one** qubit. He applies a Pauli correction chosen by his bits to his half of the Bell pair and sends it; Bob '
    + 'measures both halves in the Bell basis (PQP (8.93)).\n\n'
    + 'In the circuit **Dense coding**, q0 and q1 hold Aleks’s bits a and b: they are measured at once, so from then on '
    + 'they are classical wires. q2 and q3 start as a Bell pair; q2 is Aleks’s half. At the end Bob undoes the Bell '
    + 'pair and measures.\n\n'
    + '- (a) Between the Bell pair and Bob’s part, add Aleks’s two **classically controlled** gates on q2 (each a control on a measured wire, in a new step of its own: drop a gate between two steps to make one), so that Bob’s outcome on q2 is a and on q3 is b, for every a and b. Try values with the pickers on q0 and q1 and read the outcome probabilities in the Numbers Editor; set both pickers back to open before you Submit.\n'
    + '- (b) and (c) Answer the questions below.',
  done: 'Bob reads Aleks’s bits for all four inputs, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Dense coding', equals: DENSE, label: '(a) Bob reads a on q2 and b on q3, for every a and b (inputs open)' },
    { kind: 'choice', id: 'p1', label: '(b) What dense coding relies on',
      question: 'PQP Remark 8.2 contrasts dense coding with teleportation. Which property of the Bell basis does dense coding rely on?',
      options: ['That the Bell maps are unitary.', 'That the four Bell states form an orthonormal basis, so Bob’s measurement tells them apart perfectly.', 'That the Bell states are entangled, so Bob’s qubit already holds the bits.', 'That classical wires can be copied.'],
      answer: 1,
      explain: 'Teleportation uses that the Bell maps are unitary (Bob can undo them); dense coding uses that their states are orthonormal (Bob can distinguish them).',
      why: ['That is what teleportation relies on (Remark 8.2).', null, 'Before Aleks acts, Bob’s half is maximally mixed: it holds nothing.', 'Nothing is copied here.'] },
    { kind: 'choice', id: 'p2', label: '(c) In dimension D',
      question: 'With a D-dimensional system in place of the qubit, how many different classical messages can Aleks send this way?',
      options: ['D', '2D', 'D²', '2^D'],
      answer: 2,
      explain: 'There are D² Bell-type states for two D-dimensional systems, one per message (PQP §8.1.2).',
      why: ['That is what one D-dimensional system carries without the shared pair.', 'Count the orthonormal states of two D-dimensional systems.', null, 'Count the orthonormal states of two D-dimensional systems.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Dense coding', 4, [
      [0, 0, 'measure'], [0, 1, 'measure'], [0, 2, 'H'], [1, 2, 'ctrl'], [1, 3, 'X'],
      [2, 2, 'ctrl'], [2, 3, 'X'], [3, 2, 'H'], [4, 2, 'measure'], [4, 3, 'measure'],
    ], ['open', 'open', '0', '0']);
    c.setOutput(0, 'discard'); c.setOutput(1, 'discard');
    c._undoStack = [];
    return withExercise(split('vertical', 0.55,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Numbers Editor', { docId: c.id })));
  },
});

const CX = '\\rho \\mapsto (|00\\rangle\\langle 00| + |01\\rangle\\langle 01|) \\rho (|00\\rangle\\langle 00| + |01\\rangle\\langle 01|) '
  + '+ (|10\\rangle\\langle 11| + |11\\rangle\\langle 10|) \\rho (|10\\rangle\\langle 11| + |11\\rangle\\langle 10|)';

exercises.push({
  title: 'A classically controlled X',
  level: 2,
  summary: 'A controlled unitary as one cq-map: its defining equations for each i (8.82), and as one spider equation (8.84).',
  features: ['circuit-place-gates', 'circuit-measure', 'circuit-classical-control', 'circuit-show-diagram',
    'link-circuit-diagram', 'node-white-dot', 'node-x-spider', 'diagram-thick', 'proof-for-all', 'proof-goal',
    'proof-add-step', 'proof-edit-step', 'proof-rule-note', 'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP §8.4.2 draws a **controlled unitary** as one cq-map Û with a thin (classical) control and a thick '
    + 'quantum wire. Feeding it the basis state i picks the unitary Ûᵢ, and being a controlled isometry means '
    + 'Ûᵢ† ∘ Ûᵢ = 1 for every i (8.82). Proposition 8.87 rolls all of these into one equation with spiders (8.84).\n\n'
    + 'Here Û is the classically controlled X. The diagram **Û: a controlled X from spiders** shows how to build it: the '
    + 'bit is encoded into a leg of a thick X spider, times 2. Û† is the same turned over: the X spider splits off a leg, '
    + 'which is measured.\n\n'
    + '- (a) In the circuit **Measure, then X**, measure q0 and then put an X on q1 controlled by the measured q0. Show its diagram (◇) and find Û in it.\n'
    + '- (b) Prove (8.82) for this Û in **For every i: Ûᵢ† Ûᵢ = 1** (checked for i = 0 and 1 at once).\n'
    + '- (c) Prove (8.84) in **One equation for all i (8.84)**: here the control is copied, one copy into Û and the other matched with Û†’s outcome.\n'
    + '- (d) Answer the question below.',
  done: 'The circuit is a measurement followed by a classically controlled X, both proofs are solved, and the question answered.',
  checks: [
    { kind: 'diagram', doc: 'Measure, then X', equals: CX, label: '(a) “Measure, then X” measures q0 and uses it to control an X on q1' },
    { kind: 'goal', proof: 'For every i: Ûᵢ† Ûᵢ = 1', label: '(b) (8.82): for each i, Ûᵢ† Ûᵢ is the wire' },
    { kind: 'goal', proof: 'One equation for all i (8.84)', label: '(c) (8.84), with spiders' },
    { kind: 'choice', id: 'p1', label: '(d) Why one equation is enough',
      question: 'Why does the single equation (8.84) say the same as (8.82) for every i?',
      options: [
        'Because Û is unitary as a whole.',
        'Feeding the basis state i into the control of both sides of (8.84), the copy spider hands i to Û and to the match (8.21), giving (8.82) for that i; and two processes that agree on every basis state are equal.',
        'Because spiders are self-adjoint.',
        'It does not: (8.84) is stronger than (8.82).',
      ],
      answer: 1,
      explain: 'This is PQP’s proof of Proposition 8.87: the copy rule (8.21) splits (8.84) into the equations (8.82), one per basis state, and basis states determine a process (Def. 5.2).',
      why: ['Û has a classical input; Proposition 8.89 says it is an isometry only up to a number.', null, 'True, but that is not what makes them equivalent.', 'Proposition 8.87 says they are equivalent.'] },
  ],
  ungraded: [],
  build() {
    const u = diagram('Û: a controlled X from spiders', d => { const ci = thin(d, 140, 360), q = thick(d, 220, 360), x = controlledX(d, 220, 240); wire(d, ci, 0, x.e, 0); wire(d, q, 0, x.xs, 1); });
    const mx = circuit('Measure, then X', 2, [], ['open', 'open']);
    const b = richProof('For every i: Ûᵢ† Ûᵢ = 1', { forAll: ['i'],
      given: d => {
        const s = add(d, NT.STATE, 140, 400, { label: 'i' }), w = thick(d, 220, 400);
        const x = controlledX(d, 220, 310); wire(d, s, 0, x.e, 0); wire(d, w, 0, x.xs, 1);
        const y = controlledXdag(d, 220, 180); wire(d, x.xs, 0, y.xs, 0);
        const ef = add(d, NT.EFFECT, 175, 80, { label: 'i' }), o = thick(d, 240, 90); wire(d, y.m, 0, ef, 0); wire(d, y.xs, 1, o, 0);
      },
      goal: d => thick(d, 220, 250),
    });
    richProof('One equation for all i (8.84)', {
      given: d => {
        const c = thin(d, 110, 440), cp = dot(d, 110, 390, ['c'], ['c', 'c']), w = thick(d, 220, 440);
        const x = controlledX(d, 220, 310); wire(d, c, 0, cp, 0); wire(d, cp, 0, x.e, 0); wire(d, w, 0, x.xs, 1);
        const y = controlledXdag(d, 220, 180); wire(d, x.xs, 0, y.xs, 0);
        const cap = dot(d, 130, 60, ['c', 'c'], []); wire(d, y.m, 0, cap, 0); wire(d, cp, 1, cap, 1);
        const o = thick(d, 240, 90); wire(d, y.xs, 1, o, 0);
      },
      goal: d => { const c = thin(d, 140, 300), x = dot(d, 140, 230, ['c'], []); wire(d, c, 0, x, 0); thick(d, 220, 250); },
    });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: u.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Circuit Editor', { docId: mx.id })),
      leaf('Proof Editor', { proofId: b.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Teleportation with spiders',
  level: 2,
  summary: 'Bob’s classically controlled corrections make teleportation a wire; without them he holds only noise (8.92).',
  features: ['circuit-place-gates', 'circuit-classical-control', 'circuit-measure', 'circuit-outputs', 'gate-x', 'gate-z',
    'numbers-outcomes', 'node-white-dot', 'node-discard', 'diagram-process-kind', 'node-box', 'proof-goal',
    'proof-add-step', 'proof-edit-step', 'proof-rule-note', 'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP §8.4.3 draws teleportation with spiders (8.88): Aleks measures his qubit and his half of a Bell pair '
    + 'in the Bell basis (a unitary, then measuring), and Bob applies a correction controlled by the two outcomes.\n\n'
    + '- (a) The circuit **Teleportation** has Aleks’s part: the Bell pair on q1, q2, then CNOT and H, then the two measurements; his outcomes are deleted at the end. Add Bob’s two corrections on q2, each controlled by one of the measured wires, so that the whole circuit is the identity channel from q0 to q2.\n'
    + '- (b) Without any correction, PQP (8.92) says Bob is left with noise. Prove it in **Without the correction (8.92)**: ρ is any state, B is the unitary CNOT-then-H, and the ½ normalises the cup. Use that measuring then deleting is discarding (8.60), and that a doubled unitary is causal.\n'
    + '- (c) PQP (8.91) keeps a copy of Aleks’s outcomes. In your circuit from (a), set the outputs of q0 and q1 to open (keep the outcomes), look at their probabilities in the Numbers Editor, then answer the question below. Set them back to ⏚ before you Submit.',
  done: 'Your circuit teleports, the proof of (b) is solved, and the question answered.',
  checks: [
    { kind: 'diagram', doc: 'Teleportation', equals: '\\rho \\mapsto \\rho', label: '(a) The circuit, outcomes deleted, is the identity channel' },
    { kind: 'goal', proof: 'Without the correction (8.92)', label: '(b) Without the correction, Bob’s qubit is maximally mixed' },
    { kind: 'choice', id: 'p1', label: '(c) What the outcomes say',
      question: 'Keeping Aleks’s two outcomes, what is their probability distribution, and what does it say about ρ?',
      options: ['It depends on ρ, so the bits carry half the information about ρ.', 'Uniform, ¼ each, whatever ρ is: the bits alone say nothing about ρ.', 'Always 00: Aleks’s measurement is deterministic.', 'It cannot be read: the outcomes are entangled with Bob’s qubit.'],
      answer: 1,
      explain: 'Each outcome happens with probability ¼ for every ρ (try |0⟩ and |+⟩ on q0). Only together with Bob’s qubit do the bits recover ρ, as (8.91) shows.',
      why: ['Try two different inputs on q0: the bars do not move.', null, 'Look at the bars: all four outcomes happen.', 'Classical wires carry probabilities, which the Numbers Editor shows.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Teleportation', 3, [
      [0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'], [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'],
      [4, 0, 'measure'], [4, 1, 'measure'],
    ], ['open', '0', '0']);
    c.setOutput(0, 'discard'); c.setOutput(1, 'discard');
    c._undoStack = [];
    const nc = richProof('Without the correction (8.92)', {
      given: d => {
        const r = proc(d, NT.STATE, 120, 390, 'ρ', [], ['q']), cup = T(d, NT.CUP, 230, 390);
        const b = T(d, NT.MORPHISM, 150, 290, { label: 'B', i: 2, o: 2, tensor: BELL_DAG });
        wire(d, r, 0, b, 0); wire(d, cup, 0, b, 1);
        const m0 = dot(d, 130, 210, ['q'], ['c']), m1 = dot(d, 170, 210, ['q'], ['c']); wire(d, b, 0, m0, 0); wire(d, b, 1, m1, 0);
        const d0 = dot(d, 130, 140, ['c'], []), d1 = dot(d, 170, 140, ['c'], []); wire(d, m0, 0, d0, 0); wire(d, m1, 0, d1, 0);
        num(d, '1/2', 330, 260);
      },
      goal: d => {
        const r = proc(d, NT.STATE, 120, 300, 'ρ', [], ['q']), x = discard(d, 120, 220); wire(d, r, 0, x, 0);
        const cup = T(d, NT.CUP, 240, 300), y = discard(d, 220, 220); wire(d, cup, 0, y, 0); num(d, '1/2', 330, 260);
      },
    });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Proof Editor', { proofId: nc.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Mixing with spiders',
  level: 2,
  summary: 'The maximally mixed state from spiders; a mixture is an encoded classical state; mixing vs superposing.',
  features: ['node-white-dot', 'node-discard', 'node-cup', 'diagram-sum-over', 'proof-goal', 'proof-add-step',
    'proof-edit-step', 'proof-rule-note', 'rule-sum', 'mix-editor', 'mix-mode-mix', 'mix-compare', 'mix-record',
    'mix-result', 'numbers-purity', 'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP §8.3.4: mixing needs no sums once there are spiders. A probability distribution p is a classical '
    + 'state, and encoding it gives the quantum state $\\sum_i p_i |i\\rangle\\langle i|$ (§8.1.3). The uniform '
    + 'distribution, encoded, is the maximally mixed state.\n\n'
    + '- (a) Prove **The maximally mixed state, two ways**: ½ times the white dot with no input and one thick output (the encoded uniform state) is ½ times the thick cup with one leg discarded.\n'
    + '- (b) Prove **A mixture is an encoded classical state**: the sum over i of (the probability p tested for i) times the doubled basis state i is p encoded. Step through the sum as PQP does in §8.1.3.\n'
    + '- (c) In the Mix & Superpose Editor, make **Coin flip** a mix of the circuits **Heads** (|0⟩) and **Tails** (|1⟩), ½ each. Switch on *Record which term ran*: the result is the cq-state $\\sum_i p_i\\, \\rho_i \\otimes |i\\rangle\\langle i|$. Then try *Compare*, and answer the questions below.',
  done: 'Both proofs are solved and the questions answered.',
  checks: [
    { kind: 'goal', proof: 'The maximally mixed state, two ways', label: '(a) The encoded uniform state is the cup with a leg discarded' },
    { kind: 'goal', proof: 'A mixture is an encoded classical state', label: '(b) Σᵢ pᵢ |i⟩⟨i| is p, encoded' },
    { kind: 'choice', id: 'p1', label: '(c) Mixing and superposing',
      question: 'Coin flip mixes |0⟩ and |1⟩ with ½ each. What does Compare (superposing the same terms with 1/√2 each) give instead, and what is the purity of each?',
      options: ['The same state both ways, purity ½.', 'The superposition is |+⟩, pure (purity 1); the mix is the maximally mixed state, purity ½.', 'The superposition is the maximally mixed state; the mix is |+⟩.', 'Both are pure.'],
      answer: 1,
      explain: 'Superposing adds amplitudes and keeps the cross terms (coherences); mixing adds density matrices and has none. The mix is ½ I, with tr ρ² = ½.',
      why: ['Compare the off-diagonal entries of the two density matrices.', null, 'The other way round.', 'Look at the purity the editor reports for the mix.'] },
    { kind: 'choice', id: 'p2', label: 'Pure mixtures',
      question: 'PQP Proposition 8.76: if a mixture of causal processes with probabilities of full support is pure, what are the processes mixed?',
      options: ['They can be anything; mixing can make a pure state.', 'They are all equal to the mixture: a pure state is not a mixture of different states.', 'They are orthogonal.', 'They are all the maximally mixed state.'],
      answer: 1,
      explain: 'Pure states are extremal: no pure state is a non-trivial mixture (PQP §8.3.4, after Prop. 8.76).',
      why: ['The proposition says the opposite.', null, 'Orthogonal states mix to a mixed state, like the coin flip.', 'That one is as mixed as can be.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('The maximally mixed state, two ways', {
      given: d => { dot(d, 200, 240, [], ['q']); num(d, '1/2', 300, 240); },
      goal: d => { const c = T(d, NT.CUP, 200, 300), x = discard(d, 180, 210); wire(d, c, 0, x, 0); num(d, '1/2', 300, 260); },
    });
    richProof('A mixture is an encoded classical state', {
      given: d => {
        d.setSumIndices(['i']);
        const p = add(d, NT.STATE, 150, 300, { label: 'p' }), e = add(d, NT.EFFECT, 150, 200, { label: 'i' }); wire(d, p, 0, e, 0);
        T(d, NT.STATE, 250, 250, { label: 'i' });
      },
      goal: d => { const p = add(d, NT.STATE, 200, 300, { label: 'p' }), x = dot(d, 200, 200, ['c'], ['q']); wire(d, p, 0, x, 0); },
    });
    circuit('Heads', 1, [], ['0']); circuit('Tails', 1, [], ['1']);
    const s = DocumentStore.add(new SumDocument('Coin flip')); s.mode = 'mix';
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: a.id, selected: 0 }),
      split('horizontal', 0.55, leaf('Mix & Superpose Editor', { docId: s.id }), leaf('Numbers Editor', { docId: s.id, stateView: 'density' }))));
  },
});

exercises.push({
  title: 'Entanglement swapping',
  level: 2,
  summary: 'Two Bell pairs, a Bell measurement in the middle, corrections: the outer qubits end up entangled (§8.4.5).',
  features: ['circuit-place-gates', 'circuit-classical-control', 'circuit-measure', 'circuit-outputs', 'gate-x', 'gate-z',
    'amp-split-outcome', 'amp-wires', 'amp-mixed', 'numbers-linked', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP §8.4.5 (and §7.2.4): Aleks shares a Bell pair with Dave, and so does Bob. Dave measures his two '
    + 'qubits in the Bell basis and the outcome is used for corrections (PQP (8.94)). Afterwards Aleks and Bob share a '
    + 'Bell pair, though their qubits never met.\n\n'
    + 'In the circuit **Entanglement swapping**, q0 is Aleks’s, q3 is Bob’s, and q1, q2 are Dave’s; Dave’s Bell '
    + 'measurement is done and his outcomes are deleted at the end.\n\n'
    + '- (a) Before adding anything, look at q0 and q3 in the Amplitude Viewer, split by Dave’s outcomes, and answer the first question.\n'
    + '- (b) Add corrections on q3, classically controlled by Dave’s outcomes, so that q0 and q3 end in the Bell state $\\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$ whatever Dave saw.\n'
    + '- (c) Answer the second question.',
  done: 'q0 and q3 end in the Bell state, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Entanglement swapping', equals: '\\frac{1}{2}(|00\\rangle + |11\\rangle)(\\langle 00| + \\langle 11|)', label: '(b) q0 and q3 end in the Bell state, outcomes deleted' },
    { kind: 'choice', id: 'p1', label: '(a) Before the corrections',
      question: 'Before any correction, when Dave sees 0 on q1 and 1 on q2, which state do q0 and q3 share (PQP’s numbering (5.50))?',
      options: ['B₀ = (|00⟩ + |11⟩)/√2', 'B₁ = (|01⟩ + |10⟩)/√2', 'B₂ = (|00⟩ − |11⟩)/√2', 'No state: they are not entangled until corrected.'],
      answer: 1,
      explain: 'Each outcome leaves a different Bell state, so q0 and q3 are entangled already; the correction only makes the Bell state the same in every case. With the outcomes deleted and no correction, the mixture of the four is maximally mixed.',
      why: ['That is the state for outcome 00.', null, 'That is the state for outcome 10 (a Z correction).', 'Look at the panel for that outcome: q0 and q3 have no state of their own, but together they have one.'] },
    { kind: 'choice', id: 'p2', label: '(c) Swapping is teleportation',
      question: 'Why is entanglement swapping a case of teleportation?',
      options: ['It isn’t: no qubit is sent.', 'Dave teleports q1, Aleks’s partner, onto q3: q2 and q3 are the Bell pair, and Dave’s Bell measurement and Bob’s corrections are the teleportation of q1’s state, which is half of an entangled pair.', 'Because Aleks and Bob both measure.', 'Because the corrections are the same as dense coding’s.'],
      answer: 1,
      explain: 'Teleportation is a wire (Exercise 8.6), so whatever q1 was entangled with is now entangled with q3 instead.',
      why: ['The state of q1 is moved, which is what teleportation does.', null, 'Only Dave measures.', 'Dense coding sends bits through a qubit; here a qubit is moved using bits.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Entanglement swapping', 4, [
      [0, 0, 'H'], [0, 2, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 2, 'ctrl'], [2, 3, 'X'],
      [3, 1, 'ctrl'], [3, 2, 'X'], [4, 1, 'H'], [5, 1, 'measure'], [5, 2, 'measure'],
    ], ['0', '0', '0', '0']);
    c.setOutput(1, 'discard'); c.setOutput(2, 'discard');
    c._undoStack = [];
    return withExercise(split('vertical', 0.5,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Amplitude Viewer', { docId: c.id })));
  },
});

exercises.push({
  title: 'Which spiders are causal?',
  level: 3,
  summary: 'Causal cq-maps compose (a strict proof); a white dot is causal exactly when it has one input (Exercise 8.38).',
  features: ['proof-strict', 'proof-hypotheses', 'rule-hyp', 'diagram-process-kind', 'node-white-dot', 'node-discard',
    'node-z-spider', 'diagram-thick', 'proof-goal', 'proof-add-step', 'proof-edit-step', 'proof-rule-note',
    'proof-form-witness', 'proof-relation', 'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP Definition 8.8: a cq-map is **causal** when discarding its quantum outputs and deleting its classical '
    + 'ones is the same as discarding and deleting its inputs. Deleting is a white dot with one thin leg, and '
    + 'discarding a white dot with one thick leg (8.70), so for spiders causality is a question of fusion. PQP '
    + 'Exercise 8.38 asks which spiders are causal.\n\n'
    + '- (a) PQP shows (p. 466) that causal cq-maps compose to causal ones. Prove it in **Causal cq-maps compose**. It is *strict*: it holds in every process theory, so its only rules are the hypotheses H₁ and H₂ (Φ and Ψ are causal): select the pieces that are one side of a hypothesis, then Use H₁ →.\n'
    + '- (b) Prove that the white dot with one thick input and two thick outputs is causal, in **A causal bastard spider**.\n'
    + '- (c) The white dot with two thick inputs and one thick output is not. In **A spider that is not causal**, D₁ is that dot with its output discarded: add D₂, the two inputs discarded, with ≠.\n'
    + '- (d) Answer the questions below. *Adapted from PQP Exercise 8.38.*',
  done: 'The three proofs are solved and the questions answered.',
  checks: [
    { kind: 'goal', proof: 'Causal cq-maps compose', label: '(a) Causal cq-maps compose (strict)' },
    { kind: 'goal', proof: 'A causal bastard spider', label: '(b) The dot with one thick input and two thick outputs is causal' },
    { kind: 'goal', proof: 'A spider that is not causal', label: '(c) The dot with two thick inputs is not causal: a counterexample' },
    { kind: 'choice', id: 'p1', label: '(d) Which are causal',
      question: 'Tick every white dot below that is causal as it stands.',
      options: ['measure: one thick input, one thin output', 'encode: one thin input, one thick output', 'decoherence: one thick input, one thick output',
        'two thick inputs, one thick output', 'no inputs, one thick output (the encoded uniform state)', 'one thick input, two thin outputs'],
      answer: [0, 1, 2, 5],
      explain: 'Discarding or deleting every output of a single white dot fuses into one dot on its inputs alone. That is the discard (or delete) of the inputs exactly when there is one input.',
      why: [null, null, null, 'Fuse the discard into it: you get one dot joining two inputs, a comparison, not two discards.', 'Discarding its output gives the dot with no legs, the number 2, not 1.', null] },
    { kind: 'choice', id: 'p2', label: '(d) Normalising',
      question: 'Which white dots can be made causal by multiplying by a number?',
      options: ['All of them.', 'Those with one input are causal already; those with no inputs become causal times 1/D; those with two or more inputs cannot be fixed by any number.', 'None of the non-causal ones.', 'Only those with no thin legs.'],
      answer: 1,
      explain: 'With no inputs, discarding the outputs gives the spider with no legs, D; dividing by D fixes it. With two inputs the result is a connected comparison of the inputs, which is 0 on |i⟩|j⟩ for i ≠ j while the discards give 1: no number helps (PQP Exercise 8.38).',
      why: ['Try the comparison on two different basis states.', null, 'The normalised uniform state is causal.', 'Thin or thick legs make no difference to the count.'] },
    { kind: 'choice', id: 'p3', label: '(d) Quantum and bastard spiders',
      question: 'The thick green spider (phase 0) with one input and one output, and the white dot with one thick input and one thick output: what are they?',
      options: ['Both the thick wire.', 'Both decoherence.', 'The green one is a quantum spider (a doubled spider), the thick wire; the white one is a bastard spider, decoherence (Def. 8.71).', 'The green one is decoherence and the white one the wire.'],
      answer: 2,
      explain: 'A quantum spider is a doubled spider: two dots, one per copy. A bastard spider is a single dot with some legs read in pairs, so it joins the two copies: that is what makes it classical.',
      why: ['Exercise 8.3 (c) shows the white one is not the wire.', 'A doubled spider with two legs is the doubled wire (8.39).', null, 'The other way round.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('Causal cq-maps compose', { strict: true,
      hypotheses: [
        [d => { const f = proc(d, NT.MORPHISM, 200, 300, 'Φ', ['q'], ['q', 'c']), x = discard(d, 188, 200), y = dot(d, 230, 200, ['c'], []); wire(d, f, 0, x, 0); wire(d, f, 1, y, 0); }, d => discard(d, 200, 250)],
        [d => { const g = proc(d, NT.MORPHISM, 200, 300, 'Ψ', ['q'], ['q']), x = discard(d, 200, 200); wire(d, g, 0, x, 0); }, d => discard(d, 200, 250)],
      ],
      given: d => { const f = proc(d, NT.MORPHISM, 200, 330, 'Φ', ['q'], ['q', 'c']), g = proc(d, NT.MORPHISM, 188, 220, 'Ψ', ['q'], ['q']);
        const x = discard(d, 188, 130), y = dot(d, 250, 230, ['c'], []); wire(d, f, 0, g, 0); wire(d, g, 0, x, 0); wire(d, f, 1, y, 0); },
      goal: d => discard(d, 200, 280),
    });
    richProof('A causal bastard spider', {
      given: d => { const s = dot(d, 200, 280, ['q'], ['q', 'q']), x = discard(d, 180, 180), y = discard(d, 220, 180); wire(d, s, 0, x, 0); wire(d, s, 1, y, 0); },
      goal: d => discard(d, 200, 230),
    });
    richProof('A spider that is not causal', { form: 'witness',
      given: d => { const s = dot(d, 200, 280, ['q', 'q'], ['q']), x = discard(d, 200, 180); wire(d, s, 0, x, 0); } });
    return withExercise(leaf('Proof Editor', { proofId: a.id, selected: 0 }));
  },
});

// A "copy" for the basis {|0⟩, |+⟩}, which is not orthogonal: C|0⟩ = |00⟩, C|+⟩ = |++⟩ (so C|1⟩ = √2|++⟩ − |00⟩).
const R2 = Math.SQRT1_2;
const FAKE_COPY = Tensor.fromRows([[[1, 0], [R2 - 1, 0]], [[0, 0], [R2, 0]], [[0, 0], [R2, 0]], [[0, 0], [R2, 0]]]);
const fakeCopy = (d, x, y) => add(d, NT.MORPHISM, x, y, { label: 'C', i: 1, o: 2, tensor: FAKE_COPY });

exercises.push({
  title: 'If it behaves like a spider, it is one',
  level: 3,
  summary: 'A “copy” for |0⟩ and |+⟩ copies them both, but fails a spider equation: spiders need an orthonormal basis (Thm 8.41).',
  features: ['node-box', 'node-state', 'diagram-copy-paste', 'diagram-adjoint', 'node-white-dot', 'dirac-verify',
    'proof-form-witness', 'proof-relation', 'proof-goal', 'proof-add-step', 'proof-edit-step', 'proof-rule-note',
    'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP Theorem 8.41: any family of maps that satisfies the spider equations — symmetric legs, closed under '
    + 'adjoints, the one-in one-out member the wire, and fusing as spiders do — is the family of spiders of some '
    + 'orthonormal basis (§8.2.4). So the equations *define* ONBs (Cor. 8.43).\n\n'
    + 'The box **C** in the diagram **The candidate C** is a would-be copy for the basis {|0⟩, |+⟩}, which is not '
    + 'orthogonal: it sends |0⟩ to |00⟩ and |+⟩ to |++⟩.\n\n'
    + '- (a) In **C on |0⟩** and **C on |+⟩**, feed C those states (copy C from its diagram) and Verify in the Dirac editor that it copies them. (C even has a counit and is coassociative on them; you may check.)\n'
    + '- (b) Real spiders fuse: the copy spider followed by its adjoint, matching, is a wire (8.22). Prove it for the white dot in **Copy, then match**.\n'
    + '- (c) In **C fails**, D₁ is C followed by C turned over (†). Add D₂, the plain wire, with ≠.\n'
    + '- (d) Answer the questions below.',
  done: 'C copies |0⟩ and |+⟩, both proofs are solved, and the questions answered.',
  checks: [
    { kind: 'diagram', doc: 'C on |0⟩', equals: '|00\\rangle', nodes: { state: ['0'], morphism: ['C'] }, label: '(a) “C on |0⟩” is C applied to |0⟩, and is |00⟩' },
    { kind: 'diagram', doc: 'C on |+⟩', equals: '|+\\rangle \\otimes |+\\rangle', nodes: { state: ['+'], morphism: ['C'] }, label: '(a) “C on |+⟩” is C applied to |+⟩, and is |+⟩ ⊗ |+⟩' },
    { kind: 'goal', proof: 'Copy, then match', label: '(b) The white dot: copy, then match, is a wire' },
    { kind: 'goal', proof: 'C fails', label: '(c) C† ∘ C is not the wire: a counterexample' },
    { kind: 'choice', id: 'p1', label: '(d) What C breaks',
      question: 'In the language of spiders, which equation does C break in (c)?',
      options: ['Leg symmetry: C’s outputs cannot be swapped.', 'Fusion with its adjoint: a spider with one input and two outputs, followed by its adjoint, fuses to the one-in one-out spider, the wire. C† ∘ C is not the wire, so C is not an isometry.', 'The counit: deleting a copy is not the wire.', 'None: C is a spider for another basis.'],
      answer: 1,
      explain: 'C passes the tests that only look at the states it copies, but its adjoint does not undo it. Every family of spiders is closed under adjoints and fuses, which forces copy to be an isometry (8.22).',
      why: ['C sends |0⟩ to |00⟩ and |+⟩ to |++⟩: both symmetric, so C is symmetric.', null, 'C has a counit, as (a) suggests.', 'Theorem 8.41: if it were a spider, its copied states would be an ONB.'] },
    { kind: 'choice', id: 'p2', label: '(d) Why no candidate can work',
      question: 'Why can no linear map copy both |0⟩ and |+⟩ and also satisfy all the spider equations?',
      options: ['Because |+⟩ is a superposition.', 'The spider equations make copy an isometry, and an isometry can clone two normalised states only if they are equal or orthogonal (Thm 4.85); |0⟩ and |+⟩ are neither.', 'Because the matrix of C has irrational entries.', 'Because C is not self-conjugate.'],
      answer: 1,
      explain: 'This is the argument of Theorem 8.18, and why the copiable states of any family of spiders are orthonormal (PQP Exercise 8.44).',
      why: ['|0⟩ is a superposition in the X basis: what matters is the pair.', null, 'The entries are not the problem: any non-orthogonal pair would do.', 'Conjugation is not what goes wrong here.'] },
  ],
  ungraded: ['(a) the counit and coassociativity of C'],
  build() {
    const c = diagram('The candidate C', d => { const w = thin(d, 200, 320), b = fakeCopy(d, 200, 220); wire(d, w, 0, b, 0); });
    diagram('C on |0⟩', () => {}); diagram('C on |+⟩', () => {});
    const cm = richProof('Copy, then match', {
      given: d => { const w = thin(d, 200, 360), a = dot(d, 200, 280, ['c'], ['c', 'c']), b = dot(d, 200, 160, ['c', 'c'], ['c']); wire(d, w, 0, a, 0); wire(d, a, 0, b, 0); wire(d, a, 1, b, 1); },
      goal: d => thin(d, 200, 250),
    });
    richProof('C fails', { form: 'witness',
      given: d => { const w = thin(d, 200, 380), a = fakeCopy(d, 200, 300), b = fakeCopy(d, 200, 180); d.flipNode(b, 'adj'); wire(d, w, 0, a, 0); wire(d, a, 0, b, 0); wire(d, a, 1, b, 1); } });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: c.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false })),
      leaf('Proof Editor', { proofId: cm.id, selected: 0 })));
  },
});

export default {
  number: 8,
  title: 'Picturing classical-quantum processes',
  page: 'ch08.html',
  demos,
  exercises,
};

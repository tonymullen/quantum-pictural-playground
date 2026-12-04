/**
 * Chapter 13 — Quantum resources (PQP ch. 13): its demos and exercise starters.
 *
 * Text: textbook/ch13.html. PQP numbers are checked against the authors' PDF
 * (printed pages 804–861); the citation sheet is SCRATCH/pqp-ch13-notes.md.
 *
 * Conventions. PQP draws the Z spider white and the X spider grey; the
 * Playground draws them green and red. PQP's W-shaped state of Exercise 13.45
 * is |011⟩ + |101⟩ + |110⟩, which is X ⊗ X ⊗ X applied to the usual
 * W = |001⟩ + |010⟩ + |100⟩; the two are locally equivalent. The anti-spiders
 * (13.36) are given here as boxes labelled A with their matrices set in code:
 * a box's matrix cannot be typed in the app yet.
 *
 * Mixed states are checked with `kind: 'diagram'`: the grader verifies a
 * doubled diagram or a circuit that discards or measures against a density
 * matrix written in Dirac notation. Sums (the Mix & Superpose Editor) have no
 * check kind; where they are used, the questions are multiple choice.
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, NT, Tensor, DocumentStore,
} from '../demo-kit.mjs';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';
import * as KG from '../../js/core/KnownGates.js';

/* ---------------- Matrices ---------------- */

const mat = rows => Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));
const col = xs => Tensor.fromRows(xs.map(x => [Array.isArray(x) ? x : [x, 0]]));

/**
 * The anti-spider with m inputs and n outputs, PQP (13.36): the sum, over the
 * bitstrings of length m + n with exactly one 0, of |the last n bits⟩⟨the
 * first m bits, each negated|.
 */
export function antiSpider(m, n) {
  const T = Tensor.zeros(1 << n, 1 << m), L = m + n;
  for (let k = 0; k < L; k++) {
    const bits = Array.from({ length: L }, (_, j) => (j === k ? 0 : 1));
    const c = bits.slice(0, m).reduce((s, b) => 2 * s + (1 - b), 0), r = bits.slice(m).reduce((s, b) => 2 * s + b, 0);
    T.set(r, c, [T.get(r, c)[0] + 1, 0]);
  }
  return T;
}
const A12 = antiSpider(1, 2), A21 = antiSpider(2, 1), A13 = antiSpider(1, 3), A31 = antiSpider(3, 1);
const A02 = antiSpider(0, 2), A20 = antiSpider(2, 0);
/** W = |001⟩ + |010⟩ + |100⟩, unnormalised (the usual form; PQP's is X⊗X⊗X of it). */
const W = col([0, 1, 1, 0, 1, 0, 0, 0]);
/** A generalised phase state λ: = (1, λ), PQP p. 853. */
const lam = v => col([1, v]);
const s3 = Math.sqrt(3), s2 = Math.SQRT2;
/** P: rank 1, normalised as a state: P bent into a state is (|0⟩ + 2|1⟩)(|0⟩ + 2|1⟩)/5. */
const P = mat([[0.2, 0.4], [0.4, 0.8]]);
/** Q = H · diag(√3/2, 1/2): singular values √3/2 and 1/2, but no entry shows them. */
const Q = mat([[s3 / 2 / s2, 0.5 / s2], [s3 / 2 / s2, -0.5 / s2]]);

/* ---------------- Little diagrams ---------------- */

const inWire = (d, x, y) => add(d, NT.IDENTITY, x, y);
const boxOnWire = (label, tensor) => d => { const i = inWire(d, 200, 320), b = add(d, NT.MORPHISM, 200, 220, { label, tensor }); wire(d, i, 0, b, 0); };
/** A thick (doubled) piece. */
const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A white dot with thin/thick legs ('c' classical, 'q' quantum). */
const dot = (d, x, y, ins, outs) => {
  const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** The maximally mixed state, unnormalised: a white dot with one thick leg (PQP draws ⏚ turned over; the app cannot turn ⏚ into a state). */
const mixed = (d, x, y) => dot(d, x, y, [], ['q']);
/** A general (process) box with thin and thick legs. */
const procBox = (d, label, x, y, ins, outs) => {
  const n = add(d, NT.MORPHISM, x, y, { label, i: ins.length, o: outs.length });
  n.thick = true; n.process = true;
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** The 3-legged Z spider state: GHZ, unnormalised (PQP's white spider). */
const ghz = (thick = false) => d => { const z = add(d, NT.Z_SPIDER, 200, 300, { i: 0, o: 3 }); if (thick) z.thick = true; return z; };
/** PQP Exercise 13.45: grey (X) spiders at the corners, white (Z) π/3 phases on the edges. */
const wTriangle = d => {
  const a = add(d, NT.X_SPIDER, 110, 300, { i: 0, o: 3 }), b = add(d, NT.X_SPIDER, 290, 300, { i: 0, o: 3 });
  const t = add(d, NT.X_SPIDER, 200, 150, { i: 2, o: 1 });
  const z1 = add(d, NT.Z_SPIDER, 200, 330, { i: 2, o: 0, label: 'π/3' });
  const z2 = add(d, NT.Z_SPIDER, 150, 225, { i: 1, o: 1, label: 'π/3' }), z3 = add(d, NT.Z_SPIDER, 250, 225, { i: 1, o: 1, label: 'π/3' });
  wire(d, a, 1, z1, 0); wire(d, b, 1, z1, 1); wire(d, a, 2, z2, 0); wire(d, z2, 0, t, 0); wire(d, b, 2, z3, 0); wire(d, z3, 0, t, 1);
};
const wState = (d, x = 200, y = 300, thick = false) => { const s = add(d, NT.STATE, x, y, { o: 3, label: 'W', tensor: W }); if (thick) s.thick = true; return s; };
/** Anti-spider boxes. */
const anti = (d, m, n, tensor, x, y) => (m === 0 ? add(d, NT.STATE, x, y, { o: n, label: 'A', tensor })
  : n === 0 ? add(d, NT.EFFECT, x, y, { i: m, label: 'A', tensor }) : add(d, NT.MORPHISM, x, y, { label: 'A', i: m, o: n, tensor }));
/** Two boxes joined by k wires: a 1→k one below, a k→1 one above, on an input wire. */
const loopOf = (lower, upper, k) => d => {
  const i = inWire(d, 200, 400), a = lower(d, 200, 310), b = upper(d, 200, 170);
  wire(d, i, 0, a, 0); for (let j = 0; j < k; j++) wire(d, a, j, b, j);
};
const zLow = (d, x, y) => add(d, NT.Z_SPIDER, x, y, { i: 1, o: 2 }), zHigh = (d, x, y) => add(d, NT.Z_SPIDER, x, y, { i: 2, o: 1 });
const aLow = (d, x, y) => anti(d, 1, 2, A12, x, y), aHigh = (d, x, y) => anti(d, 2, 1, A21, x, y);
/** λ states into a two-input piece. */
const twoInto = (piece, a = 2, b = 3) => d => {
  const s = add(d, NT.STATE, 150, 320, { label: `${a}:`, tensor: lam(a) }), t = add(d, NT.STATE, 250, 320, { label: `${b}:`, tensor: lam(b) });
  const z = piece(d, 200, 200); wire(d, s, 0, z, 0); wire(d, t, 0, z, 1);
};
/** Circuits on two qubits with fixed inputs and nothing else (terms of a mix). */
const basisCircuit = (name, bits) => circuit(name, bits.length, [], bits.split(''));
/** Half a Bell pair: H, CNOT, the second qubit discarded — the maximally mixed state. */
const halfBell = name => { const c = circuit(name, 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0']); c.setOutput(1, 'discard'); return c; };
/** A qubit with Bloch radius ½ along z: X(π/3), CNOT, the copy discarded: ¾|0⟩⟨0| + ¼|1⟩⟨1|. */
const halfRadius = (name, extra = []) => { const c = circuit(name, 2, [[0, 0, 'XP', 'π/3'], [1, 0, 'ctrl'], [1, 1, 'X'], ...extra], ['0', '0']); c.setOutput(1, 'discard'); return c; };
/** A mix (Mix & Superpose Editor) of documents with weights. */
const mix = (name, terms, params) => {
  const s = DocumentStore.add(new SumDocument(name));
  s.mode = 'mix';
  for (const [doc, w] of terms) s.addTerm(doc.id, w);
  if (params) s.params = { ...params };
  return s;
};
const noisyPlus = (p = 0.5) => {
  const plus = circuit('|+⟩', 1, [[0, 0, 'H']], ['0']);
  const half = halfBell('I/2');
  return mix('Noisy |+⟩', [[plus, '1-p'], [half, 'p']], { p });
};

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp13-tour',
  anchor: 'playground',
  name: '13.0 Mixing, purity and parts of states',
  description: 'The workbook for Chapter 13’s walkthrough: a noisy |+⟩, mixed with the maximally mixed state with '
    + 'weight p in the Mix & Superpose Editor (PQP’s noise map (13.4)), its Bloch ball and purity in the Numbers Editor; '
    + 'and the GHZ state in a circuit, with the Amplitude Viewer showing the state of a part of it.',
  features: ['mix-editor', 'mix-mode-mix', 'mix-param-sliders', 'mix-result', 'mix-live-terms', 'numbers-linked',
    'numbers-state-vector-density', 'numbers-purity', 'numbers-bloch', 'numbers-schmidt', 'circuit-outputs',
    'amp-wires', 'amp-entangled-note', 'amp-mixed'],
  build() {
    const s = noisyPlus(0.3);
    const g = circuit('GHZ', 3, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 1, 'ctrl'], [2, 2, 'X']], ['0', '0', '0']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Mix & Superpose Editor', { docId: s.id }), leaf('Numbers Editor', { docId: s.id, stateView: 'density' })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: g.id }), leaf('Amplitude Viewer', { docId: g.id, show: [0, 1] })));
  },
});

demos.push({
  id: 'pqp13-resources',
  anchor: 'sec-13-1',
  name: '13.1 Resources and conversions',
  description: 'PQP §13.1: a conversion Φ of a resource ρ into ρ′ (13.1), drawn in the doubled picture; and '
    + 'Remark 13.2 as a proof: CNOT is not free for entanglement, but CNOT twice is the identity.',
  features: ['diagram-process-kind', 'diagram-thick', 'node-box', 'proof-check', 'proof-rule-note'],
  build() {
    const c = diagram('A conversion (13.1)', d => {
      const r = T(d, NT.STATE, 200, 320, { label: 'ρ' }); r.process = true;
      const f = procBox(d, 'Φ', 200, 210, ['q'], ['q']); wire(d, r, 0, f, 0);
    });
    const cnot = (d, y) => add(d, NT.MORPHISM, 200, y, { label: 'CNOT', i: 2, o: 2, tensor: KG.CNOT });
    const p = proof('CNOT twice is free (Remark 13.2)', [
      { build: d => { const a = inWire(d, 170, 380), b = inWire(d, 230, 380), x = cnot(d, 290), y = cnot(d, 170);
        wire(d, a, 0, x, 0); wire(d, b, 0, x, 1); wire(d, x, 0, y, 0); wire(d, x, 1, y, 1); } },
      { build: d => { inWire(d, 170, 240); inWire(d, 230, 240); }, relation: '=', note: 'CNOT ∘ CNOT = 1: doing nothing, which is free' },
    ]);
    return split('horizontal', 0.45,
      leaf('Diagram Editor', { docId: c.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqp13-purity',
  anchor: 'sec-13-2',
  name: '13.2 Purity: unital maps and the Bloch ball',
  description: 'PQP §13.2: a unitary is unital — it sends the maximally mixed state to itself (13.3), drawn as a white '
    + 'dot with one thick leg (PQP draws it as ⏚ turned over, divided by D); a qubit at Bloch radius ½; and the noise map (13.4) as a mix.',
  features: ['diagram-thick', 'node-white-dot', 'proof-assumptions', 'proof-check',
    'circuit-outputs', 'gate-x-phase', 'numbers-bloch', 'numbers-purity', 'mix-editor', 'mix-param-sliders'],
  build() {
    const u = proof('A unitary is unital (13.3)', [
      { build: d => { const m = mixed(d, 200, 320), x = T(d, NT.MORPHISM, 200, 210, { label: 'U' }); wire(d, m, 0, x, 0); } },
      { build: d => mixed(d, 200, 260), relation: '=', note: 'Û is unitary, so it fixes the maximally mixed state (PQP Cor. 13.14)' },
    ], { U: 'unitary' });
    const r = halfRadius('Bloch radius ½');
    const s = noisyPlus(0.5);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Proof Editor', { proofId: u.id, selected: 1 }), leaf('Circuit Editor', { docId: r.id })),
      split('vertical', 0.5, leaf('Mix & Superpose Editor', { docId: s.id }), leaf('Numbers Editor', { docId: r.id, stateView: 'density' })));
  },
});

demos.push({
  id: 'pqp13-locc',
  anchor: 'sec-13-3',
  name: '13.3 LOCC: local operations, classical communication',
  description: 'PQP §13.3.1: the one-way form (13.19) of an LOCC protocol — Aleks’s process Φ₁ sends a classical '
    + 'wire to Bob’s Φ₂; and two entangled pairs, the Bell state and a less entangled one, with their Schmidt '
    + 'coefficients and the states of their halves.',
  features: ['diagram-process-kind', 'diagram-leg-thin-thick', 'diagram-thick', 'numbers-schmidt', 'numbers-linked',
    'amp-wires', 'amp-entangled-note', 'circuit-outputs'],
  build() {
    diagram('One-way LOCC (13.19)', d => {
      const psi = T(d, NT.STATE, 200, 400, { label: 'ψ', o: 2 });
      const f1 = procBox(d, 'Φ₁', 140, 290, ['q'], ['q', 'c']), f2 = procBox(d, 'Φ₂', 270, 170, ['c', 'q'], ['q']);
      wire(d, psi, 0, f1, 0); wire(d, psi, 1, f2, 1); wire(d, f1, 1, f2, 0);
    });
    const bell = circuit('Bell pair', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0']);
    circuit('Less entangled', 2, [[0, 0, 'XP', 'π/3'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0']);
    const half = halfBell('Bob’s half of a Bell pair');
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: DocumentStore.list('diagram').find(x => x.name === 'One-way LOCC (13.19)').id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Circuit Editor', { docId: bell.id })),
      split('vertical', 0.5, leaf('Numbers Editor', { docId: bell.id }), leaf('Numbers Editor', { docId: half.id, stateView: 'density' })));
  },
});

demos.push({
  id: 'pqp13-ghz-w',
  anchor: 'sec-13-3-2',
  name: '13.4 GHZ and W',
  description: 'PQP §13.3.2: the GHZ state is a three-legged spider; the W state, here as a box with its numbers. '
    + 'Discard one qubit of GHZ and what is left is a classical correlation, a separable mixture (p. 845); discard '
    + 'one of W and what is left is still entangled.',
  features: ['node-z-spider', 'node-state', 'diagram-thick', 'node-discard', 'node-white-dot', 'numbers-schmidt',
    'numbers-state-vector-density', 'numbers-purity', 'proof-check'],
  build() {
    const g = diagram('GHZ', ghz());
    diagram('W', d => wState(d));
    diagram('W, one discarded', d => { const s = wState(d, 200, 300, true), x = add(d, NT.DISCARD, 250, 200); wire(d, s, 2, x, 0); });
    const p = proof('GHZ, one discarded', [
      { build: d => { const z = ghz(true)(d), x = add(d, NT.DISCARD, 250, 200); wire(d, z, 2, x, 0); } },
      { build: d => dot(d, 200, 260, [], ['q', 'q']), relation: '=', note: 'what is left is a perfect classical correlation, Σᵢ |ii⟩⟨ii|: separable' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: g.id, orientation: 'pqp', view: { fitted: true } }), leaf('Proof Editor', { proofId: p.id, selected: 1 })),
      leaf('Numbers Editor', { docId: g.id }));
  },
});

demos.push({
  id: 'pqp13-anti',
  anchor: 'sec-13-3-3',
  name: '13.5 Spiders and anti-spiders',
  description: 'PQP §13.3.3: the anti-spiders A of (13.36), as boxes with their matrices. Like spiders they fuse along '
    + 'one wire (13.38) and make a cup and a cap that satisfy the snake equation (13.39); a spider loop is a wire '
    + '(13.41, left).',
  features: ['node-box', 'node-z-spider', 'proof-check', 'proof-rule-note', 'numbers-matrix'],
  build() {
    const all = diagram('Anti-spiders', d => {
      anti(d, 0, 3, antiSpider(0, 3), 80, 300); anti(d, 1, 2, A12, 180, 300); anti(d, 2, 1, A21, 280, 300); anti(d, 0, 2, A02, 380, 300);
    });
    proof('A spider loop is a wire (13.41)', [
      { build: loopOf(zLow, zHigh, 2) },
      { build: d => inWire(d, 200, 260), relation: '=', note: 'spider fusion, then a phase-free spider with one leg in and one out is a wire' },
    ]);
    const f = proof('Anti-spiders fuse (13.38)', [
      { build: d => { const i = inWire(d, 200, 400), a = aLow(d, 200, 310), b = aLow(d, 250, 190); wire(d, i, 0, a, 0); wire(d, a, 1, b, 0); } },
      { build: d => { const i = inWire(d, 200, 360), a = anti(d, 1, 3, A13, 200, 250); wire(d, i, 0, a, 0); }, relation: '=', note: 'fusion along one wire (PQP (13.38))' },
    ]);
    proof('The anti-spider snake (13.39)', [
      { build: d => { const i = inWire(d, 140, 400), cup = anti(d, 0, 2, A02, 240, 320), cap = anti(d, 2, 0, A20, 170, 160);
        wire(d, i, 0, cap, 0); wire(d, cup, 0, cap, 1); } },
      { build: d => inWire(d, 200, 260), relation: '=', note: 'the anti-spider cup and cap are a snake: yanking (PQP (13.39))' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.45, leaf('Diagram Editor', { docId: all.id, orientation: 'pqp', view: { fitted: true } }), leaf('Numbers Editor', { docId: all.id })),
      leaf('Proof Editor', { proofId: f.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqp13-arith',
  anchor: 'sec-13-3-4',
  name: '13.6 Spiders multiply',
  description: 'PQP §13.3.4: generalised phase states λ: = |0⟩ + λ|1⟩ (here 2: and 3:, boxes with their numbers). '
    + 'Fed into a Z spider they multiply: 2: and 3: make 6: (p. 853).',
  features: ['node-state', 'node-z-spider', 'proof-check', 'dirac-generate', 'numbers-matrix'],
  build() {
    const m = diagram('2: and 3: into a Z spider', twoInto(zHigh));
    const p = proof('Spiders multiply', [
      { build: twoInto(zHigh) },
      { build: d => add(d, NT.STATE, 200, 260, { label: '6:', tensor: lam(6) }), relation: '=', note: 'a Z spider multiplies generalised phases: 2 · 3 = 6 (PQP p. 853)' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }), leaf('Dirac Formula Editor', { docId: m.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'Free and costly processes',
  level: 1,
  summary: 'Make entanglement with a CNOT (not free), and say why the costly processes do not form a theory (Remark 13.2).',
  statement: 'PQP §13.1: a **resource theory** is a process theory read differently — its types are resources, its '
    + 'processes conversions (Def. 13.1). From a process theory one picks a sub-theory of **free** processes, those that '
    + 'cannot create the resource (§13.1.1, Def. 13.3). For entanglement, local processes are free; a CNOT is not.\n\n'
    + '- (a) In the circuit **Not free**, which starts in $|00\\rangle$, use a CNOT (and whatever else you need) to make '
    + 'an entangled state. Check in the Numbers Editor’s Entanglement section that the cut between the wires has Schmidt rank 2.\n'
    + '- (b) Add a second CNOT right after the first. What does the pair do? Answer the first question below (Remark 13.2).\n'
    + '- (c) Answer the other two questions: about comparing resources (Def. 13.4, Thm 13.5), and about what a number '
    + 'can tell you (Def. 13.11).',
  done: '“Not free” makes an entangled state, and the three questions are answered.',
  checks: [
    { kind: 'matrix', doc: 'Not free', schmidtRank: 2, label: '(a) “Not free” makes an entangled state (Schmidt rank 2)' },
    { kind: 'choice', id: 'q1', label: '(b) CNOT twice',
      question: 'A CNOT can create entanglement, so it is not free; yet CNOT followed by CNOT is the identity. What does PQP’s Remark 13.2 conclude from this?',
      options: [
        'That the CNOT must be free after all.',
        'That the processes which are not free are not closed under composition, so they do not form a process theory — unlike the free ones, which always do.',
        'That entanglement is not a resource.',
        'That the identity is not free.',
      ],
      answer: 1,
      explain: 'Free processes compose to free processes, so they form a sub-theory. Two costly processes can compose to a free one: the costly ones are not a theory.',
      why: ['One CNOT turns |+⟩|0⟩ into a Bell state: it creates entanglement, so it is not free.', null,
        'Being able to do teleportation with it is exactly what makes entanglement worth having.',
        'Doing nothing never creates anything: the identity is always free.'] },
    { kind: 'choice', id: 'q2', label: '(c) A preorder, not a partial order',
      question: 'In the resource theory of purity, |0⟩ can be converted into |1⟩ by an X gate and back again, but |0⟩ ≠ |1⟩. What does this show about the conversion relation ≽ (Def. 13.4)?',
      options: [
        'Nothing: ≽ is equality.',
        'That ≽ is not transitive.',
        'That X is not a free process.',
        'That ≽ is a preorder but not a partial order: two different resources can be equivalent, A ≃ B with A ≠ B.',
      ],
      answer: 3,
      explain: 'Reflexive (the identity) and transitive (composition) make ≽ a preorder (Thm 13.5); antisymmetry fails, so it is not a partial order.',
      why: ['|0⟩ ≽ |1⟩ and |1⟩ ≽ |0⟩, but they are different states.', 'It is transitive: compose the two conversions.',
        'X is unitary, and unitaries are free in purity theory (PQP Cor. 13.14).', null] },
    { kind: 'choice', id: 'q3', label: '(c) What a measure can tell you',
      question: 'M is a measure of a resource (Def. 13.11), and M(A) < M(B). What follows?',
      options: [
        'A cannot be converted into B.',
        'B can be converted into A.',
        'A and B are equivalent.',
        'Nothing at all.',
      ],
      answer: 0,
      explain: 'A ≽ B would give M(A) ≥ M(B). The converse is not true: M(A) ≥ M(B) does not mean A ≽ B (PQP p. 813).',
      why: [null, 'A measure can rule a conversion out, but it cannot prove one exists.', 'Equivalent resources would have the same measure.',
        'It does tell you something: which conversion is impossible.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'circuit-control', 'gate-h', 'gate-x', 'numbers-linked', 'numbers-schmidt',
    'exercise-choice', 'exercise-submit'],
  build() {
    const c = circuit('Not free', 2, [], ['0', '0']);
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })));
  },
});

exercises.push({
  title: 'The one free state',
  level: 1,
  summary: 'Make the maximally mixed state from half of a Bell pair; which processes are free in purity theory (Def. 13.12)?',
  statement: 'PQP §13.2.1: in the resource theory of **purity**, the free processes are the **unital** ones: causal quantum '
    + 'maps that send the maximally mixed state to the maximally mixed state, equation (13.3) (Def. 13.12). The only free '
    + 'state is the maximally mixed state itself (p. 815).\n\n'
    + '- (a) In the circuit **Half a Bell pair**, make a Bell state and discard the second qubit (its output picker: ⏚). '
    + 'Check in the Numbers Editor that what is left is $\\tfrac12 I$: at the centre of the Bloch ball, with purity ½.\n'
    + '- (b) Going further: make the same state in the Mix & Superpose Editor, as ½ |0⟩ mixed with ½ |1⟩ (＋ New, mode Mix). '
    + 'Compare the two in the Numbers Editor.\n'
    + '- (c) Answer the questions below.',
  done: '“Half a Bell pair” is the maximally mixed state, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Half a Bell pair', equals: '\\frac{1}{2}(|0\\rangle\\langle 0| + |1\\rangle\\langle 1|)', label: '(a) “Half a Bell pair” is the maximally mixed state ½ I' },
    { kind: 'choice', id: 'q1', label: '(c) Which processes are free',
      question: 'Which of these processes on a qubit are free in purity theory, that is, unital (tick all that apply)?',
      options: [
        'A unitary U.',
        'Reset: discard the qubit and prepare |0⟩.',
        'The noise map ρ ↦ (1 − p) ρ + p · ½ I (PQP (13.4)).',
        'Measure in the Z basis and encode the outcome again (decoherence).',
        'Discard the qubit and prepare ½ I.',
        'Add a second qubit in |0⟩: ρ ↦ ρ ⊗ |0⟩⟨0|.',
      ],
      answer: [0, 2, 3, 4],
      explain: 'Each of these sends ½ I to ½ I and is causal. A pure unital map is unitary (Cor. 13.14); the others are mixtures and measurements that keep the centre of the Bloch ball where it is.',
      why: [null, 'Reset sends ½ I to |0⟩⟨0|: it creates purity from nothing.', null, null, null,
        'It sends ½ I to ½ I ⊗ |0⟩⟨0|, which is not the maximally mixed state of two qubits.'] },
    { kind: 'choice', id: 'q2', label: '(c) Why only one free state',
      question: 'Why is the maximally mixed state the only unital state (PQP p. 815)?',
      options: [
        'Because it has the smallest entropy.',
        'Because every state can be converted into it.',
        'A state is a process from no wire; turned over, unitality says it is causal as an effect, and discarding is the only causal effect. So the state is ⏚ turned over, divided by D.',
        'Because it is pure.',
      ],
      answer: 2,
      explain: 'Prop. 13.13: Φ is unital exactly when Φ and (D′/D)·Φ† are both causal. For a state, Φ† is an effect, and the only causal effect is ⏚.',
      why: ['It has the largest entropy, not the smallest.', 'True (PQP p. 815), but that follows from it being free, not the other way round.', null, 'It is as far from pure as a qubit gets.'] },
  ],
  ungraded: ['(b) the same state as a mix'],
  features: ['circuit-place-gates', 'circuit-control', 'circuit-outputs', 'gate-h', 'gate-x', 'numbers-state-vector-density',
    'numbers-purity', 'numbers-bloch', 'mix-editor', 'mix-mode-mix', 'exercise-choice', 'exercise-submit'],
  build() {
    const c = circuit('Half a Bell pair', 2, [], ['0', '0']);
    basisCircuit('|0⟩', '0'); basisCircuit('|1⟩', '1');
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id, stateView: 'density' })));
  },
});

exercises.push({
  title: 'Purity and the Bloch ball',
  level: 1,
  summary: 'Rotate a mixed qubit with a unitary, read Bloch radii and purity, and decide which conversions purity theory allows.',
  statement: 'PQP pp. 816–817: for a qubit, unitaries rotate the Bloch ball and the noise map (13.4) shrinks it toward the '
    + 'centre. So a free process can take ρ to ρ′ exactly when ρ′ is no further from the centre than ρ.\n\n'
    + '- (a) The circuit **ρ** makes a mixed qubit: an X(π/3) rotation, a CNOT, and the copy discarded. Find its Bloch vector, '
    + 'its length, and its purity tr ρ² in the Numbers Editor.\n'
    + '- (b) The circuit **ρ along x** starts as a copy of ρ. Add one gate so that its Bloch vector points along +x instead '
    + 'of +z, with the same length.\n'
    + '- (c) The mix **Noisy |+⟩** is (1 − p)·|+⟩ + p·½ I. Move the slider for p and watch the Bloch vector. Answer the questions below.',
  done: '“ρ along x” is ρ turned to point along x, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'ρ along x', equals: '\\frac{3}{4}|+\\rangle\\langle +| + \\frac{1}{4}|-\\rangle\\langle -|', label: '(b) “ρ along x” has the same Bloch length as ρ, pointing along +x' },
    { kind: 'choice', id: 'q1', label: '(a) The length of ρ’s Bloch vector',
      question: 'How long is ρ’s Bloch vector?',
      options: ['¼', '½', '¾', '1'],
      answer: 1,
      explain: 'ρ = ¾|0⟩⟨0| + ¼|1⟩⟨1|, so z = ¾ − ¼ = ½. Its purity is (1 + r²)/2 = 5/8.',
      why: ['That is the weight of |1⟩, not the length.', null, 'That is the weight of |0⟩: the length is the difference of the two weights.', 'A length of 1 is a pure state on the surface; the Numbers Editor shows ρ is mixed.'] },
    { kind: 'choice', id: 'q2', label: '(c) Noise shrinks the vector',
      question: 'How long is the Bloch vector of Noisy |+⟩, for weight p of noise?',
      options: ['p', '1 − p/2', '1 − p', '(1 − p)²'],
      answer: 2,
      explain: 'The maximally mixed state is the centre, so mixing in a fraction p of it scales the vector by 1 − p.',
      why: ['At p = 0 there is no noise and the state is pure, length 1.', 'At p = 1 it is all noise, so the length should be 0.', null, 'Mixing is linear in p: the vector scales by 1 − p, not its square.'] },
    { kind: 'choice', id: 'q3', label: '(c) Which conversions are free',
      question: 'In purity theory, which of these is possible with a free (unital) process?',
      options: [
        'ρ into Noisy |+⟩ with p = ¼.',
        'ρ into |0⟩.',
        'ρ into Noisy |+⟩ with p = ¾.',
        'None of them: ρ is already mixed.',
      ],
      answer: 2,
      explain: 'At p = ¾ the noisy state has length ¼ < ½: turn ρ toward x, then add noise. At p = ¼ its length is ¾ > ½, further from the centre than ρ.',
      why: ['At p = ¼ the noisy state has Bloch length ¾, longer than ρ’s ½: that would create purity.', '|0⟩ is pure, length 1: no free process gets there from a mixed state.', null, 'Free processes can always make a state more mixed.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'gate-h', 'gate-x-phase', 'circuit-outputs', 'numbers-linked', 'numbers-bloch',
    'numbers-purity', 'numbers-state-vector-density', 'mix-editor', 'mix-param-sliders', 'exercise-choice', 'exercise-submit'],
  build() {
    const r = halfRadius('ρ');
    halfRadius('ρ along x');
    const s = noisyPlus(0.5);
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: r.id }), leaf('Mix & Superpose Editor', { docId: s.id })),
      leaf('Numbers Editor', { docId: r.id, stateView: 'density' })));
  },
});

exercises.push({
  title: 'Majorisation, purity and entropy',
  level: 2,
  summary: 'Two mixed states that neither majorises: two measures of impurity disagree about them (Thm 13.25, §13.2.2).',
  statement: 'PQP Theorem 13.25: in purity theory, ρ ≽ ρ′ exactly when the **spectrum** of ρ (its eigenvalues, a probability '
    + 'distribution) **majorises** that of ρ′: sorted in decreasing order, every partial sum of ρ’s is at least ρ′’s, '
    + 'equation (13.5) (Def. 13.16).\n\n'
    + 'The mixes **ρ** and **σ** are two states of two qubits: ρ = ½|00⟩⟨00| + ½|01⟩⟨01| and '
    + 'σ = ¾|00⟩⟨00| + ⅛|01⟩⟨01| + ⅛|10⟩⟨10|. Both are diagonal, so their spectra are their diagonals.\n\n'
    + '- (a) Look at both in the Mix & Superpose Editor and the Numbers Editor (Linked to: ρ or σ): their density matrices, rank and purity tr ρ².\n'
    + '- (b) Compare the spectra by majorisation (PQP p. 818 has the same pair, with three outcomes).\n'
    + '- (c) Compare them by two numbers: the purity tr ρ², and the von Neumann entropy $S = -\\sum_i p_i \\log_2 p_i$ (§13.2.2). '
    + 'Both are measures in PQP’s sense: neither can get better under a free process. Answer the questions below.',
  done: 'The questions are answered.',
  checks: [
    { kind: 'choice', id: 'q1', label: '(b) Majorisation',
      question: 'Sorted, the spectra are (½, ½, 0, 0) and (¾, ⅛, ⅛, 0). Which holds?',
      options: ['ρ ≽ σ only', 'σ ≽ ρ only', 'both: they are equivalent', 'neither'],
      answer: 3,
      explain: 'First partial sums: ½ < ¾, so ρ does not majorise σ. Second: ½ + ½ = 1 > ¾ + ⅛ = ⅞, so σ does not majorise ρ. They are incomparable.',
      why: ['Check the first partial sum: ½ against ¾.', 'Check the second partial sum: 1 against ⅞.', 'Equivalent spectra would be rearrangements of each other.', null] },
    { kind: 'choice', id: 'q2', label: '(c) Purity tr ρ²',
      question: 'Which has the larger purity tr ρ² (the Numbers Editor shows it)?',
      options: ['ρ, with ½', 'σ, with 19/32 ≈ 0.59', 'They are equal', 'Neither has one: they are not qubits'],
      answer: 1,
      explain: 'tr ρ² = Σ pᵢ²: ¼ + ¼ = ½ for ρ, and 9/16 + 1/64 + 1/64 = 19/32 for σ.',
      why: ['Work out Σ pᵢ² for σ too.', null, 'Σ pᵢ² differs: ½ and 19/32.', 'tr ρ² is defined for a state of any size.'] },
    { kind: 'choice', id: 'q3', label: '(c) Entropy',
      question: 'Which has the smaller von Neumann entropy (base 2)?',
      options: ['ρ, with S = 1', 'σ, with S ≈ 0.81', 'They are equal', 'σ, with S = 0'],
      answer: 0,
      explain: 'S(ρ) = 2 · ½ · 1 = 1. S(σ) = ¾ log₂(4/3) + 2 · ⅛ · 3 ≈ 0.311 + 0.75 ≈ 1.06.',
      why: [null, 'Compute −Σ pᵢ log₂ pᵢ for σ: the two ⅛ terms alone give 0.75.', 'They differ: 1 and about 1.06.', 'Only a pure state has entropy 0.'] },
    { kind: 'choice', id: 'q4', label: '(c) What the two numbers prove',
      question: 'A measure can rule out a conversion (PQP p. 813). From the purity and the entropy alone, what follows (tick all that apply)?',
      options: [
        'ρ cannot be converted into σ: that would raise the purity from ½ to 19/32.',
        'ρ and σ are equivalent.',
        'σ cannot be converted into ρ: that would lower the entropy from about 1.06 to 1.',
        'Nothing: numbers never rule out a conversion.',
      ],
      answer: [0, 2],
      explain: 'Each number rules out one direction, which is exactly what majorisation said in (b). No single number can do both, because real numbers are totally ordered and these states are not (§13.1.3).',
      why: [null, 'Equivalent states have the same value of every measure; these do not.', null, 'If M(A) < M(B) for a measure of how good a resource is, A ≽ B is impossible.'] },
  ],
  ungraded: ['(a) reading the two states'],
  features: ['mix-editor', 'mix-mode-mix', 'mix-result', 'numbers-linked', 'numbers-state-vector-density', 'numbers-purity',
    'numbers-properties', 'exercise-choice', 'exercise-submit'],
  build() {
    const a = basisCircuit('|00⟩', '00'), b = basisCircuit('|01⟩', '01'), c = basisCircuit('|10⟩', '10');
    const r = mix('ρ', [[a, '1/2'], [b, '1/2']]);
    mix('σ', [[a, '3/4'], [b, '1/8'], [c, '1/8']]);
    return withExercise(split('vertical', 0.5,
      leaf('Mix & Superpose Editor', { docId: r.id }),
      leaf('Numbers Editor', { docId: r.id, stateView: 'density' })));
  },
});

exercises.push({
  title: 'Schmidt coefficients and rank',
  level: 2,
  summary: 'Bend boxes into two-qubit states; read Schmidt coefficients as singular values, and the SLOCC order by rank (Def. 13.41).',
  statement: 'PQP Definition 13.41: the **rank** of a pure bipartite state is the number of non-zero numbers in its '
    + 'singular value decomposition; drawn sideways, that is the **Schmidt decomposition**, and the rank is the Schmidt rank '
    + '(Remark 13.42). Exercise 13.43: in SLOCC entanglement, ψ ≽ ψ′ exactly when rank ψ ≥ rank ψ′.\n\n'
    + '- (a) In **P as a state** and **Q as a state**, bend the input of P (and of Q) down and round to the left with a cup, '
    + 'as in Chapter 4: process–state duality. Copy the boxes from their diagrams.\n'
    + '- (b) Look at both states’ Entanglement section in the Numbers Editor, and at the boxes’ own singular values. Answer the questions below.',
  done: 'Both states are built, P’s has Schmidt rank 1 and Q’s rank 2, and the questions are answered.',
  checks: [
    { kind: 'matrix', doc: 'P as a state', of: 'P', op: 'state', schmidtRank: 1, nodes: { cup: [''], morphism: ['P'] }, label: '(a) “P as a state” is P bent round by a cup: a product state' },
    { kind: 'matrix', doc: 'Q as a state', of: 'Q', op: 'state', schmidtRank: 2, nodes: { cup: [''], morphism: ['Q'] }, label: '(a) “Q as a state” is Q bent round by a cup: entangled' },
    { kind: 'choice', id: 'q1', label: '(b) Schmidt coefficients',
      question: 'Q as a state has Schmidt coefficients √3/2 and 1/2. Where do they come from in Q?',
      options: ['Its diagonal entries', 'Its eigenvalues', 'Its singular values', 'The squares of its entries'],
      answer: 2,
      explain: 'Bending a box into a state lays its matrix out as the state’s amplitudes, and the Schmidt coefficients are that matrix’s singular values (PQP Def. 13.41, Remark 13.42).',
      why: ['Q’s diagonal is √6/4 and −√2/4: compare.', 'Q is not self-adjoint here, and its eigenvalues are not √3/2 and 1/2.', null, 'Look at the Numbers Editor’s singular values for the box Q.'] },
    { kind: 'choice', id: 'q2', label: '(b) The reduced state',
      question: 'Discard one qubit of Q as a state. What is the spectrum of the qubit that is left?',
      options: ['(¾, ¼)', '(√3/2, ½)', '(½, ½)', '(1, 0)'],
      answer: 0,
      explain: 'The reduced state’s eigenvalues are the squares of the Schmidt coefficients: ¾ and ¼. This is the spectrum PQP’s Theorem 13.35 compares.',
      why: [null, 'Those are the Schmidt coefficients themselves; probabilities are their squares.', 'That would be a maximally entangled state, like the Bell state.', 'That would be a product state.'] },
    { kind: 'choice', id: 'q3', label: '(b) SLOCC conversions',
      question: 'In SLOCC entanglement (two qubits), which conversions are possible (tick all that apply)?',
      options: ['Q as a state into the Bell state', 'P as a state into the Bell state', 'The Bell state into P as a state', 'Q as a state into P as a state'],
      answer: [0, 2, 3],
      explain: 'Only the rank counts: rank 2 ≽ rank 1, and Q’s state and the Bell state are both rank 2, so equivalent (Exercise 13.43).',
      why: [null, 'P’s state is a product (rank 1): no local map, even one that may fail, can entangle it.', null, null] },
  ],
  ungraded: [],
  features: ['diagram-add-node', 'node-cup', 'node-box', 'diagram-copy-paste', 'diagram-draw-wire', 'numbers-schmidt',
    'numbers-eigenvalues', 'numbers-linked', 'exercise-choice', 'exercise-submit'],
  build() {
    const q = diagram('Q', boxOnWire('Q', Q));
    diagram('P', boxOnWire('P', P));
    diagram('P as a state', () => {}); diagram('Q as a state', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: q.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: q.id })));
  },
});

exercises.push({
  title: 'An LOCC conversion',
  level: 2,
  summary: 'Turn a Bell pair into a less entangled pair with a measurement and classical communication (Thm 13.35).',
  statement: 'PQP Theorem 13.35, from Nielsen: a pure bipartite state ψ can be converted into ψ′ by LOCC (local operations '
    + 'and classical communication, Def. 13.28) only if the spectrum of ψ′’s reduced state majorises that of ψ’s. The Bell '
    + 'state’s reduced state is maximally mixed, so it can be converted into every pure state (Example 13.37). Here you do one such conversion.\n\n'
    + 'In the circuit **LOCC protocol**, q0 is Aleks’s, q1 is Bob’s, and q2 is a spare qubit in Aleks’s lab. The first two '
    + 'steps make a Bell pair on q0 and q1. Make the state $\\tfrac{\\sqrt3}{2}|00\\rangle + \\tfrac12|11\\rangle$ on q0 and q1, '
    + 'whatever happens, using only:\n\n'
    + '- gates on Aleks’s qubits q0 and q2 (one- or two-qubit), and gates on Bob’s q1;\n'
    + '- a measurement of q2, whose outcome may then control gates on either side: that is the classical communication.\n\n'
    + 'Discard q2 at the end (its output picker: ⏚), and check the Numbers Editor: the state of q0 and q1 should be pure. Then answer the questions below.',
  done: 'The circuit makes √3/2 |00⟩ + ½ |11⟩ on q0 and q1 every time, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'LOCC protocol', equals: '\\frac{3}{4}|00\\rangle\\langle 00| + \\frac{\\sqrt{3}}{4}(|00\\rangle\\langle 11| + |11\\rangle\\langle 00|) + \\frac{1}{4}|11\\rangle\\langle 11|',
      label: 'The protocol always ends in √3/2 |00⟩ + ½ |11⟩ on q0 and q1' },
    { kind: 'choice', id: 'q1', label: 'The classical communication',
      question: 'Which part of your protocol is the classical communication from Aleks to Bob?',
      options: ['The H on q0', 'The two-qubit gate between q0 and q2', 'A gate on Bob’s q1 controlled by the measured q2', 'The measurement of q2'],
      answer: 2,
      explain: 'Everything else happens in one lab. Bob’s correction depends on Aleks’s outcome, so the bit has to travel: one-way LOCC, PQP (13.19).',
      why: ['That is part of making the Bell pair before the protocol starts.', 'q0 and q2 are both in Aleks’s lab: a local operation.', null, 'Measuring is local; it is sending the outcome to Bob that is communication.'] },
    { kind: 'choice', id: 'q2', label: 'Theorem 13.35 says it can be done',
      question: 'The reduced states have spectra (½, ½) for the Bell state and (¾, ¼) for the target. Which statement is the condition of Theorem 13.35, satisfied here?',
      options: [
        '(½, ½) majorises (¾, ¼)',
        '(¾, ¼) majorises (½, ½): the target’s reduced state is purer, so the target is less entangled',
        'The two spectra are equal',
        'The reduced states are both pure',
      ],
      answer: 1,
      explain: '¾ ≥ ½ and ¾ + ¼ = ½ + ½. Less purity of the reduced state means more entanglement (PQP p. 839).',
      why: ['The first partial sums are ½ and ¾: it is the other way round.', null, 'They differ.', 'Both reduced states are mixed: the pairs are entangled.'] },
    { kind: 'choice', id: 'q3', label: 'And not back',
      question: 'Could LOCC turn √3/2 |00⟩ + ½ |11⟩ back into a Bell pair, every time?',
      options: ['Yes, by running your protocol backwards', 'No: (½, ½) does not majorise (¾, ¼)', 'Yes, with more classical communication', 'Only if Bob measures too'],
      answer: 1,
      explain: 'Theorem 13.35 needs the Bell state’s reduced spectrum to majorise the target’s; ½ < ¾, so it fails. Entanglement cannot be increased by LOCC.',
      why: ['A measurement cannot be run backwards: its outcome is not reversible.', null, 'The theorem holds for any amount of communication.', 'Local measurements are still local operations.'] },
  ],
  ungraded: [],
  features: ['circuit-place-gates', 'circuit-control', 'circuit-measure', 'circuit-classical-control', 'circuit-outputs',
    'gate-x-phase', 'gate-x', 'gate-s', 'numbers-state-vector-density', 'numbers-purity', 'exercise-choice', 'exercise-submit'],
  build() {
    const c = circuit('LOCC protocol', 3, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0', '0']);
    return withExercise(split('vertical', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id, stateView: 'density' })));
  },
});

exercises.push({
  title: 'GHZ and W as diagrams',
  level: 2,
  summary: 'The GHZ state as one spider; PQP’s W state as a triangle of spiders (Exercise 13.45).',
  statement: 'PQP Theorem 13.44: for three qubits there are two incomparable kinds of entanglement at the top, the **GHZ** '
    + 'and the **W** classes. GHZ is a spider with three legs. PQP draws a W-type state as a triangle: three grey spiders '
    + 'at the corners, each with one open leg, and a white spider with phase π/3 on each edge. In the Playground grey is '
    + 'the X spider (red) and white the Z spider (green).\n\n'
    + '- (a) In **GHZ**, build the state $|000\\rangle + |111\\rangle$ from one Z spider.\n'
    + '- (b) In **W from spiders**, build PQP’s triangle. Verify it in the Dirac editor against $|011\\rangle + |101\\rangle + |110\\rangle$: '
    + 'they should be equal up to a number. *Adapted from PQP Exercise 13.45.*\n'
    + '- (c) Look at both in the Numbers Editor’s Entanglement section. Answer the questions below.',
  done: 'Both diagrams are built and right, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'GHZ', equals: '|000\\rangle + |111\\rangle', nodes: { 'z-spider': [''] }, label: '(a) “GHZ” is one Z spider, and is |000⟩ + |111⟩' },
    { kind: 'diagram', doc: 'W from spiders', equals: '\\frac{\\sqrt{6}}{4} i (|011\\rangle + |101\\rangle + |110\\rangle)', nodes: { 'x-spider': ['', '', ''] },
      label: '(b) “W from spiders” is PQP’s triangle of three X spiders and three π/3 phases' },
    { kind: 'choice', id: 'q1', label: '(b) The number',
      question: 'The triangle is c · (|011⟩ + |101⟩ + |110⟩). What is c?',
      options: ['1', '−i√6/4', '1/√3', 'i√6/4'],
      answer: 3,
      explain: 'The Dirac editor’s Verify reports the factor between the two sides. It is non-zero, so the two are equal up to a number, ≈, as PQP says.',
      why: ['Then Verify would say equal, not equal up to a number.', 'Close: mind which side the factor is on, and its sign.', 'That would normalise the sum, but the spiders give a different factor.', null] },
    { kind: 'choice', id: 'q2', label: '(c) Cuts do not tell them apart',
      question: 'What does the Numbers Editor say about the cuts of GHZ and of the triangle?',
      options: [
        'GHZ is entangled across every cut, W across none.',
        'Both are entangled across every cut, with Schmidt rank 2: the cuts alone do not tell the two classes apart.',
        'W is entangled across every cut, GHZ across none.',
        'Both are products.',
      ],
      answer: 1,
      explain: 'With three qubits, each cut splits one qubit from two, and a qubit allows Schmidt rank at most 2. The difference between GHZ and W is subtler: see the next exercise.',
      why: ['Look at W’s cuts: each has two Schmidt coefficients.', null, 'Look at GHZ’s cuts: each has two coefficients.', 'One coefficient would mean a product; each cut here has two.'] },
  ],
  ungraded: [],
  features: ['node-z-spider', 'node-x-spider', 'diagram-legs', 'diagram-spider-legs', 'diagram-label', 'diagram-draw-wire',
    'dirac-input', 'dirac-verify', 'numbers-schmidt', 'exercise-choice', 'exercise-submit'],
  build() {
    const g = diagram('GHZ', () => {});
    diagram('W from spiders', () => {});
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.6, leaf('Diagram Editor', { docId: g.id, orientation: 'pqp' }), leaf('Numbers Editor', { docId: g.id })),
      leaf('Dirac Formula Editor', { docId: g.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'GHZ and W are not SLOCC-equivalent',
  level: 3,
  summary: 'Discard or test one qubit: GHZ falls apart two ways, W only one way, and local maps cannot change that.',
  statement: 'PQP Theorem 13.44 says GHZ and W are SLOCC-incomparable, and p. 845 shows one difference: discard a qubit of GHZ '
    + 'and the other two are no longer entangled; discard one of W and they still are. Here you find that difference, and '
    + 'one that gives a proof. The diagram **W** holds W = |001⟩ + |010⟩ + |100⟩ as a box (unnormalised); **GHZ** is the spider.\n\n'
    + '- (a) **GHZ, one discarded** and **W, one discarded**: copy each state, make it thick (the Thick box in the inspector), '
    + 'and discard one leg. Compare what is left in the Numbers Editor.\n'
    + '- (b) Test the first qubit instead with an effect. Build **GHZ after ⟨0|**, **GHZ after ⟨1|** and **W after ⟨+|**: '
    + 'the effect on the first leg, the other two legs open. Which are products (Schmidt rank 1)?\n'
    + '- (c) Answer the questions below: they make (b) into a proof that W is not GHZ up to local invertible maps (PQP Theorem 13.39 and Exercise 13.40: SLOCC conversion is by local maps alone).',
  done: 'All five diagrams are right, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'GHZ, one discarded', equals: '|00\\rangle\\langle 00| + |11\\rangle\\langle 11|', nodes: { 'z-spider': [''] },
      label: '(a) “GHZ, one discarded”: GHZ doubled, one leg discarded' },
    { kind: 'diagram', doc: 'W, one discarded', equals: '|00\\rangle\\langle 00| + (|01\\rangle + |10\\rangle)(\\langle 01| + \\langle 10|)', nodes: { state: ['W'] },
      label: '(a) “W, one discarded”: W doubled, one leg discarded' },
    { kind: 'matrix', doc: 'GHZ after ⟨0|', schmidtRank: 1, nodes: { 'z-spider': [''], effect: ['0'] }, label: '(b) “GHZ after ⟨0|” is a product' },
    { kind: 'matrix', doc: 'GHZ after ⟨1|', schmidtRank: 1, nodes: { 'z-spider': [''], effect: ['1'] }, label: '(b) “GHZ after ⟨1|” is a product' },
    { kind: 'matrix', doc: 'W after ⟨+|', schmidtRank: 2, nodes: { state: ['W'], effect: ['+'] }, label: '(b) “W after ⟨+|” is entangled' },
    { kind: 'choice', id: 'q1', label: '(c) Which effects leave W a product',
      question: 'Put the effect a⟨0| + b⟨1| on W’s first qubit. What is left is a(|01⟩ + |10⟩) + b|00⟩. For which effects is it a product state?',
      options: ['All of them', 'Only multiples of ⟨0|', 'Only multiples of ⟨1| (a = 0)', 'None of them'],
      answer: 2,
      explain: 'As a 2×2 matrix it is [[b, a], [a, 0]], whose determinant is −a²: rank 1 exactly when a = 0. Up to a number, only one effect splits W.',
      why: ['⟨+| leaves an entangled state: you built it.', 'a⟨0| alone leaves |01⟩ + |10⟩, a Bell-type state.', null, '⟨1| leaves |00⟩, a product.'] },
    { kind: 'choice', id: 'q2', label: '(c) The proof',
      question: 'Suppose W = (A ⊗ B ⊗ C)(|000⟩ + |111⟩) with A, B, C invertible (SLOCC-equivalence, Thm 13.39). Which argument gives a contradiction?',
      options: [
        'Then W would be normalised like GHZ.',
        'Then discarding a qubit of W would leave a separable state, because discarding commutes with B and C.',
        'Then W would have Schmidt rank 1 across some cut.',
        'Then the effects ⟨0|A⁻¹ and ⟨1|A⁻¹, which are not multiples of each other, would both leave W in a product state — but only multiples of ⟨1| do.',
      ],
      answer: 3,
      explain: '⟨i|A⁻¹ on the first leg undoes A and picks the GHZ term |ii⟩, leaving (B ⊗ C)|ii⟩, a product. Two independent splitting effects for any state in GHZ’s class; one for W.',
      why: ['SLOCC maps need not preserve normalisation at all.', 'A, B, C need not be causal (SLOCC maps can fail), so discarding does not pass through them.', 'Every cut of W has Schmidt rank 2, as you saw for the triangle.', null] },
  ],
  ungraded: [],
  features: ['diagram-copy-paste', 'diagram-thick', 'node-discard', 'node-effect', 'node-z-spider', 'node-state',
    'diagram-draw-wire', 'numbers-schmidt', 'numbers-state-vector-density', 'numbers-purity', 'exercise-choice', 'exercise-submit'],
  build() {
    const g = diagram('GHZ', ghz());
    diagram('W', d => wState(d));
    for (const n of ['GHZ, one discarded', 'W, one discarded', 'GHZ after ⟨0|', 'GHZ after ⟨1|', 'W after ⟨+|']) diagram(n, () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: g.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: g.id })));
  },
});

exercises.push({
  title: 'Exploding spiders',
  level: 3,
  summary: 'A spider loop is a wire; an anti-spider loop falls apart, and a double loop is zero (13.41, 13.44).',
  statement: 'PQP §13.3.3: the W class comes from **anti-spiders**, a family like the spiders that fuses along one wire (13.38) '
    + 'but **explodes** when two wires join two of them (13.40). The diagram **Anti-spiders** holds them as boxes labelled A, '
    + 'with the matrices of (13.36): one with one input and two outputs, one with two inputs and one output, one with one '
    + 'input and three outputs, and one with three inputs and one output.\n\n'
    + '- (a) In **Spider loop**, join a Z spider with one input and two outputs to one with two inputs and one output by both wires. '
    + 'In **Anti-spider loop**, do the same with the two anti-spiders. Compare them, as in (13.41).\n'
    + '- (b) In **Double loop**, join the one-to-three anti-spider to the three-to-one by all three wires (13.44).\n'
    + '- (c) Answer the questions below.',
  done: 'The three loops are built and right, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Spider loop', equals: 'I', nodes: { 'z-spider': ['', ''] }, label: '(a) “Spider loop” is two Z spiders joined by two wires' },
    { kind: 'diagram', doc: 'Anti-spider loop', equals: '2|1\\rangle\\langle 0|', nodes: { morphism: ['A', 'A'] }, label: '(a) “Anti-spider loop” is two anti-spiders joined by two wires' },
    { kind: 'matrix', doc: 'Double loop', rank: 0, nodes: { morphism: ['A', 'A'] }, label: '(b) “Double loop” is two anti-spiders joined by three wires' },
    { kind: 'choice', id: 'q1', label: '(a) What the anti-spider loop is',
      question: 'The anti-spider loop is 2 |1⟩⟨0|. What kind of process is that?',
      options: [
        'A plain wire, as for spiders.',
        'Disconnected: an effect ⟨0| followed by a state |1⟩, times 2 — nothing gets through from input to output.',
        'A unitary.',
        'Zero.',
      ],
      answer: 1,
      explain: 'It ∘-separates: a state after an effect, the stubs of (13.40) and (13.43), with |1⟩ and ⟨0| as PQP says (p. 848).',
      why: ['That is the spider loop. Compare the two matrices.', null, 'It has rank 1, so it is not invertible.', 'It is not zero: |0⟩ goes to 2|1⟩.'] },
    { kind: 'choice', id: 'q2', label: '(b) Why the double loop is zero',
      question: 'Why is the double loop zero (PQP Exercise* 13.51)?',
      options: [
        'Because 2 + 2 = 0.',
        'Because the anti-spiders are not unitary.',
        'Fuse along one of the three wires; the other two then make a loop, which separates into a state |1⟩ followed by the effect ⟨0|; and ⟨0|1⟩ = 0.',
        'Because three wires are too many to draw.',
      ],
      answer: 2,
      explain: 'Explosion leaves stubs ⟨0| and |1⟩ facing each other on the same wire, and that number is 0. A spider double loop would just be a wire.',
      why: ['The numbers are complex: 2 + 2 is 4.', 'Not being unitary does not make a map zero.', null, 'It draws fine: you built it.'] },
    { kind: 'choice', id: 'q3', label: '(c) Why W needs anti-spiders',
      question: 'Why can the W state not be the three-legged state of any spider, white, grey or any other ONB’s (PQP Prop. 13.47)?',
      options: [
        'Because a spider’s three-legged state is Σᵢ |iii⟩ for its ONB, and a local unitary takes that to GHZ: every spider gives the GHZ class.',
        'Because spiders only have phases 0 and π.',
        'Because W is not normalised.',
        'Because spiders cannot have three legs.',
      ],
      answer: 0,
      explain: 'Every spider is the copy map of some ONB (Thm 8.41), so its three-legged state is GHZ in another basis. W is in the other class.',
      why: [null, 'Spiders can have any phase.', 'Normalisation is a number, and SLOCC ignores numbers.', 'Spiders can have any number of legs.'] },
  ],
  ungraded: [],
  features: ['diagram-copy-paste', 'node-z-spider', 'node-box', 'diagram-legs', 'diagram-draw-wire', 'numbers-matrix',
    'numbers-properties', 'dirac-generate', 'exercise-choice', 'exercise-submit'],
  build() {
    const a = diagram('Anti-spiders', d => {
      anti(d, 1, 2, A12, 80, 300); anti(d, 2, 1, A21, 180, 300); anti(d, 1, 3, A13, 290, 300); anti(d, 3, 1, A31, 400, 300);
    });
    for (const n of ['Spider loop', 'Anti-spider loop', 'Double loop']) diagram(n, () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: a.id, orientation: 'pqp', view: { fitted: true } }),
      split('horizontal', 0.5, leaf('Numbers Editor', { docId: a.id }), leaf('Dirac Formula Editor', { docId: a.id }))));
  },
});

exercises.push({
  title: 'Spiders multiply, anti-spiders add',
  level: 3,
  summary: 'Feed generalised phase states to a spider and an anti-spider (×, +), and prove that × distributes over + (§13.3.4).',
  statement: 'PQP §13.3.4: write λ: for the state $|0\\rangle + \\lambda|1\\rangle$, a **generalised phase state** (p. 853). '
    + 'Two of them fed into a Z spider give their product, (λλ′):; fed into an anti-spider, their sum. Theorem 13.53: '
    + 'up to an invertible map, spiders and anti-spiders are the only fusing families on a qubit. The diagram '
    + '**Pieces** holds the states 2: and 3: (boxes with their numbers) and the two-input anti-spider A.\n\n'
    + '- (a) In **Multiply**, feed 2: and 3: into a Z spider with two inputs and one output. Generate its Dirac form.\n'
    + '- (b) In **Add**, feed 2: and 3: into the anti-spider A.\n'
    + '- (c) A Z spider with phase α on one wire multiplies the amplitude of |1⟩ by $e^{i\\alpha}$: a phase gate. '
    + 'PQP p. 854: phases copy through an anti-spider, which is λ·(μ + μ′) = λμ + λμ′. Prove it in the proof '
    + '**Times distributes over plus**: add at least one step between the given diagrams, and name the rule each step uses. '
    + 'There is no named rule for anti-spiders: a step is checked by its numbers (α is random).\n'
    + '- (d) Answer the question below.',
  done: 'Multiply is 6:, Add is 5:, the proof is solved, and the question is answered.',
  checks: [
    { kind: 'diagram', doc: 'Multiply', equals: '|0\\rangle + 6|1\\rangle', nodes: { state: ['2:', '3:'], 'z-spider': [''] }, label: '(a) “Multiply” feeds 2: and 3: into a Z spider: 6:' },
    { kind: 'diagram', doc: 'Add', equals: '|0\\rangle + 5|1\\rangle', nodes: { state: ['2:', '3:'], morphism: ['A'] }, label: '(b) “Add” feeds 2: and 3: into the anti-spider: 5:' },
    { kind: 'goal', proof: 'Times distributes over plus', label: '(c) Times distributes over plus: the proof is solved' },
    { kind: 'choice', id: 'q1', label: '(d) Why only two',
      question: 'Theorem 13.53 says a family of qubit maps that swaps legs and fuses is, up to an invertible map f, either the spiders or the anti-spiders. On generalised phase states, what does that say?',
      options: [
        'That every way of combining two numbers is a spider.',
        'That a fusing family on a qubit, read on generalised phase states, is multiplication or addition — the two operations you would try first.',
        'That spiders and anti-spiders are the same up to f.',
        'That anti-spiders do not fuse.',
      ],
      answer: 1,
      explain: 'Spiders correspond to ×, anti-spiders to + (PQP p. 853), and Theorem 13.53 says there is nothing else that fuses. With the π phase (−1) they make every integer matrix (p. 854).',
      why: ['Most ways of combining numbers do not fuse.', null, 'One explodes and the other does not: they cannot be isomorphic.', 'They fuse along one wire, (13.38); it is two wires that make them explode.'] },
  ],
  ungraded: [],
  features: ['diagram-copy-paste', 'node-state', 'node-z-spider', 'node-box', 'diagram-label', 'diagram-draw-wire',
    'dirac-generate', 'proof-goal', 'proof-add-step', 'proof-edit-step', 'proof-check', 'proof-rule-note', 'rule-evaluate',
    'exercise-goal-progress', 'exercise-choice', 'exercise-submit'],
  build() {
    const pieces = diagram('Pieces', d => {
      add(d, NT.STATE, 100, 300, { label: '2:', tensor: lam(2) }); add(d, NT.STATE, 200, 300, { label: '3:', tensor: lam(3) });
      anti(d, 2, 1, A21, 320, 280);
    });
    diagram('Multiply', () => {}); diagram('Add', () => {});
    const p = richProof('Times distributes over plus', {
      given: d => { const i1 = inWire(d, 150, 380), i2 = inWire(d, 250, 380), a = aHigh(d, 200, 280), z = add(d, NT.Z_SPIDER, 200, 170, { label: 'α' });
        wire(d, i1, 0, a, 0); wire(d, i2, 0, a, 1); wire(d, a, 0, z, 0); },
      goal: d => { const i1 = inWire(d, 150, 380), i2 = inWire(d, 250, 380), z1 = add(d, NT.Z_SPIDER, 150, 290, { label: 'α' }), z2 = add(d, NT.Z_SPIDER, 250, 290, { label: 'α' });
        const a = aHigh(d, 200, 170); wire(d, i1, 0, z1, 0); wire(d, i2, 0, z2, 0); wire(d, z1, 0, a, 0); wire(d, z2, 0, a, 1); },
    });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: pieces.id, orientation: 'pqp', view: { fitted: true } }), leaf('Dirac Formula Editor', { docId: pieces.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

export default {
  number: 13,
  title: 'Quantum resources',
  page: 'ch13.html',
  demos,
  exercises,
};

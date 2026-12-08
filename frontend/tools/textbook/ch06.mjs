/**
 * Chapter 6 — Quantum processes (PQP ch. 6): its demos and exercise starters.
 *
 * Text: textbook/ch06.html. PQP numbers are checked against the authors' PDF
 * (printed pages 278–380). The doubled picture: a thick node is PQP's
 * f̂ = f̄ ⊗ f, a thick wire a pair of wires, ⏚ the discard (Def. 6.29). A thick
 * box marked "process" is a general quantum map Φ, whose legs may each be thin
 * or thick. A thin number in a doubled diagram is taken as it is; a thick one
 * is doubled (|λ|²).
 */
import {
  add, wire, proof, richProof, rewriteProof, diagram, circuit, leaf, split, withExercise, DocumentStore, NT, Tensor, derivedDiagram,
} from '../demo-kit.mjs';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';
import * as KG from '../../js/core/KnownGates.js';

/* ---------------- Little diagrams ---------------- */

/** A doubled (thick) node. */
const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A general quantum map Φ: a thick box whose legs are each quantum ('q') or classical ('c'). */
const proc = (d, x, y, label, ins, outs) => {
  const n = add(d, NT.MORPHISM, x, y, { label, i: ins.length, o: outs.length });
  n.thick = true; n.process = true;
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** A general quantum state ρ with `n` thick outputs. */
const procState = (d, x, y, label, n = 1) => {
  const s = add(d, NT.STATE, x, y, { label, o: n });
  s.thick = true; s.process = true; s.legThick = { in: [], out: Array(n).fill(true) };
  return s;
};
const disc = (d, x, y) => add(d, NT.DISCARD, x, y);
const thickWire = (d, x = 200, y = 220) => T(d, NT.IDENTITY, x, y);
const mat = rows => Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));

/** Û with its output discarded, on an input wire (Thm 6.56, 1). */
const discardedBox = (label, tensor) => d => {
  const i = thickWire(d, 200, 330), u = T(d, NT.MORPHISM, 200, 240, { label, ...(tensor ? { tensor } : {}) }), x = disc(d, 200, 150);
  wire(d, i, 0, u, 0); wire(d, u, 0, x, 0);
};
/** ⏚ on an input wire. */
const discardOnWire = d => { const i = thickWire(d, 200, 290), x = disc(d, 200, 190); wire(d, i, 0, x, 0); };

/** The V-shape (6.61): ρ shared; Φ (Aleks: his input, ρ's left leg); Ψ (Bob: ρ's right leg, his input). */
const vShape = d => {
  const r = procState(d, 200, 370, 'ρ', 2);
  const a = thickWire(d, 90, 330), b = thickWire(d, 310, 330);
  const phi = proc(d, 130, 240, 'Φ', ['q', 'q'], ['q']), psi = proc(d, 270, 240, 'Ψ', ['q', 'q'], ['q']);
  wire(d, a, 0, phi, 0); wire(d, r, 0, phi, 1); wire(d, r, 1, psi, 0); wire(d, b, 0, psi, 1);
  return { r, a, b, phi, psi };
};
/** (6.61): Aleks' output discarded — what Bob sees. */
const bobsView = d => { const { phi, psi } = vShape(d); wire(d, phi, 0, disc(d, 130, 150), 0); const o = thickWire(d, 270, 150); wire(d, psi, 0, o, 0); };
/** Bob's output discarded — what Aleks sees. */
const aleksView = d => { const { phi, psi } = vShape(d); wire(d, psi, 0, disc(d, 270, 150), 0); const o = thickWire(d, 130, 150); wire(d, phi, 0, o, 0); };
/** After causality of Φ: Aleks' input and ρ's left leg discarded; Bob's part untouched. */
const bobsViewAfter = d => {
  const r = procState(d, 200, 370, 'ρ', 2);
  const a = thickWire(d, 90, 330), b = thickWire(d, 310, 330);
  const psi = proc(d, 270, 240, 'Ψ', ['q', 'q'], ['q']), o = thickWire(d, 270, 150);
  wire(d, a, 0, disc(d, 90, 250), 0); wire(d, r, 0, disc(d, 170, 280), 0); wire(d, r, 1, psi, 0); wire(d, b, 0, psi, 1); wire(d, psi, 0, o, 0);
};
const aleksViewAfter = d => {
  const r = procState(d, 200, 370, 'ρ', 2);
  const a = thickWire(d, 90, 330), b = thickWire(d, 310, 330);
  const phi = proc(d, 130, 240, 'Φ', ['q', 'q'], ['q']), o = thickWire(d, 130, 150);
  wire(d, a, 0, phi, 0); wire(d, r, 0, phi, 1); wire(d, phi, 0, o, 0); wire(d, r, 1, disc(d, 230, 280), 0); wire(d, b, 0, disc(d, 310, 250), 0);
};

/** A broadcasting map Δ (a general quantum map, one wire in, two out); `side` discards an output. */
const delta = side => d => {
  const i = thickWire(d, 200, 340), D = proc(d, 200, 250, 'Δ', ['q'], ['q', 'q']); wire(d, i, 0, D, 0);
  if (side === 'l') { wire(d, D, 0, disc(d, 180, 160), 0); wire(d, D, 1, thickWire(d, 220, 160), 0); }
  else if (side === 'r') { wire(d, D, 1, disc(d, 220, 160), 0); wire(d, D, 0, thickWire(d, 180, 160), 0); }
};

/** The teleportation circuit up to Aleks' Bell-basis measurement; his two bits discarded. */
const TELEPORT_CELLS = [
  [0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'],                  // the Bell pair on q1, q2
  [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'],                  // Aleks' Bell-basis measurement …
  [4, 0, 'measure'], [4, 1, 'measure'],
];
const teleportStart = name => {
  const c = circuit(name, 3, TELEPORT_CELLS, ['open', '0', '0']);
  c.setOutput(0, 'discard'); c.setOutput(1, 'discard'); c._undoStack = [];
  return c;
};

/* ---------------- Demos ---------------- */

const demos = [];

/** Amplitude damping with γ = ¼, in Dirac notation: K₀ = |0⟩⟨0| + (√3/2)|1⟩⟨1|, K₁ = ½|0⟩⟨1|. */
const AD_K0 = '(|0\\rangle\\langle 0| + \\frac{\\sqrt{3}}{2}|1\\rangle\\langle 1|)';
const AD_K1 = '(\\frac{1}{2}|0\\rangle\\langle 1|)';
const AD_FORMULA = `\\rho \\mapsto ${AD_K0} \\rho ${AD_K0} + ${AD_K1} \\rho (\\frac{1}{2}|1\\rangle\\langle 0|)`;

demos.push({
  id: 'pqp06-tour',
  anchor: 'playground',
  name: '6.0 The doubled picture',
  description: 'The workbook for Chapter 6’s walkthrough: a doubled state (thick |0⟩, then a thick H) whose density '
    + 'matrix and Bloch-ball point the Numbers Editor shows, and which the Dirac editor writes both ways; and a circuit '
    + 'that measures, so its diagram is doubled.',
  features: ['diagram-thick', 'node-state', 'node-hadamard', 'node-discard', 'numbers-state-vector-density', 'numbers-bloch',
    'dirac-generate', 'dirac-familiar-pqp', 'circuit-measure', 'circuit-outputs', 'circuit-show-diagram', 'workspace-mixed-states'],
  build() {
    const d = diagram('A doubled state', dd => { const s = T(dd, NT.STATE, 200, 320, { label: '0' }), h = T(dd, NT.HADAMARD, 200, 220); wire(dd, s, 0, h, 0); });
    const c = circuit('Measure |+⟩', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 0, 'measure']], ['0', '0']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: d.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: d.id })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: d.id })));
  },
});

demos.push({
  id: 'pqp06-doubling',
  anchor: 'sec-6-1',
  name: '6.1 Doubling',
  description: 'PQP §6.1: a doubled box is the box’s conjugate beside the box, f̂ = f̄ ⊗ f (equation (6.6)) — the checker '
    + 'agrees picture with picture; and the Born rule (6.4) as a doubled state met by a doubled effect.',
  features: ['diagram-thick', 'diagram-conjugate', 'node-box', 'node-state', 'node-effect', 'proof-check', 'numbers-linked'],
  build() {
    const p = proof('Doubling a box (6.6)', [
      { build: d => { const i = thickWire(d, 200, 320), f = T(d, NT.MORPHISM, 200, 220, { label: 'f' }); wire(d, i, 0, f, 0); } },
      { relation: '=', note: 'unfold the doubling: f̂ is f̄ beside f (PQP (6.6))', build: d => {
        const a = add(d, NT.IDENTITY, 160, 320), b = add(d, NT.IDENTITY, 240, 320);
        const fb = add(d, NT.MORPHISM, 160, 220, { label: 'f' }), f = add(d, NT.MORPHISM, 240, 220, { label: 'f' });
        d.flipNode(fb, 'conj'); wire(d, a, 0, fb, 0); wire(d, b, 0, f, 0); } },
    ]);
    diagram('The Born rule (6.4)', d => { const s = T(d, NT.STATE, 200, 300, { label: 'ψ' }), e = T(d, NT.EFFECT, 200, 150, { label: 'φ' }); wire(d, s, 0, e, 0); });
    return split('horizontal', 0.55, leaf('Proof Editor', { proofId: p.id, selected: 1 }),
      leaf('Dirac Formula Editor', { docId: DocumentStore.list('diagram').find(x => x.name === 'The Born rule (6.4)').id }));
  },
});

demos.push({
  id: 'pqp06-discarding',
  anchor: 'sec-6-2',
  name: '6.2 Discarding and causality',
  description: 'PQP §6.2: discarding a normalised pure state gives 1 (Prop. 6.30) — unfold ⏚ into a cap and it is ⟨+|+⟩; '
    + 'and the doubled CNOT is causal, ⏚ ⏚ ∘ CNOT̂ = ⏚ ⏚ (Def. 6.52, Cor. 6.57). The Numbers Editor shows the causality '
    + 'badge for a doubled map.',
  features: ['diagram-thick', 'node-discard', 'node-state', 'node-effect', 'node-box', 'proof-check', 'numbers-process'],
  build() {
    proof('Discarding a normalised pure state (6.15)', [
      { build: d => { const s = T(d, NT.STATE, 200, 280, { label: '+' }); wire(d, s, 0, disc(d, 200, 180), 0); } },
      { relation: '=', note: '⏚ is the cap on the pair (Def. 6.29): ⟨+|+⟩', build: d => {
        const s = add(d, NT.STATE, 200, 300, { label: '+' }), e = add(d, NT.EFFECT, 200, 170, { label: '+' }); wire(d, s, 0, e, 0); } },
      { relation: '=', note: '|+⟩ is normalised', build: d => add(d, NT.SCALAR, 200, 230, { label: '1' }) },
    ]);
    const cn = diagram('Doubled CNOT', d => {
      const a = thickWire(d, 170, 330), b = thickWire(d, 230, 330), g = T(d, NT.MORPHISM, 200, 240, { label: 'CNOT', i: 2, o: 2, tensor: KG.CNOT });
      wire(d, a, 0, g, 0); wire(d, b, 0, g, 1);
    });
    const p = proof('A doubled CNOT is causal', [
      { build: d => { const a = thickWire(d, 170, 330), b = thickWire(d, 230, 330), g = T(d, NT.MORPHISM, 200, 240, { label: 'CNOT', i: 2, o: 2, tensor: KG.CNOT });
        wire(d, a, 0, g, 0); wire(d, b, 0, g, 1); wire(d, g, 0, disc(d, 180, 150), 0); wire(d, g, 1, disc(d, 220, 150), 0); } },
      { relation: '=', note: 'CNOT is unitary, so CNOT̂ is causal (Cor. 6.57)', build: d => {
        const a = thickWire(d, 170, 300), b = thickWire(d, 230, 300); wire(d, a, 0, disc(d, 170, 200), 0); wire(d, b, 0, disc(d, 230, 200), 0); } },
    ]);
    return split('horizontal', 0.55, leaf('Proof Editor', { proofId: p.id, selected: 1 }),
      split('vertical', 0.4, leaf('Diagram Editor', { docId: cn.id, orientation: 'pqp', view: { fitted: true } }), leaf('Numbers Editor', { docId: cn.id })));
  },
});

demos.push({
  id: 'pqp06-kraus',
  anchor: 'sec-6-2-7',
  name: '6.3 Kraus, Stinespring and mixing',
  description: 'PQP §6.2.6–6.2.7: the dephasing channel ρ ↦ ½ρ + ½ZρZ two ways — as a mix of “do nothing” and Z in the '
    + 'Mix & Superpose Editor (a Kraus decomposition, Thm 6.66), drawn as PQP draws it, ½ Î + ½ Ẑ, in the Diagram Editor '
    + 'beside it; and as a unitary on the qubit and an environment qubit that is then discarded (Stinespring, Cor. 6.63), '
    + 'with its doubled diagram. The Numbers Editor and the Dirac editor show they agree.',
  features: ['mix-editor', 'mix-mode-mix', 'mix-live-terms', 'mix-result', 'mix-open-views', 'mix-picture', 'circuit-inputs', 'circuit-control',
    'circuit-outputs', 'gate-z', 'numbers-process', 'dirac-familiar-pqp', 'link-circuit-diagram'],
  build() {
    const st = circuit('Dephasing, as Stinespring', 2, [[0, 1, 'ctrl'], [0, 0, 'Z']], ['open', '+']);
    st.setOutput(1, 'discard'); st._undoStack = [];
    const id = circuit('Do nothing', 1, [], ['open']);
    const z = circuit('Z', 1, [[0, 0, 'Z']], ['open']);
    const s = DocumentStore.add(new SumDocument('Dephasing, as a mix'));
    s.mode = 'mix'; s.addTerm(id.id, '1/2'); s.addTerm(z.id, '1/2'); s._undoStack = [];
    return split('horizontal', 0.5,
      split('vertical', 0.36, leaf('Mix & Superpose Editor', { docId: s.id }),
        split('vertical', 0.55, leaf('Diagram Editor', { docId: s.id, orientation: 'pqp', view: { fitted: true } }), leaf('Numbers Editor', { docId: s.id }))),
      split('vertical', 0.42, leaf('Circuit Editor', { docId: st.id }),
        split('vertical', 0.45, leaf('Diagram Editor', { docId: derivedDiagram(st).id, orientation: 'pqp', view: { fitted: true } }),
          leaf('Dirac Formula Editor', { docId: st.id }))));
  },
});

/** The dephasing dilation: a CNOT copies the qubit's basis value onto an environment in |0⟩, which is discarded. */
const dephasingDilation = name => {
  const c = circuit(name, 2, [[0, 0, 'ctrl'], [0, 1, 'X']], ['open', '0']);
  c.setOutput(1, 'discard'); c._undoStack = [];
  return c;
};
/** Amplitude damping with γ = sin²(θ/2): q0 controls R_y(θ) on an environment in |0⟩, which hands the excitation back. */
const dampingCircuit = (name, theta) => {
  const c = circuit(name, 2, [[0, 0, 'ctrl'], [0, 1, 'RY', theta], [1, 1, 'ctrl'], [1, 0, 'X']], ['open', '0']);
  c.setOutput(1, 'discard'); c._undoStack = [];
  return c;
};
const nodesOf = (d, key) => [...d.nodes.values()].filter(n => n.type.key === key);
/** The first two steps of every proof about the dephasing dilation: |0⟩ fuses into the CNOT's X spider, which is then a wire. */
const fuseEnvironment = [
  { rule: 'fuse', pick: d => nodesOf(d, 'x-spider'), note: 'fuse spiders: the environment’s |0⟩ joins the CNOT’s X spider' },
  { rule: 'identity', pick: d => nodesOf(d, 'x-spider'), note: 'remove identity: a phase-free X spider with two legs is a wire' },
];
export { dephasingDilation, fuseEnvironment, nodesOf };

demos.push({
  id: 'pqp06-dilation',
  anchor: 'sec-6-2-7',
  name: '6.4 Dilations, proved, and of any strength',
  description: 'PQP §6.2.6–6.2.7: the proof, rule by rule, that a dilation is a Kraus decomposition. The dephasing '
    + 'dilation (a CNOT onto an environment in |0⟩, discarded) becomes Σᵢ î ∘ î†: ⏚ is a sum of doubled basis effects (6.37), '
    + 'and each copies through the CNOT’s spider. Its Kraus operators are |0⟩⟨0| and |1⟩⟨1|, while demo 6.3 writes the same '
    + 'channel with I/√2 and Z/√2: a Kraus decomposition is not unique. Beside it, a channel of chosen strength: amplitude '
    + 'damping, where q0 controls R_y(θ) on the environment (γ = sin²(θ/2); θ = π/3 gives γ = ¼). Change the angle in the '
    + 'Circuit Editor’s inspector and the Numbers Editor follows.',
  features: ['proof-check', 'proof-rule-note', 'rule-fuse', 'rule-identity', 'rule-discard-sum', 'rule-copy', 'diagram-sum-over',
    'diagram-thick', 'node-discard', 'link-circuit-diagram', 'circuit-inputs', 'circuit-control', 'circuit-outputs', 'gate-ry',
    'numbers-process', 'dirac-familiar-pqp', 'dirac-verify'],
  build() {
    const deph = dephasingDilation('Dephasing, as a dilation');
    const p = rewriteProof('The dephasing dilation is a Kraus form', derivedDiagram(deph), [
      ...fuseEnvironment,
      { rule: 'discard-sum', pick: d => nodesOf(d, 'discard') },
      { rule: 'copy', pick: d => [...nodesOf(d, 'z-spider'), ...nodesOf(d, 'effect')],
        note: 'copy state: doubled ⟨i| copies through the Z spider, giving Σᵢ î ∘ î†, the Kraus form with Kᵢ = |i⟩⟨i|' },
    ]);
    const ad = dampingCircuit('Amplitude damping', 'π/3');
    return split('horizontal', 0.5,
      leaf('Proof Editor', { proofId: p.id, selected: 4 }),
      split('vertical', 0.4, leaf('Circuit Editor', { docId: ad.id }),
        split('vertical', 0.5, leaf('Numbers Editor', { docId: ad.id }),
          leaf('Dirac Formula Editor', { docId: ad.id, notation: 'familiar', text: AD_FORMULA, authored: true }))));
  },
});

demos.push({
  id: 'pqp06-relativity',
  anchor: 'sec-6-3',
  name: '6.5 Causal structure and non-signalling',
  description: 'PQP §6.3.2: Dave’s shared state ρ, Aleks’ process Φ and Bob’s process Ψ on the V-shaped causal '
    + 'structure, with Aleks’ output discarded (6.61). Every box is a general quantum map.',
  features: ['diagram-thick', 'diagram-process-kind', 'node-discard'],
  build() {
    const v = diagram('Bob’s view (6.61)', bobsView);
    return leaf('Diagram Editor', { docId: v.id, orientation: 'pqp', view: { fitted: true } });
  },
});

demos.push({
  id: 'pqp06-processes',
  anchor: 'sec-6-4',
  name: '6.6 Non-deterministic processes',
  description: 'PQP §6.4: the doubled basis effects, summed, are the discard, so they form a quantum process — an ONB '
    + 'measurement (Prop. 6.93); and a circuit that measures one half of a Bell pair, whose two branches the Numbers '
    + 'Editor shows with their probabilities (6.65).',
  features: ['diagram-thick', 'diagram-sum-over', 'node-effect', 'node-discard', 'proof-check', 'circuit-measure', 'numbers-outcomes', 'amp-split-outcome'],
  build() {
    const p = proof('The ONB effects form a quantum process (6.68)', [
      { build: d => { d.sumIndices = ['i']; T(d, NT.EFFECT, 200, 200, { label: 'i' }); const i = thickWire(d, 200, 300); wire(d, i, 0, [...d.nodes.values()][0], 0); } },
      { relation: '=', note: 'Σᵢ doubled ⟨i| is ⏚ (the cap decomposed, (6.37))', build: discardOnWire },
    ]);
    const c = circuit('Measure half a Bell pair', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 0, 'measure']], ['0', '0']);
    return split('horizontal', 0.5, leaf('Proof Editor', { proofId: p.id, selected: 1 }),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }),
        split('horizontal', 0.5, leaf('Numbers Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id }))));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'Global phases disappear',
  level: 1,
  summary: 'Doubling removes a global phase (Prop. 6.6) but not a relative one; place a state on the Bloch sphere.',
  statement: 'PQP Proposition 6.6: two states become the same doubled state exactly when they differ by a number '
    + '$e^{i\\alpha}$, a **global phase**. A thick node is a doubled one, $\\hat f = \\bar f \\otimes f$; a thick number '
    + 'λ is doubled too, to $\\bar\\lambda\\lambda = |\\lambda|^2$.\n\n'
    + '- (a) The proof **Doubling kills a global phase** starts from the thick number $e^{i\\pi/4}$ beside a thick state ψ and '
    + 'must end at the thick ψ alone. Add at least one step between, and name its rule: for example, unfold the doubling '
    + '(thin conjugate copies beside thin originals), or replace the thick number by the number it doubles to.\n'
    + '- (b) A **relative** phase is another matter. In the diagram **Doubled |0⟩ + i|1⟩**, build the doubled state of '
    + '$\\tfrac{1}{\\sqrt2}(|0\\rangle + i|1\\rangle)$ from a thick state + and a thick Z spider with phase π/2. Check it in the '
    + 'Numbers Editor: its density matrix, and its point on the Bloch sphere.\n'
    + '- (c) Answer the questions below. *Adapted from PQP Exercise 6.7.*',
  done: 'The proof is solved, the diagram of (b) is the doubled state asked for, and both questions are answered.',
  features: ['diagram-thick', 'node-scalar', 'node-state', 'node-z-spider', 'diagram-label', 'proof-goal', 'proof-add-step',
    'proof-rule-note', 'proof-check', 'rule-numbers', 'numbers-state-vector-density', 'numbers-bloch', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'Doubling kills a global phase', label: '(a) The doubled e^{iπ/4}ψ is the doubled ψ: the proof is solved' },
    { kind: 'diagram', doc: 'Doubled |0⟩ + i|1⟩',
      equals: '\\frac{1}{2}(|0\\rangle\\langle 0| - i|0\\rangle\\langle 1| + i|1\\rangle\\langle 0| + |1\\rangle\\langle 1|)',
      nodes: { state: ['+'] }, label: '(b) “Doubled |0⟩ + i|1⟩” is built on a thick |+⟩ and is that doubled state' },
    { kind: 'choice', id: 'bloch', label: '(c) Where it is on the Bloch sphere',
      question: 'Where on the Bloch sphere is the doubled state of (b)?',
      options: ['At the north pole, with |0⟩', 'At the centre of the ball', 'On the equator, a quarter turn round from |+⟩', 'At the south pole, with |1⟩'],
      answer: 2,
      explain: 'Equal weights on |0⟩ and |1⟩ put it on the equator; the relative phase π/2 is the angle round it from |+⟩ (phase 0). PQP Exercise 6.7 places all four of these states.',
      why: ['|0⟩ is the north pole; this state has equal weights on |0⟩ and |1⟩.', 'The centre is the maximally mixed state; this state is pure, so it is on the surface.', null, '|1⟩ is the south pole; this state has equal weights on |0⟩ and |1⟩.'] },
    { kind: 'choice', id: 'relative', label: '(c) Why that phase survives doubling',
      question: 'The Z spider in (b) multiplies only the |1⟩ part by i. Why does doubling not remove it, when it removes e^{iπ/4} in (a)?',
      options: [
        'Because the Z spider is drawn thick and the number in (a) is not.',
        'Doubling removes only a number multiplying the whole state (Prop. 6.6); a phase on one part changes how the parts combine, so the states differ by more than a number.',
        'Because i is not of the form e^{iα}.',
        'It does remove it: (b) is the same doubled state as |+⟩.',
      ],
      answer: 1,
      explain: 'Prop. 6.6: ψ̂ = φ̂ exactly when ψ = e^{iα}φ. |0⟩ + i|1⟩ is not a number times |0⟩ + |1⟩, so their doubles differ, as their Bloch points do.',
      why: ['Both are thick in the starter; it is what the phase multiplies that matters.', null, 'i = e^{iπ/2}, so it is of that form.', 'Compare their density matrices in the Numbers Editor: the off-diagonal entries differ.'] },
  ],
  ungraded: [],
  build() {
    const p = richProof('Doubling kills a global phase', {
      given: d => { T(d, NT.SCALAR, 120, 220, { label: 'e^{i\\pi/4}' }); T(d, NT.STATE, 200, 220, { label: 'ψ' }); },
      goal: d => T(d, NT.STATE, 200, 220, { label: 'ψ' }),
    });
    const b = diagram('Doubled |0⟩ + i|1⟩', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: b.id, orientation: 'pqp' }), leaf('Numbers Editor', { docId: b.id }))));
  },
});

exercises.push({
  title: 'The Born rule from doubling',
  level: 1,
  summary: 'A doubled state met by a doubled effect is a probability (Cor. 6.3); compare with a measuring circuit.',
  statement: 'PQP Corollary 6.3 and Remark 6.4: for normalised ψ and φ, the doubled effect φ̂ after the doubled state ψ̂ '
    + 'is $|\\langle\\varphi|\\psi\\rangle|^2$, a number between 0 and 1. It is the **Born rule**, and it is the generalised '
    + 'Born rule (6.1) once states and effects are doubled.\n\n'
    + 'The circuit **Prepare and measure** starts in |0⟩, applies X(π/3) and measures. Its diagram is doubled, and the '
    + 'Numbers Editor shows its density matrix: the diagonal holds the probabilities of the outcomes 0 and 1.\n\n'
    + '- (a) In **P(0)**, build the probability of outcome 0 as a doubled diagram: a thick state 0, a thick X spider with '
    + 'phase π/3 (the X(θ) gate is the X spider), and a thick effect 0.\n'
    + '- (b) In **P(1)**, the same with the effect 1. Compare both with the circuit’s numbers.\n'
    + '- (c) Answer the question below.',
  done: 'P(0) and P(1) are doubled diagrams that give the circuit’s two probabilities.',
  features: ['diagram-thick', 'node-state', 'node-effect', 'node-x-spider', 'diagram-label', 'gate-x-phase', 'circuit-measure',
    'numbers-state-vector-density', 'numbers-linked', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'P(0)', equals: '\\frac{3}{4}', nodes: { state: ['0'], effect: ['0'] }, label: '(a) “P(0)” is the probability of outcome 0, from the doubled state 0 and effect 0' },
    { kind: 'diagram', doc: 'P(1)', equals: '\\frac{1}{4}', nodes: { state: ['0'], effect: ['1'] }, label: '(b) “P(1)” is the probability of outcome 1, from the doubled state 0 and effect 1' },
    { kind: 'choice', id: 'single', label: '(c) Why the thin diagram is not a probability',
      question: 'Draw the same diagram thin (not doubled). Why is that number not the probability?',
      options: [
        'It is the probability; doubling only changes how it is drawn.',
        'It is the probability squared.',
        'It is the amplitude ⟨1|X(π/3)|0⟩, a complex number; the probability is its squared size, which is what the doubled diagram computes.',
        'Thin diagrams cannot have effects.',
      ],
      answer: 2,
      explain: 'Remark 6.4: the doubled diagram is ⟨ψ|φ⟩⟨φ|ψ⟩ = |⟨φ|ψ⟩|². The thin one is ⟨φ|ψ⟩ alone, which for linear maps is a complex number (PQP p. 280).',
      why: ['Build it thin and look at the number: it is not even real.', 'It is the amplitude, whose squared size is the probability, not the other way round.', null, 'They can: the thin diagram is ⟨1|X(π/3)|0⟩.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Prepare and measure', 1, [[0, 0, 'XP', 'π/3'], [1, 0, 'measure']], ['0']);
    const p0 = diagram('P(0)', () => {}); diagram('P(1)', () => {});
    return withExercise(split('vertical', 0.45,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Diagram Editor', { docId: p0.id, orientation: 'pqp' })));
  },
});

exercises.push({
  title: 'Half a Bell state',
  level: 1,
  summary: 'Discard one half of the doubled Bell state: the maximally mixed state ½·1 (Def. 6.34).',
  statement: 'PQP Definition 6.34 and p. 309: what is left when one half of a Bell state is discarded is the '
    + '**maximally mixed state**. The doubled Bell state is the thick cup times a number (PQP p. 294).\n\n'
    + '- (a) In **Half a Bell state**, build the normalised doubled Bell state and discard its left half with ⏚. '
    + 'Choose the number with care: a thin number in a doubled diagram counts as it is, a thick one is doubled.\n'
    + '- (b) Write its density operator in the Dirac Formula Editor (Familiar form; write fractions as `\\frac{1}{2}`) and Verify it.\n'
    + '- (c) Find it in the Numbers Editor’s Bloch ball, and answer the questions below.',
  done: 'The diagram is half a Bell state, discarded, and equals ½·1; your formula for it verifies.',
  features: ['diagram-thick', 'node-cup', 'node-discard', 'node-scalar', 'dirac-input', 'dirac-verify', 'dirac-familiar-pqp',
    'numbers-state-vector-density', 'numbers-bloch', 'numbers-purity', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Half a Bell state', equals: '\\frac{1}{2} I', nodes: { cup: [''], discard: [''] }, label: '(a) “Half a Bell state” is the doubled cup, one leg discarded, and is ½·1' },
    { kind: 'formula', doc: 'Half a Bell state', label: '(b) A formula of yours for it verifies' },
    { kind: 'choice', id: 'where', label: '(c) Where it is in the Bloch ball',
      question: 'Where is this state in the Bloch ball?',
      options: ['On the surface, at the north pole', 'At the centre', 'On the surface, on the equator', 'Halfway between the centre and the surface'],
      answer: 1,
      explain: 'Its Bloch vector has length 0: it has no bias towards any pure state (PQP p. 334, (6.46)).',
      why: ['That is |0⟩, a pure state; this one is mixed.', null, 'The equator’s surface holds pure states like |+⟩; this one is mixed.', 'Its Bloch vector has length 0, not ½: look at the bar under the ball.'] },
    { kind: 'choice', id: 'side', label: '(c) Which half',
      question: 'Would discarding the other half of the Bell state give anything different?',
      options: ['Yes: the other half gives |0⟩⟨0|', 'Yes: the other half gives a pure state', 'No: it is ½·1 again', 'It cannot be done: only the left half can be discarded'],
      answer: 2,
      explain: 'The cup is symmetric, so either reduced state of the Bell state is maximally mixed. By Prop. 6.33 neither can be pure, because the Bell state is entangled.',
      why: ['Try it: move the ⏚ to the other leg.', 'Prop. 6.33: a reduced state of a pure state is pure only if the state is separable, and the Bell state is not.', null, 'Either leg can be discarded.'] },
  ],
  ungraded: [],
  build() {
    const h = diagram('Half a Bell state', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: h.id, orientation: 'pqp' }),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: h.id, autoGenerate: false }), leaf('Numbers Editor', { docId: h.id }))));
  },
});

exercises.push({
  title: 'Mixing two pure states',
  level: 1,
  summary: 'Mix |0⟩ and |+⟩ in the Mix & Superpose Editor and watch the Bloch point move inside the ball (§6.2.7).',
  statement: 'PQP §6.2.7: a **mixture** $p\\,\\hat\\psi_1 + (1-p)\\,\\hat\\psi_2$ of two pure states lies on the straight '
    + 'line between them, inside the Bloch ball (p. 333). It is a sum of *doubled* states; a sum before doubling is a '
    + 'superposition instead (p. 300).\n\n'
    + 'The Mix & Superpose Editor holds **My mix**: the circuits **State A** and **State B**, with weights p and 1 − p.\n\n'
    + '- (a) Set State B’s input to |+⟩.\n'
    + '- (b) Move the p slider from 0 to 1 and watch the Bloch-ball point in the Numbers Editor (it shows My mix).\n'
    + '- (c) Switch the sum to **Superpose** (or press Compare), and answer the questions below.',
  done: 'State B is |+⟩, and the questions are answered.',
  features: ['mix-editor', 'mix-mode-mix', 'mix-mode-superpose', 'mix-compare', 'mix-param-sliders', 'mix-live-terms', 'circuit-inputs',
    'numbers-bloch', 'numbers-purity', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'State B', equals: '|+\\rangle', label: '(a) State B is |+⟩' },
    { kind: 'choice', id: 'half', label: '(b) The mix at p = ½',
      question: 'At p = ½, where is the mix of |0⟩ and |+⟩ in the Bloch ball?',
      options: [
        'On the surface, halfway along the arc from |0⟩ to |+⟩',
        'At the centre',
        'At the midpoint of the straight line from |0⟩ to |+⟩, inside the ball: its Bloch vector has length about 0.71',
        'At |+⟩',
      ],
      answer: 2,
      explain: 'Mixing adds the Bloch vectors with the weights: ½(0, 0, 1) + ½(1, 0, 0) = (½, 0, ½), of length 1/√2 ≈ 0.71 (PQP p. 333).',
      why: ['A point on the surface is pure; a mixture of two different pure states is not.', 'The centre needs opposite states, such as |0⟩ and |1⟩, mixed half and half.', null, 'That is p = 0.'] },
    { kind: 'choice', id: 'superpose', label: '(c) Superposing instead',
      question: 'Superposing the same two states, ½|0⟩ + ½|+⟩ (normalised), instead of mixing them: what do you get?',
      options: [
        'The same point: the weights are the same',
        'A pure state, on the surface of the ball',
        'The centre of the ball',
        'Nothing: |0⟩ and |+⟩ cannot be superposed',
      ],
      answer: 1,
      explain: 'A superposition is a sum before doubling (PQP §6.1.5.2): it is still one vector, so once normalised it is a pure state on the surface. The mix is the sum after doubling, and drops the cross terms.',
      why: ['Superposing keeps the cross terms that mixing drops: compare the two density matrices.', null, 'The centre is maximally mixed; a single vector is pure.', 'Any two states of one qubit can be added.'] },
  ],
  ungraded: [],
  build() {
    const a = circuit('State A', 1, [], ['0']);
    const b = circuit('State B', 1, [], ['0']);
    const s = DocumentStore.add(new SumDocument('My mix'));
    s.mode = 'mix'; s.addTerm(a.id, 'p'); s.addTerm(b.id, '1-p'); s.setParam('p', 1); s._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.55, leaf('Mix & Superpose Editor', { docId: s.id }), leaf('Circuit Editor', { docId: b.id })),
      leaf('Numbers Editor', { docId: s.id, stateView: 'density' })));
  },
});

exercises.push({
  title: 'Causality makes unitaries',
  level: 2,
  summary: 'Prove a doubled isometry is causal by unfolding ⏚ into a cap (Thm 6.56); see a non-isometry fail.',
  statement: 'PQP Theorem 6.56: a pure quantum map Û is **causal** — ⏚ ∘ Û = ⏚ — exactly when U is an isometry; for a map '
    + 'from a system to itself, exactly when it is unitary (Cor. 6.57).\n\n'
    + '- (a) Prove one direction in the proof **Û is causal**, which assumes U is an isometry: follow PQP’s proof (6.33) '
    + 'backwards. Unfold: ⏚ is a cap on the pair (Def. 6.29) and Û is Ū beside U (6.6). Then slide Ū round the cap '
    + '(its transpose is U†), remove U† ∘ U, and fold back up. One of your steps must show the cap.\n'
    + '- (b) The diagram **M̂** is a doubled box whose matrix is not an isometry. Look at its causality badge in the Numbers Editor, and answer the questions below.',
  done: 'The proof is solved through the unfolded picture, and both questions are answered.',
  features: ['diagram-thick', 'node-discard', 'node-cap', 'node-box', 'diagram-conjugate', 'diagram-slide', 'rewrite-identity-region',
    'proof-goal', 'proof-assumptions', 'proof-add-step', 'proof-rule-note', 'rule-slide', 'rule-identity-region', 'numbers-process', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'Û is causal', stepHas: { cap: 1 }, stepHint: 'Solved, but not through the unfolded picture: one of your steps should show ⏚ as a cap on Ū and U', label: '(a) For U an isometry, ⏚ ∘ Û = ⏚: the proof is solved, through the unfolded picture' },
    { kind: 'choice', id: 'M', label: '(b) Why M̂ is not causal',
      question: 'Why is M̂ not causal?',
      options: [
        'Because M is drawn thick.',
        'Because M† ∘ M is not the identity: M is not an isometry, so ⏚ ∘ M̂ = tr(M ρ M†) differs from tr ρ for some ρ.',
        'Because M has a negative entry.',
        'It is causal: every doubled map is.',
      ],
      answer: 1,
      explain: 'Thm 6.56: for a pure map, causal is the same as isometry. Unfolded, ⏚ ∘ M̂ is the cap on M̄ and M, which bends into M† ∘ M.',
      why: ['Û in (a) is thick too, and it is causal.', null, 'Unitaries can have negative entries (Z does).', 'Look at the badge: Thm 6.56 says which doubled maps are causal.'] },
    { kind: 'choice', id: 'effects', label: '(b) No pure causal effects',
      question: 'PQP Theorem 6.54: the only causal effect is ⏚. Why is no doubled effect φ̂ causal?',
      options: [
        'An effect has no output, so it would have to be an isometry from a wire to no wire: impossible when the wire has dimension 2 or more.',
        'Effects are never normalised.',
        'Because ⏚ is not pure.',
        'Some are: the effect 0 doubled is causal.',
      ],
      answer: 0,
      explain: 'Thm 6.56 with Prop. 5.81: there is no isometry from a larger space to a smaller one, and a pure effect is a map to the trivial system.',
      why: [null, 'They can be: ⟨0| is.', 'True, but that is the conclusion, not the reason.', 'Doubled ⟨0| after the doubled |1⟩ is 0, not 1, so it is not causal.'] },
  ],
  ungraded: [],
  build() {
    const p = richProof('Û is causal', { assumptions: { U: 'isometry' }, minSteps: 2, given: discardedBox('U'), goal: discardOnWire });
    const m = diagram('M̂', d => { const i = thickWire(d, 200, 320), b = T(d, NT.MORPHISM, 200, 220, { label: 'M', tensor: mat([[1, 1], [0, 1]]) }); wire(d, i, 0, b, 0); });
    return withExercise(split('vertical', 0.55,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }), leaf('Numbers Editor', { docId: m.id }))));
  },
});

exercises.push({
  title: 'A bit-flip channel',
  level: 2,
  summary: 'Build ρ ↦ ¾ρ + ¼XρX from an environment qubit; read its Kraus form and its doubled form (Thm 6.66).',
  statement: 'PQP Theorem 6.66: every quantum map is a sum of doubled pure maps, $\\sum_i \\hat f_i$, a **Kraus '
    + 'decomposition**; in the familiar notation $\\rho \\mapsto \\sum_i f_i \\rho f_i^\\dagger$ (Remark 6.67). By (6.38) such a '
    + 'sum is one pure map f with an extra output that is discarded: $f = \\sum_i |i\\rangle \\otimes f_i$.\n\n'
    + 'The **bit-flip channel** with probability ¼ leaves the qubit alone with probability ¾ and applies X with probability ¼.\n\n'
    + '- (a) In the circuit **Bit flip**, q0 is the qubit and q1 an environment that starts in |0⟩ and is discarded. Add gates so that '
    + 'the whole circuit is the bit-flip channel. (Make q1 hold amplitudes whose squares are ¾ and ¼, then let it control an X on q0.)\n'
    + '- (b) In the Dirac Formula Editor, write the channel yourself, in the Familiar form $\\rho \\mapsto \\dots$ or the doubled '
    + 'PQP form with `\\widehat{X}`, and Verify it. Write fractions as `\\frac{3}{4}`.\n'
    + '- (c) Answer the question below. Going further: build the same channel in the Mix & Superpose Editor as a mix of two circuits, and compare.',
  done: 'The circuit is the bit-flip channel, your formula verifies, and the question is answered.',
  features: ['circuit-place-gates', 'circuit-control', 'circuit-outputs', 'circuit-inputs', 'gate-x', 'gate-x-phase', 'dirac-input', 'dirac-verify',
    'dirac-familiar-pqp', 'numbers-process', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Bit flip', equals: '\\rho \\mapsto \\frac{3}{4}\\rho + \\frac{1}{4} X \\rho X', label: '(a) “Bit flip” is the channel ρ ↦ ¾ρ + ¼XρX' },
    { kind: 'formula', doc: 'Bit flip', label: '(b) A formula of yours for “Bit flip” verifies' },
    { kind: 'choice', id: 'kraus', label: '(c) Its Kraus operators',
      question: 'Which pair of operators is a Kraus decomposition of this channel?',
      options: ['¾·I and ¼·X', '√¾·I and √¼·X', 'I and X', '½(I + X) and ½(I − X)'],
      answer: 1,
      explain: 'Each Kraus operator appears twice in fᵢ ρ fᵢ† (once doubled, in PQP’s picture), so the probabilities are the squares: (√¾)² = ¾ and (√¼)² = ¼.',
      why: ['fᵢ ρ fᵢ† squares the number: that gives 9/16 and 1/16.', null, 'That gives ρ + XρX, which is not causal: its trace is 2 tr ρ.', 'That gives ½ρ + ½XρX: the right shape, the wrong probability.'] },
  ],
  ungraded: ['(c) the same channel as a mix'],
  build() {
    const c = circuit('Bit flip', 2, [], ['open', '0']);
    c.setOutput(1, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.45,
      leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false }), leaf('Numbers Editor', { docId: c.id }))));
  },
});

exercises.push({
  title: 'Purifying a mixed state',
  level: 2,
  summary: 'Find a pure two-qubit state whose half is ρ = ¾|0⟩⟨0| + ¼|1⟩⟨1| (Def. 6.47); it must be entangled.',
  statement: 'PQP Proposition 6.46 and Definition 6.47: every quantum state is a pure state with part of it discarded; that pure '
    + 'state is a **purification**. The Mix & Superpose Editor shows **ρ**, the mix ¾ |0⟩ + ¼ |1⟩, and its Bloch point.\n\n'
    + '- (a) In the circuit **Purification**, both qubits start in |0⟩ and q1 is discarded. Add gates (no measurements) so that '
    + 'what is left on q0 is ρ.\n'
    + '- (b) Open q1’s output for a moment and look at the two-qubit state in the Numbers Editor: is it a product, or entangled? Then discard q1 again.\n'
    + '- (c) Answer the questions below.',
  done: 'With q1 discarded, the circuit is ρ on a quantum wire, and both questions are answered.',
  features: ['circuit-place-gates', 'circuit-control', 'circuit-outputs', 'gate-x-phase', 'gate-x', 'mix-editor', 'mix-mode-mix',
    'numbers-state-vector-density', 'numbers-schmidt', 'numbers-bloch', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Purification', equals: '\\frac{3}{4}\\widehat{|0\\rangle} + \\frac{1}{4}\\widehat{|1\\rangle}', label: '(a) “Purification”, with q1 discarded, leaves the quantum state ρ on q0' },
    { kind: 'choice', id: 'entangled', label: '(c) Why it must be entangled',
      question: 'Why can no product state |a⟩ ⊗ |b⟩ purify ρ?',
      options: [
        'Because ρ has a ¼ in it.',
        'Discarding half of a product state leaves the pure state |a⟩⟨a|, and ρ is not pure (PQP Prop. 6.33).',
        'Because circuits cannot make product states.',
        'It can: |0⟩ ⊗ |0⟩ does.',
      ],
      answer: 1,
      explain: 'Prop. 6.33: the reduced state of a pure state is pure exactly when the state is ⊗-separable. ρ has rank 2, so its purification is entangled.',
      why: ['The numbers do not matter: any mixed ρ needs an entangled purification.', null, 'They can: |0⟩ ⊗ |0⟩ is one.', 'Discarding q1 of |00⟩ leaves |0⟩⟨0|, not ρ.'] },
    { kind: 'choice', id: 'unique', label: '(c) Is it unique?',
      question: 'Is your purification the only one?',
      options: [
        'Yes: a mixed state has exactly one purification',
        'No: any unitary on q1 after your gates gives another, since q1 is discarded and the doubled unitary is causal',
        'No, but only a global phase can change',
        'Yes, up to swapping the two qubits',
      ],
      answer: 1,
      explain: 'Discarding absorbs any causal map on the discarded wire: ⏚ ∘ Û = ⏚ (Thm 6.56). So (1 ⊗ U)ψ purifies ρ as well, for every unitary U.',
      why: ['Try it: add an H on q1 after your gates; the check still passes.', null, 'A unitary on q1 can change the two-qubit state by far more than a phase.', 'Swapping the qubits changes which one is discarded: that is not a purification of q0 any more.'] },
  ],
  ungraded: ['(b) product or entangled'],
  build() {
    const z0 = circuit('|0⟩', 1, [], ['0']), z1 = circuit('|1⟩', 1, [], ['1']);
    const r = DocumentStore.add(new SumDocument('ρ'));
    r.mode = 'mix'; r.addTerm(z0.id, '3/4'); r.addTerm(z1.id, '1/4'); r._undoStack = [];
    const c = circuit('Purification', 2, [], ['0', '0']);
    c.setOutput(1, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Mix & Superpose Editor', { docId: r.id }), leaf('Numbers Editor', { docId: r.id, stateView: 'density' })),
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id }))));
  },
});

exercises.push({
  title: 'No signalling',
  level: 2,
  summary: 'From causality alone, Bob’s outputs do not depend on Aleks’ input, and the other way round (Thm 6.84).',
  statement: 'PQP §6.3.2: Dave gives Aleks and Bob the two halves of a state ρ; Aleks applies Φ, fed by his own input, and Bob Ψ, '
    + 'fed by his. Bob cannot see Aleks’ output, so for Bob it is discarded (6.61). Theorem 6.84: causality alone makes the theory **non-signalling**.\n\n'
    + '- (a) In the proof **Bob cannot learn Aleks’ input**, which assumes Φ causal, show that Bob’s view equals a picture in which '
    + 'Aleks’ input wire is simply discarded. Add a step that uses causality of Φ, and name its rule.\n'
    + '- (b) Do the same for **Aleks cannot learn Bob’s input**, which assumes Ψ causal.\n'
    + '- (c) Answer the question below. *Adapted from PQP §6.3.2; PQP Exercise 6.85 extends it to any causal structure.*',
  done: 'Both proofs are solved and the question is answered.',
  features: ['diagram-thick', 'diagram-process-kind', 'node-discard', 'diagram-copy-paste', 'diagram-delete', 'proof-goal', 'proof-assumptions',
    'proof-add-step', 'proof-edit-step', 'proof-rule-note', 'proof-check', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'Bob cannot learn Aleks’ input', label: '(a) Bob’s view does not involve Aleks’ input: the proof is solved' },
    { kind: 'goal', proof: 'Aleks cannot learn Bob’s input', label: '(b) Aleks’ view does not involve Bob’s input: the proof is solved' },
    { kind: 'choice', id: 'which', label: '(c) What the proof used',
      question: 'For (a), which assumptions did the proof need?',
      options: ['That Φ, Ψ and ρ are all causal', 'Only that Ψ is causal', 'Only that Φ is causal', 'That Φ is unitary'],
      answer: 2,
      explain: 'Only the discarded process needs to be causal: ⏚ ∘ Φ = ⏚ ⊗ ⏚ removes Aleks’ input from Bob’s view. Nothing about quantum theory beyond causality is used (Thm 6.84).',
      why: ['The proof’s assumption bar lists only one; PQP assumes all three, but one is enough here.', 'Ψ is still there at the end: nothing was assumed about it.', null, 'Φ is a general quantum map, and causal is weaker than unitary.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('Bob cannot learn Aleks’ input', { assumptions: { 'Φ': 'causal' }, given: bobsView, goal: bobsViewAfter });
    richProof('Aleks cannot learn Bob’s input', { assumptions: { 'Ψ': 'causal' }, given: aleksView, goal: aleksViewAfter });
    return withExercise(leaf('Proof Editor', { proofId: a.id, selected: 0 }));
  },
});

exercises.push({
  title: 'No broadcasting',
  level: 3,
  summary: 'Follow PQP’s no-broadcasting proof as a strict contradiction; a classical copier broadcasts basis states.',
  statement: 'PQP §6.2.8: a **broadcasting** map Δ gives back the input whichever of its two outputs is discarded, (6.49), '
    + 'equivalently (6.53). Theorem 6.81: no quantum map broadcasts.\n\n'
    + '- (a) The proof **No broadcasting** is a strict proof by contradiction, following PQP’s proof of Theorem 6.81. It '
    + 'supposes H₁ and H₂, the two halves of (6.53). As in PQP, Proposition 6.80 (already proved) applied to H₁ gives '
    + 'H₃: Δ = ρ ⊗ 1 (6.54); the proof lists H₃ under **So:**, citing where it comes from. Starting from a plain thick '
    + 'wire, reach the premise P₁ (the wire is a discard followed by a state), using H₂ and H₃ one at a time (select the '
    + 'pieces, then the equation, in either direction).\n'
    + '- (b) Classical data can be broadcast. Prove **Copying basis states broadcasts them**: PQP’s map Δ̃ (6.47), with its left '
    + 'output discarded, is $\\sum_i \\hat\\imath\\,\\hat\\imath^\\dagger$, “measure and prepare again”. *Adapted from PQP Exercise 6.78.*\n'
    + '- (c) Answer the question below.',
  done: 'Both proofs are solved and the question is answered.',
  features: ['proof-form-contradiction', 'proof-strict', 'proof-hypotheses', 'proof-premises', 'rule-hyp', 'rule-deform', 'proof-goal',
    'diagram-thick', 'diagram-process-kind', 'diagram-sum-over', 'node-discard', 'node-state', 'node-effect', 'proof-add-step', 'proof-rule-note', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'No broadcasting', label: '(a) The supposition leads to P₁: the proof by contradiction is solved' },
    { kind: 'goal', proof: 'Copying basis states broadcasts them', label: '(b) Δ̃ with one output discarded is Σᵢ î î†: the proof is solved' },
    { kind: 'choice', id: 'classical', label: '(c) Why the argument does not stop Δ̃',
      question: 'Δ̃ broadcasts probability distributions, so why does the proof of (a) not rule it out?',
      options: [
        'Because Δ̃ is not a quantum map.',
        'With one output discarded, Δ̃ is Σᵢ î î†, not the plain wire, so H₁ fails for it: it gives back only the states that are mixtures of basis states, not |+⟩.',
        'Because (a) is strict and (b) is not.',
        'It does rule it out: Exercise 6.78 is wrong.',
      ],
      answer: 1,
      explain: 'Δ̃ broadcasts the states Σ pᵢ î (Prop. 6.75), for which Σᵢ î î† acts as the identity. For all quantum states H₁ would need the identity itself, and then Prop. 6.80 applies.',
      why: ['It is one: a sum of doubled pure maps (Thm 6.66).', null, 'Strictness is about how the steps are checked, not about what holds.', 'Both are right: they are about different sets of states.'] },
  ],
  ungraded: [],
  build() {
    const nb = richProof('No broadcasting', {
      form: 'contradiction', strict: true,
      hypotheses: [
        [delta('l'), d => thickWire(d)],
        [delta('r'), d => thickWire(d)],
        [delta(null), d => { procState(d, 160, 220, 'ρ'); const i = thickWire(d, 240, 280), o = thickWire(d, 240, 160); wire(d, i, 0, o, 0); },
          'from H1, by PQP Prop. 6.80'],
      ],
      premises: [{ name: 'The wire is not separable', text: 'the plain wire of a non-trivial system is not a discard followed by a state (it would make every process separable)',
        lhs: d => thickWire(d), rhs: d => { disc(d, 170, 280); procState(d, 230, 160, 'ρ'); } }],
    });
    richProof('Copying basis states broadcasts them', {
      given: d => { d.sumIndices = ['i']; const e = T(d, NT.EFFECT, 200, 330, { label: 'i' }); const a = T(d, NT.STATE, 170, 210, { label: 'i' }); T(d, NT.STATE, 230, 210, { label: 'i' }); wire(d, a, 0, disc(d, 170, 120), 0); thickWire(d, 200, 400); wire(d, [...d.nodes.values()].find(n => n.type === NT.IDENTITY), 0, e, 0); },
      goal: d => { d.sumIndices = ['i']; const i = thickWire(d, 200, 360), e = T(d, NT.EFFECT, 200, 290, { label: 'i' }); T(d, NT.STATE, 200, 160, { label: 'i' }); wire(d, i, 0, e, 0); },
    });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: nb.id, selected: 0 }), leaf('Rule Reference', {})));
  },
});

exercises.push({
  title: 'Teleportation in detail',
  level: 3,
  summary: 'Add Bob’s corrections so teleportation is a wire (§6.4.6); without them Bob gets noise (§6.4.4).',
  statement: 'PQP §6.4.6: Aleks measures his qubit and his half of a Bell pair in the Bell basis; two classical bits go to '
    + 'Bob, who applies a correction controlled by them. Then the whole process is the identity channel. §6.4.4: without '
    + 'the bits, Bob gets the maximally mixed state. The three circuits below stop after Aleks’ measurement, and his two bits are discarded at the end.\n\n'
    + '- (a) In **Teleportation**, add Bob’s corrections on q2, each controlled by one of the measured wires (a measured wire can be a control), '
    + 'so that the circuit is $\\rho \\mapsto \\rho$.\n'
    + '- (b) Leave **No correction** as it is. Write in the Dirac Formula Editor what it does to ρ, and Verify it.\n'
    + '- (c) In **One correction**, add only the correction controlled by q1. Answer the questions below. *Adapted from PQP §6.4.4–6.4.6.*',
  done: 'Teleportation is the identity channel, your formula for No correction verifies, One correction is the channel asked about, and the questions are answered.',
  features: ['circuit-measure', 'circuit-classical-control', 'circuit-control', 'circuit-place-gates', 'circuit-outputs', 'circuit-doc-select', 'gate-x', 'gate-z',
    'circuit-show-diagram', 'dirac-input', 'dirac-verify', 'dirac-familiar-pqp', 'numbers-process', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Teleportation', equals: '\\rho \\mapsto \\rho', label: '(a) “Teleportation” is the identity channel ρ ↦ ρ' },
    { kind: 'formula', doc: 'No correction', label: '(b) A formula of yours for “No correction” verifies' },
    { kind: 'diagram', doc: 'One correction', equals: '\\rho \\mapsto \\frac{1}{2}\\rho + \\frac{1}{2} Z \\rho Z', label: '(c) “One correction” has the correction controlled by q1 only' },
    { kind: 'choice', id: 'noise', label: '(b) What Bob gets without the bits',
      question: 'Without the corrections, what does Bob’s qubit hold, whatever ρ was?',
      options: ['ρ itself', 'The maximally mixed state ½·1', '|0⟩⟨0|', 'ρ with its phase flipped'],
      answer: 1,
      explain: 'PQP §6.4.4: averaged over Aleks’ four outcomes, Bob’s state is ½·1 for every ρ. So Aleks cannot signal to Bob without sending the bits (Thm 6.84).',
      why: ['Then Aleks could signal to Bob faster than light.', null, 'Look at the Numbers Editor: it is the same for every input.', 'That is what one correction does in (c), not none.'] },
    { kind: 'choice', id: 'one', label: '(c) What one correction does',
      question: 'With only the correction controlled by q1, what does the channel keep of ρ?',
      options: [
        'Everything: one correction is enough',
        'Nothing: Bob still gets ½·1',
        'Its probabilities in the basis |0⟩, |1⟩, but not the phase between them: it is the phase-flip channel ρ ↦ ½ρ + ½ZρZ',
        'Its phase, but not its probabilities',
      ],
      answer: 2,
      explain: 'The missing Z correction is applied or not with probability ½ each, so Bob gets ½ρ + ½ZρZ: the diagonal of ρ survives, the off-diagonal is lost.',
      why: ['Then the check of (a) would pass with one correction: try it.', 'The X correction already fixes the basis values: compare with No correction.', null, 'It is the other way round: Z keeps |0⟩ and |1⟩ and flips the phase.'] },
  ],
  ungraded: [],
  build() {
    const t = teleportStart('Teleportation');
    teleportStart('No correction'); teleportStart('One correction');
    return withExercise(split('vertical', 0.5,
      leaf('Circuit Editor', { docId: t.id }),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: t.id, autoGenerate: false }), leaf('Numbers Editor', { docId: t.id }))));
  },
});

exercises.push({
  title: 'Amplitude damping',
  level: 3,
  summary: 'Build the amplitude-damping channel with γ = ¼ from an environment qubit and a controlled R_y(θ); find θ and its Kraus operators.',
  statement: 'An excited atom (|1⟩) can drop to its ground state (|0⟩) by giving its energy to the environment. With probability γ '
    + 'it decays, and |0⟩ stays |0⟩. This is the **amplitude-damping channel**, a standard example in the familiar notation '
    + '(Nielsen and Chuang §8.3.5). Its Stinespring dilation (PQP Cor. 6.63) starts the environment in |0⟩: if the qubit is |1⟩, '
    + 'the environment is rotated so that it holds the excitation with probability γ, and then it hands it back.\n\n'
    + '- (a) In the circuit **Amplitude damping**, q0 is the atom and q1 the environment, which starts in |0⟩ and is discarded. '
    + 'Add a controlled **Ry(θ)** (q0 controls, q1 is the target) and choose θ so that γ = ¼. Then add a CNOT from q1 to q0: '
    + 'when the environment took the excitation, the atom gives it up. Set the angle in the inspector.\n'
    + '- (b) In the Dirac Formula Editor, write the channel in the Familiar form $\\rho \\mapsto K_0 \\rho K_0^\\dagger + K_1 \\rho K_1^\\dagger$ '
    + 'with the two Kraus operators written out, and Verify it.\n'
    + '- (c) Answer the questions below.',
  done: 'The circuit is amplitude damping with γ = ¼, your formula verifies, and the questions are answered.',
  features: ['circuit-place-gates', 'circuit-control', 'circuit-outputs', 'circuit-inputs', 'gate-ry', 'gate-x', 'dirac-input', 'dirac-verify',
    'dirac-familiar-pqp', 'numbers-process', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Amplitude damping', equals: AD_FORMULA, label: '(a) “Amplitude damping” is the channel with γ = ¼' },
    { kind: 'formula', doc: 'Amplitude damping', label: '(b) A formula of yours for “Amplitude damping” verifies' },
    { kind: 'choice', id: 'theta', label: '(c) The angle',
      question: 'Which θ gives γ = ¼?',
      options: ['θ = π/4', 'θ = π/3', 'θ = π/6', 'θ = π/2'],
      answer: 1,
      explain: 'R_y(θ)|0⟩ = cos(θ/2)|0⟩ + sin(θ/2)|1⟩, so the excitation moves with probability γ = sin²(θ/2); sin²(π/6) = ¼.',
      why: ['sin²(π/8) ≈ 0.15, not ¼.', null, 'sin²(π/12) ≈ 0.07: the angle in R_y(θ) is halved.', 'sin²(π/4) = ½: that is γ = ½.'] },
    { kind: 'choice', id: 'why-ry', label: '(c) Why R_y and not X(θ)',
      question: 'Why does the dilation use a controlled R_y(θ) rather than a controlled X(θ)?',
      options: [
        'X(θ) cannot be controlled',
        'X(θ) = e^{iθ/2}R_x(θ): controlled, the phase e^{iθ/2} lands on the atom’s |1⟩, so the channel would also turn its phase',
        'They give the same channel',
        'R_y(θ) is unitary and X(θ) is not',
      ],
      answer: 1,
      explain: 'An uncontrolled X(θ) on the environment only changes a phase that is discarded with it. Controlled, that phase becomes a relative phase between the atom’s |0⟩ and |1⟩: the channel would be amplitude damping followed by a Z rotation. R_y(θ) is real, so it brings no phase.',
      why: ['Any gate can be controlled in the Circuit Editor: try it.', null, 'Try it: the Numbers Editor shows complex entries off the diagonal.', 'Both are unitary.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Amplitude damping', 2, [], ['open', '0']);
    c.setOutput(1, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.45,
      leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false }), leaf('Numbers Editor', { docId: c.id }))));
  },
});

export default {
  number: 6,
  title: 'Quantum processes',
  page: 'ch06.html',
  demos,
  exercises,
};

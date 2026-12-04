/**
 * Chapter 9 — Picturing phases and complementarity (PQP ch. 9): its demos and exercise starters.
 *
 * Text: textbook/ch09.html. PQP numbers are checked against the authors' PDF
 * (printed pages 560–682). PQP draws the Z basis as white dots and the X basis
 * as grey ones; the Playground keeps its own colours, a green Z spider and a
 * red X spider. PQP's §9.1–9.3 mostly use doubled (thick) spiders; §9.4 and
 * the Playground's spider rewrites work on single (thin) wires (PQP Remark 9.97).
 *
 * The Playground's spiders are unnormalised, as in PQP (9.100)–(9.101): a Z
 * spider is |0…0⟩⟨0…0| + e^{iα}|1…1⟩⟨1…1|, and an X spider is the same in the
 * X basis, so the CNOT is a Z and an X spider times √2 (PQP Exercise 9.49).
 *
 * There is no bialgebra (strong complementarity) rewrite and no named rule
 * for it: the proofs that need it here are non-strict, and that step is
 * checked with numbers.
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, NT,
  DocumentStore, DiagramDocument, derivedDiagram,
} from '../demo-kit.mjs';
import ProofDocument from '../../js/editors/EquationEditor/ProofDocument.js';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';
import { rulesFor, applyRewrite, setProofLookup } from '../../js/editors/DiagramEditor/Rewrites.js';

/* ---------------- Little diagrams ---------------- */

const sp = (d, type, x, y, label = '', i = 1, o = 1) => add(d, type, x, y, { label, i, o });
const Z = (d, x, y, label, i, o) => sp(d, NT.Z_SPIDER, x, y, label, i, o);
const X = (d, x, y, label, i, o) => sp(d, NT.X_SPIDER, x, y, label, i, o);
const H = (d, x, y) => add(d, NT.HADAMARD, x, y);
const inWire = (d, x, y) => add(d, NT.IDENTITY, x, y);
const num = (d, label, x = 340, y = 230) => add(d, NT.SCALAR, x, y, { label });
const thick = n => { n.thick = true; return n; };
/** A white dot (classical spider) with thick (quantum) or thin (classical) legs: 'q' / 'c'. */
const dot = (d, x, y, ins, outs) => {
  const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** A column of one-in one-out pieces on one wire, from the bottom; makers are (d, x, y) => node. */
const column = (makers, x = 200, y0 = 360, dy = 80) => d => {
  let prev = inWire(d, x, y0);
  makers.forEach((mk, k) => { const n = mk(d, x, y0 - dy * (k + 1)); wire(d, prev, 0, n, 0); prev = n; });
};
const zg = l => (d, x, y) => Z(d, x, y, l);
const xg = l => (d, x, y) => X(d, x, y, l);
const hg = () => (d, x, y) => H(d, x, y);
const plainWire = d => inWire(d, 200, 220);
const twoWires = d => { inWire(d, 150, 240); inWire(d, 250, 240); };

/**
 * A CNOT as PQP draws it (Exercise 9.49): a Z spider (copy) on the control
 * wire, an X spider (XOR) on the target wire, joined by a horizontal wire.
 * from: [[node, port] | null, [node, port] | null] — what feeds the control and the target.
 */
function cnot(d, y, [c, t] = [null, null], xl = 150, xr = 250) {
  const z = Z(d, xl, y, '', 1, 2), x = X(d, xr, y, '', 2, 1);
  wire(d, z, 1, x, 0);
  if (c) wire(d, c[0], c[1], z, 0);
  if (t) wire(d, t[0], t[1], x, 1);
  return [z, x];
}
/** The CNOT with its control on the right wire (an X spider on the left). */
function cnotUp(d, y, [l, r] = [null, null], xl = 150, xr = 250) {
  const x = X(d, xl, y, '', 2, 1), z = Z(d, xr, y, '', 1, 2);
  wire(d, z, 1, x, 1);
  if (l) wire(d, l[0], l[1], x, 0);
  if (r) wire(d, r[0], r[1], z, 0);
  return [x, z];
}
/** Two plain wires in, then a CNOT (control on the left), times √2. */
const oneCnot = d => { const a = inWire(d, 150, 320), b = inWire(d, 250, 320); cnot(d, 220, [[a, 0], [b, 0]]); num(d, '√2'); };
const twoCnots = d => {
  const a = inWire(d, 150, 360), b = inWire(d, 250, 360);
  const [z, x] = cnot(d, 280, [[a, 0], [b, 0]]); cnot(d, 160, [[z, 0], [x, 0]]);
  num(d, '√2', 340, 300); num(d, '√2', 340, 170);
};
const threeCnots = d => {
  const a = inWire(d, 150, 420), b = inWire(d, 250, 420);
  const [z1, x1] = cnot(d, 340, [[a, 0], [b, 0]]);
  const [x2, z2] = cnotUp(d, 240, [[z1, 0], [x1, 0]]);
  cnot(d, 140, [[x2, 0], [z2, 0]]);
  num(d, '2√2', 350, 240);
};
const swapNode = d => { const a = inWire(d, 150, 320), b = inWire(d, 250, 320), s = add(d, NT.SWAP, 200, 220); wire(d, a, 0, s, 0); wire(d, b, 0, s, 1); };

/* ---------------- Proofs built the way the Proof Editor builds them ---------------- */

setProofLookup(id => DocumentStore.get(id));
const pos = (d, n) => [...d.nodes.keys()].indexOf(n.id);
const all = (d, pred) => [...d.nodes.values()].filter(pred);
const ofType = t => n => n.type.key === t;
const labelled = (t, l) => n => n.type.key === t && n.label === l;
/** A proof whose steps are made one at a time: rewrite(pick, ruleId), or by(build, note) for a step drawn by hand. */
function stepProof(name, first, steps, assumptions = {}) {
  const p = DocumentStore.add(new ProofDocument(name));
  p.assumptions = { ...assumptions };
  const d0 = new DiagramDocument('part'); first(d0); p.insertDiagram(d0);
  for (const s of steps) {
    const i = p.steps.length - 1;
    if (s.rule) {
      p.duplicateStep(i);
      const d = p.steps[i + 1].diagram, sel = s.pick(d);
      const rule = rulesFor(d, sel.map(n => n.id)).find(r => r.id === s.rule);
      if (!rule) throw new Error(`${name}: no rule ${s.rule} at step ${i + 2}`);
      const at = sel.map(n => pos(d, n));
      const res = applyRewrite(d, rule);
      if (!res.ok) throw new Error(`${name}: ${res.why}`);
      p.setOps(i + 1, [{ op: 'rewrite', rule: s.rule, sel: at }]); p.setRelation(i + 1, res.relation); p.setNote(i + 1, s.note || rule.name);
    } else {
      const d = new DiagramDocument('part'); s.build(d); p.insertDiagram(d);
      p.setRelation(i + 1, s.relation || '='); p.setNote(i + 1, s.note || '');
    }
  }
  for (const st of p.steps) st.source = null;
  p._undoStack = [];
  const r = p.checkAll();
  if (r.status !== 'ok') throw new Error(`Demo proof "${name}" does not check at step ${r.firstBad}: ${r.results[r.firstBad].hint}`);
  return p;
}
const rw = (rule, pick, note) => ({ rule, pick, note });
const by = (build, note, relation = '=') => ({ build, note, relation });

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp09-tour',
  anchor: 'playground',
  name: '9.0 Phases and two colours',
  description: 'The workbook for Chapter 9’s walkthrough: Z (green) and X (red) spiders with phases, symbolic or '
    + 'numbers; phase fusion as a one-click rewrite (PQP Thm 9.15); and a circuit of phase gates, S, T and Z(θ), '
    + 'beside the ZX diagram it generates (PQP Def. 9.22).',
  features: ['node-z-spider', 'node-x-spider', 'diagram-label', 'diagram-legs', 'diagram-rewrite-buttons', 'rewrite-fuse',
    'rule-fuse', 'proof-check', 'gate-s', 'gate-t', 'gate-z-phase', 'circuit-show-diagram', 'link-circuit-diagram',
    'numbers-linked', 'numbers-matrix'],
  build() {
    const sp1 = diagram('Two phase spiders', d => {
      const a = inWire(d, 200, 340), z = Z(d, 200, 260, 'α', 1, 2), x = X(d, 260, 160, 'β', 1, 1);
      wire(d, a, 0, z, 0); wire(d, z, 1, x, 0);
    });
    const fu = stepProof('Phase spiders fuse (9.19)', d => {
      const a = inWire(d, 200, 340), z = Z(d, 200, 260, 'α', 1, 2), y = Z(d, 250, 160, 'β', 1, 1);
      wire(d, a, 0, z, 0); wire(d, z, 1, y, 0);
    }, [rw('fuse', d => all(d, ofType('z-spider')), 'Fuse spiders: the phases add (PQP Thm 9.15)')]);
    const c = circuit('S, T and Z(θ)', 1, [[0, 0, 'S'], [1, 0, 'T'], [2, 0, 'P', 'θ']], []);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: sp1.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Proof Editor', { proofId: fu.id, selected: 1 })),
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(c).id, orientation: 'pqp', view: { fitted: true } })));
  },
});

demos.push({
  id: 'pqp09-phases',
  anchor: 'sec-9-1',
  name: '9.1 Phase spiders and phase gates',
  description: 'PQP §9.1: connected phase spiders fuse into one with the sum of the phases (Cor. 9.16); phases on the legs of a GHZ state '
    + 'only matter through their sum (Example 9.26); and measuring a leg of a phase state wipes out its phase '
    + '(Thm 9.11, in the doubled picture).',
  features: ['node-z-spider', 'diagram-label', 'rewrite-fuse', 'rule-fuse',
    'proof-check', 'node-white-dot', 'diagram-thick', 'diagram-leg-thin-thick', 'proof-rule-note', 'dirac-linked', 'dirac-generate'],
  build() {
    const three = stepProof('Three spiders, one phase (9.20)', column([zg('α'), zg('β'), zg('γ')]), [
      rw('fuse', d => all(d, n => n.label === 'α' || n.label === 'β')),
      rw('fuse', d => all(d, ofType('z-spider'))),
    ]);
    stepProof('GHZ phases add up (Example 9.26)', d => {
      const g = Z(d, 200, 300, '', 0, 3);
      [['α', 130], ['β', 200], ['γ', 270]].forEach(([l, x], k) => { const p = Z(d, x, 180, l); wire(d, g, k, p, 0); });
    }, [
      rw('fuse', d => [all(d, n => n.label === '')[0], all(d, labelled('z-spider', 'α'))[0]]),
      rw('fuse', d => [all(d, labelled('z-spider', 'α'))[0], all(d, labelled('z-spider', 'β'))[0]]),
      rw('fuse', d => [all(d, labelled('z-spider', 'α+β'))[0], all(d, labelled('z-spider', 'γ'))[0]]),
    ]);
    stepProof('Measuring kills the phase (9.15)', d => {
      const s = thick(Z(d, 200, 300, 'α', 0, 1)), m = dot(d, 200, 200, ['q'], ['c']); wire(d, s, 0, m, 0);
    }, [by(d => dot(d, 200, 240, [], ['c']), 'measuring a phase spider wipes out its phase (PQP Thm 9.11) — checked with numbers')]);
    return split('horizontal', 0.6,
      leaf('Proof Editor', { proofId: three.id, selected: 2 }),
      leaf('Dirac Formula Editor', { docId: three.steps[2].diagram.id }));
  },
});

demos.push({
  id: 'pqp09-complementarity',
  anchor: 'sec-9-2',
  name: '9.2 Complementarity and the CNOT',
  description: 'PQP §9.2: a Z spider and an X spider joined by two wires come apart (complementarity, (9.30)–(9.32)); '
    + 'the CNOT is a Z spider and an X spider joined by one wire, times √2 (Exercise 9.49), and its matrix is in '
    + 'the Numbers Editor. The Y-basis state |+i⟩ is a Z phase state with phase π/2 (9.45).',
  features: ['node-z-spider', 'node-x-spider', 'node-scalar', 'rewrite-hopf', 'rule-hopf', 'proof-check', 'numbers-linked',
    'numbers-matrix', 'numbers-bloch'],
  build() {
    const cc = stepProof('Complementarity: two wires come apart (9.30)', d => {
      const a = inWire(d, 200, 340), z = Z(d, 200, 260, '', 1, 2), x = X(d, 200, 150, '', 2, 1);
      wire(d, a, 0, z, 0); wire(d, z, 0, x, 0); wire(d, z, 1, x, 1);
    }, [rw('hopf', d => [...all(d, ofType('z-spider')), ...all(d, ofType('x-spider'))])]);
    const cn = diagram('The CNOT from two spiders', oneCnot);
    diagram('|+i⟩ as a phase state', d => { Z(d, 200, 240, 'π/2', 0, 1); num(d, '1/√2', 300, 240); });
    return split('horizontal', 0.55,
      leaf('Proof Editor', { proofId: cc.id, selected: 1 }),
      split('vertical', 0.5, leaf('Diagram Editor', { docId: cn.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: cn.id })));
  },
});

demos.push({
  id: 'pqp09-protocols',
  anchor: 'sec-9-2-5',
  name: '9.3 Complementary measurements, BB84 and teleportation',
  description: 'PQP §9.2.5–9.2.7 as circuits. Encoding and measuring in the same basis passes the bit on; in '
    + 'complementary bases it gives a fair coin (9.25). A CNOT followed by an X measurement of the control and a Z '
    + 'measurement of the target is a Bell-basis measurement (9.58), (Exercise 9.59): on the Bell state B₀ it gives 00 for sure.',
  features: ['circuit-measure', 'circuit-inputs', 'circuit-control', 'gate-h', 'gate-x', 'numbers-outcomes', 'numbers-linked'],
  build() {
    const same = circuit('X-encode 1, X-measure', 1, [[0, 0, 'H'], [1, 0, 'H'], [2, 0, 'measure']], ['1']);
    circuit('X-encode 1, Z-measure', 1, [[0, 0, 'H'], [1, 0, 'measure']], ['1']);
    const bm = circuit('Bell measurement (9.58)', 2, [
      [0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'],                       // prepare the Bell state B₀
      [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'], [4, 0, 'measure'], [4, 1, 'measure'],   // CNOT, then X- and Z-measure
    ], ['0', '0']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: same.id }), leaf('Numbers Editor', { docId: same.id })),
      split('vertical', 0.5, leaf('Circuit Editor', { docId: bm.id }), leaf('Numbers Editor', { docId: bm.id })));
  },
});

demos.push({
  id: 'pqp09-strong',
  anchor: 'sec-9-3',
  name: '9.4 Strong complementarity',
  description: 'PQP §9.3: the bialgebra law (9.64) — a 4-cycle of Z and X spiders is a Z and an X spider joined '
    + 'by one wire — checked with numbers (the Playground has no rewrite for it); and the X spider with three inputs '
    + 'as a parity map (9.97): open it in the Numbers Editor.',
  features: ['node-z-spider', 'node-x-spider', 'node-scalar', 'proof-check', 'proof-rule-note', 'numbers-linked', 'numbers-matrix',
    'new:rewrite-bialgebra'],
  build() {
    const bi = proof('Strong complementarity: the bialgebra law (9.64)', [
      { build: d => {
        const a = inWire(d, 150, 360), b = inWire(d, 250, 360);
        const z1 = Z(d, 150, 280, '', 1, 2), z2 = Z(d, 250, 280, '', 1, 2), x1 = X(d, 150, 160, '', 2, 1), x2 = X(d, 250, 160, '', 2, 1);
        wire(d, a, 0, z1, 0); wire(d, b, 0, z2, 0); wire(d, z1, 0, x1, 0); wire(d, z1, 1, x2, 0); wire(d, z2, 0, x1, 1); wire(d, z2, 1, x2, 1);
      } },
      { relation: '=', note: 'strong complementarity (bialgebra, PQP (9.64)) — checked with numbers: no rewrite does it yet', build: d => {
        const a = inWire(d, 150, 360), b = inWire(d, 250, 360);
        const x = X(d, 200, 280, '', 2, 1), z = Z(d, 200, 170, '', 1, 2);
        wire(d, a, 0, x, 0); wire(d, b, 0, x, 1); wire(d, x, 0, z, 0); num(d, '1/√2', 320, 230);
      } },
    ]);
    diagram('Parity of three bits (9.97)', d => {
      const a = inWire(d, 140, 320), b = inWire(d, 200, 320), c = inWire(d, 260, 320), x = X(d, 200, 200, '', 3, 1);
      wire(d, a, 0, x, 0); wire(d, b, 0, x, 1); wire(d, c, 0, x, 2);
    });
    return split('horizontal', 0.6,
      leaf('Proof Editor', { proofId: bi.id, selected: 1 }),
      leaf('Numbers Editor', { docId: bi.steps[0].diagram.id }));
  },
});

demos.push({
  id: 'pqp09-zx',
  anchor: 'sec-9-4',
  name: '9.5 The ZX-calculus',
  description: 'PQP §9.4: colour change with H on every leg, for any phase ((9.125), (9.132)); the colour changer '
    + 'Z(π/2) X(π/2) Z(π/2) is the Hadamard up to a global phase ((9.120), p. 655); π-copy (9.119); the Euler '
    + 'decomposition of a qubit unitary (Prop. 9.99); and a graph state (Def. 9.120).',
  features: ['node-z-spider', 'node-x-spider', 'node-hadamard', 'rewrite-colour-change', 'rewrite-copy-state', 'rule-colour',
    'rule-copy', 'proof-check', 'proof-relation', 'dirac-verify', 'dirac-linked'],
  build() {
    const cc = stepProof('Colour change (9.125)', d => {
      const a = inWire(d, 200, 400), h1 = H(d, 200, 330), z = Z(d, 200, 250, 'α', 1, 2), h2 = H(d, 150, 160), h3 = H(d, 250, 160);
      wire(d, a, 0, h1, 0); wire(d, h1, 0, z, 0); wire(d, z, 0, h2, 0); wire(d, z, 1, h3, 0);
    }, [rw('colour', d => all(d, ofType('z-spider')))]);
    proof('The colour changer is H (9.120)', [
      { build: column([hg()]) },
      { relation: '≈', note: 'up to the global phase e^{iπ/4} (PQP p. 655) — checked with numbers', build: column([zg('π/2'), xg('π/2'), zg('π/2')]) },
    ]);
    stepProof('π-copy (9.119)', d => { const p = X(d, 200, 300, 'π', 0, 1), z = Z(d, 200, 200, '', 1, 2); wire(d, p, 0, z, 0); },
      [rw('copy', d => all(d, () => true), 'Copy state: X(π) is a basis state for Z, up to a number (PQP (9.119))')]);
    diagram('Euler angles (Prop. 9.99)', column([zg('α'), xg('β'), zg('γ')]));
    diagram('A graph state (Def. 9.120)', d => {
      const v = [Z(d, 130, 260, '', 0, 2), Z(d, 200, 200, '', 1, 2), Z(d, 270, 260, '', 1, 1)];
      const h1 = H(d, 165, 240), h2 = H(d, 235, 240);
      wire(d, v[0], 1, h1, 0); wire(d, h1, 0, v[1], 0); wire(d, v[1], 1, h2, 0); wire(d, h2, 0, v[2], 0);
    });
    return split('horizontal', 0.55,
      leaf('Proof Editor', { proofId: cc.id, selected: 1 }),
      leaf('Dirac Formula Editor', { docId: cc.steps[0].diagram.id }));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'Phases add up',
  level: 1,
  summary: 'Fuse Z spiders with symbolic phases α, β (Thm 9.15, Cor. 9.16); measuring wipes the phase out (Thm 9.11).',
  features: ['node-z-spider', 'diagram-label', 'rewrite-fuse', 'rule-fuse', 'diagram-rewrite-buttons',
    'proof-goal', 'proof-rule-note', 'proof-check', 'node-white-dot', 'diagram-thick', 'exercise-choice',
    'new:rewrite-measure-phase'],
  statement: 'PQP Theorem 9.15: two spiders of the same colour joined by a wire fuse into one, and their phases add, '
    + 'equation (9.19). Corollary 9.16: a connected diagram of phase spiders of one colour is a single phase spider '
    + 'carrying the sum of all the phases. The checker gives each symbol (α, β, …) random values.\n\n'
    + '- (a) Prove **α and β fuse**: select the two green spiders and use the **Fuse spiders** rewrite.\n'
    + '- (b) Prove **α, β and −α make β**, one rewrite a step.\n'
    + '- (c) **Measuring kills the phase** is PQP Theorem 9.11 in the doubled picture: a thick Z phase state α, a thick '
    + 'phase gate β, then the white dot that measures (thick in, thin out). Fuse the thick spiders first. No rewrite '
    + 'does the last step, where the measurement swallows the phase: it is checked with numbers, so type the rule '
    + 'you are using in its rule box (PQP proves it by fusing the phase spider into the measurement, then (9.9)).\n'
    + '- (d) Answer the question below.',
  done: 'The three proofs are solved and the question is answered.',
  checks: [
    { kind: 'goal', proof: 'α and β fuse', label: '(a) α and β fuse: the proof is solved' },
    { kind: 'goal', proof: 'α, β and −α make β', label: '(b) α, β and −α make β: the proof is solved' },
    { kind: 'goal', proof: 'Measuring kills the phase', label: '(c) Measuring kills the phase: the rule is named' },
    { kind: 'choice', id: 'p1', label: '(d) What a connected diagram of phase spiders depends on',
      question: 'PQP Corollary 9.17: when Z phase spiders are composed and the result is connected, what does it depend on?',
      options: ['The order in which the spiders were joined', 'Only the number of inputs and outputs, and the sum of the phases',
        'The number of wires between the spiders', 'Nothing: it is always the plain wire'],
      answer: 1,
      explain: 'Fusion forgets the shape: one spider remains, with all the legs and all the phases added (PQP (9.20)).',
      why: ['Fusion is the same whichever pair you fuse first, and the phases add commutatively (Thm 9.20).', null,
        'Internal wires disappear in the fusion; only the open legs remain.', 'Only if the phases add up to 0 and there is one input and one output.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('α and β fuse', {
      given: d => { const i = inWire(d, 200, 340), z = Z(d, 200, 260, 'α', 1, 2), y = Z(d, 250, 160, 'β', 1, 1); wire(d, i, 0, z, 0); wire(d, z, 1, y, 0); },
      goal: d => { const i = inWire(d, 200, 340), z = Z(d, 200, 230, 'α+β', 1, 2); wire(d, i, 0, z, 0); },
    });
    richProof('α, β and −α make β', { given: column([zg('α'), zg('β'), zg('-α')]), goal: column([zg('β')]), minSteps: 2 });
    richProof('Measuring kills the phase', {
      given: d => { const s = thick(Z(d, 200, 340, 'α', 0, 1)), g = thick(Z(d, 200, 260, 'β')), m = dot(d, 200, 170, ['q'], ['c']); wire(d, s, 0, g, 0); wire(d, g, 0, m, 0); },
      goal: d => dot(d, 200, 240, [], ['c']),
    });
    return withExercise(leaf('Proof Editor', { proofId: a.id, selected: 0 }));
  },
});

exercises.push({
  title: 'T twice is S',
  level: 1,
  summary: 'Phase gates in a circuit and as Z spiders: T∘T = S, and S then S† is a wire (Def. 9.22, Prop. 9.23).',
  features: ['gate-t', 'gate-s', 'gate-z-phase', 'circuit-place-gates', 'circuit-show-diagram', 'link-circuit-diagram',
    'numbers-matrix', 'node-z-spider', 'rewrite-fuse', 'rewrite-identity-spider', 'rule-fuse', 'rule-identity',
    'proof-goal', 'proof-check', 'exercise-choice'],
  statement: 'PQP Definition 9.22: a **phase gate** is a phase spider with one input and one output; on a qubit its '
    + 'matrix is $\\begin{pmatrix}1&0\\\\0&e^{i\\alpha}\\end{pmatrix}$ (p. 579). The circuit gates S, T and Z(θ) are '
    + 'the Z phase gates with α = π/2, π/4 and θ: the Circuit Editor’s ◇ Diagram shows each as a green spider.\n\n'
    + '- (a) In the circuit **T, then T**, put two T gates one after the other. Check in the Numbers Editor that the '
    + 'circuit is the S gate.\n'
    + '- (b) Prove **T∘T = S** with Z spiders.\n'
    + '- (c) Prove **S then S† is a wire** (PQP Prop. 9.23: phase gates are unitary).\n'
    + '- (d) Answer the question below.',
  done: 'The circuit is S, both proofs are solved, and the question is answered.',
  checks: [
    { kind: 'circuit', doc: 'T, then T', minColumns: 2, label: '(a) “T, then T” has two steps' },
    { kind: 'diagram', doc: 'T, then T', equals: '|0\\rangle\\langle 0| + i|1\\rangle\\langle 1|', label: '(a) “T, then T” is the S gate' },
    { kind: 'goal', proof: 'T∘T = S', label: '(b) T∘T = S: the proof is solved' },
    { kind: 'goal', proof: 'S then S† is a wire', label: '(c) S then S† is a wire: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(d) What a phase gate does on the Bloch sphere',
      question: 'A Z(θ) gate sends the phase state α to α + θ (PQP p. 578). What does T do to |+⟩, a point on the equator of the Bloch sphere?',
      options: ['It moves it to the north pole, |0⟩', 'It turns it a quarter of the way round the equator',
        'It turns it an eighth of the way round the equator (by π/4), about the Z axis', 'Nothing: |+⟩ is a basis state'],
      answer: 2,
      explain: 'Phase gates rotate about the axis through |0⟩ and |1⟩; T adds π/4 to the phase, and the full turn is 2π.',
      why: ['A phase gate never changes the probabilities of 0 and 1, so it cannot move a state off the equator.',
        'That is S, which adds π/2.', null, '|+⟩ is a basis state for X, not for Z; for Z it is a phase state (PQP Example 9.7).'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('T, then T', 1, [], []);
    richProof('T∘T = S', { given: column([zg('π/4'), zg('π/4')]), goal: column([zg('π/2')]) });
    richProof('S then S† is a wire', { given: column([zg('π/2'), zg('-π/2')]), goal: plainWire, minSteps: 2 });
    return withExercise(split('vertical', 0.45,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Proof Editor', { proofId: DocumentStore.list('proof')[0].id, selected: 0 })));
  },
});

exercises.push({
  title: 'An unbiased state',
  level: 1,
  summary: '|+i⟩ = Z(π/2) phase state: unbiased for Z and for X, in numbers and in pictures (Def. 9.1, (9.45)).',
  features: ['node-z-spider', 'node-effect', 'node-scalar', 'diagram-label', 'diagram-copy-paste', 'numbers-matrix',
    'numbers-bloch', 'exercise-choice'],
  statement: 'PQP Definition 9.1: a normalised state is **unbiased** for a basis when measuring it gives every outcome '
    + 'with the same probability, 1/D; by Exercise 9.2 that means $|\\langle i|\\psi\\rangle|^2 = 1/D$ for each basis '
    + 'state $|i\\rangle$. Dropping the normalisation gives a phase state (Def. 9.4). The Y-basis state '
    + '$|{+i}\\rangle = \\tfrac{1}{\\sqrt2}(|0\\rangle + i|1\\rangle)$ is the Z phase state with phase π/2, times 1/√2 '
    + '(PQP (9.45)); the diagram **|+i⟩** has it.\n\n'
    + '- (a) Build **⟨0|+i⟩** and **⟨1|+i⟩**: copy |+i⟩ and put the effect 0 (or 1) on top. No state triangles: use the spider.\n'
    + '- (b) Build **⟨+|+i⟩** the same way, with the effect +.\n'
    + '- (c) Answer the questions below. Look at |+i⟩ on the Bloch ball in the Numbers Editor.',
  done: 'The three numbers are built from the spider and are right, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: '⟨0|+i⟩', equals: '\\frac{1}{\\sqrt{2}}', nodes: { effect: ['0'], state: [] }, label: '(a) “⟨0|+i⟩” is the effect 0 on the phase state' },
    { kind: 'diagram', doc: '⟨1|+i⟩', equals: '\\frac{i}{\\sqrt{2}}', nodes: { effect: ['1'], state: [] }, label: '(a) “⟨1|+i⟩” is the effect 1 on the phase state' },
    { kind: 'diagram', doc: '⟨+|+i⟩', equals: '\\frac{1+i}{2}', nodes: { effect: ['+'], state: [] }, label: '(b) “⟨+|+i⟩” is the effect + on the phase state' },
    { kind: 'choice', id: 'p1', label: '(c) Unbiased for which bases',
      question: 'From your three numbers (and ⟨−|+i⟩ = (1−i)/2), for which bases is |+i⟩ unbiased?',
      options: ['Only Z', 'Only X', 'Both Z and X: every probability is 1/2', 'Neither: the amplitudes are complex'],
      answer: 2,
      explain: '|1/√2|² = |i/√2|² = 1/2 and |(1±i)/2|² = 1/2: no outcome is favoured in either basis (PQP Example 9.44).',
      why: ['Work out |⟨+|+i⟩|² too.', 'Work out |⟨0|+i⟩|² too.', null, 'Unbiasedness is about the size of the amplitudes, not their phase.'] },
    { kind: 'choice', id: 'p2', label: '(c) Where the Z phase states live',
      question: 'PQP (9.13): where on the Bloch sphere are the states that are unbiased for Z?',
      options: ['At the poles', 'On the equator', 'At the centre', 'Anywhere in the northern half'],
      answer: 1,
      explain: 'They are (|0⟩ + e^{iα}|1⟩)/√2: the polar angle is π/2, and α is the longitude.',
      why: ['The poles are |0⟩ and |1⟩: the most biased states of all.', null, 'The centre is the maximally mixed state, not a pure state.',
        'Northern states are more likely to give 0.'] },
  ],
  ungraded: [],
  build() {
    const y = diagram('|+i⟩', d => { Z(d, 200, 260, 'π/2', 0, 1); num(d, '1/√2', 290, 260); });
    diagram('⟨0|+i⟩', () => {}); diagram('⟨1|+i⟩', () => {}); diagram('⟨+|+i⟩', () => {});
    return withExercise(split('vertical', 0.5,
      leaf('Diagram Editor', { docId: y.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: y.id })));
  },
});

exercises.push({
  title: 'Colour change, and back again',
  level: 1,
  summary: 'H on every leg turns a Z spider into an X spider (9.125); H itself is three phase gates, up to a phase (9.120).',
  features: ['node-hadamard', 'node-z-spider', 'node-x-spider', 'rewrite-colour-change', 'rewrite-hh', 'rewrite-fuse',
    'rule-colour', 'rule-hh', 'proof-goal', 'proof-check', 'dirac-verify', 'diagram-label', 'exercise-choice'],
  statement: 'PQP’s colour-change rule (9.125), Theorem 9.119: an X spider with phase α is a Z spider with phase α '
    + 'with a Hadamard on every leg, and it holds for every α (9.132). In the Playground it is the **Colour change** '
    + 'rewrite, which works both ways.\n\n'
    + '- (a) Prove **H Z(α) H = X(α)**.\n'
    + '- (b) Prove **Back again**: H X(α) H, then H X(β) H, is Z(α+β). There is more than one route.\n'
    + '- (c) PQP builds its colour changer from phase gates, (9.120): Z(π/2), then X(π/2), then Z(π/2). In the diagram '
    + '**Three phase gates**, build it (no H box), and verify `e^{i\\pi/4} H` against it in the Dirac editor. '
    + 'Then answer the question below.',
  done: 'Both proofs are solved, the three phase gates are e^{iπ/4} H, and the question is answered.',
  checks: [
    { kind: 'goal', proof: 'H Z(α) H = X(α)', label: '(a) H Z(α) H = X(α): the proof is solved' },
    { kind: 'goal', proof: 'Back again', label: '(b) Back again: the proof is solved' },
    { kind: 'diagram', doc: 'Three phase gates', equals: 'e^{i\\pi/4} H', nodes: { hadamard: [] }, label: '(c) “Three phase gates” is e^{iπ/4} H, with no H box' },
    { kind: 'choice', id: 'p1', label: '(c) Equal up to what',
      question: 'Z(π/2) X(π/2) Z(π/2) = e^{iπ/4} H. In which sense are the colour changer and H “the same” (PQP p. 655)?',
      options: ['They are equal as linear maps', 'They differ by a global phase, so they are equal as quantum maps (after doubling)',
        'They differ by a sign on |1⟩', 'They agree only on the Z basis'],
      answer: 1,
      explain: 'A global phase e^{iθ} cancels against its conjugate when the map is doubled (PQP Prop. 6.6), so both give the same quantum process.',
      why: ['The Dirac editor says ≈ for plain H, not =: there is a number between them.', null,
        'A sign on |1⟩ alone would be a Z gate, which is not a global number.', 'They agree, up to the same number, on every state.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('H Z(α) H = X(α)', { given: column([hg(), zg('α'), hg()]), goal: column([xg('α')]) });
    richProof('Back again', { given: column([hg(), xg('α'), hg(), hg(), xg('β'), hg()], 200, 560), goal: column([zg('α+β')]), minSteps: 2 });
    diagram('Three phase gates', () => {});
    return withExercise(split('vertical', 0.55,
      leaf('Proof Editor', { proofId: a.id, selected: 0 }),
      leaf('Dirac Formula Editor', { docId: DocumentStore.list('diagram').find(d => d.name === 'Three phase gates').id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'CNOT twice is nothing',
  level: 2,
  summary: 'CNOT ∘ CNOT = 1 by spider fusion and complementarity (Prop. 9.50).',
  features: ['node-z-spider', 'node-x-spider', 'node-scalar', 'rewrite-fuse', 'rewrite-hopf', 'rewrite-identity-spider',
    'rewrite-numbers', 'rule-fuse', 'rule-hopf', 'rule-identity', 'rule-numbers', 'proof-goal', 'proof-check',
    'diagram-rewrite-buttons', 'exercise-choice'],
  statement: 'PQP §9.2.3: the CNOT is a Z spider on the control and an X spider on the target, joined by one wire, '
    + 'times √2 (Exercise 9.49). PQP Proposition 9.50 shows that the √D-scaled white–grey map is unitary exactly when '
    + 'the two colours are complementary; for qubits that is CNOT ∘ CNOT = 1.\n\n'
    + '- (a) Prove **CNOT ∘ CNOT = 1**, keeping every number: the claim is =, not ≈. Every step can be a one-click '
    + 'rewrite (select pieces, then the rewrite under the diagram).\n'
    + '- (b) Answer the questions below.',
  done: 'The proof is solved and the questions are answered.',
  checks: [
    { kind: 'goal', proof: 'CNOT ∘ CNOT = 1', label: '(a) CNOT ∘ CNOT = 1: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) What complementarity says',
      question: 'The step that removes two wires between a Z and an X spider is complementarity. What does it say operationally (PQP (9.25))?',
      options: ['Encoding in Z, then measuring in X, passes no information: the outcome is uniform noise',
        'Measuring in Z twice gives the same answer', 'A CNOT can copy any state', 'Z and X spiders commute'],
      answer: 0,
      explain: 'Encode-then-measure in complementary bases is a delete followed by the uniform distribution (PQP Def. 9.27).',
      why: [null, 'That is fusion of one colour, not complementarity.', 'No-cloning forbids it; CNOT copies basis states only.',
        'They do not: that is why the CNOT is not just a swap of two spiders.'] },
    { kind: 'choice', id: 'p2', label: '(b) Self-inverse',
      question: 'PQP Lemma 9.48: the white–grey map is self-adjoint. Why does that, with unitarity, make CNOT its own inverse?',
      options: ['Because every gate is its own inverse', 'Because CNOT† = CNOT and CNOT† ∘ CNOT = 1, so CNOT ∘ CNOT = 1',
        'Because H ∘ H = 1', 'Because the spiders have no phases'],
      answer: 1,
      explain: 'PQP’s proof of Prop. 9.50 uses exactly this: a self-adjoint map is unitary iff it squares to the identity.',
      why: ['T is not: T ∘ T = S.', null, 'There is no H in this proof.', 'Phase-free spiders are not all self-inverse: a Z spider with two outputs has no inverse.'] },
  ],
  ungraded: [],
  build() {
    const p = richProof('CNOT ∘ CNOT = 1', { given: twoCnots, goal: twoWires, minSteps: 3 });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Pushing a NOT through a CNOT',
  level: 2,
  summary: 'π-copy and fusion move X through the control and Z through the target (Example 9.81, (9.85)).',
  features: ['node-z-spider', 'node-x-spider', 'rewrite-pi-copy', 'rewrite-fuse', 'rule-picopy', 'rule-fuse',
    'proof-goal', 'proof-check', 'proof-add-step', 'proof-edit-step', 'exercise-choice'],
  statement: 'A NOT gate is the X spider with phase π (one input, one output); a Z gate is the Z spider with phase π. '
    + 'For qubits π is a basis state of the other colour, up to a number, so it is copied (PQP (9.85), Example 9.79). '
    + 'PQP Example 9.81 uses this to push a NOT gate through a CNOT. The **π-copy** rewrite does the copying: an X(π) '
    + 'next to a Z spider passes through it onto all its other legs.\n\n'
    + '- (a) Prove **X on the control**: an X before the CNOT’s control is an X on both outputs after it. You will need '
    + 'π-copy, a fusion, and one step drawn by hand: fusion read backwards (＋ Step, then edit the copy).\n'
    + '- (b) Prove **Z on the target**: a Z before the CNOT’s target is a Z on both outputs after it.\n'
    + '- (c) Answer the question below: these are the rules by which Pauli errors spread through CNOTs.',
  done: 'Both proofs are solved and the question is answered.',
  checks: [
    { kind: 'goal', proof: 'X on the control', label: '(a) X on the control: the proof is solved' },
    { kind: 'goal', proof: 'Z on the target', label: '(b) Z on the target: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(c) How Paulis pass a CNOT',
      question: 'Tick every rule that is true, reading “before the CNOT = after the CNOT”.',
      options: ['X on the control = X on the control and X on the target', 'X on the target = X on the target only',
        'Z on the target = Z on the control and Z on the target', 'Z on the control = Z on the control and Z on the target',
        'X on the target = X on both'],
      answer: [0, 1, 2],
      explain: 'X fuses into the X spider (the target) and copies through the Z spider (the control); Z fuses into the Z spider and copies through the X spider.',
      why: [null, null, null, 'A Z on the control meets the Z spider there and just fuses into it: it stays on the control.',
        'An X on the target fuses into the X spider and comes out on the target alone.'] },
  ],
  ungraded: [],
  build() {
    const a = richProof('X on the control', {
      given: d => { const i = inWire(d, 150, 400), j = inWire(d, 250, 400), n = X(d, 150, 320, 'π'); wire(d, i, 0, n, 0); cnot(d, 220, [[n, 0], [j, 0]]); },
      goal: d => { const i = inWire(d, 150, 400), j = inWire(d, 250, 400); const [z, x] = cnot(d, 300, [[i, 0], [j, 0]]); wire(d, z, 0, X(d, 150, 200, 'π'), 0); wire(d, x, 0, X(d, 250, 200, 'π'), 0); },
      minSteps: 2,
    });
    richProof('Z on the target', {
      given: d => { const i = inWire(d, 150, 400), j = inWire(d, 250, 400), n = Z(d, 250, 320, 'π'); wire(d, j, 0, n, 0); cnot(d, 220, [[i, 0], [n, 0]]); },
      goal: d => { const i = inWire(d, 150, 400), j = inWire(d, 250, 400); const [z, x] = cnot(d, 300, [[i, 0], [j, 0]]); wire(d, z, 0, Z(d, 150, 200, 'π'), 0); wire(d, x, 0, Z(d, 250, 200, 'π'), 0); },
      minSteps: 2,
    });
    return withExercise(leaf('Proof Editor', { proofId: a.id, selected: 0 }));
  },
});

exercises.push({
  title: 'BB84 and the eavesdropper',
  level: 2,
  summary: 'Same basis: the bit gets through; complementary bases: noise; Dave in the wrong basis learns nothing and leaves a trace (§9.2.6).',
  features: ['circuit-inputs', 'circuit-place-gates', 'gate-h', 'circuit-control', 'gate-x', 'circuit-measure', 'circuit-qubits',
    'numbers-outcomes', 'numbers-linked', 'mix-editor', 'mix-mode-mix', 'mix-result', 'exercise-choice'],
  statement: 'PQP §9.2.6: in BB84 Aleks encodes each bit in Z or in X at random, and Bob measures in Z or X at '
    + 'random; when their colours agree Bob gets the bit, when they differ he gets noise, because the bases are '
    + 'complementary. A circuit encodes a bit b in Z by the input |b⟩, and in X by |b⟩ then H; it measures in X by H '
    + 'then measure. With measured outputs the Numbers Editor shows the probabilities of the outcomes.\n\n'
    + '- (a) In **Same basis**, Aleks X-encodes the bit 1 and Bob X-measures. In **Different bases**, Aleks X-encodes 1 '
    + 'and Bob Z-measures. Choose the input and place the gates.\n'
    + '- (b) Dave listens in. He cannot clone the qubit; the best he can do is measure it (PQP p. 603). In **Dave in the '
    + 'wrong basis**, Aleks X-encodes 0 on the top wire, and Dave copies it in the **Z** basis onto his own qubit (the '
    + 'bottom wire, starting at |0⟩) with a CNOT and measures his qubit; then Bob X-measures the top wire. Both measured '
    + 'wires stay as outputs.\n'
    + '- (c) Answer the questions below. *Adapted from PQP Exercise* 9.55.*\n'
    + '- (d) Optional: Dave picks his basis at random. In the Mix & Superpose Editor, mix **Dave in the right basis** and '
    + 'your **Dave in the wrong basis** with weights 1/2 each, and read Bob’s chance of the right bit.',
  done: 'The three circuits give the right outcome probabilities, and the questions are answered.',
  checks: [
    { kind: 'diagram', doc: 'Same basis', equals: '|1\\rangle\\langle 1|', label: '(a) “Same basis”: Bob gets 1 for sure' },
    { kind: 'diagram', doc: 'Different bases', equals: '\\frac{1}{2}(|0\\rangle\\langle 0| + |1\\rangle\\langle 1|)', label: '(a) “Different bases”: a fair coin' },
    { kind: 'circuit', doc: 'Dave in the wrong basis', minColumns: 4, label: '(b) “Dave in the wrong basis” has Aleks, Dave and Bob in it' },
    { kind: 'diagram', doc: 'Dave in the wrong basis', equals: '\\frac{1}{4}(|00\\rangle\\langle 00| + |01\\rangle\\langle 01| + |10\\rangle\\langle 10| + |11\\rangle\\langle 11|)',
      label: '(b) “Dave in the wrong basis”: Bob’s and Dave’s bits are two fair coins' },
    { kind: 'choice', id: 'p1', label: '(c) What Dave gets and what he leaves',
      question: 'Aleks sent 0 in X, and both bits in “Dave in the wrong basis” are fair coins. What follows?',
      options: ['Dave learns Aleks’ bit, and Bob still gets it', 'Dave learns nothing about the bit, and Bob now gets it wrong half the time',
        'Dave learns the bit, but Bob gets noise', 'Nothing has changed: Bob’s bit is right'],
      answer: 1,
      explain: 'Dave’s outcome does not depend on what Aleks sent (encode in X, measure in Z: no data flow, (9.25)), and his measurement turned Bob’s certain 0 into a coin.',
      why: ['Change the input to |1⟩: Dave’s outcomes stay a fair coin, so they carry no information.', null,
        'Dave’s outcomes are the same whatever Aleks sent.', 'Without Dave Bob would get 0 for sure; now he gets 1 half the time.'] },
    { kind: 'choice', id: 'p2', label: '(c) Bob’s chance with Dave there',
      question: 'Aleks and Bob use the same basis; Dave picks Z or X at random. How often does Bob get Aleks’ bit?',
      options: ['1/2', '3/4', '1', '1/4'],
      answer: 1,
      explain: 'Half the time Dave is right and Bob gets the bit; half the time Dave is wrong and Bob is right with probability 1/2: 1/2 + 1/4 = 3/4. Without Dave it is 1, so comparing spare bits gives Dave away.',
      why: ['That is what happens when Bob’s own basis is wrong.', null, 'That is without Dave.', 'Bob is right at least half the time whatever Dave does.'] },
  ],
  ungraded: ['(d) the mix'],
  build() {
    const s = circuit('Same basis', 1, [], []);
    circuit('Different bases', 1, [], []);
    circuit('Dave in the wrong basis', 2, [], ['0', '0']);
    const right = circuit('Dave in the right basis', 2, [[0, 0, 'ctrl'], [0, 1, 'X'], [1, 1, 'measure'], [1, 0, 'measure']], ['0', '0']);
    const m = DocumentStore.add(new SumDocument('Dave guesses'));
    m.mode = 'mix'; m.addTerm(right.id, '1/2');
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: s.id }), leaf('Numbers Editor', { docId: s.id })),
      leaf('Mix & Superpose Editor', { docId: m.id })));
  },
});

exercises.push({
  title: 'Teleportation with complementary measurements',
  level: 2,
  summary: 'Fill in Bob’s corrections (9.59); then state transfer with one CNOT and one measurement (Example 9.60).',
  features: ['circuit-measure', 'circuit-classical-control', 'circuit-control', 'gate-x', 'gate-z', 'circuit-inputs',
    'circuit-outputs', 'circuit-place-gates', 'circuit-show-diagram', 'link-circuit-diagram', 'numbers-process',
    'exercise-choice'],
  statement: 'PQP §9.2.7 builds teleportation from a complementary pair: Aleks’ Bell measurement is a CNOT followed by '
    + 'measuring the control in X and the target in Z, (9.58); Bob corrects with an X controlled by the Z outcome and a '
    + 'Z controlled by the X outcome, (9.59)–(9.60). In the Circuit Editor a control placed on a measured wire is a '
    + 'classical control.\n\n'
    + '- (a) **Teleportation** has the Bell pair and Aleks’ measurement. Add Bob’s two corrections on the bottom wire, '
    + 'so that the whole process (the measured bits discarded) is the identity channel: verify `\\rho \\mapsto \\rho` '
    + 'in the Dirac editor.\n'
    + '- (b) PQP Example 9.60 (due to Perdrix): if the two qubits are in the same place, a Z phase state with phase 0 '
    + '(that is, |+⟩), one CNOT, one measurement and one correction move a state across. In **State transfer**, ψ is on '
    + 'the top wire and |+⟩ on the bottom: make the top wire’s state arrive on the bottom wire.\n'
    + '- (c) Answer the question below.',
  done: 'Both circuits are the identity channel, and the question is answered.',
  checks: [
    { kind: 'diagram', doc: 'Teleportation', equals: '\\rho \\mapsto \\rho', label: '(a) “Teleportation” is the identity channel' },
    { kind: 'diagram', doc: 'State transfer', equals: '\\rho \\mapsto \\rho', label: '(b) “State transfer” is the identity channel' },
    { kind: 'choice', id: 'p1', label: '(c) The first attempt',
      question: 'PQP’s first attempt measures the CNOT’s control in Z and its target in X, and teleportation fails (pp. 606–607). Why?',
      options: ['The CNOT is not unitary', 'The Z measurement fuses into the CNOT’s Z spider and the X measurement into its X spider, and the two come apart: the measurement is still separable',
        'Measuring in X is impossible on a qubit', 'Bob’s corrections are in the wrong order'],
      answer: 1,
      explain: 'Same-colour spiders fuse, then the complementarity rule (9.31) disconnects them: the CNOT has done nothing, so nothing gets through to Bob except classically.',
      why: ['It is unitary (Prop. 9.50).', null, 'It is H, then a Z measurement.', 'X and Z corrections commute up to a global phase, which the doubled picture ignores.'] },
  ],
  ungraded: [],
  build() {
    const t = circuit('Teleportation', 3, [
      [0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'], [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'], [4, 0, 'measure'], [4, 1, 'measure'],
    ], ['open', '0', '0']);
    t.setOutput(0, 'discard'); t.setOutput(1, 'discard'); t._undoStack = [];
    const s = circuit('State transfer', 2, [], ['open', '+']);
    s.setOutput(0, 'discard'); s._undoStack = [];
    return withExercise(split('vertical', 0.55,
      leaf('Circuit Editor', { docId: t.id }),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: derivedDiagram(t).id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: t.id, autoGenerate: false }))));
  },
});

exercises.push({
  title: 'Three CNOTs make a swap',
  level: 3,
  summary: 'Strong complementarity removes the 4-cycle that complementarity cannot: three CNOTs are a SWAP (9.72).',
  features: ['circuit-place-gates', 'circuit-control', 'gate-x', 'numbers-matrix', 'node-z-spider', 'node-x-spider',
    'node-swap', 'rewrite-fuse', 'rewrite-hopf', 'rewrite-identity-spider', 'rule-fuse', 'rule-hopf', 'proof-goal',
    'proof-add-step', 'proof-edit-step', 'proof-check', 'proof-rule-note', 'proof-relation', 'exercise-choice',
    'new:rewrite-bialgebra'],
  statement: 'PQP §9.3 starts from a diagram of complementary spiders that fusion and complementarity cannot simplify: '
    + 'it is stuck on a 4-cycle, a Z, X, Z, X loop (p. 611–612). The missing rule is **strong complementarity**, the '
    + 'bialgebra law (9.64): a 4-cycle of two Z and two X spiders (each Z joined to each X) is one X and one Z spider '
    + 'joined by a single wire, up to a number. PQP (9.72): three alternating CNOTs make a swap.\n\n'
    + '- (a) In the circuit **Three CNOTs**, put CNOT, CNOT upside down (control on the bottom), CNOT, and check in the '
    + 'Numbers Editor that it is the swap.\n'
    + '- (b) Prove **Three CNOTs = SWAP** (up to a number, ≈). The Playground has no rewrite for the bialgebra law, so '
    + 'that step is drawn by hand (＋ Step, then edit) and checked with numbers; name it in the rule box. The rest can '
    + 'be one-click rewrites.\n'
    + '- (c) Answer the questions below.',
  done: 'The circuit is the swap, the proof is solved, and the questions are answered.',
  checks: [
    { kind: 'circuit', doc: 'Three CNOTs', minColumns: 3, label: '(a) “Three CNOTs” has three steps' },
    { kind: 'diagram', doc: 'Three CNOTs', equals: '\\operatorname{SWAP}', label: '(a) “Three CNOTs” is the swap' },
    { kind: 'goal', proof: 'Three CNOTs = SWAP', label: '(b) Three CNOTs = SWAP: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(c) Why complementarity is not enough',
      question: 'After fusing, why can’t fusion and complementarity alone finish the proof?',
      options: ['Because the phases do not add up', 'Because complementarity only removes 2-cycles (two wires between a Z and an X); a 4-cycle has no such pair',
        'Because the swap is not a ZX-diagram', 'Because the numbers would be wrong'],
      answer: 1,
      explain: 'PQP p. 612: with only fusion and (9.32) a 4-cycle is a normal form — “you’re stuck”. Strong complementarity is exactly the rule for it.',
      why: ['There are no phases here.', null, 'Crossed wires are a perfectly good ZX-diagram.', 'Numbers can always be tracked, or set aside with ≈.'] },
    { kind: 'choice', id: 'p2', label: '(c) How many strongly complementary partners',
      question: 'PQP Theorem 9.65: how many spiders can be pairwise strongly complementary?',
      options: ['Any number', 'At most two', 'At most three, like the Z, X and Y bases', 'Exactly D + 1'],
      answer: 1,
      explain: 'Strong complementarity is monogamous. Z, X and Y are pairwise complementary (Example 9.44), but only one pair can be strongly complementary.',
      why: ['See Theorem 9.65 (monogamy).', null, 'Z, X and Y are pairwise complementary, not pairwise strongly complementary.',
        'D + 1 is the size of a maximal set of mutually unbiased bases when D is a prime power (Example 9.44).'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Three CNOTs', 2, [], []);
    richProof('Three CNOTs = SWAP', { given: threeCnots, goal: swapNode, relation: '≈', minSteps: 3 });
    return withExercise(split('vertical', 0.4,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Proof Editor', { proofId: DocumentStore.list('proof')[0].id, selected: 0 })));
  },
});

exercises.push({
  title: 'A Clifford circuit in graph form',
  level: 3,
  summary: 'Simplify a small Clifford circuit to a graph state plus local Cliffords (Def. 9.120, Prop. 9.122), a rule a step.',
  features: ['circuit-show-diagram', 'link-circuit-diagram', 'node-z-spider', 'node-x-spider', 'node-hadamard',
    'rewrite-colour-change', 'rewrite-fuse', 'rewrite-identity-spider', 'rule-colour', 'rule-fuse',
    'rule-identity', 'proof-goal', 'proof-check', 'proof-rule-note', 'proof-relation', 'proof-edit-step', 'exercise-choice'],
  statement: 'PQP Definition 9.103: a **Clifford diagram** is a ZX-diagram whose phases are multiples of π/2. '
    + 'Definition 9.120: a **graph state** is made of phase-free Z spiders, each with one output, and H boxes, each '
    + 'joining two of them. Proposition 9.122: the ZX-calculus turns any Clifford state into a graph state followed by '
    + 'local Clifford unitaries, its **graph form**; with local complementation (Def. 9.123, Prop. 9.124) this is how '
    + 'PQP proves the ZX-calculus complete for Clifford maps (Thm 9.128).\n\n'
    + 'The circuit **H, CNOT, H** starts from |00⟩: H on the top wire, a CNOT, then H on the bottom wire.\n\n'
    + '- (a) Prove **Graph form**: its ZX-diagram (in the proof, drawn from the circuit; an input |0⟩ is an X spider '
    + 'with one leg, up to a number) equals the two-vertex graph state, up to a number. Name the rule in every step. '
    + 'You will need one step by hand: a phase-free Z spider with one input and one output is a wire, read backwards.\n'
    + '- (b) Answer the questions below.',
  done: 'The proof is solved and the questions are answered.',
  checks: [
    { kind: 'goal', proof: 'Graph form', label: '(a) Graph form: the proof is solved' },
    { kind: 'choice', id: 'p1', label: '(b) Local complementation',
      question: 'Local complementation at v (Def. 9.123) toggles the edges between v’s neighbours. Take the path a — v — b and complement at v. What graph do you get?',
      options: ['a — v — b again', 'The triangle: a, v and b all joined', 'a — b only', 'v alone, with a and b disconnected'],
      answer: 1,
      explain: 'a and b are v’s neighbours and are not joined, so the edge a — b is added; the edges to v never change.',
      why: ['The pair a, b of neighbours gets its edge toggled.', null, 'The edges from v to its neighbours stay.', 'Only edges between neighbours change.'] },
    { kind: 'choice', id: 'p2', label: '(b) What completeness buys',
      question: 'PQP Theorem 9.128: the ZX-calculus is complete for Clifford maps. Two Clifford circuits have the same matrix up to a number in the Numbers Editor. What follows?',
      options: ['Nothing: matrices and diagrams are unrelated', 'There is a proof that one diagram equals the other, up to a number, using only the ZX rules',
        'The two diagrams are already the same picture', 'They differ by a swap'],
      answer: 1,
      explain: 'Completeness: equal Clifford maps can always be rewritten into each other by the ZX rules (Def. 9.107) — no matrices needed.',
      why: ['Completeness is exactly a bridge between the two.', null, 'Different pictures can be equal; completeness says a rewrite exists.', 'Nothing says so.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('H, CNOT, H', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 1, 'H']], ['0', '0']);
    const p = richProof('Graph form', {
      given: d => {
        const s0 = X(d, 150, 420, '', 0, 1), s1 = X(d, 250, 420, '', 0, 1), h0 = H(d, 150, 340);
        wire(d, s0, 0, h0, 0);
        const [, x] = cnot(d, 260, [[h0, 0], [s1, 0]]);
        wire(d, x, 0, H(d, 250, 170), 0);
      },
      goal: d => {
        const a = Z(d, 150, 260, '', 0, 2), h = H(d, 200, 230), b = Z(d, 250, 200, '', 1, 1);
        wire(d, a, 1, h, 0); wire(d, h, 0, b, 0);
      },
      relation: '≈', minSteps: 3,
    });
    return withExercise(split('vertical', 0.4,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(c).id, orientation: 'pqp', view: { fitted: true } })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

export default {
  number: 9,
  title: 'Picturing phases and complementarity',
  page: 'ch09.html',
  demos,
  exercises,
};

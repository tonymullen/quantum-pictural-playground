/**
 * Chapter 10 — Quantum theory: the full picture (PQP ch. 10): its demos and exercise starters.
 *
 * Text: textbook/ch10.html. PQP Chapter 10 is a summary with no numbered
 * results of its own: it is cited by section (§10.1–10.4) and equation
 * ((10.1)–(10.87)), checked against the authors' PDF (printed pages 683–713).
 * This chapter adds no new Playground features; it uses all of them.
 *
 * Playground conventions used below (checked by running them):
 *   - thick = doubled (PQP's f̂); a white dot is the classical (Z) spider, its
 *     legs thin (classical) or thick (quantum): thick in, thin out measures;
 *     thin in, thick out encodes; thick in, thick out decoheres;
 *   - spiders are unnormalised: Z(1→2) then X(2→1) is ½ times the disconnected
 *     pair (complementarity (10.48) with the Playground's numbers), and an X
 *     state X(π) with no inputs is √2 |1⟩;
 *   - in the familiar notation a classical wire is the diagonal |c⟩⟨c|, so
 *     measuring and decohering have the same ρ ↦ … formula; the PQP (hatted)
 *     form tells them apart, which the checks below use.
 */
import {
  add, wire, proof, richProof, diagram, circuit, leaf, split, withExercise, NT, DocumentStore, DiagramDocument,
} from '../demo-kit.mjs';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';

/* ---------------- Little pieces ---------------- */

const num = (d, label, x, y) => add(d, NT.SCALAR, x, y, { label });
/** A plain wire piece (thick: a quantum wire in the doubled picture). */
const W = (d, x, y, thick = false) => { const n = add(d, NT.IDENTITY, x, y); if (thick) n.thick = true; return n; };
/** A doubled (thick) piece. */
const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A white dot (classical spider); legs 'q' thick (quantum) or 'c' thin (classical). */
const dot = (d, x, y, ins, outs) => {
  const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** A general (impure) process box, its legs thick or thin. */
const proc = (d, x, y, label, ins, outs) => {
  const n = add(d, NT.MORPHISM, x, y, { label, i: ins.length, o: outs.length });
  n.thick = true; n.process = true;
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
const Z = (d, x, y, i, o, label = '') => add(d, NT.Z_SPIDER, x, y, { i, o, label });
const X = (d, x, y, i, o, label = '') => add(d, NT.X_SPIDER, x, y, { i, o, label });
const disc = (d, x, y) => add(d, NT.DISCARD, x, y);

/* ---- The five layers of §10.1 (one diagram each) ---- */

/** Circuit diagram (§10.1.1): ψ into g, then h; no directed cycles. */
const layerCircuit = d => {
  const s = add(d, NT.STATE, 160, 340, { label: 'ψ' }), b = W(d, 260, 340);
  const g = add(d, NT.MORPHISM, 210, 250, { label: 'g', i: 2, o: 2 }), h = add(d, NT.MORPHISM, 260, 150, { label: 'h' });
  const o = W(d, 160, 150);
  wire(d, s, 0, g, 0); wire(d, b, 0, g, 1); wire(d, g, 0, o, 0); wire(d, g, 1, h, 0);
};
/** String diagram (§10.1.2): f's output fed back to its input round a cap and a cup — a loop. */
const layerString = d => {
  const c = add(d, NT.CUP, 230, 330), f = add(d, NT.MORPHISM, 200, 220, { label: 'f' }), k = add(d, NT.CAP, 230, 110);
  wire(d, c, 0, f, 0); wire(d, f, 0, k, 0); wire(d, c, 1, k, 1);
};
/** Doubled diagram (§10.1.3, (10.10)): a doubled f̂ with one output discarded. */
const layerDoubled = d => {
  const i = W(d, 200, 340, true), f = T(d, NT.MORPHISM, 200, 240, { label: 'f', o: 2 });
  const x = disc(d, 180, 140), o = W(d, 220, 140, true);
  wire(d, i, 0, f, 0); wire(d, f, 0, x, 0); wire(d, f, 1, o, 0);
};
/** Spider diagram (§10.1.4): one spider joining f's output to g and h — a "generalised wire". */
const layerSpider = d => {
  const i = W(d, 200, 380), f = add(d, NT.MORPHISM, 200, 310, { label: 'f' }), s = Z(d, 200, 230, 1, 2);
  const g = add(d, NT.MORPHISM, 150, 140, { label: 'g' }), h = add(d, NT.MORPHISM, 250, 140, { label: 'h' });
  wire(d, i, 0, f, 0); wire(d, f, 0, s, 0); wire(d, s, 0, g, 0); wire(d, s, 1, h, 0);
};
/** ZX-diagram (§10.1.5): only phase spiders. */
const layerZX = d => {
  const a = W(d, 150, 380), b = W(d, 250, 380);
  const z = Z(d, 150, 290, 1, 2, '\\pi/2'), x = X(d, 250, 210, 2, 1, '\\pi/4'), y = Z(d, 250, 120, 1, 1, '\\pi');
  const o = W(d, 150, 120);
  wire(d, a, 0, z, 0); wire(d, z, 0, o, 0); wire(d, z, 1, x, 0); wire(d, b, 0, x, 1); wire(d, x, 0, y, 0);
};

/* ---- CNOT as a Z and an X spider, with an X(π) error (PQP §9.4, (10.54)) ---- */

/** Options: inX — X(π) on the control input; outC/outT — on the control/target output;
 *  mid — on the leg between the spiders; zPhase/xPhase — phases on the two spiders. */
const cnotX = (o = {}) => d => {
  const a = W(d, 150, 430), b = W(d, 260, 430);
  let src = a;
  if (o.inX) { const p = X(d, 150, 370, 1, 1, 'π'); wire(d, a, 0, p, 0); src = p; }
  const z = Z(d, 150, 300, 1, 2, o.zPhase || ''); wire(d, src, 0, z, 0);
  const x = X(d, 260, 220, 2, 1, o.xPhase || '');
  let c = z;
  if (o.outC) { const p = X(d, 150, 190, 1, 1, 'π'); wire(d, z, 0, p, 0); c = p; }
  const oc = W(d, 150, 110); wire(d, c, 0, oc, 0);
  if (o.mid) { const p = X(d, 205, 260, 1, 1, 'π'); wire(d, z, 1, p, 0); wire(d, p, 0, x, 0); } else wire(d, z, 1, x, 0);
  wire(d, b, 0, x, 1);
  let t = x;
  if (o.outT) { const p = X(d, 260, 160, 1, 1, 'π'); wire(d, x, 0, p, 0); t = p; }
  const ot = W(d, 260, 110); wire(d, t, 0, ot, 0);
};

/* ---- Doubled pieces used more than once ---- */

/** ½ times the doubled cup: the Bell state as a density matrix. */
const bellPair = (d, x = 200, y = 340) => { const c = T(d, NT.CUP, x, y); num(d, '1/2', x + 130, y - 40); return c; };
/** Bob's half of a Bell pair when Aleks applies `aleks` (a builder on his wire returning its top) and discards. */
const bobsHalf = aleks => d => {
  const c = bellPair(d);
  const top = aleks ? aleks(d, c) : c;
  wire(d, top, 0, disc(d, 170, 120), 0);
};
const Xmeasure = d => { const i = W(d, 200, 340, true), h = T(d, NT.HADAMARD, 200, 260), m = dot(d, 200, 160, ['q'], ['c']); wire(d, i, 0, h, 0); wire(d, h, 0, m, 0); };
const twoStates = (a, b) => d => { add(d, NT.STATE, 170, 240, { label: a }); add(d, NT.STATE, 230, 240, { label: b }); };
const oneState = l => d => add(d, NT.STATE, 200, 240, { label: l });

const BELL = '\\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)';
const BELL_RHO = '\\frac{1}{2} (|00\\rangle + |11\\rangle)(\\langle 00| + \\langle 11|)';
const HALF_I = '\\frac{1}{2} I';

/** A sum document (Mix & Superpose Editor) over the given documents. */
function sum(name, mode, terms) {
  const s = DocumentStore.add(new SumDocument(name));
  s.mode = mode;
  for (const [doc, w] of terms) s.addTerm(doc.id, w);
  return s;
}

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp10-tour',
  anchor: 'playground',
  name: '10.0 The whole picture',
  description: 'One diagram for each layer of PQP §10.1 — circuit, string, doubled, spider and ZX — and the Bell '
    + 'state three ways: as a circuit, as a superposition of |00⟩ and |11⟩ in the Mix & Superpose Editor, and as a '
    + 'density matrix in the Numbers Editor. Switch the sum to Mix to see what the coherences were doing.',
  features: ['diagram-doc-select', 'node-box', 'node-cup', 'node-cap', 'node-z-spider', 'node-x-spider', 'diagram-thick',
    'node-discard', 'circuit-place-gates', 'circuit-control', 'link-circuit-diagram', 'mix-editor', 'mix-mode-superpose',
    'mix-mode-mix', 'mix-compare', 'mix-result', 'numbers-linked', 'numbers-state-vector-density', 'numbers-purity',
    'workspace-menu', 'workspace-mixed-states'],
  build() {
    const lc = diagram('Circuit diagram', layerCircuit);
    diagram('String diagram', layerString);
    diagram('Doubled diagram', layerDoubled);
    diagram('Spider diagram', layerSpider);
    diagram('ZX-diagram', layerZX);
    const bell = circuit('Bell pair', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0']);
    const s00 = diagram('|00⟩', twoStates('0', '0')), s11 = diagram('|11⟩', twoStates('1', '1'));
    const s = sum('Bell, as a sum', 'superpose', [[s00, '1/√2'], [s11, '1/√2']]);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: lc.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Circuit Editor', { docId: bell.id })),
      split('vertical', 0.5, leaf('Mix & Superpose Editor', { docId: s.id }),
        leaf('Numbers Editor', { docId: s.id, stateView: 'density' })));
  },
});

demos.push({
  id: 'pqp10-diagrams',
  anchor: 'sec-10-1',
  name: '10.1 The diagrams, layer by layer',
  description: 'One law for each layer of PQP §10.1: yanking (10.3); discarding a normalised doubled state gives 1 '
    + '(10.12); spider fusion (10.14); phases add when phase spiders of one colour meet (10.29); and a phase does '
    + 'not survive a measurement of its own colour (10.28). Each proof checks; open a step to see how.',
  features: ['proof-doc-select', 'proof-check', 'proof-step-strip', 'node-cup', 'node-cap', 'node-state', 'diagram-thick',
    'node-discard', 'node-z-spider', 'node-white-dot', 'diagram-leg-thin-thick', 'rule-yank', 'rule-fuse'],
  build() {
    const yank = proof('Yanking (10.3)', [
      { build: d => { const i = W(d, 140, 380), k = add(d, NT.CAP, 170, 280), c = add(d, NT.CUP, 230, 200), o = W(d, 260, 100);
        wire(d, i, 0, k, 0); wire(d, c, 0, k, 1); wire(d, c, 1, o, 0); } },
      { build: d => W(d, 200, 240), note: 'yanking (10.3)' },
    ]);
    proof('Discarding a normalised state (10.12)', [
      { build: d => { const s = T(d, NT.STATE, 200, 280, { label: '+' }); wire(d, s, 0, disc(d, 200, 180), 0); } },
      { build: d => num(d, '1', 200, 230), note: 'ψ̂ discarded is ⟨ψ|ψ⟩ = 1 (10.12)' },
    ]);
    proof('Spider fusion (10.14)', [
      { build: d => { const i = W(d, 200, 400), a = Z(d, 200, 320, 1, 2), b = Z(d, 160, 220, 1, 2);
        wire(d, i, 0, a, 0); wire(d, a, 0, b, 0);
        wire(d, b, 0, W(d, 120, 120), 0); wire(d, b, 1, W(d, 200, 120), 0); wire(d, a, 1, W(d, 260, 160), 0); } },
      { build: d => { const i = W(d, 200, 360), a = Z(d, 200, 260, 1, 3); wire(d, i, 0, a, 0);
        for (const [k, x] of [[0, 120], [1, 200], [2, 280]]) wire(d, a, k, W(d, x, 150), 0); }, note: 'spider fusion (10.14)' },
    ]);
    proof('Phases add (10.29)', [
      { build: d => { const i = W(d, 200, 360), a = Z(d, 200, 280, 1, 1, '\\alpha'), b = Z(d, 200, 180, 1, 1, '\\beta'); wire(d, i, 0, a, 0); wire(d, a, 0, b, 0); } },
      { build: d => { const i = W(d, 200, 340), a = Z(d, 200, 240, 1, 1, '\\alpha+\\beta'); wire(d, i, 0, a, 0); }, note: 'phase spider fusion (10.29)' },
    ]);
    proof('A phase does not survive measurement (10.28)', [
      { build: d => { const i = W(d, 200, 340, true), z = T(d, NT.Z_SPIDER, 200, 260, { label: '\\alpha' }), m = dot(d, 200, 160, ['q'], ['c']);
        wire(d, i, 0, z, 0); wire(d, z, 0, m, 0); } },
      { build: d => { const i = W(d, 200, 300, true), m = dot(d, 200, 200, ['q'], ['c']); wire(d, i, 0, m, 0); },
        note: 'a phase meeting a measurement of its colour is destroyed (10.28)' },
    ]);
    return split('horizontal', 0.62,
      leaf('Proof Editor', { proofId: yank.id, selected: 1 }),
      leaf('Rule Reference', {}));
  },
});

demos.push({
  id: 'pqp10-processes',
  anchor: 'sec-10-2',
  name: '10.2 Quantum processes',
  description: 'PQP §10.2: measuring is causal (10.31); Aleks cannot signal to Bob, whatever causal Φ he applies '
    + '(non-signalling, §10.2.1); half of a Bell pair is the maximally mixed state; and the maximally mixed state as a '
    + 'mix of |0⟩ and |1⟩, with its Bloch ball. The teleportation circuit, which measures and corrects, is here too.',
  features: ['proof-assumptions', 'proof-check', 'diagram-process-kind', 'diagram-leg-thin-thick', 'node-white-dot',
    'node-discard', 'circuit-measure', 'circuit-classical-control', 'circuit-outputs', 'mix-editor', 'mix-mode-mix',
    'mix-compare', 'numbers-linked', 'numbers-state-vector-density', 'numbers-bloch', 'numbers-purity', 'numbers-process'],
  build() {
    const ns = proof('Aleks cannot signal to Bob (§10.2.1)', [
      { build: d => { const r = proc(d, 200, 340, 'ρ', [], ['q', 'q']), p = proc(d, 170, 250, 'Φ', ['q'], ['q']);
        wire(d, r, 0, p, 0); wire(d, p, 0, disc(d, 170, 160), 0); } },
      { build: d => { const r = proc(d, 200, 340, 'ρ', [], ['q', 'q']); wire(d, r, 0, disc(d, 170, 250), 0); }, note: 'Φ is causal (10.31)' },
    ], { 'Φ': 'causal' });
    proof('Measuring is causal (10.31)', [
      { build: d => { const i = W(d, 200, 320, true), m = dot(d, 200, 240, ['q'], ['c']), del = dot(d, 200, 150, ['c'], []); wire(d, i, 0, m, 0); wire(d, m, 0, del, 0); } },
      { build: d => { const i = W(d, 200, 300, true); wire(d, i, 0, disc(d, 200, 200), 0); }, note: 'spider fusion: measure then delete is discard (10.21)' },
    ]);
    proof('Half a Bell pair is maximally mixed', [
      { build: bobsHalf(null) },
      { build: d => { dot(d, 200, 240, [], ['q']); num(d, '1/2', 320, 240); }, note: 'the discard bends round the cup: the unnormalised maximally mixed state' },
    ]);
    const z = diagram('|0⟩', oneState('0')), o = diagram('|1⟩', oneState('1'));
    const mm = sum('Maximally mixed, as a mix', 'mix', [[z, '1/2'], [o, '1/2']]);
    const tp = circuit('Teleportation', 3, [
      [0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'], [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'],
      [4, 0, 'measure'], [4, 1, 'measure'], [5, 1, 'ctrl'], [5, 2, 'X'], [6, 0, 'ctrl'], [6, 2, 'Z'],
    ], ['open', '0', '0']);
    tp.setOutput(0, 'discard'); tp.setOutput(1, 'discard'); tp._undoStack = [];
    return split('horizontal', 0.55,
      leaf('Proof Editor', { proofId: ns.id, selected: 1 }),
      split('vertical', 0.45, leaf('Mix & Superpose Editor', { docId: mm.id }),
        leaf('Numbers Editor', { docId: mm.id, stateView: 'density' })));
  },
});

demos.push({
  id: 'pqp10-laws',
  anchor: 'sec-10-3',
  name: '10.3 The laws',
  description: 'PQP §10.3 in the Playground’s numbers: complementarity (10.48); the κ-copy rule (10.56); CNOT twice is '
    + 'nothing (10.54); the π-commute rule (10.70), up to a global phase; colour change (10.66); strong '
    + 'complementarity (10.58), checked with numbers; and an X error spreading through a CNOT, step by step.',
  features: ['proof-check', 'proof-relation', 'node-z-spider', 'node-x-spider', 'node-hadamard', 'rewrite-hopf', 'rule-hopf',
    'rewrite-pi-copy', 'rule-picopy', 'rewrite-fuse', 'rule-fuse', 'rewrite-colour-change', 'rule-colour', 'rules-reference'],
  build() {
    const comp = proof('Complementarity (10.48)', [
      { build: d => { const i = W(d, 200, 360), z = Z(d, 200, 280, 1, 2), x = X(d, 200, 160, 2, 1); wire(d, i, 0, z, 0); wire(d, z, 0, x, 0); wire(d, z, 1, x, 1); } },
      { build: d => { const i = W(d, 200, 360), z = Z(d, 200, 280, 1, 0); X(d, 200, 160, 0, 1); wire(d, i, 0, z, 0); num(d, '1/2', 300, 220); },
        note: 'complementarity: no data flows from Z to X (10.48)' },
    ]);
    proof('The κ-copy rule (10.56)', [
      { build: d => { const s = X(d, 200, 300, 0, 1, 'π'), z = Z(d, 200, 200, 1, 2); wire(d, s, 0, z, 0); } },
      { build: d => { X(d, 170, 200, 0, 1, 'π'); X(d, 230, 200, 0, 1, 'π'); num(d, '1/√2', 300, 200); }, note: 'κ-copy: an X phase state copies through a Z spider (10.56)' },
    ]);
    proof('CNOT twice is nothing (10.54)', [
      { build: d => {
        const a = W(d, 150, 430), b = W(d, 250, 430);
        const z1 = Z(d, 150, 340, 1, 2), x1 = X(d, 250, 290, 2, 1), z2 = Z(d, 150, 200, 1, 2), x2 = X(d, 250, 150, 2, 1);
        wire(d, a, 0, z1, 0); wire(d, b, 0, x1, 1); wire(d, z1, 1, x1, 0); wire(d, z1, 0, z2, 0); wire(d, x1, 0, x2, 1); wire(d, z2, 1, x2, 0);
        wire(d, z2, 0, W(d, 150, 80), 0); wire(d, x2, 0, W(d, 250, 80), 0); num(d, '2', 340, 260); } },
      { build: d => { W(d, 150, 240); W(d, 250, 240); }, note: 'fuse, complementarity, fuse again (10.54)' },
    ]);
    proof('π-commute (10.70)', [
      { build: d => { const i = W(d, 200, 360), x = X(d, 200, 280, 1, 1, 'π'), z = Z(d, 200, 180, 1, 1, '\\alpha'); wire(d, i, 0, x, 0); wire(d, x, 0, z, 0); } },
      { build: d => { const i = W(d, 200, 360), z = Z(d, 200, 280, 1, 1, '-\\alpha'), x = X(d, 200, 180, 1, 1, 'π'); wire(d, i, 0, z, 0); wire(d, z, 0, x, 0); },
        relation: '≈', note: 'π-copy: the π passes through and negates α, up to a global phase (10.70)' },
    ]);
    proof('Colour change (10.66)', [
      { build: d => { const i = W(d, 200, 360), x = X(d, 200, 240, 1, 1, '\\alpha'); wire(d, i, 0, x, 0); } },
      { build: d => { const i = W(d, 200, 360), h1 = add(d, NT.HADAMARD, 200, 300), z = Z(d, 200, 220, 1, 1, '\\alpha'), h2 = add(d, NT.HADAMARD, 200, 140);
        wire(d, i, 0, h1, 0); wire(d, h1, 0, z, 0); wire(d, z, 0, h2, 0); }, note: 'colour change: H on every leg (10.66)' },
    ]);
    proof('Strong complementarity (10.58)', [
      { build: d => { const a = W(d, 150, 380), b = W(d, 250, 380), x = X(d, 200, 300, 2, 1), z = Z(d, 200, 200, 1, 2);
        wire(d, a, 0, x, 0); wire(d, b, 0, x, 1); wire(d, x, 0, z, 0); } },
      { build: d => { const a = W(d, 150, 380), b = W(d, 250, 380), z1 = Z(d, 150, 300, 1, 2), z2 = Z(d, 250, 300, 1, 2);
        const x1 = X(d, 150, 200, 2, 1), x2 = X(d, 250, 200, 2, 1);
        wire(d, a, 0, z1, 0); wire(d, b, 0, z2, 0); wire(d, z1, 0, x1, 0); wire(d, z1, 1, x2, 0); wire(d, z2, 0, x1, 1); wire(d, z2, 1, x2, 1); num(d, '√2', 330, 250); },
        note: 'strong complementarity (bialgebra), checked with numbers: there is no rewrite for it' },
    ]);
    proof('An X error spreads through a CNOT', [
      { build: cnotX({ inX: true }) },
      { build: cnotX({ outC: true, mid: true }), note: 'π-copy through the Z spider (10.68)' },
      { build: cnotX({ outC: true, xPhase: 'π' }), note: 'spider fusion (10.29)' },
      { build: cnotX({ outC: true, outT: true }), note: 'spider fusion (10.29), read backwards' },
    ]);
    return split('horizontal', 0.64,
      leaf('Proof Editor', { proofId: comp.id, selected: 1 }),
      leaf('Rule Reference', {}));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

const LAYERS = ['A circuit diagram (§10.1.1)', 'A string diagram (§10.1.2)', 'A doubled diagram (§10.1.3)',
  'A spider diagram (§10.1.4)', 'A ZX-diagram (§10.1.5)'];
const layerQ = (id, name, answer, explain, why) => ({
  kind: 'choice', id, label: `(a) Diagram ${name}`,
  question: `What is diagram **${name}**? Choose the first layer of PQP §10.1 (in the book’s order) that has everything it needs.`,
  options: LAYERS, answer, explain, why,
});

exercises.push({
  title: 'Five kinds of diagram',
  level: 1,
  summary: 'Sort five diagrams into PQP’s layers (§10.1): circuit, string, doubled, spider, ZX.',
  features: ['diagram-doc-select', 'exercise-choice', 'exercise-submit', 'exercise-statement'],
  statement: 'PQP §10.1 tells the book’s story as a sequence of diagram languages, each one adding something to '
    + 'the one before: **circuit** diagrams (no directed cycles), **string** diagrams (cups and caps, so wires can '
    + 'bend back), **doubled** diagrams (thick wires and discarding), **spider** diagrams (wires that join any '
    + 'number of ends) and **ZX**-diagrams (made only of phase spiders, Z and X).\n\n'
    + '- (a) The starter has five diagrams, **A** to **E** (choose them in the Diagram Editor’s menu). For each, answer the question below: the first layer, in that order, that has every piece it uses.\n'
    + '- (b) Diagram A is not a circuit diagram. Why not? Answer the last question.',
  done: 'All six questions are answered.',
  checks: [
    layerQ('a', 'A', 1, 'The cap and cup feed f’s output back into its input: a loop, which a circuit cannot have.',
      ['It has a cap and a cup in it.', null, 'Its wires are thin: nothing is doubled.', 'It has no spiders.', 'It has a box f, not just spiders.']),
    layerQ('b', 'B', 4, 'Every piece is a Z or an X spider with a phase: that is a ZX-diagram (it is also a spider diagram, but ZX is what it is made of).',
      ['Spiders with several legs are not boxes of a circuit in PQP’s sense; look at what the pieces are.', 'There is no cup or cap.', 'Nothing is thick.', 'Close: but these spiders have phases and come in two colours.', null]),
    layerQ('c', 'C', 0, 'A state and two boxes, wired upwards with no loops: a circuit diagram.',
      [null, 'There is no cup or cap.', 'Nothing is thick.', 'There is no spider.', 'There are boxes, not only spiders.']),
    layerQ('d', 'D', 2, 'A thick (doubled) box with one output discarded is PQP’s general form (10.10) of a doubled diagram.',
      ['Thick wires and ⏚ are not in a circuit of single processes.', 'There is no cup or cap.', null, 'Discarding is a (bastard) spider in PQP (10.21), but the layer that brings ⏚ is earlier.', 'There is a box f.']),
    layerQ('e', 'E', 3, 'The green dot joins f’s output to both g and h: a “generalised wire” with three ends, a spider (10.13).',
      ['A wire with three ends is not a circuit wire.', 'Cups and caps have two ends each; this has three.', 'Nothing is thick.', null, 'It has boxes f, g and h as well as the spider.']),
    { kind: 'choice', id: 'why', label: '(b) Why A is not a circuit',
      question: 'Why is diagram A not a circuit diagram (§10.1.1)?',
      options: [
        'Because it contains a box with a label.',
        'Because it has a directed cycle: following the wires upwards, f’s output comes back round into f’s own input, so there is no way to order it into time steps.',
        'Because it has no inputs or outputs.',
        'Because the cup is not normalised.',
      ],
      answer: 1,
      explain: 'Circuits are exactly the diagrams with no directed cycles, which is what lets them be read as time steps (p. 685). The loop is the trace (Chapter 4), a string diagram.',
      why: ['Circuits have labelled boxes too.', null, 'A number (a diagram with no legs) can be a circuit: a state then an effect, say.', 'Normalisation has nothing to do with being a circuit.'] },
  ],
  ungraded: [],
  build() {
    const a = diagram('A', layerString);
    diagram('B', layerZX); diagram('C', layerCircuit); diagram('D', layerDoubled); diagram('E', layerSpider);
    return withExercise(leaf('Diagram Editor', { docId: a.id, orientation: 'pqp', view: { fitted: true } }));
  },
});

exercises.push({
  title: 'One state, five ways',
  level: 1,
  summary: 'The Bell state as a circuit, a ZX-diagram, a Dirac formula, a density matrix and a superposition.',
  features: ['circuit-place-gates', 'circuit-control', 'circuit-inputs', 'diagram-add-node', 'diagram-draw-wire',
    'node-z-spider', 'node-x-spider', 'node-scalar', 'node-cup', 'diagram-thick', 'dirac-linked', 'dirac-input', 'dirac-verify',
    'mix-editor', 'mix-mode-superpose', 'mix-mode-mix', 'mix-compare', 'numbers-linked', 'numbers-state-vector-density',
    'numbers-purity', 'exercise-submit', 'exercise-choice'],
  statement: 'The point of PQP Chapter 10 is that one process can be written in many languages. Take the Bell state '
    + '$\\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$ (PQP’s $B_0$, p. 701).\n\n'
    + '- (a) **As a circuit**: in **Bell circuit** (both inputs are |0⟩), put H on the top wire, then a CNOT.\n'
    + '- (b) **In Dirac notation**: write its formula in the Dirac Formula Editor (linked to **Bell circuit**) and Verify it.\n'
    + '- (c) **As a ZX-diagram**: in **Bell as spiders**, draw it with spiders and numbers only — no cups, states or boxes.\n'
    + '- (d) **As a density matrix**: in **Bell, doubled**, draw $|B_0\\rangle\\langle B_0|$ with thick (doubled) pieces.\n'
    + '- (e) **As a superposition**: in the Mix & Superpose Editor, **Bell as a sum** has the terms |00⟩ and |11⟩. Give them the weights that make the Bell state, look at it in the Numbers Editor (as ρ), then switch the mode to **Mix** and answer the question below.',
  done: 'Your circuit, formula, ZX-diagram and density matrix are the Bell state, and you have answered the question.',
  checks: [
    { kind: 'diagram', doc: 'Bell circuit', equals: BELL, label: '(a) “Bell circuit” makes the Bell state' },
    { kind: 'formula', doc: 'Bell circuit', label: '(b) A formula of yours is the Bell state' },
    { kind: 'diagram', doc: 'Bell as spiders', equals: BELL, nodes: { cup: [], state: [], morphism: [] }, label: '(c) “Bell as spiders” is the Bell state, from spiders and numbers' },
    { kind: 'diagram', doc: 'Bell, doubled', equals: BELL_RHO, label: '(d) “Bell, doubled” is |B₀⟩⟨B₀|' },
    { kind: 'choice', id: 'mix', label: '(e) Superposed or mixed',
      question: 'With the weights 1/√2 the sum is the Bell state. Switch **Bell as a sum** to Mix, with weights ½ and ½. What changes in its density matrix?',
      options: [
        'Nothing: a mix and a superposition of the same states are the same.',
        'The two corner entries |00⟩⟨11| and |11⟩⟨00| (the coherences) disappear: what is left is ½|00⟩⟨00| + ½|11⟩⟨11|, perfectly correlated bits but no longer entangled, with purity ½.',
        'The diagonal changes: |01⟩ and |10⟩ become possible.',
        'It is no longer normalised.',
      ],
      answer: 1,
      explain: 'Superposing adds before doubling, so the cross terms survive; mixing doubles first and adds after, so they do not. The diagonal (the probabilities of 00 and 11) is the same either way.',
      why: ['Compare the two matrices: the corners differ.', null, 'The probabilities of each outcome are the same in both: only 00 and 11 occur.', 'With weights ½ and ½ the mix has trace 1.'] },
  ],
  ungraded: ['(e) the weights in the Mix & Superpose Editor'],
  build() {
    const c = circuit('Bell circuit', 2, [], ['0', '0']);
    diagram('Bell as spiders', () => {}); diagram('Bell, doubled', () => {});
    const s00 = diagram('|00⟩', twoStates('0', '0')), s11 = diagram('|11⟩', twoStates('1', '1'));
    const s = sum('Bell as a sum', 'superpose', [[s00, '1'], [s11, '1']]);
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Dirac Formula Editor', { docId: c.id, autoGenerate: false })),
      split('horizontal', 0.5, leaf('Mix & Superpose Editor', { docId: s.id }), leaf('Numbers Editor', { docId: s.id, stateView: 'density' }))));
  },
});

const LAWS = ['Spider fusion, phases adding (10.14), (10.29)', 'Complementarity (10.48)', 'The κ-copy rule (10.56)',
  'Causality (10.31)', 'A phase does not survive measurement (10.28)', 'Yanking (10.3)'];
const lawQ = (k, answer, explain, why) => ({
  kind: 'choice', id: `p${k}`, label: `(a) Proof ${k}`, question: `Which law is the step of **Proof ${k}**?`,
  options: LAWS, answer, explain, why,
});
const lawWhy = (right, notes) => LAWS.map((_, i) => (i === right ? null : notes[i] || 'Look at which pieces meet in the first diagram, and what is left in the second.'));

exercises.push({
  title: 'Which law is it?',
  level: 1,
  summary: 'Five one-step proofs from PQP §10.1–10.3: name the law each one uses.',
  features: ['proof-doc-select', 'proof-check', 'proof-rule-note', 'rules-reference', 'rules-use-for-step', 'exercise-choice', 'exercise-submit'],
  statement: 'PQP Chapter 10 lists the laws of the whole book in one place. The starter has five proofs, **Proof 1** to '
    + '**Proof 5** (the Proof Editor’s menu), each one checked step with no rule named.\n\n'
    + '- (a) For each, answer the question below: which law is it?\n'
    + '- (b) Then name it in the proof: write the law (with its equation number) in the step’s **rule…** box, or pick it from the Rule Reference (📖) where it is there.',
  done: 'All five are named, in the questions and in the proofs.',
  checks: [
    lawQ(1, 4, 'A Z phase meets a Z (white-dot) measurement and is gone: (10.28).', lawWhy(4, { 0: 'Nothing fuses into one spider here: the measurement is still there, the phase is not.', 3: 'Causality is about discarding; here the output is measured.' })),
    lawQ(2, 1, 'A Z spider and an X spider joined by two wires come apart (times ½ in the Playground’s numbers): (10.48).', lawWhy(1, { 0: 'Fusion needs spiders of the same colour.', 2: 'There is no state being copied.' })),
    lawQ(3, 2, 'An X state with phase π goes into a Z spider and comes out as two copies: (10.56).', lawWhy(2, { 0: 'The X state does not fuse with the Z spider: they have different colours.', 1: 'Complementarity has two wires between the spiders; here there is one.' })),
    lawQ(4, 0, 'Two Z spiders on one wire become one, and their phases add: (10.29).', lawWhy(0, { 4: 'Nothing is measured here.' })),
    lawQ(5, 3, 'A doubled unitary, then discarding, is just discarding: (10.31).', lawWhy(3, { 4: 'Nothing is measured: ⏚ is discarding.', 5: 'There is no cup or cap.' })),
    ...[1, 2, 3, 4, 5].map(k => ({ kind: 'proof', proof: `Proof ${k}`, status: 'ok', notes: true, label: `(b) Proof ${k} names its rule, and still checks` })),
  ],
  ungraded: [],
  build() {
    const p1 = proof('Proof 1', [
      { build: d => { const i = W(d, 200, 340, true), z = T(d, NT.Z_SPIDER, 200, 260, { label: '\\alpha' }), m = dot(d, 200, 160, ['q'], ['c']); wire(d, i, 0, z, 0); wire(d, z, 0, m, 0); } },
      { build: d => { const i = W(d, 200, 300, true), m = dot(d, 200, 200, ['q'], ['c']); wire(d, i, 0, m, 0); } },
    ]);
    proof('Proof 2', [
      { build: d => { const i = W(d, 200, 360), z = Z(d, 200, 280, 1, 2), x = X(d, 200, 160, 2, 1); wire(d, i, 0, z, 0); wire(d, z, 0, x, 0); wire(d, z, 1, x, 1); } },
      { build: d => { const i = W(d, 200, 360), z = Z(d, 200, 280, 1, 0); X(d, 200, 160, 0, 1); wire(d, i, 0, z, 0); num(d, '1/2', 300, 220); } },
    ]);
    proof('Proof 3', [
      { build: d => { const s = X(d, 200, 300, 0, 1, 'π'), z = Z(d, 200, 200, 1, 2); wire(d, s, 0, z, 0); } },
      { build: d => { X(d, 170, 200, 0, 1, 'π'); X(d, 230, 200, 0, 1, 'π'); num(d, '1/√2', 300, 200); } },
    ]);
    proof('Proof 4', [
      { build: d => { const i = W(d, 200, 360), a = Z(d, 200, 280, 1, 1, '\\pi/4'), b = Z(d, 200, 180, 1, 1, '\\pi/4'); wire(d, i, 0, a, 0); wire(d, a, 0, b, 0); } },
      { build: d => { const i = W(d, 200, 340), a = Z(d, 200, 240, 1, 1, '\\pi/2'); wire(d, i, 0, a, 0); } },
    ]);
    proof('Proof 5', [
      { build: d => { const i = W(d, 200, 320, true), h = T(d, NT.HADAMARD, 200, 240); wire(d, i, 0, h, 0); wire(d, h, 0, disc(d, 200, 150), 0); } },
      { build: d => { const i = W(d, 200, 300, true); wire(d, i, 0, disc(d, 200, 200), 0); } },
    ]);
    return withExercise(split('horizontal', 0.62,
      leaf('Proof Editor', { proofId: p1.id, selected: 1 }), leaf('Rule Reference', {})));
  },
});

exercises.push({
  title: 'From formulas to pictures',
  level: 2,
  summary: 'Four processes given in Dirac notation: draw each one as a doubled diagram.',
  features: ['diagram-doc-select', 'diagram-add-node', 'diagram-draw-wire', 'diagram-thick', 'node-white-dot', 'diagram-leg-thin-thick',
    'node-discard', 'node-hadamard', 'node-scalar', 'node-state', 'dirac-linked', 'dirac-input', 'dirac-verify', 'dirac-familiar-pqp',
    'numbers-process', 'exercise-submit', 'exercise-choice'],
  statement: 'In the familiar notation a process is written $\\rho \\mapsto \\dots$ (a channel, PQP’s doubled process); '
    + 'a classical output is written as the diagonal $|i\\rangle\\langle i|$. Draw each of these in its diagram, using '
    + 'thick pieces, white dots and ⏚ (PQP §10.2.3). Check each with the Dirac Formula Editor: type the formula and Verify.\n\n'
    + '- (a) **Decoherence**: $\\rho \\mapsto \\sum_i |i\\rangle\\langle i|\\rho|i\\rangle\\langle i|$, quantum in, quantum out.\n'
    + '- (b) **Measure in the X basis**: $\\rho \\mapsto \\sum_i (\\langle i|H\\rho H|i\\rangle)\\, |i\\rangle\\langle i|$ with a **classical** output. The PQP form is $\\sum_i |i\\rangle \\otimes \\widehat{\\langle i| H}$: the unhatted $|i\\rangle$ is the classical wire.\n'
    + '- (c) **Measure and prepare**: $\\rho \\mapsto (\\langle 0|\\rho|0\\rangle)\\,|+\\rangle\\langle +| + (\\langle 1|\\rho|1\\rangle)\\,|-\\rangle\\langle -|$: Aleks measures in Z, and Bob prepares |+⟩ or |−⟩ according to the result.\n'
    + '- (d) **One-time pad**: $\\rho \\mapsto \\tfrac14(\\rho + X\\rho X + Z\\rho Z + XZ\\rho ZX)$, a random Pauli applied with a key nobody else has. Find a much simpler diagram for it, then answer the question below.',
  done: 'All four diagrams are their processes, and you have answered the question.',
  checks: [
    { kind: 'diagram', doc: 'Decoherence', equals: '\\rho \\mapsto \\sum_i |i\\rangle\\langle i|\\rho|i\\rangle\\langle i|', label: '(a) “Decoherence” is decoherence' },
    { kind: 'diagram', doc: 'Measure in the X basis', equals: '\\sum_i |i\\rangle \\otimes \\widehat{\\langle i| H}', label: '(b) “Measure in the X basis” measures in X, with a classical output' },
    { kind: 'diagram', doc: 'Measure and prepare', equals: '\\rho \\mapsto (\\langle 0|\\rho|0\\rangle) |+\\rangle\\langle +| + (\\langle 1|\\rho|1\\rangle) |-\\rangle\\langle -|', label: '(c) “Measure and prepare” is that process' },
    { kind: 'diagram', doc: 'One-time pad', equals: '\\rho \\mapsto \\frac{1}{4}(\\rho + X\\rho X + Z\\rho Z + XZ\\rho ZX)', label: '(d) “One-time pad” is that process' },
    { kind: 'choice', id: 'pad', label: '(d) What the eavesdropper sees',
      question: 'Your diagram for (d) is simpler than the formula. What does it say about what someone without the key receives?',
      options: [
        'A copy of ρ, rotated by a Pauli she can guess.',
        'Nothing at all: the output is the number 0.',
        'The state ρ is discarded and the maximally mixed state ½I is prepared in its place: whatever ρ was, she gets the same thing, so she learns nothing about it.',
        'The decoherence of ρ: she learns its diagonal.',
      ],
      answer: 2,
      explain: 'Averaging over the four Paulis is ρ ↦ tr(ρ)·½I: discard, then the maximally mixed state. With the key, Bob undoes the Pauli; without it, there is nothing left of ρ to see.',
      why: ['With all four Paulis equally likely, nothing of ρ survives the average.', 'It is still a normalised state: the process is causal.', null, 'The X and Z terms together wash out the diagonal too.'] },
  ],
  ungraded: [],
  build() {
    const a = diagram('Decoherence', () => {});
    diagram('Measure in the X basis', () => {}); diagram('Measure and prepare', () => {}); diagram('One-time pad', () => {});
    return withExercise(split('vertical', 0.6,
      leaf('Diagram Editor', { docId: a.id, orientation: 'pqp' }),
      split('horizontal', 0.5, leaf('Dirac Formula Editor', { docId: a.id, autoGenerate: false }), leaf('Numbers Editor', { docId: a.id }))));
  },
});

exercises.push({
  title: 'From pictures to formulas',
  level: 2,
  summary: 'Three doubled processes, drawn: write each one in Dirac notation.',
  features: ['dirac-linked', 'dirac-input', 'dirac-verify', 'dirac-generate', 'dirac-familiar-pqp', 'circuit-measure',
    'circuit-classical-control', 'circuit-outputs', 'exercise-submit', 'exercise-choice'],
  statement: 'The other direction. Each of these is given as a picture; write its formula in the Dirac Formula Editor '
    + '(choose the document in its menu) and Verify it. Either notation will do: familiar, $\\rho \\mapsto \\dots$, or '
    + 'PQP’s, with hats on doubled pieces. Write it yourself before you press Generate.\n\n'
    + '- (a) **P**: discard the input, then prepare |+⟩.\n'
    + '- (b) **Q**: a Bell pair, $\\tfrac12$ times a doubled cup, with its left half discarded. What is left is a state of one qubit.\n'
    + '- (c) **R** (a circuit): the top qubit is measured, the result classically controls an X on the bottom qubit, and the measured bit is then discarded. The input is two qubits, the output one. (Hint: the familiar form is a sum of two terms $K_i \\rho K_i^\\dagger$, one for each result.)\n'
    + '- (d) Now press Generate on the measurement in **S**. Its familiar form is the same as decoherence’s. Answer the question below.',
  done: 'Your formulas for P, Q and R verify, and you have answered the question.',
  checks: [
    { kind: 'formula', doc: 'P', label: '(a) A formula of yours is P' },
    { kind: 'formula', doc: 'Q', label: '(b) A formula of yours is Q' },
    { kind: 'formula', doc: 'R', label: '(c) A formula of yours is R' },
    { kind: 'choice', id: 's', label: '(d) Measurement and decoherence',
      question: 'Measuring (thick in, thin out) and decohering (thick in, thick out) have the same familiar formula $\\rho \\mapsto \\sum_i |i\\rangle\\langle i|\\rho|i\\rangle\\langle i|$. Why, and what tells them apart?',
      options: [
        'They are the same process; the Playground only draws them differently.',
        'The familiar notation writes a classical value as the diagonal density matrix |i⟩⟨i|, so a classical wire looks like a decohered quantum one. The diagrams (thin or thick wire) and PQP’s formulas (|i⟩ or a hatted piece) keep the two types apart.',
        'The formula is wrong for measurement: a measurement gives a number, not a matrix.',
        'They differ by a factor of 2, which the formula leaves out.',
      ],
      answer: 1,
      explain: 'PQP keeps classical and quantum systems as different types (thin and thick, §10.2). Density matrices embed classical data as diagonal matrices, which is why both have the same ρ ↦ … form; the types are what you can do next (copy a classical wire, but not a quantum one).',
      why: ['They have different output types: you can copy the classical one with a white dot, and not the quantum one.', null, 'A measurement outputs a classical system, written as a probability distribution: the diagonal.', 'There is no factor between them.'] },
  ],
  ungraded: [],
  build() {
    const p = diagram('P', d => { const i = W(d, 200, 320, true); wire(d, i, 0, disc(d, 200, 250), 0); T(d, NT.STATE, 200, 160, { label: '+' }); });
    diagram('Q', bobsHalf(null));
    const r = circuit('R', 2, [[0, 0, 'measure'], [1, 0, 'ctrl'], [1, 1, 'X']], []);
    r.setOutput(0, 'discard'); r._undoStack = [];
    diagram('S', d => { const i = W(d, 200, 300, true), m = dot(d, 200, 200, ['q'], ['c']); wire(d, i, 0, m, 0); });
    return withExercise(split('vertical', 0.55,
      leaf('Diagram Editor', { docId: p.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Dirac Formula Editor', { docId: p.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'Find the mistake',
  level: 2,
  summary: 'A four-step ZX proof that an X error spreads through a CNOT; one step is wrong. Find it and fix it.',
  features: ['proof-goal', 'proof-check', 'proof-edit-step', 'proof-step-strip', 'node-z-spider', 'node-x-spider', 'diagram-label',
    'rewrite-fuse', 'rule-fuse', 'rewrite-pi-copy', 'rule-picopy', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'In ZX, CNOT is a Z spider (the control) joined to an X spider (the target), PQP §9.4 and p. 702. The '
    + 'proof **An X error spreads through a CNOT** claims that an X (an X spider with phase π) on the control before '
    + 'the CNOT is the same as an X on **both** wires after it. Its four steps name their rules, but the checker '
    + 'marks two arrows red.\n\n'
    + '- (a) Find the step that is drawn wrongly. Fix that diagram (click it in the step strip and edit it) so that every step checks, and its rule is right. The first and last diagrams are locked.\n'
    + '- (b) Answer the question below: what was the mistake?',
  done: 'The proof is solved, and you have answered the question.',
  mayFail: ['An X error spreads through a CNOT'],
  checks: [
    { kind: 'goal', proof: 'An X error spreads through a CNOT', label: '(a) The proof is solved: every step checks' },
    { kind: 'choice', id: 'err', label: '(b) The mistake',
      question: 'What was wrong with the red step?',
      options: [
        'The π-copy at D₂ should have put only one X(π) on the Z spider’s outputs.',
        'The final diagram is wrong: an X on the control does not reach the target.',
        'At D₃ the X(π) was fused into the green Z spider. Spiders fuse only with spiders of their own colour (10.14), (10.29): the π belongs in the red X spider it touches.',
        'At D₃ the phase should be −π, not π.',
      ],
      answer: 2,
      explain: 'Fusion joins spiders of one colour, adding their phases. The X(π) on the middle leg touches both spiders, but only the red one can absorb it. A Z spider with phase π is a Z gate, a different error.',
      why: ['π-copy puts a copy on every other leg of the Z spider: both outputs.', 'The claim is true: X errors on the control spread to the target (the proof is fixable).', null, 'π and −π are the same phase (they differ by 2π).'] },
  ],
  ungraded: [],
  build() {
    const p = richProof('An X error spreads through a CNOT', { given: cnotX({ inX: true }), goal: cnotX({ outC: true, outT: true }), minSteps: 2 });
    const mk = b => { const d = new DiagramDocument('step'); b(d); return d; };
    p.insertDiagram(mk(cnotX({ outC: true, mid: true })), 1);
    p.insertDiagram(mk(cnotX({ outC: true, zPhase: 'π' })), 2);   // the mistake: the π fused into the wrong colour
    for (const st of p.steps) st.source = null;
    [[1, 'π-copy through the Z spider (10.68)'], [2, 'spider fusion (10.29)'], [3, 'spider fusion (10.29), read backwards']]
      .forEach(([i, n]) => { p.steps[i].relation = '='; p.steps[i].note = n; });
    p._undoStack = [];
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 2 }));
  },
});

exercises.push({
  title: 'Which processes are causal?',
  level: 2,
  summary: 'Sort five processes by causality (10.31) with the Numbers Editor, and prove one is causal.',
  features: ['numbers-linked', 'numbers-process', 'diagram-doc-select', 'proof-goal', 'proof-add-step', 'proof-rule-note', 'proof-check',
    'node-white-dot', 'node-discard', 'rewrite-fuse', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'A process is **causal** if discarding its outputs is the same as discarding its inputs, (10.31): if the '
    + 'output is thrown away, the process may as well not have happened (§10.2.1). Quantum processes that can be '
    + 'done with certainty are causal; post-selections are not (p. 698).\n\n'
    + '- (a) The diagrams **A** to **E** are processes. Look at each in the Numbers Editor: it shows the doubled matrix and a causal / not causal badge. Answer the first question.\n'
    + '- (b) Prove that measuring and then encoding (decoherence) is causal, in the proof **Measure, then encode, is causal**: one or two steps, each naming its rule.\n'
    + '- (c) Answer the second question.',
  done: 'The proof is solved and both questions are answered.',
  checks: [
    { kind: 'choice', id: 'causal', label: '(a) The causal ones',
      question: 'Which of A–E are causal? Tick all that are.',
      options: [
        'A: a doubled H',
        'B: measure in Z (classical output)',
        'C: post-select ⟨0|, then prepare |0⟩',
        'D: test for |+⟩ (the doubled effect ⟨+|)',
        'E: discard, then prepare ½ × the white dot (the maximally mixed state)',
      ],
      answer: [0, 1, 4],
      explain: 'A is a doubled unitary, B a measurement and E discard-and-prepare a normalised state: each, discarded, is ⏚. C and D succeed only sometimes: discarding C’s output leaves ⟨0|ρ|0⟩, not tr ρ.',
      why: [null, null, 'Discard its output: you get ⟨0|ρ|0⟩, which is not tr ρ for every ρ.', 'An effect other than ⏚ is never causal: discarding its (no) outputs leaves the effect itself.', null] },
    { kind: 'goal', proof: 'Measure, then encode, is causal', label: '(b) The proof is solved' },
    { kind: 'choice', id: 'why', label: '(c) Why post-selection is not causal',
      question: 'Post-selecting on ⟨0| is a perfectly good cq-map (10.30). Why can it not be a quantum process, one that happens with certainty?',
      options: [
        'Because it is not linear.',
        'Because it only happens with probability ⟨0|ρ|0⟩: if it were causal, throwing away its output would always give 1, and with it one could make Bob’s side depend on what Aleks chose, which non-signalling (§10.2.1) forbids.',
        'Because ⟨0| is not normalised.',
        'Because it has no classical output.',
      ],
      answer: 1,
      explain: 'Causality says discarding the output leaves ⏚: the process happened for sure. A post-selection happens only with some probability, and that probability depends on the input.',
      why: ['It is linear, like every cq-map.', null, '⟨0|0⟩ = 1: it is normalised.', 'Doubled unitaries have no classical output, and are causal.'] },
  ],
  ungraded: [],
  build() {
    const a = diagram('A', d => { const i = W(d, 200, 320, true), h = T(d, NT.HADAMARD, 200, 230); wire(d, i, 0, h, 0); wire(d, h, 0, W(d, 200, 140, true), 0); });
    diagram('B', d => { const i = W(d, 200, 300, true), m = dot(d, 200, 200, ['q'], ['c']); wire(d, i, 0, m, 0); });
    diagram('C', d => { const i = W(d, 200, 340, true), e = T(d, NT.EFFECT, 200, 260, { label: '0' }); wire(d, i, 0, e, 0); T(d, NT.STATE, 200, 160, { label: '0' }); });
    diagram('D', d => { const i = W(d, 200, 300, true), e = T(d, NT.EFFECT, 200, 200, { label: '+' }); wire(d, i, 0, e, 0); });
    diagram('E', d => { const i = W(d, 200, 320, true); wire(d, i, 0, disc(d, 200, 250), 0); dot(d, 200, 160, [], ['q']); num(d, '1/2', 300, 200); });
    const mc = richProof('Measure, then encode, is causal', {
      given: d => { const i = W(d, 200, 380, true), m = dot(d, 200, 300, ['q'], ['c']), e = dot(d, 200, 220, ['c'], ['q']);
        wire(d, i, 0, m, 0); wire(d, m, 0, e, 0); wire(d, e, 0, disc(d, 200, 140), 0); },
      goal: d => { const i = W(d, 200, 300, true); wire(d, i, 0, disc(d, 200, 200), 0); },
    });
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: a.id, orientation: 'pqp', view: { fitted: true } }), leaf('Numbers Editor', { docId: a.id })),
      leaf('Proof Editor', { proofId: mc.id, selected: 0 })));
  },
});

/* No-broadcasting (PQP (10.36)–(10.37), p. 697–698): hypotheses and premise, drawn in the doubled picture. */
const tw = (d, x = 200, y = 220) => W(d, x, y, true);
const delta = side => d => {
  const i = tw(d, 200, 340), D = proc(d, 200, 250, 'Δ', ['q'], ['q', 'q']); wire(d, i, 0, D, 0);
  if (side === 'l') { wire(d, D, 0, disc(d, 180, 160), 0); wire(d, D, 1, tw(d, 220, 160), 0); }
  if (side === 'r') { wire(d, D, 1, disc(d, 220, 160), 0); wire(d, D, 0, tw(d, 180, 160), 0); }
};

exercises.push({
  title: 'No-broadcasting',
  level: 2,
  summary: 'PQP’s four-line proof that no process broadcasts (10.36)–(10.37), as a strict proof by contradiction.',
  features: ['proof-form-contradiction', 'proof-strict', 'proof-hypotheses', 'proof-premises', 'rule-hyp', 'proof-add-step',
    'proof-rule-note', 'diagram-process-kind', 'node-discard', 'proof-goal', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'A **broadcasting** process Δ would take one quantum system to two, so that each output alone, with the '
    + 'other discarded, is the input again: (10.36). PQP §10.2.2 shows there is none. The left half of (10.36) says '
    + 'that Δ with its left output discarded is the identity; the identity is pure, so by the separation result '
    + '(10.34)–(10.35) Δ itself must be a state ρ beside a plain wire, (10.37). The right half of (10.36) then gives a '
    + 'contradiction (p. 698).\n\n'
    + '- (a) Prove it in the proof **No-broadcasting** (*strict*: every step is a rule, here only by hypothesis). The hypotheses: H₁ and H₂ are the two halves of (10.36), H₃ is (10.37). Start from the plain wire, and reach the premise that cannot hold.\n'
    + '- (b) Answer the questions below.',
  done: 'The contradiction is reached and both questions are answered.',
  checks: [
    { kind: 'goal', proof: 'No-broadcasting', label: '(a) The contradiction is reached' },
    { kind: 'choice', id: 'pure', label: '(b) Where purity is used',
      question: 'The proof never draws anything to do with purity. Where does “the identity is pure” come in?',
      options: [
        'In H₂: discarding the right output only works for pure processes.',
        'It is not needed: the argument works for any process.',
        'In H₃: Δ separates as ρ beside a wire only because the map left when one output is discarded, the identity, is pure (10.34)–(10.35). For a classical bit the same steps would fail, and indeed bits can be copied.',
        'In the premise: discarding is pure.',
      ],
      answer: 2,
      explain: 'H₃ packs PQP’s separation result: if a cq-map’s reduced map is pure, the map is that pure map beside a state. That is where the quantum-ness lives; copying classical data (a white dot) is fine.',
      why: ['H₂ is just what broadcasting means.', 'Classical bits can be broadcast (copied), so something about quantum systems must be used.', null, 'Discarding is impure: it does not come from doubling anything (p. 689).'] },
    { kind: 'choice', id: 'tele', label: '(b) No-broadcasting in teleportation',
      question: 'In teleportation (open the demo 10.2), Bob ends with Aleks’s state. Which step makes sure Aleks is not left with a copy too?',
      options: [
        'The Bell pair being shared beforehand.',
        'Bob’s corrections.',
        'Aleks’s Bell measurement: it turns his two qubits into classical bits, so nothing quantum of ψ stays with him.',
        'Nothing: Aleks keeps a copy, but cannot read it.',
      ],
      answer: 2,
      explain: 'Measuring destroys Aleks’s quantum systems: what he keeps is two classical bits, which say nothing about ψ (each outcome is equally likely). That is how teleportation moves a state without broadcasting it.',
      why: ['The pair is shared before ψ is involved.', 'The corrections act only on Bob’s qubit.', null, 'If he kept a copy, the process would broadcast, which the proof forbids.'] },
  ],
  ungraded: [],
  build() {
    const p = richProof('No-broadcasting', {
      form: 'contradiction', strict: true, given: d => tw(d),
      hypotheses: [[delta('l'), d => tw(d)], [delta('r'), d => tw(d)], [delta(null), d => { proc(d, 160, 220, 'ρ', [], ['q']); tw(d, 240, 220); }]],
      premises: [{ name: 'Something gets through', text: 'the plain wire is not “discard, then prepare ρ”: that would send every input to the same ρ',
        lhs: d => tw(d), rhs: d => { disc(d, 200, 290); proc(d, 200, 160, 'ρ', [], ['q']); } }],
    });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Design a protocol: entanglement swapping',
  level: 3,
  summary: 'Two Bell pairs, 0–1 and 2–3. Using only local gates, measurement and classical control, entangle 0 with 3.',
  features: ['circuit-place-gates', 'circuit-control', 'circuit-measure', 'circuit-classical-control', 'circuit-outputs',
    'gate-h', 'gate-x', 'gate-z', 'numbers-linked', 'numbers-state-vector-density', 'numbers-purity', 'exercise-submit', 'exercise-choice'],
  statement: 'Aleks holds qubits 0 and 1; Bob holds 2 and 3. The starter circuit **Swap** prepares a Bell pair on 0–1 and '
    + 'another on 2–3 (H, then CNOT, PQP p. 701). Qubits 1 and 2 end discarded (⏚).\n\n'
    + 'Design the rest so that qubits **0 and 3** end in the Bell state $\\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$, '
    + 'although they never met. The rules: **no quantum gate may act on qubits from both halves**, except that qubits 1 '
    + 'and 2 meet at a measuring station in the middle (any gates on 1 and 2 together are allowed, then measurement); '
    + 'qubit 3 may be corrected by gates **classically controlled** by the bits measured there. (The checker cannot '
    + 'see these rules: keep to them.)\n\n'
    + '- (a) Build it in **Swap**. The ingredients are all in PQP §10.2.3.3: the Bell measurement and its corrections (10.46)–(10.47).\n'
    + '- (b) Before adding the corrections, look at qubits 0 and 3 in the Numbers Editor (as ρ). Answer the question below.\n'
    + '- (c) Not graded: draw the protocol as a diagram, with the Bell pairs as cups and the Bell measurement as a cap, and say in one line why it is “teleportation of half a Bell pair”.',
  done: 'Qubits 0 and 3 end in the Bell state, and you have answered the question.',
  checks: [
    { kind: 'diagram', doc: 'Swap', equals: BELL_RHO, label: '(a) Qubits 0 and 3 end in the Bell state' },
    { kind: 'choice', id: 'before', label: '(b) Before the corrections',
      question: 'Without the corrections (the bits measured and thrown away), what is the state of qubits 0 and 3?',
      options: [
        'Already the Bell state: the corrections only tidy up.',
        'The maximally mixed state of two qubits, ¼ I: an even mix of the four Bell states, so no entanglement can be seen until the bits arrive — non-signalling again (§10.2.1).',
        '|00⟩.',
        'A product of two pure states.',
      ],
      answer: 1,
      explain: 'Each measured outcome leaves 0 and 3 in one of the four Bell states; forgetting which gives ¼ I. Only with the two bits can Bob turn his half into the right one, so nothing travels faster than the bits.',
      why: ['Remove the corrections and look at ρ: it is not the Bell state.', null, 'The diagonal of ρ is not concentrated on |00⟩.', 'Its purity is ¼, not 1: it is not pure at all.'] },
  ],
  ungraded: ['(c) the diagram and the one-line explanation'],
  build() {
    const c = circuit('Swap', 4, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [0, 2, 'H'], [2, 2, 'ctrl'], [2, 3, 'X']], ['0', '0', '0', '0']);
    c.setOutput(1, 'discard'); c.setOutput(2, 'discard'); c._undoStack = [];
    return withExercise(split('vertical', 0.55,
      leaf('Circuit Editor', { docId: c.id }),
      leaf('Numbers Editor', { docId: c.id, stateView: 'density' })));
  },
});

exercises.push({
  title: 'Why no one can signal',
  level: 3,
  summary: 'Non-signalling (§10.2.1): one line of picture for every ρ and Φ, against the matrices case by case.',
  features: ['proof-goal', 'proof-assumptions', 'proof-add-step', 'proof-rule-note', 'proof-form-witness', 'proof-relation',
    'diagram-process-kind', 'diagram-thick', 'node-cup', 'node-discard', 'node-white-dot', 'node-hadamard', 'node-effect', 'node-state',
    'numbers-linked', 'numbers-state-vector-density', 'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §10.2.1: if Aleks and Bob share a state ρ and Aleks applies any **causal** process Φ to his half, '
    + 'Bob’s half is unchanged: whatever Aleks does, if Bob does not know its outcome he learns nothing about it. '
    + 'This is the whole of non-signalling, and causality (10.31) is all it needs.\n\n'
    + '- (a) Prove it in **Aleks cannot signal**: ρ is any state of two quantum systems, and Aleks applies Φ, then Ψ, both assumed causal. Two steps, each naming its rule.\n'
    + '- (b) Now check two cases with numbers. Take ρ to be the Bell pair ($\\tfrac12$ times a doubled cup). In **Bob, when Aleks measures**, Aleks measures his half (a white dot, thick in, thin out) and throws the result away (a white dot with one thin input and no outputs); in **Bob, when Aleks applies H**, he applies a doubled H and discards. Both should be $\\tfrac12 I$.\n'
    + '- (c) Causality matters. In the witness proof **Post-selection signals**, show that if Aleks could post-select his half on |0⟩ (the doubled effect ⟨0|, then prepare |0⟩ and discard it), Bob’s half would change: draw that as D₁, Bob’s half with nothing done as D₂, and set the relation to ≠.\n'
    + '- (d) Answer the question below.',
  done: 'The proof and the witness are solved, both cases are ½ I, and you have answered the question.',
  checks: [
    { kind: 'goal', proof: 'Aleks cannot signal', label: '(a) The proof is solved' },
    { kind: 'diagram', doc: 'Bob, when Aleks measures', equals: HALF_I, nodes: { dot: ['', ''], cup: [''] }, label: '(b) “Bob, when Aleks measures” is a Bell pair with Aleks’s half measured, and is ½ I' },
    { kind: 'diagram', doc: 'Bob, when Aleks applies H', equals: HALF_I, nodes: { hadamard: [''], cup: [''] }, label: '(b) “Bob, when Aleks applies H” is a Bell pair with H on Aleks’s half, and is ½ I' },
    { kind: 'goal', proof: 'Post-selection signals', label: '(c) The witness checks' },
    { kind: 'choice', id: 'insight', label: '(d) What the picture shows',
      question: 'The two cases in (b) agree with the proof in (a). What does the diagram proof give that the two matrix calculations do not?',
      options: [
        'Nothing: the proof is just the two calculations written as pictures.',
        'More precision: the matrices are only approximate.',
        'Generality and a reason: one step covers every shared state ρ and every causal Φ at once, and it says why — the discard ⏚ simply absorbs Φ. The matrices check two cases, and show no reason.',
        'It works without causality.',
      ],
      answer: 2,
      explain: 'The picture proof is about all ρ and all causal Φ, of any size, and it locates the reason: Φ followed by ⏚ is ⏚. The witness in (c) shows exactly which hypothesis it needed.',
      why: ['The proof has symbols ρ and Φ: it is about every state and every causal process, not two.', 'The matrices are exact here.', null, 'Part (c) shows it fails for a process that is not causal.'] },
  ],
  ungraded: [],
  build() {
    const p = richProof('Aleks cannot signal', {
      given: d => { const r = proc(d, 200, 380, 'ρ', [], ['q', 'q']), f = proc(d, 170, 290, 'Φ', ['q'], ['q']), g = proc(d, 170, 200, 'Ψ', ['q'], ['q']);
        wire(d, r, 0, f, 0); wire(d, f, 0, g, 0); wire(d, g, 0, disc(d, 170, 110), 0); },
      goal: d => { const r = proc(d, 200, 340, 'ρ', [], ['q', 'q']); wire(d, r, 0, disc(d, 170, 250), 0); },
      assumptions: { 'Φ': 'causal', 'Ψ': 'causal' },
    });
    diagram('Bob, when Aleks measures', () => {}); diagram('Bob, when Aleks applies H', () => {});
    const b = diagram('Bob’s half, nothing done', bobsHalf(null));
    richProof('Post-selection signals', { form: 'witness' });
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: b.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: b.id, stateView: 'density' }))));
  },
});

export default {
  number: 10,
  title: 'Quantum theory: the full picture',
  page: 'ch10.html',
  demos,
  exercises,
};

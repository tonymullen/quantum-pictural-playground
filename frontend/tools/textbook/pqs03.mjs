/**
 * Chapter 3 (Part II) — The ZX-calculus (Picturing Quantum Software ch. 3):
 * its demos and exercise starters.
 *
 * Text: textbook/pqs03.html. PQS numbers are checked against its HTML edition,
 * Preprint Version 1.4.0, and the PDF of the same version (Chapter 3 is PDF
 * pages 89–153, printed pages 79–143). Bits and kets are written qubit by
 * qubit, q0 first (the circuits' ⊗ order is top wire first).
 *
 * PQS draws time from left to right; the Playground stores every diagram with
 * time running up (PQP's way) and can show it either way (View ▸ Circuit
 * (time →)). The diagrams below are built in that stored frame: inputs at the
 * bottom (larger y), outputs at the top.
 *
 * PQS proves teleportation and magic state injection with a Boolean variable
 * in a phase (aπ, a measurement outcome). So do the demo proofs here: their
 * "for all" variables a, b stand in phases, and each step is checked for every
 * 0/1 value. Fusion reduces outcome terms mod 2 (2aπ = 0), and π-copy accepts
 * X(aπ), so every step is a rewrite.
 */
import { add, wire, NT, circuit, diagram, goalProof, leaf, split, withExercise, derivedDiagram, inWire,
  DocumentStore, ProofDocument, DiagramDocument } from '../demo-kit.mjs';
import { rulesFor, applyRewrite } from '../../js/editors/DiagramEditor/Rewrites.js';
import { circuitFromDiagram, setReading } from '../../js/editors/CircuitEditor/DiagramCircuitLink.js';
import { checkStep } from '../../js/core/ProofCheck.js';

const demos = [];
const exercises = [];

/* ---------------- Little pieces ---------------- */

const Z = (d, x, y, i, o, label = '') => add(d, NT.Z_SPIDER, x, y, { i, o, label });
const X = (d, x, y, i, o, label = '') => add(d, NT.X_SPIDER, x, y, { i, o, label });
const H = (d, x, y) => add(d, NT.HADAMARD, x, y);
const all = (d, key) => [...d.nodes.values()].filter(n => n.type.key === key);
/** The nodes joined to n by a wire. */
const nbrs = (d, n) => d.wires.filter(w => w.fromNodeId === n.id || w.toNodeId === n.id)
  .map(w => d.nodes.get(w.fromNodeId === n.id ? w.toNodeId : w.fromNodeId));
const joined = (d, a, b) => nbrs(d, a).includes(b);
const legs = n => n.inputs + n.outputs;
const phase = n => (n.label || '').trim();
const free = n => ['', '0'].includes(phase(n));
/** A spider of type key that satisfies p, and one of its neighbors of type key2 that satisfies q: [a, b]. */
function pairOf(d, key, p, key2, q = () => true) {
  for (const a of all(d, key).filter(p)) {
    const b = nbrs(d, a).find(m => m && m.type.key === key2 && m !== a && q(m));
    if (b) return [a, b];
  }
  return [];
}
const one = (d, key, p) => { const n = all(d, key).find(p); return n ? [n] : []; };
const OPEN2 = ['open', 'open'], OPEN3 = ['open', 'open', 'open'];
/** CNOT cells at step t. */
const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']];

/**
 * A proof made step by step, the way a student makes one: each step is the
 * one before, copied, then either one of the Playground's rewrites
 * ({ rule, pick, note }, recorded as its op) or an edit by hand
 * ({ edit: d => …, note, relation }, checked with numbers like any hand-drawn
 * step). It must check.
 */
function chain(name, start, moves, { assumptions = {}, forAll = [] } = {}) {
  const p = DocumentStore.add(new ProofDocument(name));
  p.assumptions = { ...assumptions };
  p.forAll = [...forAll];
  if (typeof start === 'function') { p.addEmptyStep(); start(p.steps[0].diagram); } else p.insertDiagram(start);
  applyMoves(p, moves, name);
  p._undoStack = [];
  const r = p.checkAll();
  if (r.status !== 'ok') throw new Error(`Demo proof "${name}" does not check at step ${r.firstBad + 1}: ${r.results[r.firstBad].hint}`);
  return p;
}
function applyMoves(p, moves, name) {
  for (const mv of moves) {
    const at = p.duplicateStep(p.steps.length - 1), d = p.steps[at].diagram, keys = [...d.nodes.keys()];
    if (mv.rule) {
      const ids = mv.pick(d).map(n => n.id);
      const rule = rulesFor(d, ids).find(r => r.id === mv.rule);
      if (!rule) throw new Error(`Proof "${name}": ${mv.rule} does not apply at step ${at + 1}: ${[...d.nodes.values()].map(n => n.type.key + '(' + (n.label || '') + ')' + n.inputs + '/' + n.outputs).join(' ')}`);
      const res = applyRewrite(d, rule);
      if (!res.ok) throw new Error(`Proof "${name}": ${mv.rule} at step ${at + 1}: ${res.why}`);
      p.steps[at].relation = res.relation;
      p.steps[at].ops = [{ op: 'rewrite', rule: mv.rule, sel: ids.map(id => keys.indexOf(id)) }];
      p.steps[at].note = mv.note || rule.name;
    } else {
      mv.edit(d);
      p.steps[at].relation = mv.relation || '=';
      p.steps[at].note = mv.note || '';
    }
    for (const n of d.nodes.values()) n.selected = false;
    d._undoStack = [];
  }
}
export { applyMoves };

/** A copy of a diagram with a Wire piece on every open leg, so that a rewrite can be told which open leg is meant. */
function withWires(src) {
  const d = DiagramDocument.copyOf(src);
  for (const n of [...d.nodes.values()]) {
    if (n.type.key === 'identity') continue;
    for (let i = 0; i < n.inputs; i++) if (!d.wireOnPort(n.id, 'in', i)) { const p = n.getInputPort(i); wire(d, inWire(d, p.x, p.y + 50), 0, n, i); }
    for (let i = 0; i < n.outputs; i++) if (!d.wireOnPort(n.id, 'out', i)) { const p = n.getOutputPort(i); wire(d, n, i, inWire(d, p.x, p.y - 50), 0); }
  }
  return d;
}
/** The Wire piece on spider n's open input (in a diagram from withWires). */
const inPiece = (d, n) => nbrs(d, n).find(m => m.type.key === 'identity' && d.wires.some(w => w.fromNodeId === m.id && w.toNodeId === n.id));
/** Set the phase of the spider p picks (a hand step). */
const relabel = (pick, label) => d => { pick(d).label = label; };

/* ---------------- Diagrams ---------------- */

/** PQS (3.10): a CNOT from a Z spider (1 → 2) and an X spider (2 → 1), with its input and output wires. */
function cnotSpiders(d, x0 = 140, x1 = 240) {
  const i0 = inWire(d, x0, 440), i1 = inWire(d, x1, 440);
  const z = Z(d, x0, 320, 1, 2), x = X(d, x1, 270, 2, 1);
  const o0 = inWire(d, x0, 150), o1 = inWire(d, x1, 150);
  wire(d, i0, 0, z, 0); wire(d, z, 0, o0, 0); wire(d, z, 1, x, 0); wire(d, i1, 0, x, 1); wire(d, x, 0, o1, 0);
  return { z, x };
}
/** PQS (3.8): the phase-free X spider with two inputs and one output, the XOR (with a phase, if given). */
const xorSpider = (label = '') => d => {
  const i0 = inWire(d, 150, 400), i1 = inWire(d, 250, 400), x = X(d, 200, 280, 2, 1, label), o = inWire(d, 200, 160);
  wire(d, i0, 0, x, 0); wire(d, i1, 0, x, 1); wire(d, x, 0, o, 0);
};
/** A Z and an X spider joined by n wires: a number (PQS (3.26)). */
const zxPair = (n, za = '', xa = '', x0 = 200) => d => {
  const z = Z(d, x0, 330, 0, n, za), x = X(d, x0, 200, n, 0, xa);
  for (let k = 0; k < n; k++) wire(d, z, k, x, k);
};
/** PQS (3.56): XOR, then COPY. */
function xorCopy(d) {
  const i0 = inWire(d, 150, 460), i1 = inWire(d, 250, 460);
  const x = X(d, 200, 360, 2, 1), z = Z(d, 200, 250, 1, 2);
  const o0 = inWire(d, 150, 140), o1 = inWire(d, 250, 140);
  wire(d, i0, 0, x, 0); wire(d, i1, 0, x, 1); wire(d, x, 0, z, 0); wire(d, z, 0, o0, 0); wire(d, z, 1, o1, 0);
}
/** PQS (3.64): COPY, then XOR on the two copies. */
function copyXor(d) {
  const i = inWire(d, 200, 460), z = Z(d, 200, 360, 1, 2), x = X(d, 200, 230, 2, 1), o = inWire(d, 200, 130);
  wire(d, i, 0, z, 0); wire(d, z, 0, x, 0); wire(d, z, 1, x, 1); wire(d, x, 0, o, 0);
}
/** A teleportation snake: the input goes up into a cap, whose other leg comes from a cup; the cup's other leg is Bob's output. */
function snake(d) {
  const cap = add(d, NT.CAP, 130, 140), cup = add(d, NT.CUP, 190, 320);
  wire(d, cup, 0, cap, 1);
  d.fitBends();
}

/**
 * Teleportation as PQS draws it (§3.3.2), with the outcomes a and b as phases: Alice's qubit is the CNOT's
 * target, her half of the Bell pair its control, then H; ⟨a| and ⟨b| are X(aπ) and X(bπ) effects (up to a
 * number). Bob applies Z(bπ), then X(aπ). The Bell pair is a cup.
 */
function teleportDiagram(d) {
  const ai = inWire(d, 100, 470);
  const bell = add(d, NT.CUP, 250, 470);
  const ctrl = Z(d, 200, 400, 1, 2), tgt = X(d, 100, 330, 2, 1);
  const h = H(d, 200, 300);
  const eb = X(d, 200, 230, 1, 0, 'bπ'), ea = X(d, 100, 230, 1, 0, 'aπ');
  const bz = Z(d, 300, 380, 1, 1, 'bπ'), bx = X(d, 300, 300, 1, 1, 'aπ'), bo = inWire(d, 300, 200);
  wire(d, bell, 0, ctrl, 0); wire(d, bell, 1, bz, 0);
  wire(d, ai, 0, tgt, 0); wire(d, ctrl, 0, tgt, 1); wire(d, ctrl, 1, h, 0); wire(d, h, 0, eb, 0); wire(d, tgt, 0, ea, 0);
  wire(d, bz, 0, bx, 0); wire(d, bx, 0, bo, 0);
  d.fitBends();
}

/**
 * Magic state injection (PQS (3.85)–(3.86)) with the outcome a as a phase: the input's Z spider (the CNOT's
 * control), the X spider (its target) fed by |T⟩ = Z(π/4) and measured, ⟨a| = X(aπ) effect, and the
 * correction S^a = Z(aπ/2) on the output.
 */
function injection(d) {
  const i = inWire(d, 150, 460);
  const c = Z(d, 150, 380, 1, 2), t = Z(d, 300, 420, 0, 1, 'π/4'), x = X(d, 250, 300, 2, 1);
  const m = X(d, 250, 220, 1, 0, 'aπ');
  wire(d, i, 0, c, 0); wire(d, c, 1, x, 0); wire(d, t, 0, x, 1); wire(d, x, 0, m, 0);
  const s = Z(d, 150, 260, 1, 1, 'aπ/2'), o = inWire(d, 150, 160); wire(d, c, 0, s, 0); wire(d, s, 0, o, 0);
}

/**
 * Magic state injection with outcome 0 after PQS's first steps ((sp), then (id) on the phase-free two-legged X
 * spider): the input's Z spider has one leg plugged into |T⟩ = Z(π/4), through a cap.
 */
function tThroughCap(d) {
  const i = inWire(d, 150, 460), c = Z(d, 150, 380, 1, 2), t = Z(d, 300, 400, 0, 1, 'π/4'), cap = add(d, NT.CAP, 260, 240);
  wire(d, i, 0, c, 0); wire(d, c, 1, cap, 0); wire(d, t, 0, cap, 1); wire(d, c, 0, inWire(d, 150, 180), 0);
  d.fitBends();
}

/** PQS's simplified form of (3.87)'s state: q1 alone in Z(π/2) (∝ |0⟩ + i|1⟩), and q0, q2, q3 in a GHZ spider. */
function simplified387(d) {
  const ghz = Z(d, 300, 340, 0, 3), s = Z(d, 200, 300, 0, 1, 'π/2');
  [100, 300, 400].forEach((x, k) => wire(d, ghz, k, inWire(d, x, 170), 0));
  wire(d, s, 0, inWire(d, 200, 170), 0);
}

/** Bernstein–Vazirani's oracle for s = 101 (PQS (3.88)): a Z spider on q0 and q2, both wired to one X spider on q3. */
function bvOracle(d) {
  const xs = [100, 200, 300, 400];
  const ins = xs.map(x => inWire(d, x, 460)), outs = xs.map(x => inWire(d, x, 140));
  const z0 = Z(d, 100, 340, 1, 2), z2 = Z(d, 300, 340, 1, 2), x3 = X(d, 400, 260, 3, 1);
  wire(d, ins[0], 0, z0, 0); wire(d, z0, 0, outs[0], 0);
  wire(d, ins[1], 0, outs[1], 0);
  wire(d, ins[2], 0, z2, 0); wire(d, z2, 0, outs[2], 0);
  wire(d, z0, 1, x3, 0); wire(d, z2, 1, x3, 1); wire(d, ins[3], 0, x3, 2); wire(d, x3, 0, outs[3], 0);
}

/* ---------------- Circuits ---------------- */

// PQS (3.87), read off the figure: its state is ½(1,0,0,0,i,0,0,0,0,0,0,1,0,0,0,i)ᵀ, as PQS says (checked below)
const C387 = [[0, 2, 'H'], [1, 2, 'S'], ...cx(2, 2, 3), ...cx(3, 0, 2), ...cx(4, 1, 3), ...cx(5, 3, 1), ...cx(6, 1, 0), [7, 1, 'H'],
  ...cx(8, 2, 1), ...cx(9, 3, 2), ...cx(10, 3, 1), ...cx(11, 0, 2), [12, 1, 'S'], ...cx(13, 0, 1)];
// PQS Exercise 3.17's circuit, read off the figure
const C317 = [...cx(0, 2, 1), [0, 3, 'H'], ...cx(1, 0, 1), [1, 2, 'S'], [2, 0, 'H'], ...cx(3, 0, 2), [4, 1, 'S'], [5, 0, 'H'],
  ...cx(6, 0, 2), [7, 1, 'H'], ...cx(8, 0, 3)];
// magic state injection (PQS (3.85)): |T⟩ made on q1 from |0⟩ with H and T; q1 measured; S on q0 if it gave 1
const MAGIC = [[0, 1, 'H'], [1, 1, 'T'], ...cx(2, 0, 1), [3, 1, 'measure'], [4, 1, 'ctrl'], [4, 0, 'S']];
// teleportation as PQS draws it (§3.3.2): q0 Alice's qubit, q1 and q2 the Bell pair; CNOT from q1 to q0, H on q1
const TELE_MEASURE = [[0, 1, 'H'], ...cx(1, 1, 2), ...cx(2, 1, 0), [3, 1, 'H'], [4, 0, 'measure'], [4, 1, 'measure']];
const TELE_FIX = [[5, 1, 'ctrl'], [5, 2, 'Z'], [6, 0, 'ctrl'], [6, 2, 'X']];
// Bernstein–Vazirani for s = 101: H on q0–q2, the oracle (a CNOT from each qubit with sᵢ = 1 onto q3, which starts in |−⟩), H again
const BV_H = [0, 1, 2].flatMap(q => [[0, q, 'H'], [3, q, 'H']]);
const BV = [...BV_H, ...cx(1, 0, 3), ...cx(2, 2, 3)];

/** The reading of a diagram as a circuit (the Diagram Editor's ⇢▤), in the given reading. */
function readingOf(d, reading = 'drawn') {
  const c = circuitFromDiagram(d);
  setReading(c, reading);
  const info = c.readingInfo || {};
  if (info.why) throw new Error(`pqs03: “${d.name}” cannot be read as a circuit: ${info.why}`);
  if (!info.check || info.check.status !== 'ok') throw new Error(`pqs03: the reading of “${d.name}” does not check: ${info.check && info.check.hint}`);
  return c;
}

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs03-tour',
  anchor: 'playground',
  name: '3.0 Spiders, rules and readings',
  description: 'PQS §3.1: a CNOT drawn as a ZX-diagram, a Z spider joined to an X spider (PQS (3.10)), shown with time '
    + 'running left to right as PQS draws it. The Numbers Editor gives its matrix: the CNOT’s, times 1/√2 (PQS (3.11)). The '
    + 'Rule Reference lists the rules with their PQS names, and the Circuit Editor below shows the diagram read back as a '
    + 'circuit (the Diagram Editor’s ⇢▤): the Z spider copies onto a new qubit, the X spider merges two qubits and '
    + 'post-selects. Change the diagram and the matrix and the reading follow.',
  features: ['node-z-spider', 'node-x-spider', 'diagram-spider-legs', 'diagram-orientation', 'numbers-linked', 'numbers-matrix',
    'rules-reference', 'circuit-diagram-reading'],
  build() {
    const d = diagram('A CNOT from two spiders', cnotSpiders);
    const r = readingOf(d, 'drawn');
    return split('horizontal', 0.55,
      split('vertical', 0.55, leaf('Diagram Editor', { docId: d.id, orientation: 'circuit', view: { fitted: true } }), leaf('Circuit Editor', { docId: r.id })),
      split('vertical', 0.5, leaf('Numbers Editor', { docId: d.id }), leaf('Rule Reference', { q: 'pqs' })));
  },
});

demos.push({
  id: 'pqs03-spiders',
  anchor: 'sec-3-1',
  name: '3.1 Spiders and their matrices',
  description: 'PQS §3.1.1–3.1.4: a Z spider is |0…0⟩⟨0…0| + e^{iα}|1…1⟩⟨1…1|, an X spider the same in the basis |+⟩, |−⟩. '
    + 'Choose a diagram at the top of the Diagram Editor and the Numbers Editor follows: Z(π/2) on one wire is the phase '
    + 'gate S (PQS (3.2)); a phase-free Z spider with three outputs is the GHZ state |000⟩ + |111⟩; a one-legged X spider '
    + 'is √2|0⟩, so basis states come from spiders of the other color (PQS (3.6)); the X spider with two inputs and one '
    + 'output is the XOR (PQS (3.8)); and spiders with no legs left over are numbers (PQS (3.26)).',
  features: ['node-z-spider', 'node-x-spider', 'diagram-label', 'diagram-doc-select', 'numbers-linked', 'numbers-matrix', 'numbers-tensor'],
  build() {
    diagram('Z(π/2): the phase gate S', d => { const i = inWire(d, 200, 400), z = Z(d, 200, 280, 1, 1, 'π/2'), o = inWire(d, 200, 160); wire(d, i, 0, z, 0); wire(d, z, 0, o, 0); });
    diagram('GHZ: a Z spider with three outputs', d => { const z = Z(d, 200, 330, 0, 3); [130, 200, 270].forEach((x, k) => wire(d, z, k, inWire(d, x, 180), 0)); });
    diagram('|0⟩ from an X spider', d => { const x = X(d, 200, 330, 0, 1); wire(d, x, 0, inWire(d, 200, 200), 0); });
    diagram('A CNOT from two spiders', cnotSpiders);
    diagram('A number: Z and X joined by three wires', zxPair(3));
    const xor = diagram('XOR: an X spider', xorSpider());
    return split('horizontal', 0.5, leaf('Diagram Editor', { docId: xor.id, orientation: 'circuit', view: { fitted: true } }), leaf('Numbers Editor', { docId: xor.id }));
  },
});

demos.push({
  id: 'pqs03-fusion',
  anchor: 'sec-3-2-1',
  name: '3.2 Spider fusion: the GHZ circuit',
  description: 'PQS Example 3.2.1: the circuit H, then two CNOTs, from |000⟩ makes the GHZ state. Its diagram simplifies to '
    + 'a single Z spider with three outputs in a few steps: a color change turns the X spider |0⟩ and the H into a Z spider '
    + '(cc), spiders of the same color fuse (sp), and a phase-free X spider on one wire is removed (id). The 1/√2 makes '
    + 'it normalized.',
  features: ['proof-check', 'proof-rule-note', 'rule-fuse', 'rule-identity', 'rule-colour', 'link-circuit-diagram', 'rules-reference'],
  build() {
    const c = circuit('GHZ circuit', 3, [[0, 0, 'H'], ...cx(1, 0, 1), ...cx(2, 1, 2)], ['0', '0', '0']);
    const state = n => n.inputs === 0 && legs(n) === 1;
    const p = chain('Example 3.2.1: the GHZ circuit', derivedDiagram(c), [
      { rule: 'colour', pick: d => one(d, 'x-spider', n => state(n) && nbrs(d, n).some(m => m.type.key === 'hadamard')), note: 'color change (cc): X spider and H make a Z spider' },
      { rule: 'fuse', pick: d => pairOf(d, 'z-spider', state, 'z-spider'), note: 'fuse spiders (sp)' },
      { rule: 'fuse', pick: d => pairOf(d, 'x-spider', state, 'x-spider', m => m.inputs === 2), note: 'fuse spiders (sp)' },
      { rule: 'identity', pick: d => one(d, 'x-spider', n => n.inputs === 1 && n.outputs === 1 && free(n)), note: 'remove identity (id)' },
      { rule: 'fuse', pick: d => pairOf(d, 'z-spider', () => true, 'z-spider'), note: 'fuse spiders (sp)' },
      { rule: 'fuse', pick: d => pairOf(d, 'x-spider', state, 'x-spider'), note: 'fuse spiders (sp)' },
      { rule: 'identity', pick: d => one(d, 'x-spider', n => n.inputs === 1 && n.outputs === 1 && free(n)), note: 'remove identity (id)' },
    ]);
    return split('horizontal', 0.62,
      split('vertical', 0.35, leaf('Circuit Editor', { docId: c.id }), leaf('Proof Editor', { proofId: p.id, selected: 0 })),
      leaf('Rule Reference', { q: 'pqs' }));
  },
});

demos.push({
  id: 'pqs03-copy',
  anchor: 'sec-3-2-2',
  name: '3.3 π-copy and state copy',
  description: 'PQS §3.2.2. First, the state-copy rule (3.48): |1⟩, an X(π) spider up to a number, copies through a '
    + 'phase-free Z spider. Then a Pauli Z on the target of a CNOT pushed to the end (PQS Example 3.2.3 does the same '
    + 'with more gates): it passes through the X spider by π-copy (π), the copy on the middle wire fuses into the Z '
    + 'spider (sp), and unfusing the legs that should stay phase-free (sp, right to left) leaves Z on both outputs.',
  features: ['proof-check', 'proof-rule-note', 'proof-doc-select', 'rule-copy', 'rule-picopy', 'rule-fuse', 'rewrite-unfuse', 'link-circuit-diagram'],
  build() {
    const cp = chain('State copy (3.48)', d => { const k = X(d, 200, 420, 0, 1, 'π'), z = Z(d, 200, 320, 1, 2); wire(d, k, 0, z, 0); wire(d, z, 0, inWire(d, 150, 200), 0); wire(d, z, 1, inWire(d, 250, 200), 0); }, [
      { rule: 'copy', pick: d => pairOf(d, 'z-spider', () => true, 'x-spider'), note: 'state copy, part of (sc): |1⟩ copies through a Z spider' },
    ]);
    const c = circuit('Z on the target, then a CNOT', 2, [[0, 1, 'Z'], ...cx(1, 0, 1)], OPEN2);
    const zpi = n => phase(n) === 'π' && n.inputs === 1 && n.outputs === 1;
    const p = chain('A Z through a CNOT', withWires(derivedDiagram(c)), [
      { rule: 'picopy', pick: d => pairOf(d, 'x-spider', () => true, 'z-spider', zpi), note: 'π-copy (π): Z passes through the X spider' },
      { rule: 'fuse', pick: d => pairOf(d, 'z-spider', zpi, 'z-spider', m => legs(m) === 3), note: 'fuse spiders (sp)' },
      { rule: 'unfuse-legs', pick: d => { const s = all(d, 'z-spider').find(n => phase(n) === 'π' && legs(n) === 3); return [s, inPiece(d, s), all(d, 'x-spider')[0]]; },
        note: 'unfuse these legs (sp, right to left): the input and the wire to the X spider move onto a phase-free spider' },
    ]);
    return split('horizontal', 0.62,
      split('vertical', 0.3, leaf('Circuit Editor', { docId: c.id }), leaf('Proof Editor', { proofId: p.id, selected: 0 })),
      split('vertical', 0.5, leaf('Proof Editor', { proofId: cp.id, selected: 0 }), leaf('Rule Reference', { q: 'copy' })));
  },
});

demos.push({
  id: 'pqs03-color',
  anchor: 'sec-3-2-3',
  name: '3.4 Color change: CZ',
  description: 'PQS (3.54): a CNOT with a Hadamard before and after its target is a CZ. Change the color of the X spider '
    + '(cc): it becomes a Z spider with a Hadamard on each of its legs. Two pairs of Hadamards cancel (hh), and what is '
    + 'left is two Z spiders joined through one Hadamard, which looks the same from either qubit: CZ is symmetric.',
  features: ['proof-check', 'proof-rule-note', 'rule-colour', 'rule-hh', 'link-circuit-diagram', 'gate-h', 'circuit-control'],
  build() {
    const c = circuit('H, CNOT, H', 2, [[0, 1, 'H'], ...cx(1, 0, 1), [2, 1, 'H']], OPEN2);
    const hh = d => { for (const h of all(d, 'hadamard')) { const m = nbrs(d, h).find(n => n.type.key === 'hadamard'); if (m) return [h, m]; } return []; };
    const p = chain('CZ from a CNOT (3.54)', derivedDiagram(c), [
      { rule: 'colour', pick: d => all(d, 'x-spider'), note: 'color change (cc)' },
      { rule: 'hh', pick: hh, note: 'cancel H·H (hh)' },
      { rule: 'hh', pick: hh, note: 'cancel H·H (hh)' },
    ]);
    return split('horizontal', 0.62,
      split('vertical', 0.3, leaf('Circuit Editor', { docId: c.id }), leaf('Proof Editor', { proofId: p.id, selected: 0 })),
      leaf('Rule Reference', { q: 'pqs' }));
  },
});

demos.push({
  id: 'pqs03-sc',
  anchor: 'sec-3-2-4',
  name: '3.5 Strong complementarity',
  description: 'PQS §3.2.4. XOR and then COPY is the same as COPY on each input and then two XORs (3.55): for spiders this '
    + 'is strong complementarity (sc), a Z and an X spider joined by one wire becoming a complete bipartite graph (3.56). '
    + 'COPY and then XOR of the two copies always gives 0, whatever came in: complementarity (3.64), two wires between a '
    + 'Z and an X spider disconnect. Check each with the Numbers Editor.',
  features: ['proof-check', 'proof-rule-note', 'proof-doc-select', 'rule-bialgebra', 'rule-hopf', 'rules-reference'],
  build() {
    const sc = chain('Strong complementarity (3.56)', xorCopy, [
      { rule: 'bialgebra', pick: d => [...all(d, 'x-spider'), ...all(d, 'z-spider')], note: 'strong complementarity (sc)' },
    ]);
    chain('Complementarity (3.64)', copyXor, [
      { rule: 'hopf', pick: d => [...all(d, 'z-spider'), ...all(d, 'x-spider')], note: 'complementarity: two wires disconnect' },
    ]);
    return split('horizontal', 0.62, leaf('Proof Editor', { proofId: sc.id, selected: 1 }), leaf('Rule Reference', { q: 'complementarity' }));
  },
});

demos.push({
  id: 'pqs03-euler',
  anchor: 'sec-3-2-5',
  name: '3.6 Euler decomposition',
  description: 'PQS (3.81): the Hadamard is Z(π/2), X(π/2), Z(π/2) in a row, up to the global phase e^{−iπ/4}. The '
    + 'rewrite (eu) keeps that number, so the step is an equation. The diagram below is the three spiders on their own: '
    + 'compare its matrix with H’s.',
  features: ['proof-check', 'proof-rule-note', 'rule-euler', 'numbers-linked', 'numbers-matrix'],
  build() {
    const p = chain('Euler decomposition (3.81)', d => { const i = inWire(d, 200, 400), h = H(d, 200, 280), o = inWire(d, 200, 160); wire(d, i, 0, h, 0); wire(d, h, 0, o, 0); }, [
      { rule: 'euler', pick: d => all(d, 'hadamard'), note: 'Euler decomposition (eu)' },
    ]);
    const zxz = diagram('Z(π/2) X(π/2) Z(π/2)', d => {
      const i = inWire(d, 200, 460), a = Z(d, 200, 380, 1, 1, 'π/2'), b = X(d, 200, 300, 1, 1, 'π/2'), c = Z(d, 200, 220, 1, 1, 'π/2'), o = inWire(d, 200, 140);
      wire(d, i, 0, a, 0); wire(d, a, 0, b, 0); wire(d, b, 0, c, 0); wire(d, c, 0, o, 0);
    });
    return split('horizontal', 0.55, leaf('Proof Editor', { proofId: p.id, selected: 1 }), leaf('Numbers Editor', { docId: zxz.id }));
  },
});

demos.push({
  id: 'pqs03-magic',
  anchor: 'sec-3-3-1',
  name: '3.7 Magic state injection',
  description: 'PQS §3.3.1: the magic state |T⟩ = |0⟩ + e^{iπ/4}|1⟩ (made here on q1 with H and T) and a CNOT, a '
    + 'measurement, and an S gate when the measurement gives 1, apply T to q0 (PQS (3.85)). The Numbers Editor shows the '
    + 'whole circuit as a channel: ρ ↦ TρT†. The proof is PQS’s (3.86), with the outcome a as a phase: each step is '
    + 'checked for a = 0 and a = 1. The second Circuit Editor reads a diagram (⇢▤, Measure and correct): the outcome 0 '
    + 'after PQS’s first steps, the input’s Z spider plugged into |T⟩ through a cap. The reading measures the cap and finds '
    + 'the corrections: for two of the four outcomes a Pauli is not enough, and it uses an S gate controlled by the '
    + 'outcome, just as the protocol does.',
  features: ['circuit-measure', 'circuit-classical-control', 'gate-t', 'gate-s', 'gate-h', 'circuit-control', 'circuit-outputs',
    'numbers-process', 'proof-check', 'proof-rule-note', 'rule-fuse', 'rule-picopy', 'rewrite-pi-copy', 'proof-outcome-phases', 'proof-for-all', 'proof-relation', 'circuit-diagram-reading', 'circuit-reading-corrected', 'node-cap'],
  build() {
    const c = circuit('Magic state injection', 2, MAGIC, ['open', '0']);
    c.setOutput(1, 'discard');
    const p = chain('Magic state injection (3.86)', injection, [
      { rule: 'fuse', pick: d => pairOf(d, 'x-spider', n => n.inputs === 2, 'x-spider', m => phase(m) === 'aπ'), note: 'fuse spiders (sp): the outcome joins the X spider' },
      { rule: 'picopy', pick: d => [all(d, 'x-spider')[0], all(d, 'z-spider').find(n => n.inputs === 0)],
        note: 'π-commutation (π), for both outcomes at once: X(aπ) passes through Z(π/4), which becomes Z(π/4 − aπ/2) = Z((−1)^a π/4)' },
      { rule: 'fuse', pick: d => [all(d, 'z-spider').find(n => n.inputs === 0), all(d, 'z-spider').find(n => legs(n) === 3)], note: 'fuse spiders (sp), through the bent wire' },
      { rule: 'fuse', pick: d => pairOf(d, 'z-spider', n => phase(n) === 'aπ/2', 'z-spider'), note: 'fuse spiders (sp): π/4 − aπ/2 + aπ/2 = π/4, a T gate' },
    ], { forAll: ['a'] });
    const d0 = diagram('Outcome 0: |T⟩ through a cap', tThroughCap);
    const r = readingOf(d0, 'correct');
    if (!r.readingInfo.check.deterministic) throw new Error('pqs03-magic: the reading was expected to correct every outcome');
    return split('horizontal', 0.5,
      split('vertical', 0.4, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      split('vertical', 0.55, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Circuit Editor', { docId: r.id })));
  },
});

demos.push({
  id: 'pqs03-teleport',
  anchor: 'sec-3-3-2',
  name: '3.8 Teleportation',
  description: 'PQS §3.3.2. The diagram is a snake: Alice’s input goes into a cap, a cup is the Bell pair, and its other leg '
    + 'is Bob’s. The Circuit Editor reads it as a circuit (⇢▤). Choose the reading at the top of the Circuit Editor: '
    + '“As drawn”, the cap is a Bell measurement post-selected on one outcome, which comes up a quarter of the time; '
    + '“Pulled taut”, the snake is a wire and there is nothing to do; “Measure and correct”, the cap’s two qubits are '
    + 'measured and Bob corrects with X and Z gates controlled by the outcomes, so it works every time: teleportation. The '
    + 'proof is PQS’s, with the outcomes a and b as phases: every step is checked for all four values.',
  features: ['node-cup', 'node-cap', 'circuit-diagram-reading', 'circuit-reading-taut', 'circuit-reading-corrected', 'circuit-measure',
    'circuit-classical-control', 'proof-check', 'proof-rule-note', 'proof-outcome-phases', 'proof-for-all', 'rule-colour', 'rule-fuse', 'rule-identity', 'rewrite-fuse', 'rewrite-identity-spider'],
  build() {
    const d = diagram('Teleportation: a snake', snake);
    const r = readingOf(d, 'correct');
    const p = chain('Teleportation (PQS §3.3.2)', teleportDiagram, [
      { rule: 'colour', pick: d => one(d, 'x-spider', n => n.outputs === 0 && nbrs(d, n).some(m => m.type.key === 'hadamard')), note: 'color change (cc): H and X(bπ) make Z(bπ)' },
      { rule: 'fuse', pick: d => pairOf(d, 'z-spider', n => n.outputs === 0, 'z-spider'), note: 'fuse spiders (sp)' },
      { rule: 'fuse', pick: d => all(d, 'z-spider'), note: 'fuse spiders (sp), through the Bell pair: bπ + bπ = 2bπ = 0' },
      { rule: 'identity', pick: d => all(d, 'z-spider'), note: 'remove identity (id): the wire stays bent' },
      { rule: 'fuse', pick: d => pairOf(d, 'x-spider', n => n.inputs === 2, 'x-spider', m => m.outputs === 0), note: 'fuse spiders (sp)' },
      { rule: 'fuse', pick: d => all(d, 'x-spider'), note: 'fuse spiders (sp), along the bent wire: aπ + aπ = 2aπ = 0' },
      { rule: 'identity', pick: d => all(d, 'x-spider'), note: 'remove identity (id)' },
    ], { forAll: ['a', 'b'] });
    return split('horizontal', 0.5,
      split('vertical', 0.45, leaf('Diagram Editor', { docId: d.id, orientation: 'circuit', view: { fitted: true } }), leaf('Circuit Editor', { docId: r.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

demos.push({
  id: 'pqs03-entangle',
  anchor: 'sec-3-3-3',
  name: '3.9 Detecting entanglement',
  description: 'PQS §3.3.3, circuit (3.87): four qubits from |0000⟩ and fourteen gates. Its state is '
    + '½(|0000⟩ + i|0100⟩ + |1011⟩ + i|1111⟩): q1 is on its own, in (|0⟩ + i|1⟩)/√2, and q0, q2, q3 share a GHZ state. '
    + 'PQS finds this by simplifying the diagram (below the circuit, shown with time running left to right). The '
    + 'Amplitude Viewer finds it from the numbers: choose wires to see which have a state of their own. The diagram '
    + '“(3.87) simplified” is where PQS’s simplification ends, and the Circuit Editor at the bottom reads it back as a '
    + 'circuit (⇢▤): a shorter circuit for the same state, with no post-selection.',
  features: ['circuit-place-gates', 'gate-h', 'gate-s', 'circuit-control', 'link-circuit-diagram', 'diagram-orientation', 'amp-list', 'amp-wires', 'amp-entangled-note', 'circuit-diagram-reading'],
  build() {
    const c = circuit('Circuit (3.87)', 4, C387, ['0', '0', '0', '0']);
    const s = diagram('(3.87) simplified', simplified387);
    const ok = checkStep(derivedDiagram(c).toIR(), s.toIR(), '≈');
    if (ok.status !== 'ok') throw new Error(`pqs03-entangle: the simplified diagram is not (3.87)'s state: ${ok.hint}`);
    const r = readingOf(s, 'drawn');
    return split('horizontal', 0.6,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Diagram Editor', { docId: derivedDiagram(c).id, orientation: 'circuit', view: { fitted: true } })),
      split('vertical', 0.5, leaf('Amplitude Viewer', { docId: c.id }), leaf('Circuit Editor', { docId: r.id })));
  },
});

demos.push({
  id: 'pqs03-bv',
  anchor: 'sec-3-3-4',
  name: '3.10 Bernstein–Vazirani',
  description: 'PQS §3.3.4 with the secret s = 101: H on the first three qubits, the oracle U_f, and H again; the last qubit '
    + 'starts in |−⟩. The oracle is a CNOT onto q3 from each qubit where s has a 1. As a ZX-diagram the two X spiders on q3 '
    + 'fuse into one, joined to the Z spiders on q0 and q2: PQS’s (3.88). The Amplitude Viewer shows the outcome: |101⟩ '
    + 'on the first three qubits, with certainty.',
  features: ['circuit-place-gates', 'circuit-inputs', 'gate-h', 'circuit-control', 'amp-list', 'proof-check', 'proof-rule-note', 'rule-fuse', 'link-circuit-diagram'],
  build() {
    const c = circuit('Bernstein–Vazirani, s = 101', 4, BV, ['0', '0', '0', '-']);
    const o = circuit('The oracle for s = 101', 4, [...cx(0, 0, 3), ...cx(1, 2, 3)], ['open', 'open', 'open', 'open']);
    const p = chain('The oracle as one X spider (3.88)', derivedDiagram(o), [
      { rule: 'fuse', pick: d => all(d, 'x-spider'), note: 'fuse spiders (sp)' },
    ]);
    return split('horizontal', 0.55,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Amplitude Viewer', { docId: c.id })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqs03-postselect',
  anchor: 'sec-3-4',
  name: '3.11 Reading a diagram with post-selection',
  description: 'PQS §3.4.1: any ZX-diagram is a circuit with post-selection. Here is the Bernstein–Vazirani oracle drawn as '
    + 'PQS’s (3.88), a unitary. Read as drawn (⇢▤), each Z spider copies onto a fresh qubit with a CNOT, and the X spider '
    + 'with three inputs merges them with CNOTs and post-selects ⟨0| twice: the reading says how likely that is. The same '
    + 'map is two CNOTs, with no post-selection at all, but finding them takes circuit extraction, which comes later in Part II.',
  features: ['circuit-diagram-reading', 'node-z-spider', 'node-x-spider', 'numbers-linked', 'numbers-matrix'],
  build() {
    const d = diagram('The oracle (3.88), drawn', bvOracle);
    const r = readingOf(d, 'drawn');
    return split('horizontal', 0.45, leaf('Diagram Editor', { docId: d.id, orientation: 'circuit', view: { fitted: true } }), leaf('Circuit Editor', { docId: r.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 3.1: spiders as matrices (PQS Exercises 3.1 and 3.2)
exercises.push({
  title: 'Spiders as matrices',
  level: 1,
  summary: 'Build the X spider with two inputs, one output and phase π, find the classical map it is (PQS Exercise 3.2), and the ranks a Z spider can have (Exercise 3.1).',
  statement: 'A Z spider with m inputs, n outputs and phase α is $|0\\cdots 0\\rangle\\langle 0\\cdots 0| + e^{i\\alpha}|1\\cdots 1\\rangle\\langle 1\\cdots 1|$, '
    + 'and an X spider is the same with $|+\\rangle, |-\\rangle$ in place of $|0\\rangle, |1\\rangle$ (PQS (3.1), (3.4)). Phase-free, the X spider '
    + 'with two inputs and one output is the XOR, $|x, y\\rangle \\mapsto |x \\oplus y\\rangle$ up to a number (PQS (3.8)).\n\n'
    + '- (a) In the diagram **XOR with a phase**, draw an X spider with two inputs, one output and phase π. Give it its two input '
    + 'wires and its output wire; the Numbers Editor beside it shows its matrix.\n'
    + '- (b), (c) and (d) Answer the questions below. *Adapted from PQS Exercises 3.1 and 3.2.*',
  done: '“XOR with a phase” is the X spider asked for, and the questions are answered.',
  features: ['node-x-spider', 'diagram-add-node', 'diagram-spider-legs', 'diagram-label', 'diagram-draw-wire', 'numbers-linked', 'numbers-matrix', 'numbers-properties', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'XOR with a phase', equals: '\\frac{1}{\\sqrt{2}}(|1\\rangle\\langle 00| + |0\\rangle\\langle 01| + |0\\rangle\\langle 10| + |1\\rangle\\langle 11|)',
      label: '(a) “XOR with a phase” is the X spider with two inputs, one output and phase π' },
    { kind: 'choice', id: 'map', label: '(b) The classical map',
      question: 'Which map of bits is the X spider with two inputs, one output and phase π, up to a number?',
      options: ['|x, y⟩ ↦ |x ⊕ y⟩, the XOR', '|x, y⟩ ↦ |x ⊕ y ⊕ 1⟩, the XOR followed by NOT', '|x, y⟩ ↦ |x AND y⟩', '|x, y⟩ ↦ (−1)^(x⊕y) |x ⊕ y⟩'],
      answer: 1,
      explain: 'The phase π makes the coefficient 1 − e^{iπ} = 2 when x ⊕ y = 1 and 1 + e^{iπ} = 0 when it is 0, on the output |0⟩; so the output is |1⟩ exactly when the parity is even. It is the XOR followed by an X gate: X(π) fused onto the XOR.',
      why: ['That is the phase-free X spider: look at the Numbers Editor for the one with phase π.', null, 'AND is not linear over 𝔽₂, and no single spider computes it: (1,1) and (0,0) give different outputs here.', 'The matrix has no minus signs: look again.'] },
    { kind: 'choice', id: 'rank', label: '(c) The rank of a Z spider',
      question: 'A Z spider with m ≥ 1 inputs and n ≥ 1 outputs is a 2ⁿ × 2ᵐ matrix. What is its rank?',
      options: ['1', '2', 'min(2ᵐ, 2ⁿ)', 'It depends on the phase'],
      answer: 1,
      explain: 'Its matrix has exactly two non-zero entries, a 1 and e^{iα}, in different rows and columns (|0…0⟩⟨0…0| and |1…1⟩⟨1…1|), so its rank is 2 whatever α is.',
      why: ['There are two non-zero entries, in different rows and different columns.', null, 'Most of its entries are 0: only two are not.', 'e^{iα} is never 0, so the phase cannot change the rank.'] },
    { kind: 'choice', id: 'rank0', label: '(d) With no inputs',
      question: 'Now let m = 0 (a state, or a number if n = 0 too). Which ranks can a Z spider have?',
      options: ['Only 1', '1, or 0 when n = 0 and α = π', 'Only 2', '0, 1 or 2'],
      answer: 1,
      explain: 'A state |0…0⟩ + e^{iα}|1…1⟩ is a non-zero vector, rank 1. With n = 0 it is the number 1 + e^{iα}, which is 0 exactly when α = π (PQS (3.26)).',
      why: ['Look at PQS (3.26): one of these numbers is 0.', null, 'A state is a single column: its rank is at most 1.', 'A single column cannot have rank 2.'] },
  ],
  ungraded: [],
  build() {
    const x = diagram('XOR with a phase', () => {});
    diagram('XOR: an X spider', xorSpider());
    return withExercise(split('horizontal', 0.55, leaf('Diagram Editor', { docId: x.id, orientation: 'circuit', view: { fitted: true } }), leaf('Numbers Editor', { docId: x.id })));
  },
});

// 3.2: numbers as diagrams (PQS Exercise 3.5 (a), (c))
const NO_BOXES = { scalar: [], morphism: [], state: [], effect: [] };
exercises.push({
  title: 'Numbers from spiders',
  level: 1,
  summary: 'Make the numbers −1 and ½ out of spiders alone (PQS Exercise 3.5 (a) and (c)).',
  statement: 'A ZX-diagram with no inputs and no outputs is a number, and putting two side by side multiplies them (PQS §3.1.4). '
    + 'PQS (3.26) lists a few: a single Z spider with no legs and phase α is $1 + e^{i\\alpha}$; a Z spider with phase α joined '
    + 'by one wire to an X spider with phase π is $\\sqrt{2}e^{i\\alpha}$; a Z and an X spider joined by three wires are $1/\\sqrt{2}$.\n\n'
    + '- (a) In the diagram **Minus one**, make the number −1 from spiders only (no number pieces, boxes, states or effects).\n'
    + '- (b) In **One half**, make ½ the same way.\n\n'
    + 'Check your numbers in the Numbers Editor. *Adapted from PQS Exercise 3.5.*',
  done: 'Both diagrams are the numbers asked for, made of spiders only.',
  features: ['node-z-spider', 'node-x-spider', 'diagram-add-node', 'diagram-spider-legs', 'diagram-label', 'diagram-draw-wire', 'numbers-linked', 'numbers-matrix'],
  checks: [
    { kind: 'diagram', doc: 'Minus one', equals: '-1', nodes: NO_BOXES, label: '(a) “Minus one” is −1, made of spiders only' },
    { kind: 'diagram', doc: 'One half', equals: '\\frac{1}{2}', nodes: NO_BOXES, label: '(b) “One half” is ½, made of spiders only' },
  ],
  ungraded: [],
  build() {
    const m = diagram('Minus one', () => {});
    diagram('One half', () => {});
    diagram('1/√2: three wires', zxPair(3));
    return withExercise(split('horizontal', 0.55, leaf('Diagram Editor', { docId: m.id, orientation: 'circuit', view: { fitted: true } }), leaf('Numbers Editor', { docId: m.id })));
  },
});

// 3.3: conjugate, transpose and adjoint (PQS §3.1.5, Exercise 3.6)
exercises.push({
  title: 'Conjugate, transpose, adjoint',
  level: 1,
  summary: 'Draw the conjugate, the transpose and the adjoint of a one-qubit state as ZX-diagrams, and compose them with it (PQS §3.1.5, Exercise 3.6).',
  statement: 'PQS §3.1.5: negating every phase of a ZX-diagram gives the **conjugate** of its matrix; turning every input into an '
    + 'output and back with cups and caps gives the **transpose**; doing both gives the **adjoint**. The diagram **ψ** is '
    + '$\\frac{1}{\\sqrt{2}}$ times a Z spider with one output and phase π/2, the state $\\frac{1}{\\sqrt{2}}(|0\\rangle + i|1\\rangle)$.\n\n'
    + '- (a) In **Conjugate**, draw the conjugate of ψ (a state).\n'
    + '- (b) In **Transpose**, draw its transpose (an effect: one input, no outputs).\n'
    + '- (c) In **Adjoint**, draw its adjoint.\n'
    + '- (d) Answer the question below. *Adapted from PQS Exercise 3.6.*',
  done: 'The three diagrams are the conjugate, the transpose and the adjoint of ψ, and the question is answered.',
  features: ['node-z-spider', 'node-scalar', 'diagram-add-node', 'diagram-label', 'diagram-spider-legs', 'diagram-conjugate', 'diagram-transpose', 'diagram-adjoint', 'numbers-linked', 'numbers-matrix', 'exercise-choice'],
  checks: [
    { kind: 'matrix', doc: 'Conjugate', of: 'ψ', op: 'conjugate', label: '(a) “Conjugate” is the conjugate of ψ' },
    { kind: 'matrix', doc: 'Transpose', of: 'ψ', op: 'transpose', label: '(b) “Transpose” is the transpose of ψ' },
    { kind: 'matrix', doc: 'Adjoint', of: 'ψ', op: 'adjoint', label: '(c) “Adjoint” is the adjoint of ψ' },
    { kind: 'choice', id: 'compose', label: '(d) Composing',
      question: 'Plug ψ into its transpose, and into its adjoint. Which two numbers do you get?',
      options: ['1 and 1', '0 and 1', '1 and 0', 'i and 1'],
      answer: 1,
      explain: 'ψᵀψ = ½(1·1 + i·i) = 0, while ψ†ψ = ½(1 + (−i)(i)) = 1: the transpose does not conjugate, so it is not the inner product. This is why PQS works with Z and X and not Y (Remark 3.1.2): (|0⟩ + i|1⟩)/√2 is a Y eigenstate, and it is not its own conjugate.',
      why: ['Work out ψᵀψ: the i is not conjugated.', null, 'The other way round: ψ is normalized, so ψ†ψ = 1.', 'ψᵀψ = ½(1 + i²).'] },
  ],
  ungraded: [],
  build() {
    const psi = diagram('ψ', d => { const z = Z(d, 200, 320, 0, 1, 'π/2'); wire(d, z, 0, inWire(d, 200, 200), 0); add(d, NT.SCALAR, 290, 320, { label: '1/√2' }); });
    const c = diagram('Conjugate', () => {});
    diagram('Transpose', () => {}); diagram('Adjoint', () => {});
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: psi.id, orientation: 'circuit', view: { fitted: true } }), leaf('Diagram Editor', { docId: c.id, orientation: 'circuit', view: { fitted: true } })),
      leaf('Numbers Editor', { docId: c.id })));
  },
});

// 3.4: Which qubits are entangled? (PQS Exercise 3.17)
exercises.push({
  title: 'Which qubits are entangled?',
  level: 1,
  summary: 'Find which qubit of PQS Exercise 3.17’s circuit is unentangled, and in which state (PQS §3.3.3).',
  statement: 'PQS §3.3.3 finds which qubits a circuit entangles by simplifying its ZX-diagram. The circuit **Exercise 3.17** is '
    + 'the one in PQS Exercise 3.17, from |0000⟩. Its diagram is below it, drawn with time running left to right.\n\n'
    + '- (a) Simplify the diagram as PQS does (fuse spiders, remove identities, copy states, move Hadamards with color '
    + 'change), on paper or in a proof of your own, until you can see which qubits are joined to which. Then check your '
    + 'answer in the Amplitude Viewer: choose wires to see which have a state of their own.\n'
    + '- (b) and (c) Answer the questions below. *Adapted from PQS Exercise 3.17.*',
  done: 'Both questions are answered.',
  features: ['link-circuit-diagram', 'diagram-orientation', 'amp-list', 'amp-wires', 'amp-entangled-note', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'alone', label: '(b) The unentangled qubit',
      question: 'Which qubit is not entangled with the others?',
      options: ['q0', 'q1', 'q2', 'q3'],
      answer: 1,
      explain: 'q1’s Hadamards and S leave it in a state of its own; q0, q2 and q3 end up joined (the last CNOT, from q0 to q3, entangles q3 with them).',
      why: ['q0 is the control of three CNOTs whose targets keep what it gave them.', null, 'q2 is the target of two CNOTs from q0 that do not cancel: H on q0 comes between them.', 'q3 starts in |+⟩ and is the target of the last CNOT, from q0.'] },
    { kind: 'choice', id: 'state', label: '(c) Its state',
      question: 'What state is that qubit in?',
      options: ['|0⟩', '|1⟩', '|+⟩', '(|0⟩ + i|1⟩)/√2'],
      answer: 2,
      explain: 'Its amplitudes are the same for 0 and 1, with the same sign: |+⟩, an X-basis state, a one-legged Z spider in ZX.',
      why: ['The Amplitude Viewer gives it 1 half the time.', 'The Amplitude Viewer gives it 0 half the time.', null, 'That is q1 of (3.87), in the demo. Here there is no i.'] },
  ],
  ungraded: ['(a) the simplification itself'],
  build() {
    const c = circuit('Exercise 3.17', 4, C317, ['0', '0', '0', '0']);
    c._undoStack = [];
    return withExercise(split('horizontal', 0.55,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Diagram Editor', { docId: derivedDiagram(c).id, orientation: 'circuit', view: { fitted: true } })),
      leaf('Amplitude Viewer', { docId: c.id })));
  },
});

// 3.5: an X through a CNOT (PQS §3.2.2, Example 3.2.3)
exercises.push({
  title: 'An X through a CNOT',
  level: 2,
  summary: 'Prove with π-copy and spider fusion that X on the control before a CNOT is X on both qubits after it (PQS §3.2.2, Example 3.2.3).',
  statement: 'Pushing Pauli gates through a circuit takes only (sp), (π) and (cc) (PQS Example 3.2.3). The demo pushes a Z '
    + 'through the target of a CNOT; here you push an X through its control.\n\n'
    + '- (a) In the Proof Editor, the first step is X(π) on q0 followed by a CNOT, and the last is the CNOT followed by X(π) '
    + 'on both qubits. Fill in the steps between, each one rewrite: π-copy the X(π) through the Z spider, fuse what '
    + 'reaches the X spider, and then unfuse, (sp) from right to left, so that the π ends up on the target’s output alone. '
    + 'To unfuse, select the spider and the pieces whose legs should move onto a new phase-free spider (a Wire piece '
    + 'stands for an open leg), and choose Unfuse these legs.\n',
  done: 'The proof is solved: every step checks.',
  features: ['proof-goal', 'proof-check', 'rule-picopy', 'rule-fuse', 'rewrite-unfuse', 'diagram-rewrite-buttons', 'proof-rule-note'],
  checks: [{ kind: 'goal', proof: 'An X through a CNOT', label: '(a) X on the control is X on both: the proof is solved' }],
  ungraded: [],
  build() {
    const a = circuit('X, then a CNOT', 2, [[0, 0, 'X'], ...cx(1, 0, 1)], OPEN2);
    const b = circuit('A CNOT, then X on both', 2, [...cx(0, 0, 1), [1, 0, 'X'], [1, 1, 'X']], OPEN2);
    const p = goalProof('An X through a CNOT', { from: withWires(derivedDiagram(a)) }, { from: withWires(derivedDiagram(b)) }, { minSteps: 3 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'pqs' })));
  },
});

// 3.6: Hadamards turn a CNOT round (PQS §3.2.3)
exercises.push({
  title: 'Hadamards turn a CNOT round',
  level: 2,
  summary: 'Prove with color change that a CNOT with Hadamards on both qubits, before and after, is the CNOT the other way round (PQS §3.2.3).',
  statement: 'The color-change rule (cc) says a Hadamard on every leg of a spider changes its color, and (hh) that two '
    + 'Hadamards cancel (PQS (3.50)). Together they prove a well-known circuit identity.\n\n'
    + '- (a) The first step is H on both qubits, a CNOT from q0 to q1, and H on both qubits again. The last is a CNOT from q1 '
    + 'to q0. Fill in the steps between, each one rewrite (color change, cancel H·H).\n'
    + '- (b) Answer the question below.',
  done: 'The proof is solved, and the question is answered.',
  features: ['proof-goal', 'proof-check', 'rule-colour', 'rule-hh', 'diagram-rewrite-buttons', 'proof-rule-note', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'Hadamards turn a CNOT round', label: '(a) The proof is solved' },
    { kind: 'choice', id: 'why', label: '(b) Why it works',
      question: 'In ZX terms, why does the CNOT turn round?',
      options: [
        'Color change swaps the colors of its two spiders, and the Z spider marks the control',
        'Hadamards commute with CNOTs',
        'The CNOT is its own inverse',
        'A CNOT is symmetric in its two qubits',
      ],
      answer: 0,
      explain: 'The control is the Z spider and the target the X spider. With H on every leg, each changes color (cc), so the Z spider is now on q1 and the X spider on q0: the CNOT from q1 to q0.',
      why: [null, 'They do not: then the two circuits would both be the CNOT from q0 to q1.', 'True, but it is not what turns it round.', 'A CZ is (demo 3.4); a CNOT is not, which is why it turns round.'] },
  ],
  ungraded: [],
  build() {
    const a = circuit('H, CNOT, H on both', 2, [[0, 0, 'H'], [0, 1, 'H'], ...cx(1, 0, 1), [2, 0, 'H'], [2, 1, 'H']], OPEN2);
    const b = circuit('CNOT from q1 to q0', 2, cx(0, 1, 0), OPEN2);
    const p = goalProof('Hadamards turn a CNOT round', { from: derivedDiagram(a) }, { from: derivedDiagram(b) }, { minSteps: 3 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'pqs' })));
  },
});

// 3.7: two CNOTs and a swap (PQS (3.59))
exercises.push({
  title: 'Two CNOTs and a swap',
  level: 2,
  summary: 'Prove in one step of strong complementarity that a CNOT one way and then the other is a CNOT followed by a swap (PQS (3.59)).',
  statement: 'Strong complementarity (sc) relates CNOT gates and the swap (PQS §3.2.4.1). Draw a CNOT from q0 to q1 and then '
    + 'one from q1 to q0 as a ZX-diagram: its four spiders, Z, X, Z, X, joined in a square, are a complete bipartite graph, '
    + 'the right-hand side of (sc) (PQS (3.56)).\n\n'
    + '- (a) The first step is the two CNOTs, the last a CNOT from q1 to q0 followed by a swap. Fill in the steps between: '
    + 'select the four spiders and apply strong complementarity from right to left, then redraw if you like (only '
    + 'connectivity matters).\n'
    + '- (b) Answer the question below.',
  done: 'The proof is solved, and the question is answered.',
  features: ['proof-goal', 'proof-check', 'rule-bialgebra', 'diagram-rewrite-buttons', 'diagram-select-move', 'rule-deform', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'Two CNOTs and a swap', label: '(a) The proof is solved' },
    { kind: 'choice', id: 'three', label: '(b) Three CNOTs',
      question: 'PQS (3.60) uses (3.59) to prove that three CNOTs make a swap. What else does the proof need?',
      options: ['That two CNOTs in a row cancel', 'That a swap is its own inverse, and nothing else', 'The Euler decomposition', 'Nothing: (3.59) is already three CNOTs'],
      answer: 0,
      explain: 'Add a third CNOT from q0 to q1 to both sides of (3.59). On the right, push it through the swap: it becomes a CNOT from q1 to q0 next to the one already there, and two CNOTs in a row cancel (3.61), by fusion and complementarity (3.67). Part II’s Chapter 4 has you prove that.',
      why: [null, 'The swap does not go away: it is what you want to end with.', 'There are no Hadamards or phases in a CNOT circuit.', '(3.59) has two CNOTs on the left.'] },
  ],
  ungraded: [],
  build() {
    const a = circuit('CNOT, then CNOT the other way', 2, [...cx(0, 0, 1), ...cx(1, 1, 0)], OPEN2);
    const b = circuit('CNOT from q1 to q0, then a swap', 2, [...cx(0, 1, 0), [1, 0, 'swap'], [1, 1, 'swap']], OPEN2);
    const p = goalProof('Two CNOTs and a swap', { from: derivedDiagram(a) }, { from: derivedDiagram(b) }, { minSteps: 1 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'strong complementarity' })));
  },
});

// 3.8: Bernstein–Vazirani, proved in ZX (PQS §3.3.4)
/** |+⟩|+⟩|+⟩|−⟩ into the oracle (3.88) for s = 101, as spiders: |+⟩ ∝ Z(0), |−⟩ ∝ Z(π) (PQS (3.3)). */
function bvInput(d) {
  const outs = [100, 200, 300, 400].map(x => inWire(d, x, 150));
  const p0 = Z(d, 100, 470, 0, 1), p1 = Z(d, 200, 470, 0, 1), p2 = Z(d, 300, 470, 0, 1), m3 = Z(d, 400, 470, 0, 1, 'π');
  const z0 = Z(d, 100, 360, 1, 2), z2 = Z(d, 300, 360, 1, 2), x3 = X(d, 400, 280, 3, 1);
  wire(d, p0, 0, z0, 0); wire(d, z0, 0, outs[0], 0); wire(d, z0, 1, x3, 0);
  wire(d, p1, 0, outs[1], 0);
  wire(d, p2, 0, z2, 0); wire(d, z2, 0, outs[2], 0); wire(d, z2, 1, x3, 1);
  wire(d, m3, 0, x3, 2); wire(d, x3, 0, outs[3], 0);
}
/** |−⟩|+⟩|−⟩|−⟩: Z(π) wherever s has a 1, and on the last qubit. */
function bvOutput(d) {
  ['π', '', 'π', 'π'].forEach((ph, k) => { const x = 100 + 100 * k; wire(d, Z(d, x, 330, 0, 1, ph), 0, inWire(d, x, 180), 0); });
}
exercises.push({
  title: 'Bernstein–Vazirani, by copying',
  level: 2,
  summary: 'Prove with state copy and spider fusion that the Bernstein–Vazirani oracle (3.88) puts |−⟩ exactly where the secret has a 1 (PQS §3.3.4).',
  statement: 'In the Bernstein–Vazirani problem, f(x) = s · x for a secret bit string s, and one query to the oracle '
    + '$U_f|x, y\rangle = |x, y \oplus f(x)\rangle$ finds s (PQS §3.3.4). As a ZX-diagram the oracle is a Z spider on each qubit '
    + 'i with sᵢ = 1, all joined to one X spider on the last qubit (PQS (3.88)). Here s = 101, and the inputs are |+⟩, a '
    + 'phase-free Z spider, on the first three qubits and |−⟩, a Z(π) spider, on the last (PQS (3.3)).\n\n'
    + '- (a) In the Proof Editor, the first step is the oracle with these inputs, and the last is Z(π), Z(0), Z(π), Z(π): '
    + '|−⟩|+⟩|−⟩|−⟩, up to a number (≈). Fill in the steps between, each one rewrite. Start by copying the |−⟩ through the X '
    + 'spider: it is a state of the other color, so it copies (PQS: the π-labeled Z spider is copied through the X spider).\n'
    + '- (b) and (c) Answer the questions below.',
  done: 'The proof is solved, and both questions are answered.',
  features: ['proof-goal', 'proof-check', 'proof-relation', 'rule-copy', 'rule-fuse', 'diagram-rewrite-buttons', 'exercise-choice'],
  checks: [
    { kind: 'goal', proof: 'Bernstein–Vazirani for s = 101', label: '(a) The proof is solved' },
    { kind: 'choice', id: 'measure', label: '(b) Reading out s',
      question: 'The first three qubits end in |−⟩|+⟩|−⟩. What does the algorithm do next to get s = 101?',
      options: ['Apply H to each and measure in the Z basis: |−⟩ gives 1 and |+⟩ gives 0', 'Measure each in the Z basis straight away', 'Apply the oracle again', 'Nothing: the state is |101⟩ already'],
      answer: 0,
      explain: 'H|−⟩ = |1⟩ and H|+⟩ = |0⟩, so measuring after the final Hadamards gives s with certainty. Measuring |±⟩ in the Z basis straight away would give random bits.',
      why: [null, '|+⟩ and |−⟩ give 0 and 1 with probability ½ each in the Z basis.', 'One query is the point.', '|−⟩ is not |1⟩: they differ by a Hadamard.'] },
    { kind: 'choice', id: 'minus', label: '(c) Why |−⟩',
      question: 'Why does the last qubit start in |−⟩?',
      options: [
        'Its π copies through the X spider onto every qubit with sᵢ = 1, which marks exactly those qubits',
        'It keeps the last qubit from being entangled, for no other reason',
        'Any state would do',
        'Because |−⟩ is a Z-basis state',
      ],
      answer: 0,
      explain: 'The π of |−⟩ ∝ Z(π) passes through the oracle’s X spider and lands on the wires to the qubits with sᵢ = 1, where it fuses into their |+⟩ spiders and makes them |−⟩. With |+⟩ there instead, a phase-free Z spider, there would be no π to copy, and the first qubits would be left alone.',
      why: [null, 'It does more than that: it is what puts s on the first qubits.', 'With |+⟩ on the last qubit, the copies would be phase-free and change nothing.', '|−⟩ is an X-basis state: a Z spider, which is why it copies through the X spider.'] },
  ],
  ungraded: [],
  build() {
    const p = goalProof('Bernstein–Vazirani for s = 101', { build: bvInput }, { build: bvOutput }, { relation: '≈', minSteps: 3 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'copy' })));
  },
});

// 3.9: another Euler decomposition of H (PQS (3.84), Exercise 3.16)
exercises.push({
  title: 'Another Euler decomposition',
  level: 3,
  summary: 'Prove with (cc), (hh) and (eu) that X(π/2) Z(π/2) X(π/2) is a Hadamard too, up to a number (PQS (3.84), Exercise 3.16).',
  statement: 'The Euler rule (eu) writes H as Z(π/2), X(π/2), Z(π/2) up to a number (PQS (3.81)). PQS (3.84) lists other ways '
    + 'of writing H with spiders, and Exercise 3.16 asks you to prove them from (3.81). Here is one, the colors swapped: '
    + 'X(π/2), Z(π/2), X(π/2) is H too.\n\n'
    + '- (a) The first step is X(π/2), Z(π/2), X(π/2) on one wire, the last is H, related by ∝ (≈ in the Playground). Fill in '
    + 'the steps between, each one rewrite: color change, cancel H·H, and the Euler decomposition.\n',
  done: 'The proof is solved.',
  features: ['proof-goal', 'proof-check', 'proof-relation', 'rule-colour', 'rule-hh', 'rule-euler', 'diagram-rewrite-buttons'],
  checks: [{ kind: 'goal', proof: 'X(π/2) Z(π/2) X(π/2) is H', label: '(a) The proof is solved' }],
  ungraded: [],
  build() {
    const xzx = d => { const i = inWire(d, 200, 460), a = X(d, 200, 380, 1, 1, 'π/2'), b = Z(d, 200, 300, 1, 1, 'π/2'), c = X(d, 200, 220, 1, 1, 'π/2'), o = inWire(d, 200, 140);
      wire(d, i, 0, a, 0); wire(d, a, 0, b, 0); wire(d, b, 0, c, 0); wire(d, c, 0, o, 0); };
    const h = d => { const i = inWire(d, 200, 460), x = H(d, 200, 300), o = inWire(d, 200, 140); wire(d, i, 0, x, 0); wire(d, x, 0, o, 0); };
    const p = goalProof('X(π/2) Z(π/2) X(π/2) is H', { build: xzx }, { build: h }, { relation: '≈', minSteps: 4 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'pqs' })));
  },
});

// 3.10: magic state injection (PQS §3.3.1)
exercises.push({
  title: 'Magic state injection',
  level: 3,
  summary: 'Complete the magic state injection protocol so that it applies T to any input, whatever the measurement gives (PQS §3.3.1, (3.85)–(3.86)).',
  statement: 'A T gate can be applied without a T gate on the qubit itself, by using up a magic state |T⟩ = |0⟩ + e^{iπ/4}|1⟩ '
    + '(PQS §3.3.1). In the circuit **Injection**, q0 is the input and q1 is made into |T⟩ (normalized) by H and T.\n\n'
    + '- (a) Add a CNOT from q0 to q1, measure q1, and add an S gate on q0 controlled by the measured q1 (a measured wire can '
    + 'be a control), so that the circuit, with q1 discarded at the end, is $\\rho \\mapsto T\\rho T^\\dagger$. Use no other T gate.\n'
    + '- (b) and (c) Answer the questions below.',
  done: '“Injection” applies T to any input, and both questions are answered.',
  features: ['circuit-measure', 'circuit-classical-control', 'circuit-control', 'circuit-place-gates', 'gate-s', 'gate-t', 'circuit-outputs', 'numbers-process', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Injection', equals: '\\rho \\mapsto T \\rho T^\\dagger', maxT: 1, label: '(a) “Injection” is the channel ρ ↦ TρT†, with one T gate' },
    { kind: 'choice', id: 'phase', label: '(b) The outcome 1',
      question: 'In PQS’s proof (3.86), what has happened to the phase on q0 when the measurement gives 1, before the correction?',
      options: ['It is π/4, as wanted', 'It is −π/4: the π of the outcome passed through |T⟩’s spider by π-copy and flipped its phase', 'It is π/2', 'It is lost: the qubit is now in a basis state'],
      answer: 1,
      explain: 'With a = 1, (π) turns Z(π/4) into Z(−π/4), and −π/4 + π/2 = π/4: the S gate, Z(π/2), puts it right. In general (−1)^a π/4 + a π/2 = π/4.',
      why: ['That is the outcome 0: then no correction is needed.', null, 'π/2 is what the correction adds.', 'The measured qubit is the one that is lost; q0 keeps a phase.'] },
    { kind: 'choice', id: 'cost', label: '(c) Why bother',
      question: 'Why is this worth doing, rather than applying T directly?',
      options: [
        'In fault-tolerant hardware, Clifford gates (CNOT, S, measurement) are cheap and T is not; T can be paid for with magic states made in advance',
        'T gates cannot be applied to a qubit directly at all',
        'It uses fewer gates',
        'It makes T deterministic, where it would otherwise be random',
      ],
      answer: 0,
      explain: 'Everything in the protocol except the magic state is Clifford. Error-correcting codes give cheap Clifford gates but not T (PQS ch. 11–12), so T gates are made by preparing |T⟩ states separately (magic state distillation) and injecting them.',
      why: [null, 'T is a perfectly good unitary; the question is its cost.', 'It uses more: a CNOT, a measurement and an S besides the state.', 'A T gate is deterministic already.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Injection', 2, [[0, 1, 'H'], [1, 1, 'T']], ['open', '0']);
    c.setOutput(1, 'discard');
    c._undoStack = [];
    return withExercise(split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })));
  },
});

// 3.11: teleportation, from a diagram and in a circuit (PQS §3.3.2, §3.4.1)
exercises.push({
  title: 'Teleportation, read and built',
  level: 3,
  summary: 'Read the teleportation snake as a circuit three ways, then add Bob’s corrections to PQS’s teleportation circuit (PQS §3.3.2, §3.4.1).',
  statement: 'A ZX-diagram is a circuit with post-selection (PQS §3.4.1), and a cup and a cap make teleportation (PQS §3.3.2). '
    + 'The diagram **Snake** is a cap and a cup joined into a plain wire, bent; the Circuit Editor on the right reads it as a '
    + 'circuit. Choose the reading at its top: As drawn, Pulled taut, Measure and correct.\n\n'
    + '- (a) and (b) Answer the questions below.\n'
    + '- (c) The circuit **Teleportation** is PQS’s, up to the measurements: q0 is Alice’s qubit, q1 and q2 a Bell pair, a CNOT '
    + 'from q1 to q0 and H on q1, and both of Alice’s qubits measured and discarded. Add Bob’s corrections on q2, a Z '
    + 'controlled by q1 and an X controlled by q0 (in PQS’s order), so that the circuit is $\\rho \\mapsto \\rho$.',
  done: 'Both questions are answered, and “Teleportation” is the identity channel.',
  features: ['circuit-diagram-reading', 'circuit-reading-taut', 'circuit-reading-corrected', 'node-cup', 'node-cap', 'circuit-measure', 'circuit-classical-control',
    'circuit-place-gates', 'gate-x', 'gate-z', 'circuit-doc-select', 'numbers-process', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'drawn', label: '(a) As drawn',
      question: 'Read as drawn, the cap is a Bell measurement post-selected on one outcome. How likely is that outcome, for any input?',
      options: ['1', '1/2', '1/4', '1/8'],
      answer: 2,
      explain: 'A Bell measurement has four outcomes, all equally likely here whatever the input: the reading reports 1/4. Post-selecting k such caps costs (1/4)^k, which is why PQS §3.4.1 calls this approach unsatisfying.',
      why: ['Then there would be nothing to correct: look at what the Circuit Editor reports.', 'There are two measured qubits.', null, 'There is only one cap.'] },
    { kind: 'choice', id: 'correct', label: '(b) Measure and correct',
      question: 'Put a box f (one input, one output) on the snake between the cup and the cap, and choose Measure and correct. Why does the reading now keep the cap post-selected?',
      options: [
        'A correction would have to be f P f† for a Pauli P, and for an arbitrary f that is neither a Pauli nor a one-qubit Clifford gate',
        'Boxes cannot be read as circuits',
        'The snake with a box on it is no longer a wire, so there is nothing to teleport',
        'Measurements cannot be followed by named boxes',
      ],
      answer: 0,
      explain: 'The reading looks for corrections on the output: Pauli gates first, then one-qubit Clifford gates. With f in the way, Bob would need f P f† for a Pauli P, which is a Clifford gate only when f is (Clifford gates are exactly those that carry Paulis to Paulis). With H in place of f the corrections are found: X and Z swap roles.',
      why: [null, 'It reads a box as a named gate: try it.', 'It is fᵀ now (pulled taut), still worth teleporting.', 'The reading puts the measurement and corrections after everything else.'] },
    { kind: 'diagram', doc: 'Teleportation', equals: '\\rho \\mapsto \\rho', only: ['H', 'ctrl', 'X', 'Z', 'measure'], label: '(c) “Teleportation” is the identity channel ρ ↦ ρ' },
  ],
  ungraded: [],
  build() {
    const s = diagram('Snake', snake);
    const r = readingOf(s, 'drawn');
    const t = circuit('Teleportation', 3, TELE_MEASURE, ['open', '0', '0']);
    t.setOutput(0, 'discard'); t.setOutput(1, 'discard');
    t._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.45, leaf('Diagram Editor', { docId: s.id, orientation: 'circuit', view: { fitted: true } }), leaf('Circuit Editor', { docId: r.id })),
      leaf('Circuit Editor', { docId: t.id })));
  },
});

export default {
  number: 3,
  prefix: 'pqs',
  part: 2,
  order: 13.3,
  title: 'The ZX-calculus',
  page: 'pqs03.html',
  demos,
  exercises,
};

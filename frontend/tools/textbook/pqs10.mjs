/**
 * Chapter 10 (Part II) — Controlled gates and classical oracles (Picturing Quantum Software ch. 10):
 * its demos and exercise starters.
 *
 * Text: textbook/pqs10.html. PQS numbers are those of its HTML edition, Preprint Version 1.4.0. In the
 * October 2024 PDF (v1.1.0, ir.cwi.nl/pub/34646) this is Chapter 9: its equations (9.1)–(9.14) are
 * (10.1)–(10.14); from (10.15) to (10.46) its numbers are one higher ((10.29) is its (9.30)); it has no
 * §10.2.4 (graphical Fourier transform), so after that they are lower ((10.57) is its (9.52), (10.61) its
 * (9.56)). Exercises 10.1–10.7 are its 9.1–9.7, and 10.11 is its 9.8. The PDF labels an H-box by a complex
 * number a where the online edition writes a phase α, a = e^{iα}. Bits are written qubit by qubit, q0
 * first; PQS's x₁, x₂, x₃ are the Playground's x₀, x₁, x₂.
 *
 * Every diagram that stands for a gate is checked against the gate's matrix when the workbooks are built,
 * with its number: CCZ = √2 · (Z spiders on a phase-free H-box) (10.14), and the same for the Toffoli
 * (10.15). Each goal proof's last step carries the number that makes it exact (PQS writes ∝).
 */
import { circuit, leaf, split, withExercise, CircuitDocument, goalProof, rewriteProof, diagram, add, wire, inWire, NT, derivedDiagram } from '../demo-kit.mjs';
import { circuitTensor } from '../../js/core/CircuitGates.js';
import { evaluateDiagram } from '../../js/core/ProcessDirac.js';
import { rulesFor } from '../../js/editors/DiagramEditor/Rewrites.js';
import { DiagramDocument } from '../demo-kit.mjs';

const demos = [];
const exercises = [];

/* ---------------- Little circuits and their formulas ---------------- */

const OPEN = n => Array(n).fill('open');
const C = (name, n, cells) => circuit(name, n, cells, OPEN(n));
/** A CNOT at step t, control c, target x. */
const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']];
/** A Toffoli at step t: controls a, b, target x. */
const tof = (t, a, b, x) => [[t, a, 'ctrl'], [t, b, 'ctrl'], [t, x, 'X']];

/** A matrix whose entries are 0, ±1 or ±i, times one common power of √2, as a Dirac formula. */
function diracOf(T, n) {
  const bits = i => i.toString(2).padStart(n, '0');
  const terms = [];
  for (let i = 0; i < T.rows; i++) for (let j = 0; j < T.cols; j++) {
    const [re, im] = T.get(i, j);
    if (Math.hypot(re, im) < 1e-9) continue;
    const r = Math.hypot(re, im), m = Math.round(-2 * Math.log2(r));
    if (Math.abs(r - 2 ** (-m / 2)) > 1e-9) throw new Error(`pqs10: entry ${re} + ${im}i is not a power of √2`);
    const size = m === 0 ? '' : m === 1 ? '\\frac{1}{\\sqrt{2}}' : m === 2 ? '\\frac{1}{2}' : null;
    if (size === null) throw new Error(`pqs10: entry ${re} + ${im}i is too small for a formula`);
    const ph = Math.abs(im) < 1e-9 ? (re > 0 ? '' : '(-1)') : (im > 0 ? 'i' : '(-i)');
    if (Math.abs(re) > 1e-9 && Math.abs(im) > 1e-9) throw new Error(`pqs10: entry ${re} + ${im}i is not real or imaginary`);
    terms.push(`${size}${ph}|${bits(i)}\\rangle` + (T.cols > 1 ? `\\langle ${bits(j)}|` : ''));
  }
  return terms.join(' + ');
}
/** A circuit that is not in the workbook's store (for formulas and checks). */
const detached = (n, cells) => {
  const c = new CircuitDocument('(formula)', n);
  c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } });
  OPEN(n).forEach((st, q) => c.setInput(q, st));
  return c;
};
const mapOf = (n, cells) => circuitTensor(detached(n, cells));
const formulaOf = (n, cells) => diracOf(mapOf(n, cells), n);
/** A = z·B for one complex z (B not all zero), or null. */
const ratio = (A, B) => {
  let z = null;
  for (let k = 0; k < B.d.length; k++) {
    const [c, d] = B.d[k];
    if (Math.hypot(c, d) < 1e-9) { if (Math.hypot(...A.d[k]) > 1e-9) return null; continue; }
    const [a, b] = A.d[k], m = c * c + d * d, w = [(a * c + b * d) / m, (b * c - a * d) / m];
    if (!z) z = w; else if (Math.hypot(z[0] - w[0], z[1] - w[1]) > 1e-9) return null;
  }
  return z;
};
const sameMap = (A, B) => { const z = ratio(A, B); return !!z && Math.hypot(z[0] - 1, z[1]) < 1e-9; };
const sameUpToPhase = (A, B) => { const z = ratio(A, B); return !!z && Math.abs(Math.hypot(...z) - 1) < 1e-9; };
const tensorOf = d => evaluateDiagram(d.toIR()).tensor;
const scratch = build => { const d = new DiagramDocument('(check)'); build(d); return d; };

/* ---------------- Gates as ZX-diagrams with H-boxes ---------------- */

const CCZ_CELLS = [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'Z']];
const TOF_CELLS = tof(0, 0, 1, 2);
const CCZ_MAP = formulaOf(3, CCZ_CELLS);
const XS = [120, 220, 320];

/** PQS (10.14): a Z spider on each wire, all three joined to one phase-free H-box, times √2. */
const cczDiagram = ({ hbox = true, number = true } = {}) => d => {
  const zs = XS.map(x => {
    const i = inWire(d, x, 520), o = inWire(d, x, 100), z = add(d, NT.Z_SPIDER, x, 300, { i: 1, o: hbox ? 2 : 1, label: '' });
    wire(d, i, 0, z, 0); wire(d, z, 0, o, 0);
    return z;
  });
  if (hbox) {
    const h = add(d, NT.H_BOX, 430, 400, { i: 3, o: 0, label: '' });
    zs.forEach((z, k) => wire(d, z, 1, h, k));
  }
  if (number) add(d, NT.SCALAR, 470, 160, { label: '√2' });
};
if (!sameMap(tensorOf(scratch(cczDiagram())), mapOf(3, CCZ_CELLS))) throw new Error('pqs10: (10.14) is not CCZ');

/**
 * PQS (10.15): the Toffoli as an AND and an XOR. Z spiders on the controls feed a phase-free H-box, whose
 * output goes through a two-legged H-box (a Hadamard) into an X spider on the target, times √2.
 * ctrl0: 'open' (an input wire), or a phase for an X-spider state plugged into control q0 ('π' is |1⟩, '' is |0⟩).
 */
const toffoliDiagram = ({ ctrl0 = 'open' } = {}) => d => {
  const i0 = ctrl0 === 'open' ? inWire(d, 120, 520) : add(d, NT.X_SPIDER, 120, 470, { i: 0, o: 1, label: ctrl0 });
  const i1 = inWire(d, 220, 520), i2 = inWire(d, 380, 520);
  const o0 = inWire(d, 120, 100), o1 = inWire(d, 220, 100), o2 = inWire(d, 380, 100);
  const z0 = add(d, NT.Z_SPIDER, 120, 360, { i: 1, o: 2, label: '' }), z1 = add(d, NT.Z_SPIDER, 220, 320, { i: 1, o: 2, label: '' });
  const and = add(d, NT.H_BOX, 260, 250, { i: 2, o: 1, label: '' }), had = add(d, NT.H_BOX, 320, 250, { i: 1, o: 1, label: '' });
  const x2 = add(d, NT.X_SPIDER, 380, 200, { i: 2, o: 1, label: '' });
  wire(d, i0, 0, z0, 0); wire(d, z0, 0, o0, 0); wire(d, z0, 1, and, 0);
  wire(d, i1, 0, z1, 0); wire(d, z1, 0, o1, 0); wire(d, z1, 1, and, 1);
  wire(d, and, 0, had, 0); wire(d, had, 0, x2, 1);
  wire(d, i2, 0, x2, 0); wire(d, x2, 0, o2, 0);
  add(d, NT.SCALAR, 480, 160, { label: '√2' });
};
if (!sameMap(tensorOf(scratch(toffoliDiagram())), mapOf(3, TOF_CELLS))) throw new Error('pqs10: (10.15) is not the Toffoli');

/** PQS (10.16): a two-input H-box and a Hadamard make AND, |0⟩⟨00| + |0⟩⟨01| + |0⟩⟨10| + |1⟩⟨11|. */
const andDiagram = d => {
  const a = inWire(d, 140, 520), b = inWire(d, 300, 520), o = inWire(d, 220, 100);
  const h = add(d, NT.H_BOX, 220, 360, { i: 2, o: 1, label: '' }), had = add(d, NT.HADAMARD, 220, 230);
  wire(d, a, 0, h, 0); wire(d, b, 0, h, 1); wire(d, h, 0, had, 0); wire(d, had, 0, o, 0);
};
{
  const A = tensorOf(scratch(andDiagram)), want = [[1, 1, 1, 0], [0, 0, 0, 1]];
  if (!want.every((row, r) => row.every((v, c) => Math.abs(A.get(r, c)[0] - v) < 1e-9 && Math.abs(A.get(r, c)[1]) < 1e-9))) throw new Error('pqs10: (10.16) is not AND');
}

/* ---------------- PQS (10.6): CCZ from CNOTs and seven T gates ---------------- */

// the phase polynomial π/4 (x₀ + x₁ + x₂ − x₀⊕x₁ − x₀⊕x₂ − x₁⊕x₂ + x₀⊕x₁⊕x₂), one gadget per term
const CCZ_T = [[0, 0, 'T'], [0, 1, 'T'], [0, 2, 'T'],
  ...cx(1, 0, 1), [2, 1, 'Tdg'], ...cx(3, 0, 1),
  ...cx(4, 0, 2), [5, 2, 'Tdg'], ...cx(6, 0, 2),
  ...cx(7, 1, 2), [8, 2, 'Tdg'], ...cx(9, 1, 2),
  ...cx(10, 0, 1), ...cx(11, 1, 2), [12, 2, 'T'], ...cx(13, 1, 2), ...cx(14, 0, 1)];
if (!sameMap(mapOf(3, CCZ_T), mapOf(3, CCZ_CELLS))) throw new Error('pqs10: the T-gate circuit of (10.6) is not CCZ');

/* ---------------- PQS (10.57): the majority oracle ---------------- */

// x₀ ⊕= x₁, x₁ ⊕= x₂, Toffoli onto z, undo, then z ⊕= x₁: MAJ = x₁ ⊕ (x₀ ⊕ x₁)(x₁ ⊕ x₂) (10.56)
const MAJ = [...cx(0, 1, 0), ...cx(1, 2, 1), ...tof(2, 0, 1, 3), ...cx(3, 2, 1), ...cx(4, 1, 0), ...cx(5, 1, 3)];
// the oracle |x, z⟩ ↦ |x, z ⊕ MAJ(x)⟩ from its truth table: three Toffolis, one per AND of its normal form
const MAJ_NAIVE = [...tof(0, 0, 1, 3), ...tof(1, 0, 2, 3), ...tof(2, 1, 2, 3)];
if (!sameMap(mapOf(4, MAJ), mapOf(4, MAJ_NAIVE))) throw new Error('pqs10: (10.57) is not the majority oracle');
const MAJ_MAP = formulaOf(4, MAJ);

/* ---------------- PQS (10.61): a 3-controlled Toffoli from four Toffolis and a borrowed bit ---------------- */

// wires: q0 = x, q1 = y, q2 = z, q3 = b (borrowed), q4 = t
const CCCX = [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'ctrl'], [0, 4, 'X']];
const BORROW = [...tof(0, 2, 3, 4), ...tof(1, 0, 1, 3), ...tof(2, 2, 3, 4), ...tof(3, 0, 1, 3)];
if (!sameMap(mapOf(5, BORROW), mapOf(5, CCCX))) throw new Error('pqs10: (10.61) is not the 3-controlled Toffoli');
const CCCX_MAP = formulaOf(5, CCCX);

/* ---------------- Controlled gates (PQS §10.2.3) ---------------- */

const CSWAP_CELLS = [[0, 0, 'ctrl'], [0, 1, 'swap'], [0, 2, 'swap']];
const CSWAP = [...cx(0, 2, 1), ...tof(1, 0, 1, 2), ...cx(2, 2, 1)];
if (!sameMap(mapOf(3, CSWAP), mapOf(3, CSWAP_CELLS))) throw new Error('pqs10: the controlled swap of §10.2.3 is wrong');
const CSWAP_MAP = formulaOf(3, CSWAP_CELLS);
const CH_CELLS = [[0, 0, 'ctrl'], [0, 1, 'H']];
// PQS Exercise 10.6: two T gates and one CNOT (found by search; exact, not just up to a phase)
const CH = [[0, 1, 'S'], [1, 1, 'H'], [2, 1, 'T'], ...cx(3, 0, 1), [4, 1, 'Tdg'], [5, 1, 'H'], [6, 1, 'Sdg']];
if (!sameMap(mapOf(2, CH), mapOf(2, CH_CELLS))) throw new Error('pqs10: the controlled Hadamard of Exercise 10.6 is wrong');
const CH_MAP = formulaOf(2, CH_CELLS);

/* ---------------- Goal proofs: a Toffoli with a control set (PQS (10.26), (10.31)) ---------------- */

/** The number that makes `given` = number · `goal` exact, as a label the Playground reads. */
function numberFor(given, goal) {
  const z = ratio(tensorOf(scratch(given)), tensorOf(scratch(goal)));
  if (!z || Math.abs(z[1]) > 1e-9 || z[0] < 0) throw new Error('pqs10: the two sides are not a positive multiple of each other');
  const names = [['1', 1], ['√2', Math.SQRT2], ['2', 2], ['1/√2', Math.SQRT1_2], ['1/2', 0.5]];
  const hit = names.find(([, v]) => Math.abs(v - z[0]) < 1e-9);
  if (!hit) throw new Error(`pqs10: no label for the number ${z[0]}`);
  return hit[0];
}
/** (10.26) right-hand side: |1⟩ on q0's output, a CNOT from q1 to q2; with the number that makes it exact. */
const oneCnot = label => d => {
  const s = add(d, NT.X_SPIDER, 120, 160, { i: 0, o: 1, label: 'π' }), o0 = inWire(d, 120, 100);
  wire(d, s, 0, o0, 0);
  const i1 = inWire(d, 220, 520), i2 = inWire(d, 380, 520), o1 = inWire(d, 220, 100), o2 = inWire(d, 380, 100);
  const z = add(d, NT.Z_SPIDER, 220, 300, { i: 1, o: 2, label: '' }), x = add(d, NT.X_SPIDER, 380, 300, { i: 2, o: 1, label: '' });
  wire(d, i1, 0, z, 0); wire(d, z, 0, o1, 0); wire(d, z, 1, x, 1); wire(d, i2, 0, x, 0); wire(d, x, 0, o2, 0);
  if (label && label !== '1') add(d, NT.SCALAR, 480, 160, { label });
};
/** (10.31) right-hand side: |0⟩ on q0's output, and two bare wires; with the number that makes it exact. */
const zeroWires = label => d => {
  const s = add(d, NT.X_SPIDER, 120, 160, { i: 0, o: 1, label: '' }), o0 = inWire(d, 120, 100);
  wire(d, s, 0, o0, 0);
  for (const x of [220, 380]) { const i = inWire(d, x, 520), o = inWire(d, x, 100); wire(d, i, 0, o, 0); }
  if (label && label !== '1') add(d, NT.SCALAR, 480, 160, { label });
};
const ONE_LABEL = numberFor(toffoliDiagram({ ctrl0: 'π' }), oneCnot(null));
const ZERO_LABEL = numberFor(toffoliDiagram({ ctrl0: '' }), zeroWires(null));

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs10-tour',
  anchor: 'playground',
  name: '10.0 A CCZ gate, three ways',
  description: 'PQS §10.1–10.2: the CCZ gate, |x₀x₁x₂⟩ ↦ (−1)^{x₀x₁x₂}|x₀x₁x₂⟩. The Boolean View reads its phase '
    + 'function twice: as a phase polynomial, a sum of seven ±π/4 phases on parities (PQS (10.6)), and as ANDs, where it '
    + 'is the single term π·x₀x₁x₂ (PQS §10.1.3). Below it, the same gate as a ZX-diagram with one phase-free H-box, '
    + 'three Z spiders and the number √2 (PQS (10.14)), and the Numbers Editor showing that diagram’s matrix: all 1s on '
    + 'the diagonal but the last.',
  features: ['boolean-view', 'boolean-phase-polynomial', 'boolean-and-form', 'diagram-hbox', 'numbers-linked', 'numbers-matrix', 'gate-z', 'circuit-control'],
  build() {
    const c = C('CCZ', 3, CCZ_CELLS);
    const d = diagram('CCZ with an H-box', cczDiagram());
    return split('horizontal', 0.5,
      split('vertical', 0.35, leaf('Circuit Editor', { docId: c.id }), leaf('Boolean View', { docId: c.id })),
      split('vertical', 0.55, leaf('Diagram Editor', { docId: d.id, view: { fitted: true } }), leaf('Numbers Editor', { docId: d.id })));
  },
});
demos.push({
  id: 'pqs10-phase-poly',
  anchor: 'sec-10-1-2',
  name: '10.1 CCZ from phase gadgets',
  description: 'PQS (10.6): a CCZ built from CNOTs and seven T and T† gates, one phase gadget for each term of its phase '
    + 'polynomial. Three T gates put π/4 on x₀, x₁ and x₂; three pairs of CNOTs with a T† between them put −π/4 on '
    + 'each XOR of two inputs; the last ladder puts π/4 on x₀ ⊕ x₁ ⊕ x₂. The Boolean View confirms that its phase '
    + 'function as ANDs is just π·x₀x₁x₂, so this circuit is the CCZ gate of demo 10.0. The Optimizer keeps all seven '
    + 'T gates, and it cannot do better: seven is the fewest a unitary circuit for CCZ can have (PQS §10.8).',
  features: ['boolean-view', 'boolean-phase-polynomial', 'boolean-and-form', 'optimiser-view', 'gate-t', 'circuit-control', 'gate-x'],
  build() {
    const c = C('CCZ from T gates', 3, CCZ_T);
    return split('vertical', 0.4, leaf('Circuit Editor', { docId: c.id }),
      split('horizontal', 0.5, leaf('Boolean View', { docId: c.id }), leaf('Optimizer', { docId: c.id })));
  },
});
demos.push({
  id: 'pqs10-and',
  anchor: 'sec-10-2-1',
  name: '10.2 AND, and the Toffoli',
  description: 'PQS §10.2.1: on the left, a two-input H-box followed by a Hadamard. Its matrix, in the Numbers Editor, '
    + 'is AND: |0⟩⟨00| + |0⟩⟨01| + |0⟩⟨10| + |1⟩⟨11| (PQS (10.16)). On the right, the Toffoli as an AND and an XOR: the '
    + 'controls’ Z spiders copy x₀ and x₁ into an H-box, the two-legged H-box after it is a Hadamard, and the X spider on '
    + 'the target adds the result (PQS (10.15)). With the number √2, its matrix is the Toffoli’s.',
  features: ['diagram-hbox', 'numbers-linked', 'numbers-matrix', 'diagram-add-node'],
  build() {
    const a = diagram('AND', andDiagram), t = diagram('Toffoli with H-boxes', toffoliDiagram());
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: a.id, view: { fitted: true } }), leaf('Numbers Editor', { docId: a.id })),
      split('vertical', 0.5, leaf('Diagram Editor', { docId: t.id, view: { fitted: true } }), leaf('Numbers Editor', { docId: t.id })));
  },
});
// the graphical Fourier transform of a phase-free 3-legged H-box: CCZ's H-box becomes the seven gadgets of (10.6)
demos.push({
  id: 'pqs10-fourier',
  anchor: 'sec-10-2-4',
  name: '10.3 The graphical Fourier transform',
  description: 'PQS Theorem 10.2.2, there and back: the first step is CCZ as an H-box (10.14). The second applies '
    + '**Graphical Fourier transform** from the **H-box ▾** menu to the H-box. Each of the H-box’s legs gets a Z spider with '
    + 'phase π/4, each pair of them a phase gadget with phase −π/4, and all three a gadget with phase π/4 (PQS (10.50)). That is the phase polynomial '
    + 'of (10.6) drawn as gadgets. The third step selects the three π/4 spiders and the four gadgets and applies '
    + '**Graphical Fourier transform, back to an H-box**, which reads the theorem from right to left. The Proof Editor '
    + 'checks that each step is exact, and the Rule Reference beside it has the H-box rules of PQS Figure 10.1.',
  features: ['proof-check', 'diagram-hbox', 'diagram-hbox-menu', 'rule-hbox-fourier', 'rule-hbox-fourier-back', 'rules-reference'],
  build() {
    const phased = d => [...d.nodes.values()].filter(n => n.type.key === 'x-spider' || (n.type.key === 'z-spider' && (n.label || '').trim()));
    const p = rewriteProof('Graphical Fourier transform of CCZ', cczDiagram(), [
      { rule: 'hbox-fourier', pick: d => [...d.nodes.values()].filter(n => n.type.key === 'h-box') },
      { rule: 'hbox-fourier-back', pick: phased },
    ]);
    return split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 1 }), leaf('Rule Reference', { q: 'H-box' }));
  },
});
demos.push({
  id: 'pqs10-maj',
  anchor: 'sec-10-3',
  name: '10.4 A classical oracle for majority',
  description: 'PQS (10.57): the oracle |x₀x₁x₂, z⟩ ↦ |x₀x₁x₂, z ⊕ MAJ(x)⟩ with a single Toffoli. It uses '
    + 'MAJ(x) = x₁ ⊕ (x₀ ⊕ x₁)(x₁ ⊕ x₂) (PQS (10.56)): two CNOTs put x₀ ⊕ x₁ and x₁ ⊕ x₂ on q0 and q1, the Toffoli adds '
    + 'their AND to z, two more CNOTs undo the first two, and a last CNOT adds x₁. The Boolean View recognizes the '
    + 'circuit as a classical oracle and writes MAJ in its algebraic normal form, x₀x₁ ⊕ x₀x₂ ⊕ x₁x₂: three ANDs, though '
    + 'the circuit needs only one Toffoli.',
  features: ['boolean-view', 'boolean-oracle', 'boolean-truth-table', 'circuit-control', 'gate-x'],
  build() {
    const c = C('Majority oracle', 4, MAJ);
    return split('vertical', 0.4, leaf('Circuit Editor', { docId: c.id }), leaf('Boolean View', { docId: c.id }));
  },
});

/* ---------------- Exercises ---------------- */

// 10.1: H-boxes, read and drawn (PQS (10.8)–(10.16))
// controlled gates drawn with H-boxes: the circuit's own diagram, ready for the H-box rules
demos.push({
  id: 'pqs10-circuit-hbox',
  anchor: 'sec-10-2-3',
  name: '10.5 Circuits drawn with H-boxes',
  description: 'PQS (10.14) and (10.15) straight from a circuit. The circuit has a CCZ, a Toffoli whose first control '
    + 'is an anti-control, and a controlled S. Its **Controls** setting is **H-box (PQS)**, so **◇ Diagram** draws each '
    + 'gate as a Z spider on every wire it touches, all joined to one H-box with the gate’s phase: blank for π, π/2 for '
    + 'the S. The Toffoli is AND then XOR, as in (10.15): its H-box and a Hadamard feed an X spider on the target. Its '
    + 'anti-control has an X(π) on its leg to the H-box, so the H-box sees the bit flipped. With **Box**, the '
    + 'default, the same gates are drawn as boxes with their matrices. Select an H-box in the diagram and the H-box ▾ menu '
    + 'offers its rules, the graphical Fourier transform among them.',
  features: ['circuit-control-hbox', 'circuit-control', 'circuit-show-diagram', 'diagram-hbox', 'diagram-hbox-menu', 'numbers-linked'],
  build() {
    const c = C('Controlled gates', 3, [
      [0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'Z'],
      [1, 0, 'actrl'], [1, 1, 'ctrl'], [1, 2, 'X'],
      [2, 1, 'ctrl'], [2, 2, 'S'],
    ]);
    c.controlStyle = 'hbox';
    const d = derivedDiagram(c);
    return split('horizontal', 0.5,
      split('vertical', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })),
      leaf('Diagram Editor', { docId: d.id, view: { fitted: true } }));
  },
});
exercises.push({
  title: 'H-boxes and the CCZ',
  level: 1,
  summary: 'Read off an H-box’s matrix, find the phase function of a CCZ in AND form, and draw the CCZ with one H-box (PQS (10.8), (10.14), §10.1.3).',
  statement: 'An H-box with m inputs, n outputs and phase α is the matrix with every entry $\\frac{1}{\\sqrt{2}}$, except '
    + 'the bottom-right one, which is $\\frac{1}{\\sqrt{2}}e^{i\\alpha}$ (PQS (10.8)). An H-box with no label has phase π. '
    + 'You will find it in the Diagram Editor’s palette, and the inspector sets its phase.\n\n'
    + '- (a) Answer the first question below.\n'
    + '- (b) Answer the second question below. The Boolean View can check your answer, with a CCZ in a circuit.\n'
    + '- (c) The diagram **CCZ** has three wires, each with a Z spider on it, and the number √2. Add one H-box and join it '
    + 'to the three spiders, so that the diagram is exactly the CCZ gate (PQS (10.14)).',
  done: 'Both questions are answered, and “CCZ” is exactly the CCZ gate.',
  features: ['diagram-hbox', 'diagram-add-node', 'diagram-draw-wire', 'diagram-spider-legs', 'boolean-and-form', 'exercise-choice', 'numbers-matrix'],
  checks: [
    { kind: 'choice', id: 'matrix', label: '(a) The matrix of an H-box',
      question: 'Which is the matrix of a phase-free H-box with one input and one output?',
      options: ['(1/√2) [[1, 1], [1, −1]], the Hadamard', '(1/√2) [[1, 1], [1, 1]]', '[[1, 0], [0, −1]], the Z gate', '(1/√2) [[1, 0], [0, −1]]'],
      answer: 0,
      explain: 'Every entry is 1/√2 except the bottom-right one, which is e^{iπ}/√2 = −1/√2. That is the Hadamard, which is '
        + 'why PQS calls these boxes H-boxes (10.11).',
      why: [null, 'The phase π goes on the bottom-right entry: e^{iπ} = −1.', 'An H-box has 1/√2 in every entry but one, not zeros.',
        'Only the bottom-right entry differs from the others; the off-diagonal ones are 1/√2 too.'] },
    { kind: 'choice', id: 'and-form', label: '(b) CCZ as ANDs',
      question: 'Written as a sum of ANDs of the inputs (PQS §10.1.3), what is the phase function φ(x) of CCZ?',
      options: ['π · x₀x₁x₂', 'π/4 (x₀ + x₁ + x₂) − π/4 (x₀x₁ + x₀x₂ + x₁x₂) + π/4 · x₀x₁x₂', 'π (x₀ ⊕ x₁ ⊕ x₂)', 'π/4 · x₀x₁x₂'],
      answer: 0,
      explain: 'CCZ puts −1 = e^{iπ} on |111⟩ and nothing anywhere else, so φ(x) = π when every bit is 1 and 0 otherwise: '
        + 'that is π times the AND of the three bits. It is the XOR form, (10.6), that needs seven terms.',
      why: [null, 'That mixes the two forms: the seven ±π/4 terms of (10.6) are on XORs, not ANDs.',
        'π (x₀ ⊕ x₁ ⊕ x₂) is π on |100⟩ too, where CCZ does nothing.', 'At |111⟩ the phase is π, not π/4.'] },
    { kind: 'diagram', doc: 'CCZ', equals: CCZ_MAP, label: '(c) “CCZ” is exactly the CCZ gate' },
  ],
  ungraded: [],
  build() {
    const d = diagram('CCZ', cczDiagram({ hbox: false }));
    // the spiders get a second leg to join to the H-box (they are flexible: dragging from a handle adds one)
    return withExercise(split('vertical', 0.6, leaf('Diagram Editor', { docId: d.id, view: { fitted: true } }), leaf('Numbers Editor', { docId: d.id })));
  },
});
// 10.2: a Toffoli with a control set to |1⟩ or |0⟩ (PQS (10.26), (10.31))
exercises.push({
  title: 'A Toffoli with a control set',
  level: 2,
  summary: 'Prove with the H-box rules that a Toffoli with |1⟩ on a control is a CNOT, and with |0⟩ is the identity (PQS (10.26), (10.31)).',
  statement: 'A Toffoli is an AND followed by an XOR, and PQS draws it with two H-boxes (10.15). When one control is fixed, '
    + 'the H-box rules of PQS §10.2.2 take the AND apart. They are under **H-box ▾** in the Diagram Editor and the Proof '
    + 'Editor, and the Rule Reference beside the proof lists them with PQS’s names.\n\n'
    + '- (a) In the proof **Control set to |1⟩**, the first step is the Toffoli of (10.15) with the X spider of phase π, '
    + 'which is |1⟩ up to a number, plugged into control q0. The last step is |1⟩ on q0 and a CNOT from q1 to q2 (PQS '
    + '(10.26)). Fill in the steps between.\n'
    + '- (b) In the proof **Control set to |0⟩**, the state is the phase-free X spider, |0⟩ up to a number. The last step '
    + 'is |0⟩ on q0 and two bare wires (PQS (10.31)). Fill in the steps between.\n\n'
    + 'PQS writes ∝ for both, and the Playground keeps the numbers, so each last step has the number that makes it exact.',
  done: 'Both proofs are solved: every step checks, and each is one rule.',
  features: ['proof-goal', 'proof-check', 'diagram-hbox', 'diagram-hbox-menu', 'rule-copy', 'rule-hbox-one', 'rule-hbox-zero', 'rule-hbox-had', 'rule-hh', 'rule-fuse', 'rule-identity'],
  checks: [
    { kind: 'goal', proof: 'Control set to |1⟩', label: '(a) |1⟩ on a control leaves a CNOT: the proof is solved' },
    { kind: 'goal', proof: 'Control set to |0⟩', label: '(b) |0⟩ on a control leaves the identity: the proof is solved' },
  ],
  ungraded: [],
  build() {
    const p = goalProof('Control set to |1⟩', { build: toffoliDiagram({ ctrl0: 'π' }) }, { build: oneCnot(ONE_LABEL) }, { minSteps: 2 });
    goalProof('Control set to |0⟩', { build: toffoliDiagram({ ctrl0: '' }) }, { build: zeroWires(ZERO_LABEL) }, { minSteps: 2 });
    return withExercise(split('horizontal', 0.62, leaf('Proof Editor', { proofId: p.id, selected: 0 }), leaf('Rule Reference', { q: 'H-box' })));
  },
});
// 10.3: controlled gates by trial and error (PQS §10.2.3: the controlled swap, and Exercise 10.6)
const CTRL_GATES = ['ctrl', 'X', 'H', 'S', 'Sdg', 'T', 'Tdg'];
exercises.push({
  title: 'Controlled gates',
  level: 2,
  summary: 'Build a controlled swap with one Toffoli, and a controlled Hadamard from two T gates and one CNOT (PQS §10.2.3, (10.46), Exercise 10.6).',
  statement: 'To make a gate controlled, PQS looks for the part of it that switches the rest on: the H-box whose extra '
    + 'wire becomes the control. Often it is enough to control a single piece and then repair what is left by trial and '
    + 'error (PQS §10.2.3).\n\n'
    + '- (a) A swap is three CNOTs (PQS (10.46)). In **Controlled swap**, build the gate that swaps q1 and q2 when q0 is '
    + '|1⟩, with at most three gates and only one of them a Toffoli. Think about what the outer two CNOTs do when the '
    + 'middle one is switched off.\n'
    + '- (b) In **Controlled H**, build the controlled Hadamard, control q0 and target q1, with exactly one CNOT, two '
    + 'T-type gates (T or T†) and any number of H, S and S† gates, seven gates in all (PQS Exercise 10.6). It has to be '
    + 'exact, not just right up to a global phase.',
  done: 'Both circuits are their gates, from the gates allowed.',
  features: ['circuit-control', 'gate-x', 'gate-h', 'gate-s', 'gate-t', 'circuit-place-gates', 'numbers-matrix'],
  checks: [
    { kind: 'diagram', doc: 'Controlled swap', equals: CSWAP_MAP, only: ['ctrl', 'X'], maxGates: 3, maxToffolis: 1,
      label: '(a) “Controlled swap” is a controlled swap, with one Toffoli and two CNOTs' },
    { kind: 'diagram', doc: 'Controlled H', equals: CH_MAP, only: CTRL_GATES, maxGates: 7, maxControls: 1, controlledGates: ['X'],
      label: '(b) “Controlled H” is a controlled Hadamard, from seven gates' },
  ],
  ungraded: [],
  build() {
    const s = C('Controlled swap', 3, []), h = C('Controlled H', 2, []);
    s._undoStack = []; h._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: s.id }), leaf('Numbers Editor', { docId: s.id })),
      split('horizontal', 0.6, leaf('Circuit Editor', { docId: h.id }), leaf('Numbers Editor', { docId: h.id }))));
  },
});
// 10.4: the majority oracle with one Toffoli (PQS §10.3, (10.56), (10.57))
exercises.push({
  title: 'An oracle for majority',
  level: 2,
  summary: 'Read the majority function’s algebraic normal form, then build its oracle with a single Toffoli (PQS §10.3, (10.56), (10.57)).',
  statement: 'A classical oracle for a function f computes $|x, z\\rangle \\mapsto |x, z \\oplus f(x)\\rangle$ (PQS '
    + 'Definition 10.3.2). XORs are cheap, a CNOT each, and every AND costs a Toffoli, so it pays to write f with as few '
    + 'ANDs as you can. The circuit **Given** is an oracle for MAJ, the majority of three bits, with three Toffolis, one for '
    + 'each AND of the normal form that the Boolean View shows.\n\n'
    + '- (a) Answer the question below.\n'
    + '- (b) In **Yours**, build the same oracle, on the same four wires, with CNOTs and a single Toffoli. Leave x₀, x₁ and '
    + 'x₂ as you found them.',
  done: 'The question is answered, and “Yours” is the majority oracle with one Toffoli.',
  features: ['boolean-view', 'boolean-oracle', 'boolean-truth-table', 'circuit-control', 'circuit-place-gates', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'maj', label: '(a) MAJ with one AND',
      question: 'Which formula for MAJ(x₀, x₁, x₂) uses only one AND?',
      options: ['x₁ ⊕ (x₀ ⊕ x₁)(x₁ ⊕ x₂)', 'x₀x₁ ⊕ x₀x₂ ⊕ x₁x₂', 'x₀ ⊕ x₁ ⊕ x₂', 'x₁ ⊕ x₀x₂'],
      answer: 0,
      explain: 'If x₀ = x₂, then x₀ ⊕ x₁ and x₁ ⊕ x₂ are equal, their AND is x₀ ⊕ x₁, and adding x₁ gives x₀, which is the '
        + 'majority. If x₀ ≠ x₂, one of the two XORs is 0, and x₁ decides. This is PQS (10.56).',
      why: [null, 'That is right, but it is the normal form, with three ANDs.', 'Parity is not majority: it gives 1 on 111 and 100 alike, and 0 on 110.',
        'At 111 it gives 1 ⊕ 1 = 0, but the majority of 1, 1, 1 is 1.'] },
    { kind: 'diagram', doc: 'Yours', equals: MAJ_MAP, only: ['ctrl', 'X'], maxToffolis: 1,
      label: '(b) “Yours” is the majority oracle, with one Toffoli' },
  ],
  ungraded: [],
  build() {
    const g = C('Given', 4, MAJ_NAIVE), y = C('Yours', 4, []);
    g._undoStack = []; y._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: g.id }), leaf('Boolean View', { docId: g.id })),
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: y.id }), leaf('Boolean View', { docId: y.id }))));
  },
});
// 10.5: a 3-controlled Toffoli from four Toffolis and a borrowed bit (PQS (10.60), (10.61))
exercises.push({
  title: 'Borrowing a bit',
  level: 3,
  summary: 'Build a Toffoli with three controls from four ordinary Toffolis and a borrowed bit, left as it was found (PQS §10.4, (10.60), (10.61)).',
  statement: 'A Toffoli with many controls cannot be built from ordinary Toffolis on its own wires, but one extra bit is '
    + 'enough, even if nobody tells you its state, as long as you give it back unchanged. PQS calls it a **borrowed bit** '
    + '(§10.4).\n\n'
    + '- (a) In **Borrowed**, the wires are x (q0), y (q1), z (q2), the borrowed bit b (q3) and the target t (q4). Build '
    + 'the gate that flips t when x, y and z are all 1 and does nothing else, b included, from at most four Toffolis and '
    + 'no gate with more than two controls. The Boolean View shows what your circuit does to every basis state, so you can '
    + 'see whether b comes back unchanged.',
  done: '“Borrowed” is the 3-controlled Toffoli, b untouched, from four Toffolis.',
  features: ['circuit-control', 'circuit-place-gates', 'boolean-view', 'boolean-truth-table', 'boolean-oracle'],
  checks: [
    { kind: 'diagram', doc: 'Borrowed', equals: CCCX_MAP, only: ['ctrl', 'X'], maxGates: 4, maxControls: 2,
      label: '(a) “Borrowed” is the 3-controlled Toffoli, from four Toffolis' },
  ],
  ungraded: [],
  build() {
    const b = C('Borrowed', 5, []);
    b._undoStack = [];
    return withExercise(split('vertical', 0.45, leaf('Circuit Editor', { docId: b.id }), leaf('Boolean View', { docId: b.id })));
  },
});
// 10.6: the graphical Fourier transform (PQS Theorem 10.2.2, Exercise 10.8; (10.5))
exercises.push({
  title: 'The graphical Fourier transform',
  level: 2,
  summary: 'Count the phase gadgets of a four-legged H-box (PQS Exercise 10.8), read off a phase, and check with the Fourier rewrite (Theorem 10.2.2).',
  statement: 'An H-box with n legs and phase α is a Z spider on each leg and a phase gadget on each non-empty set of those '
    + 'spiders. A gadget on d of them has phase $(-1)^{d-1}\\alpha / 2^{n-1}$ (PQS Theorem 10.2.2). When d = 1 the gadget '
    + 'is just a phase on that leg’s spider.\n\n'
    + '- (a) Answer the first question below (PQS Exercise 10.8).\n'
    + '- (b) Answer the second question below.\n\n'
    + 'The diagram **Four legs** is a phase-free H-box with four legs. Select it and choose **Graphical Fourier transform** '
    + 'under **H-box ▾** to check your answers.',
  done: 'Both questions are answered.',
  features: ['diagram-hbox', 'diagram-hbox-menu', 'rule-hbox-fourier', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'count', label: '(a) How many gadgets',
      question: 'A phase-free H-box with four legs becomes four Z spiders and how many phase gadgets with two or more legs?',
      options: ['11', '15', '4', '6'],
      answer: 0,
      explain: 'There are 2⁴ − 1 = 15 non-empty sets of the four spiders. The four sets of size 1 are phases on the spiders '
        + 'themselves, which leaves 6 + 4 + 1 = 11 gadgets.',
      why: [null, '15 counts the sets of size 1 too, and those are phases on the spiders, not gadgets.', 'There is a gadget for every set of two or more spiders, not one per leg.',
        '6 counts only the pairs. There are also four sets of three and one of all four.'] },
    { kind: 'choice', id: 'phase', label: '(b) The phase on three legs',
      question: 'In the same diagram, what is the phase of a gadget on three of the four spiders?',
      options: ['π/8', '−π/8', 'π/4', '−π/4'],
      answer: 0,
      explain: 'With n = 4, d = 3 and α = π, the phase is (−1)² π / 2³ = π/8. The signs alternate with d: π/8 on single '
        + 'spiders, −π/8 on pairs, π/8 on triples and −π/8 on all four.',
      why: [null, 'The sign is (−1)^{d−1}, and d − 1 = 2 is even.', 'The denominator is 2^{n−1} = 8 for four legs; π/4 is for three.',
        'The denominator is 2^{n−1} = 8, and the sign for d = 3 is +.'] },
  ],
  ungraded: [],
  build() {
    const d = diagram('Four legs', d => {
      const h = add(d, NT.H_BOX, 260, 300, { i: 4, o: 0, label: '' });
      [120, 200, 320, 400].forEach((x, k) => { const i = inWire(d, x, 520); wire(d, i, 0, h, k); });
    });
    return withExercise(split('horizontal', 0.6, leaf('Diagram Editor', { docId: d.id, view: { fitted: true } }), leaf('Rule Reference', { q: 'Fourier' })));
  },
});

// the H-box rules offered on these starters really are the ones the hints name (the proofs are checked in the tests)
{
  const d = scratch(toffoliDiagram({ ctrl0: 'π' }));
  const s = [...d.nodes.values()].find(n => n.type.key === 'x-spider' && n.inputs === 0), z = [...d.nodes.values()].find(n => n.type.key === 'z-spider' && n.x === 120);
  if (!rulesFor(d, [s.id, z.id]).some(r => r.id === 'copy')) throw new Error('pqs10: copy is not offered on the |1⟩ control');
}

export default {
  number: 10,
  prefix: 'pqs',
  part: 2,
  order: 20,
  title: 'Controlled gates and classical oracles',
  page: 'pqs10.html',
  demos,
  exercises,
};

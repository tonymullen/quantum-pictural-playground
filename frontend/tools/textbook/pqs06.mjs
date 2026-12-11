/**
 * Chapter 6 — Stabiliser theory (Picturing Quantum Software ch. 6): Part II,
 * its demos and exercise starters.
 *
 * Text: textbook/pqs06.html. PQS numbers are checked against its HTML edition,
 * Preprint Version 1.4.0, and against the October 2024 PDF (v1.1.0,
 * ir.cwi.nl/pub/34646): they agree, except that the online edition has an
 * Example 6.2.12 (IIZZ, IZZI, XXXX) the PDF lacks, so the three corollaries
 * after Theorem 6.2.11 are 6.2.13–6.2.15 online and 6.2.12–6.2.14 in the PDF.
 * The book cites the online numbers and says so.
 *
 * Conventions, checked against js/core/Stabiliser.js: Pauli strings are written
 * qubit by qubit, q0 first; Y = iXZ; the Stabiliser View lists a Clifford's
 * tableau as X_q ↦ U X_q U†, Z_q ↦ U Z_q U† (PQS (6.17) writes the same
 * information as columns, with a row of signs). Its values agree with PQS:
 * the CNOT's tableau (6.17), the Paulis' (6.18), S X S† = Y, and CNOT (X ⊗ Y)
 * CNOT† = Y ⊗ Z (§6.4.2). Bit strings follow PQS (6.19)–(6.20), Z bits first, and
 * Ŝ(U)'s columns are the images of Z_q then X_q, as for Ŝ(CNOT) after (6.23).
 *
 * A stabiliser state, and a Clifford, are fixed by their Paulis only up to a
 * global phase (Cor. 6.3.1, Prop. 6.4.3), so the circuits built in
 * Exercises 6.4 and 6.7 are checked with upToPhase.
 *
 * Pauli boxes (§6.2, Definition 6.2.3 and (6.8)) are the Diagram Editor's
 * Pauli box piece (js/editors/DiagramEditor/PauliBox.js): a folded box with the
 * outcome as its first output. The tests check that ⟨k| on the outcome gives
 * ½(I + (−1)^k P) exactly, for every string of one and two letters and some of three.
 */
import { add, wire, NT, circuit, leaf, split, withExercise, diagram, derivedDiagram } from '../demo-kit.mjs';
import { addPauliBox } from '../../js/editors/DiagramEditor/PauliBox.js';
import { unfoldBox } from '../../js/editors/DiagramEditor/Fold.js';

const demos = [];
const exercises = [];

/* ---------------- Little circuits ---------------- */

const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']];
const cz = (t, a, b) => [[t, a, 'ctrl'], [t, b, 'Z']];
const open = n => Array(n).fill('open');

/** A graph state's amplitudes, as a Dirac formula: Σ_x (−1)^{Σ_edges x_a x_b} |x⟩ / 2^{n/2} (bits q0 first). */
function graphStateFormula(n, edges) {
  const terms = [];
  for (let v = 0; v < 2 ** n; v++) {
    const b = Array.from({ length: n }, (_, q) => (v >> (n - 1 - q)) & 1);
    const s = edges.reduce((k, [a, c]) => k + b[a] * b[c], 0) % 2;
    terms.push(`${s ? '- ' : '+ '}|${b.join('')}\\rangle`);
  }
  return `\\frac{1}{${2 ** (n / 2)}}(${terms.join(' ').replace(/^\+ /, '')})`;
}

/* ---------------- Demos ---------------- */

demos.push({
  id: 'pqs06-tour',
  anchor: 'playground',
  name: '6.0 Stabilisers and tableaux',
  description: 'PQS ch. 6 in the Stabiliser View. Above, a circuit that makes the Bell state from |00⟩: the view lists '
    + 'its stabilisers, XX and ZZ (PQS Example 6.3.7). Below, a single CNOT with its inputs left open: the view shows '
    + 'its stabiliser tableau, where it sends each X and Z under conjugation (PQS (6.17)), and pushes the Pauli string XY '
    + 'through it, to YZ (PQS §6.4.2). Add or remove gates and watch both views change.',
  features: ['stabiliser-view', 'stabiliser-state', 'stabiliser-tableau', 'stabiliser-push', 'circuit-inputs',
    'circuit-place-gates', 'circuit-control', 'gate-h', 'gate-x'],
  build() {
    const bell = circuit('Bell state', 2, [[0, 0, 'H'], ...cx(1, 0, 1)], ['0', '0']);
    const cnot = circuit('A CNOT', 2, cx(0, 0, 1), open(2));
    return split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: bell.id }), leaf('Stabiliser View', { docId: bell.id })),
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: cnot.id }), leaf('Stabiliser View', { docId: cnot.id, pauli: 'XY' })));
  },
});

demos.push({
  id: 'pqs06-projectors',
  anchor: 'sec-6-2',
  name: '6.1 Pauli projectors',
  description: 'PQS §6.2: a self-adjoint Pauli string P splits the space in two, with projectors ½(I ± P) (Definition 6.2.1). '
    + 'For ZZ and XX the projector onto the +1 eigenspace is a single spider with two legs in and two out, Z for ZZ '
    + 'and X for XX (PQS (6.10), Exercise 6.7). The Numbers Editor shows each one’s matrix: it is a projector of rank 2, '
    + 'half of the four dimensions of two qubits (Proposition 6.2.9).',
  features: ['node-z-spider', 'node-x-spider', 'diagram-spider-legs', 'numbers-matrix', 'numbers-properties',
    'numbers-eigenvalues', 'diagram-doc-select'],
  build() {
    const zz = diagram('Projector onto ZZ = +1', d => { add(d, NT.Z_SPIDER, 300, 300, { i: 2, o: 2 }); });
    const xx = diagram('Projector onto XX = +1', d => { add(d, NT.X_SPIDER, 300, 300, { i: 2, o: 2 }); });
    return split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: zz.id }), leaf('Numbers Editor', { docId: zz.id })),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: xx.id }), leaf('Numbers Editor', { docId: xx.id })));
  },
});

demos.push({
  id: 'pqs06-pauli-box',
  anchor: 'sec-6-2',
  name: '6.2 Pauli boxes',
  description: 'PQS §6.2: a Pauli box for a Pauli string P has one more output than inputs, the outcome, and plugging ⟨k| '
    + 'into it gives the projector ½(I + (−1)ᵏP) (Definition 6.2.3, Proposition 6.2.4). Top left is the Pauli box for XZ, '
    + 'the Diagram Editor’s Pauli box piece renamed XZ; top right is the same box unfolded (U), as PQS (6.8) draws it: a Z '
    + 'spider on each qubit, between H and H for X, all joined to the outcome by one X spider, and the number √2. Below, the '
    + 'box for XX with the outcome 0 plugged in, as 1/√2 times an X effect (PQS’s normalisation), and its matrix ½(I + XX).',
  features: ['diagram-pauli-box', 'diagram-fold', 'node-x-spider', 'node-scalar', 'numbers-matrix'],
  build() {
    const folded = diagram('Pauli box XZ', d => { addPauliBox(d, 'XZ', 300, 300); });
    const open = diagram('Pauli box XZ, unfolded', d => { unfoldBox(d, addPauliBox(d, 'XZ', 300, 300)); });
    const proj = diagram('Π⁽⁰⁾ for XX, from a Pauli box', d => {
      const box = addPauliBox(d, 'XX', 300, 300);
      const k = add(d, NT.X_SPIDER, box.port('out', 0).x, 200, { i: 1, o: 0 });
      wire(d, box, 0, k, 0);
      add(d, NT.SCALAR, 200, 220, { label: '1/√2' });
    });
    return split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: folded.id }), leaf('Diagram Editor', { docId: open.id })),
      split('horizontal', 0.5, leaf('Diagram Editor', { docId: proj.id }), leaf('Numbers Editor', { docId: proj.id })));
  },
});

demos.push({
  id: 'pqs06-graph',
  anchor: 'sec-6-3',
  name: '6.3 A graph state',
  description: 'PQS Example 6.3.8: a graph state is a stabiliser state. Three qubits start in |+⟩, and a CZ joins each '
    + 'pair connected in the graph, here a line 0 — 1 — 2. For each vertex, the Stabiliser View lists X on it and Z on '
    + 'each of its neighbours: XZI, ZXZ, IZX. Add a CZ between q0 and q2 to close the triangle, and watch the '
    + 'stabilisers follow the rule.',
  features: ['stabiliser-view', 'stabiliser-state', 'circuit-inputs', 'circuit-control', 'gate-z', 'circuit-show-diagram'],
  build() {
    const g = circuit('Graph state on a line', 3, [...cz(0, 0, 1), ...cz(1, 1, 2)], ['+', '+', '+']);
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Circuit Editor', { docId: g.id }), leaf('Diagram Editor', { docId: derivedDiagram(g).id, orientation: 'circuit', view: { fitted: true } })),
      leaf('Stabiliser View', { docId: g.id }));
  },
});

demos.push({
  id: 'pqs06-paulis',
  anchor: 'sec-6-4',
  name: '6.4 The Paulis’ tableaux',
  description: 'PQS (6.18): the four single-qubit Paulis have tableaux that differ only in their signs. Here X, Z and Y '
    + 'act on three different qubits, so the tableau shows all three at once: X sends Z to −Z, Z sends X to −X, and Y '
    + 'sends both to minus themselves. Select a single gate in the circuit to see the tableau of that gate alone; '
    + 'press Whole circuit to go back.',
  features: ['stabiliser-view', 'stabiliser-tableau', 'circuit-select-copy', 'gate-x', 'gate-y', 'gate-z'],
  build() {
    const c = circuit('X, Z and Y', 3, [[0, 0, 'X'], [0, 1, 'Z'], [0, 2, 'Y']], open(3));
    return split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id }));
  },
});

demos.push({
  id: 'pqs06-bits',
  anchor: 'sec-6-4-bits',
  name: '6.5 Bit strings and a symplectic matrix',
  description: 'PQS §6.4.3–6.4.4: a Pauli string as a bit string (z⃗ | x⃗), Z bits first, and a Clifford as a 2n × 2n matrix of bits. '
    + 'The Stabiliser View’s As bit strings section is open: the CNOT’s matrix Ŝ(CNOT), as PQS writes it after (6.23), a check that it is '
    + 'symplectic, and Y ⊗ X = (10|11) pushed through it to (10|10), which is Y ⊗ I.',
  features: ['stabiliser-view', 'stabiliser-bits', 'stabiliser-push', 'circuit-control'],
  build() {
    const c = circuit('CNOT', 2, cx(0, 0, 1), open(2));
    return split('horizontal', 0.45, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id, pauli: 'YX', bits: true }));
  },
});

demos.push({
  id: 'pqs06-inputs',
  anchor: 'sec-6-5',
  name: '6.6 The inputs |±i⟩ and |T⟩',
  description: 'Two more of the circuit’s fixed inputs. Above, |+i⟩ = (|0⟩ + i|1⟩)/√2 and |−i⟩ on two qubits: the Stabiliser View '
    + 'shows they are stabilised by +Y and −Y. Below, the magic state |T⟩ = (|0⟩ + e^{iπ/4}|1⟩)/√2 (PQS §3.3.1, normalised here): no Pauli '
    + 'string fixes it, so the view reads the circuit’s gates as a map instead. The Numbers Editor shows its amplitudes.',
  features: ['stabiliser-view', 'stabiliser-state', 'circuit-inputs', 'numbers-linked'],
  build() {
    const y = circuit('Y eigenstates', 2, [], ['+i', '-i']);
    const t = circuit('A magic state', 1, [], ['T']);
    return split('vertical', 0.5,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: y.id }), leaf('Stabiliser View', { docId: y.id })),
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: t.id }), split('vertical', 0.5, leaf('Stabiliser View', { docId: t.id }), leaf('Numbers Editor', { docId: t.id }))));
  },
});

/* ---------------- Exercises ---------------- */

// 6.1: read off the stabilisers of a two-qubit state
exercises.push({
  title: 'Reading off stabilisers',
  level: 1,
  summary: 'Find the two Pauli strings that stabilise (|01⟩ + |10⟩)/√2, and see why no stabiliser group contains −I (PQS Def. 6.1.1, Prop. 6.1.8).',
  statement: 'A Pauli string P **stabilises** a state |ψ⟩ when P|ψ⟩ = |ψ⟩ (PQS Definition 6.1.1). The circuit **Prepared** '
    + 'starts from |00⟩, makes the Bell state with H and a CNOT (PQS Example 6.3.7), and then flips q1 with an X gate, '
    + 'so its output is (|01⟩ + |10⟩)/√2.\n\n'
    + '- (a) Work out by hand which of XX, ZZ, −XX and −ZZ stabilise this state, then answer the first question below. '
    + 'You can check your answer in the Stabiliser View.\n'
    + '- (b) Answer the second question.',
  done: 'Both questions are answered.',
  features: ['stabiliser-view', 'stabiliser-state', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'gens', label: '(a) Its stabilisers',
      question: 'Which two Pauli strings generate the stabiliser group of (|01⟩ + |10⟩)/√2?',
      options: ['XX and −ZZ', 'XX and ZZ', '−XX and ZZ', 'XZ and ZX'],
      answer: 0,
      explain: 'XX swaps |01⟩ and |10⟩, so it fixes their sum. Z ⊗ Z gives −1 on both |01⟩ and |10⟩, so it is −ZZ that fixes the state.',
      why: [null,
        'Those stabilise the Bell state (|00⟩ + |11⟩)/√2, before the X gate. Try Z ⊗ Z on |01⟩.',
        'Try X ⊗ X on |01⟩ + |10⟩: it swaps the two terms, so it leaves the sum alone.',
        'Apply XZ to |01⟩: you get −|11⟩, which is not part of the state at all.'] },
    { kind: 'choice', id: 'minusI', label: '(b) Why not −I',
      question: 'PQS Proposition 6.1.8 says that a stabiliser group never contains −I. Why?',
      options: [
        '−I|ψ⟩ = −|ψ⟩, so the only state −I fixes is the zero vector',
        '−I is not a Pauli string',
        '−I does not commute with the other Pauli strings',
        'A group containing −I would be infinite',
      ],
      answer: 0,
      explain: 'A stabiliser group must fix some non-zero state (Definition 6.1.7). If −I were in it, every state it fixed would satisfy |ψ⟩ = −|ψ⟩.',
      why: [null,
        '−I is i²·I, which is in the Pauli group: it is the identity string with the phase −1.',
        '−I commutes with everything.',
        'The Pauli group on n qubits is finite, with 4ⁿ⁺¹ elements, so all of its subgroups are finite too.'] },
  ],
  ungraded: ['(a) the working by hand'],
  build() {
    const c = circuit('Prepared', 2, [[0, 0, 'H'], ...cx(1, 0, 1), [2, 1, 'X']], ['0', '0']);
    c._undoStack = [];
    return withExercise(leaf('Circuit Editor', { docId: c.id }));
  },
});

// 6.2: Pauli projectors as spiders
exercises.push({
  title: 'Pauli projectors as spiders',
  level: 2,
  summary: 'Draw the projectors ½(I + ZZ), ½(I − ZZ) and ½(I + XX) as small ZX-diagrams, and find the dimension of what they keep (PQS Def. 6.2.1, (6.10), Prop. 6.2.9).',
  statement: 'Measuring a self-adjoint Pauli string P has two outcomes, with projectors $\\Pi^{(0)}_P = \\tfrac12(I + P)$ '
    + 'and $\\Pi^{(1)}_P = \\tfrac12(I - P)$ (PQS Definition 6.2.1). For two qubits, several of these are very small '
    + 'ZX-diagrams (PQS (6.10), Exercise 6.7).\n\n'
    + '- (a) In the diagram **ZZ, outcome 0**, draw $\\Pi^{(0)}_{ZZ} = \\tfrac12(I \\otimes I + Z \\otimes Z)$, with two inputs '
    + 'and two outputs. One spider is enough.\n'
    + '- (b) In **XX, outcome 0**, draw $\\Pi^{(0)}_{XX} = \\tfrac12(I \\otimes I + X \\otimes X)$.\n'
    + '- (c) In **ZZ, outcome 1**, draw $\\Pi^{(1)}_{ZZ} = \\tfrac12(I \\otimes I - Z \\otimes Z)$.\n'
    + '- (d) Answer the question below.',
  done: 'The three diagrams are the three projectors, and the question is answered.',
  features: ['node-z-spider', 'node-x-spider', 'diagram-spider-legs', 'diagram-add-node', 'diagram-draw-wire',
    'numbers-matrix', 'numbers-properties', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'ZZ, outcome 0', equals: '\\frac{1}{2}(I \\otimes I + Z \\otimes Z)', label: '(a) “ZZ, outcome 0” is ½(I + ZZ)' },
    { kind: 'diagram', doc: 'XX, outcome 0', equals: '\\frac{1}{2}(I \\otimes I + X \\otimes X)', label: '(b) “XX, outcome 0” is ½(I + XX)' },
    { kind: 'diagram', doc: 'ZZ, outcome 1', equals: '\\frac{1}{2}(I \\otimes I - Z \\otimes Z)', label: '(c) “ZZ, outcome 1” is ½(I − ZZ)' },
    { kind: 'choice', id: 'dim', label: '(d) How much it keeps',
      question: 'On n qubits, P is a self-adjoint Pauli string other than ±I. What is the dimension of the subspace that Π⁽⁰⁾_P projects onto?',
      options: ['2ⁿ⁻¹', 'n − 1', '1', '2ⁿ'],
      answer: 0,
      explain: 'P has eigenvalues +1 and −1 on subspaces of equal size, so each projector keeps half of the 2ⁿ dimensions (PQS Proposition 6.2.9). For two qubits that is 2: the rank the Numbers Editor shows.',
      why: [null,
        'Count for ZZ on two qubits: |00⟩ and |11⟩ are both kept, and that is already 2 = 2².',
        'That would be a state, fixed by n independent Pauli strings, not one (PQS Corollary 6.3.4).',
        'That would be the identity, and P ≠ I.'] },
  ],
  ungraded: [],
  build() {
    const a = diagram('ZZ, outcome 0', () => {});
    diagram('XX, outcome 0', () => {});
    diagram('ZZ, outcome 1', () => {});
    return withExercise(split('vertical', 0.62, leaf('Diagram Editor', { docId: a.id }), leaf('Numbers Editor', { docId: a.id })));
  },
});

// 6.3: a Pauli projector from a Pauli box; measure boxes (PQS §6.2, Definition 6.2.3, Definition 6.2.6)
exercises.push({
  title: 'Pauli boxes',
  level: 2,
  summary: 'Build the projector ½(I − X ⊗ Z) from a Pauli box, unfold the box for XIZ, and read what the measure-box equations say (PQS Def. 6.2.3, Prop. 6.2.4, Def. 6.2.6).',
  statement: 'A Pauli box for a Pauli string P has the qubits’ wires and one more output, the outcome. Plugging the '
    + 'normalised effect ⟨k| into the outcome gives the projector $\\Pi^{(k)}_P = \\tfrac12(I + (-1)^k P)$ (PQS '
    + 'Definition 6.2.3, Proposition 6.2.4). PQS writes ⟨k| as an X effect with phase kπ, times 1/√2. In the Diagram '
    + 'Editor, the Pauli box is the last piece under Components; its outcome is its first (leftmost) output, and you '
    + 'choose P by renaming the box.\n\n'
    + '- (a) In the diagram **Yours**, build $\\Pi^{(1)}_{XZ} = \\tfrac12(I \\otimes I - X \\otimes Z)$ from a Pauli box.\n'
    + '- (b) Add a second Pauli box anywhere, rename it XIZ and unfold it (U). Then answer the questions below.',
  done: '“Yours” is ½(I − X ⊗ Z), and both questions are answered.',
  features: ['diagram-pauli-box', 'diagram-fold', 'node-x-spider', 'node-scalar', 'diagram-add-node', 'diagram-draw-wire', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: '\\frac{1}{2}(I \\otimes I - X \\otimes Z)', label: '(a) “Yours” is ½(I − X ⊗ Z)' },
    { kind: 'choice', id: 'identity', label: '(b) An I in the string',
      question: 'In the unfolded Pauli box for XIZ, what is on q1?',
      options: ['A plain wire, not joined to the outcome', 'A Z spider joined to the outcome', 'Two Hadamards', 'An X spider with phase π'],
      answer: 0,
      explain: 'Π for a string with I on a qubit does nothing to that qubit (PQS (6.11)). The I box is |0⟩ ⊗ I, whose |0⟩ fuses into the outcome’s X spider and leaves only a number.',
      why: [null, 'That is what a Z on q1 would give.', 'Hadamards on both sides of a Z spider are what an X gives.', 'Look again after unfolding: q1 does not meet the outcome at all.'] },
    { kind: 'choice', id: 'repeat', label: '(c) Measuring twice',
      question: 'A measure box M satisfies (PQS (6.12), Definition 6.2.6): M twice in a row, keeping both outcomes, equals '
        + 'M once with its outcome copied by a Z spider. Every Pauli box is a measure box (Proposition 6.2.7). What does '
        + 'that equation say about measuring P twice?',
      options: ['The second measurement gives the same outcome as the first', 'The two outcomes are independent coin flips',
        'The second measurement always gives 0', 'Measuring does not change the state'],
      answer: 0,
      explain: 'A Z spider copies basis states, so the two outcomes on the right are the same bit: measuring P again repeats the first answer. '
        + 'With ⟨j| and ⟨k| plugged in, it says $\\Pi^{(j)}_P \\Pi^{(k)}_P$ is $\\Pi^{(k)}_P$ when j = k and 0 otherwise (PQS Exercise 6.9).',
      why: [null, 'Then the right-hand side would have two separate outcomes, not one copied.', 'Nothing in the equation picks out 0.',
        'The projector changes any state that is not already an eigenstate of P.'] },
  ],
  ungraded: [],
  build() {
    const y = diagram('Yours', () => {});
    return withExercise(split('vertical', 0.62, leaf('Diagram Editor', { docId: y.id }), leaf('Numbers Editor', { docId: y.id })));
  },
});

// 6.4: a state from its stabilisers
const CLIFFORD = ['H', 'S', 'Sdg', 'X', 'Y', 'Z', 'ctrl', 'actrl', 'swap'];
exercises.push({
  title: 'A state from its stabilisers',
  level: 2,
  summary: 'Build the three-qubit state stabilised by −XXX, ZZI and IZZ from |000⟩ with Clifford gates (PQS Cor. 6.3.4, Thm 6.3.18).',
  statement: 'Three independent, commuting Pauli strings on three qubits fix a single state, up to a global phase '
    + '(PQS Corollary 6.3.4). Every such stabiliser state can be made, up to a scalar, from |0⋯0⟩ by a circuit of H, S and '
    + 'CNOT gates (Theorem 6.3.18).\n\n'
    + '- (a) In the circuit **Yours**, whose inputs are |000⟩, build the state stabilised by −XXX, ZZI and IZZ. Use '
    + 'Clifford gates only (H, S, S†, the Paulis, CNOT, CZ and swaps). The Stabiliser View lists the stabilisers of '
    + 'what you have so far, and since a stabiliser state is fixed only up to a global phase, the check ignores one.\n',
  done: '“Yours” makes the state stabilised by −XXX, ZZI and IZZ, from Clifford gates.',
  features: ['stabiliser-view', 'stabiliser-state', 'circuit-place-gates', 'circuit-control', 'gate-h', 'gate-z', 'gate-x'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: '\\frac{1}{\\sqrt{2}}(|000\\rangle - |111\\rangle)', upToPhase: true, only: CLIFFORD,
      label: '(a) “Yours” is the state stabilised by −XXX, ZZI and IZZ (up to a global phase)' },
  ],
  ungraded: [],
  build() {
    const c = circuit('Yours', 3, [], ['0', '0', '0']);
    c._undoStack = [];
    return withExercise(split('horizontal', 0.55, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })));
  },
});

// 6.5: a graph state on a square
const SQUARE = [[0, 1], [1, 2], [2, 3], [3, 0]];
exercises.push({
  title: 'A graph state on a square',
  level: 2,
  summary: 'Make the graph state of a square, read its stabilisers by PQS’s rule, and find another member of its stabiliser group (PQS Example 6.3.8).',
  statement: 'A graph state starts with |+⟩ on every vertex and applies a CZ for every edge. For each vertex v, the Pauli '
    + 'string with X on v and Z on each of v’s neighbours stabilises it (PQS Example 6.3.8).\n\n'
    + '- (a) In the circuit **Square**, build the graph state of the square with edges 0–1, 1–2, 2–3 and 3–0, using four CZ '
    + 'gates. Then check that the Stabiliser View lists what the rule predicts.\n'
    + '- (b) A stabiliser group contains every product of its generators. Multiply the stabilisers of vertices 0 and 2 '
    + 'by hand, keeping track of the phase, and answer the question below.',
  done: '“Square” is the square’s graph state, made of four CZs, and the question is answered.',
  features: ['stabiliser-view', 'stabiliser-state', 'circuit-inputs', 'circuit-control', 'gate-z', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Square', equals: graphStateFormula(4, SQUARE), upToPhase: true, only: ['ctrl', 'Z'], maxGates: 4,
      label: '(a) “Square” is the graph state of the square, from four CZs' },
    { kind: 'choice', id: 'product', label: '(b) Another stabiliser',
      question: 'Which of these is also a stabiliser of the square’s graph state?',
      options: ['+XIXI', '−XIXI', '+XZXZ', '+ZZZZ'],
      answer: 0,
      explain: 'XZIZ · IZXZ: on q0, X·I = X; on q1, Z·Z = I; on q2, I·X = X; on q3, Z·Z = I. No factor of i appears, so the product is +XIXI.',
      why: [null,
        'Multiply the two generators qubit by qubit: Z·Z = I, and no minus sign appears anywhere. If −XIXI were in the group as well as +XIXI, so would be −I.',
        'Its X parts are on q0 and q2, so it would have to be the product of those two vertices’ stabilisers. Work that product out.',
        'Every generator has an X somewhere, so a product of generators with no X at all can only be I.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Square', 4, [], ['+', '+', '+', '+']);
    c._undoStack = [];
    return withExercise(split('horizontal', 0.55, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })));
  },
});

// 6.6: pushing a Pauli through, by the tableau
exercises.push({
  title: 'Pushing a Pauli through',
  level: 2,
  summary: 'Use a Clifford’s tableau to work out where it sends Z ⊗ Y, by multiplying columns as PQS does (§6.4.2).',
  statement: 'A Clifford’s tableau lists where it sends each $X_q$ and $Z_q$. Every other Pauli string is a product of these, times '
    + 'a phase, so its image is the same product of their images (PQS §6.4.2). For instance, $Y = iXZ$, so '
    + '$U Y U^\\dagger = i\\,(U X U^\\dagger)(U Z U^\\dagger)$.\n\n'
    + '- (a) The circuit **U** is H on q0, a CNOT from q0 to q1, and S on q1. Read its tableau in the Stabiliser View, '
    + 'then work out $U (Z \\otimes Y) U^\\dagger$ by hand from the tableau, and answer the first question below.\n'
    + '- (b) Type ZY into the view’s Push a Pauli through to check, and answer the second question.',
  done: 'Both questions are answered.',
  features: ['stabiliser-view', 'stabiliser-tableau', 'stabiliser-push', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'push', label: '(a) Where Z ⊗ Y goes',
      question: 'What is U (Z ⊗ Y) U†?',
      options: ['+YZ', '−YZ', '+iYZ', '+XY'],
      answer: 0,
      explain: 'From the tableau, Z₀ ↦ XY, X₁ ↦ IY and Z₁ ↦ ZZ. So Y₁ = iX₁Z₁ ↦ i(IY)(ZZ) = i(Z ⊗ iX) = −ZX, and Z₀Y₁ ↦ (XY)(−ZX) = −(XZ ⊗ YX) = −(−iY ⊗ −iZ) = +YZ.',
      why: [null,
        'Check the signs: X·Z = −iY and Y·X = −iZ, and there is also the −1 from the image of Y₁.',
        'The image of a self-adjoint Pauli string is self-adjoint, so its phase is ±1, never ±i (PQS Exercise 6.14). You may have left out the i in Y = iXZ.',
        'That is the image of Z ⊗ I alone. The Y on q1 changes it too.'] },
    { kind: 'choice', id: 'enough', label: '(b) Why 2n strings are enough',
      question: 'U’s tableau lists only 2n = 4 Pauli strings. Why does that tell you U P U† for every Pauli string P?',
      options: [
        'Every Pauli string is a phase times a product of single-qubit X’s and Z’s, and conjugation by U preserves products',
        'All other Pauli strings are sent to the identity',
        'The other Pauli strings commute with U',
        'It doesn’t: the tableau only covers those 4 strings',
      ],
      answer: 0,
      explain: 'U (PQ) U† = (U P U†)(U Q U†), and the single-qubit X’s and Z’s generate the whole Pauli group. That is also why the tableau determines U up to a global phase (PQS Proposition 6.4.3).',
      why: [null,
        'Conjugation by a unitary is invertible, so it sends no Pauli string other than I to I.',
        'Then U P U† = P for them, and Z ⊗ Y would go to itself, which it doesn’t.',
        'Look at how PQS works out where the CNOT sends X₁Y₂ from its tableau (§6.4.2).'] },
  ],
  ungraded: ['(a) the working by hand'],
  build() {
    const c = circuit('U', 2, [[0, 0, 'H'], ...cx(1, 0, 1), [2, 1, 'S']], open(2));
    c._undoStack = [];
    return withExercise(split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })));
  },
});

// 6.7: the same tableau from H, S and CNOT
exercises.push({
  title: 'Same tableau, same Clifford',
  level: 3,
  summary: 'Rebuild a Clifford from H, S and CNOT gates by matching its tableau, which fixes it up to a global phase (PQS Prop. 6.4.3, Thm 6.3.17).',
  statement: 'Every Clifford unitary is a circuit of H, S and CNOT gates (PQS Proposition 5.3.14, Theorem 6.3.17), and two Cliffords with the same '
    + 'tableau are equal up to a global phase (Proposition 6.4.3).\n\n'
    + '- (a) The circuit **Given** is a Y gate on q0 followed by a CZ. In **Yours**, build a circuit with the same tableau, '
    + 'using only H, S and CNOT gates. Compare the two tableaux in the Stabiliser Views as you go.\n'
    + '- (b) Answer the question below.',
  done: '“Yours” has the same tableau as “Given”, from H, S and CNOT gates, and the question is answered.',
  features: ['stabiliser-view', 'stabiliser-tableau', 'circuit-place-gates', 'circuit-control', 'gate-h', 'gate-s', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Yours', equals: '|10\\rangle\\langle 00| - |11\\rangle\\langle 01| - |00\\rangle\\langle 10| - |01\\rangle\\langle 11|',
      upToPhase: true, only: ['H', 'S', 'ctrl', 'X'],
      label: '(a) “Yours” is “Given” up to a global phase, from H, S and CNOT' },
    { kind: 'choice', id: 'phase', label: '(b) Only up to a phase',
      question: 'Why can the checker only ask for “Given” up to a global phase?',
      options: [
        'The tableau fixes a Clifford only up to a global phase, and H, S and CNOT may build it with a different one',
        'H, S and CNOT cannot make any global phase at all',
        'The Stabiliser View ignores the signs in the tableau',
        'A global phase changes the tableau, so the checker cannot see it',
      ],
      answer: 0,
      explain: 'Conjugation cancels a global phase: (e^{iα}U) P (e^{iα}U)† = U P U†. Here Given is i times a circuit of the gates you are allowed, since Y = iXZ.',
      why: [null,
        'They can: (HS)³ is e^{iπ/4} times the identity.',
        'The signs matter. They tell X, Y and Z apart (PQS (6.18)).',
        'Conjugation cancels a global phase, so it leaves the tableau alone.'] },
  ],
  ungraded: [],
  build() {
    const g = circuit('Given', 2, [[0, 0, 'Y'], ...cz(1, 0, 1)], open(2));
    const y = circuit('Yours', 2, [], open(2));
    g._undoStack = []; y._undoStack = [];
    return withExercise(split('vertical', 0.5,
      split('horizontal', 0.55, leaf('Circuit Editor', { docId: y.id }), leaf('Stabiliser View', { docId: y.id })),
      leaf('Stabiliser View', { docId: g.id })));
  },
});

// 6.8: bit strings and symplectic matrices
exercises.push({
  title: 'Cliffords as matrices of bits',
  level: 2,
  summary: 'Write Pauli strings as bit strings and single-qubit Cliffords as symplectic matrices, and see what the matrices forget (PQS §6.4.3–6.4.4, Prop. 6.4.7).',
  statement: 'PQS writes a Pauli string as a bit string (z⃗ | x⃗), with the Z bits first and the X bits second, so X = (0|1), Y = (1|1) '
    + 'and Z = (1|0) (PQS (6.19), (6.20)). A Clifford U then becomes a matrix of bits Ŝ(U), whose columns are the bit strings of '
    + 'where it sends each $Z_q$ and then each $X_q$ (§6.4.4). The Stabiliser View shows both under As bit strings.\n\n'
    + '- (a) Work out the bit string of X ⊗ Y by hand, and answer the first question below.\n'
    + '- (b) The circuit **U** is a single H. Work out Ŝ(H) and Ŝ(S) by hand, then check them by changing the gate in **U** '
    + 'and opening As bit strings, and answer the second question.\n'
    + '- (c) Answer the third question.',
  done: 'The three questions are answered.',
  features: ['stabiliser-view', 'stabiliser-bits', 'stabiliser-tableau', 'gate-h', 'gate-s', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'bits', label: '(a) X ⊗ Y as a bit string',
      question: 'What is the bit string of X ⊗ Y?',
      options: ['(01|11)', '(11|01)', '(10|11)', '(01|10)'],
      answer: 0,
      explain: 'The Z bits mark where there is a Z or a Y: only q1. The X bits mark where there is an X or a Y: both qubits. So (01|11).',
      why: [null, 'That has the two halves the wrong way round: PQS puts the Z bits first.', 'That is Y ⊗ X.', 'A Y has both a Z bit and an X bit.'] },
    { kind: 'choice', id: 'hs', label: '(b) Ŝ(H) and Ŝ(S)',
      question: 'Writing each matrix row by row, which pair is Ŝ(H) and Ŝ(S)?',
      options: ['Ŝ(H) = (0 1 / 1 0), Ŝ(S) = (1 1 / 0 1)', 'Ŝ(H) = (0 1 / 1 0), Ŝ(S) = (1 0 / 1 1)', 'Ŝ(H) = (1 1 / 0 1), Ŝ(S) = (0 1 / 1 0)', 'Ŝ(H) = (1 0 / 0 1), Ŝ(S) = (1 1 / 0 1)'],
      answer: 0,
      explain: 'H sends Z to X = (0|1) and X to Z = (1|0), so its columns are (0, 1) and (1, 0). S sends Z to Z = (1|0) and X to Y = (1|1), so its columns are (1, 0) and (1, 1), which makes the rows (1 1) and (0 1).',
      why: [null, 'The columns are the images: S sends X to Y = (1|1), so the second column is (1, 1).', 'Those are the right matrices for the wrong gates.', 'H swaps Z and X, so its matrix swaps the two bits.'] },
    { kind: 'choice', id: 'forget', label: '(c) What the matrix forgets',
      question: 'Ŝ(Z) is the identity matrix, the same as Ŝ of the identity gate. Why?',
      options: [
        'Ŝ ignores signs: Z sends X to −X, which has the same bits as X, and every Pauli string gives the identity matrix (PQS Prop. 6.4.7)',
        'The Z gate is the identity gate',
        'Ŝ only looks at the X bits',
        'Ŝ(Z) is not a symplectic matrix, so it is set to the identity',
      ],
      answer: 0,
      explain: 'Conjugating by a Pauli string only changes signs, and bit strings do not record signs. So Ŝ(U) = Ŝ(V) exactly when U is V times a Pauli string and a global phase. The signs come back in the tableau (§6.4.5).',
      why: [null, 'Z sends |1⟩ to −|1⟩, so it is not the identity.', 'Both halves count: H swaps them.', 'The identity matrix is symplectic.'] },
  ],
  ungraded: ['(a) and (b) the working by hand'],
  build() {
    const c = circuit('U', 1, [[0, 0, 'H']], open(1));
    c._undoStack = [];
    return withExercise(split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })));
  },
});

// 6.9: magic state injection, a gate teleportation of T (PQS §6.5, §3.3.1 (3.85))
const T_CHANNEL = '\\rho \\mapsto T \\rho T^\\dagger';
exercises.push({
  title: 'Teleporting a T gate',
  level: 3,
  summary: 'Finish PQS’s magic state injection (3.85): a |T⟩ input, a CNOT, a measurement and a classically controlled S make a T gate (§6.5).',
  statement: 'PQS shows a cheap way to apply a T gate without applying it to your qubit: use up a magic state '
    + '$|T\\rangle \\propto |0\\rangle + e^{i\\pi/4}|1\\rangle$ instead (§3.3.1, (3.85)), a small gate teleportation (§6.5).\n\n'
    + '- (a) The circuit **Injection** has your qubit on q0 and the magic state |T⟩ on q1. A CNOT from q0 to q1 is followed by a measurement of q1, '
    + 'whose outcome is discarded at the end. Add the correction: an S gate on q0, controlled by the measured wire q1, so that the whole '
    + 'circuit is the channel $\\rho \\mapsto T\\rho T^\\dagger$. You may use CNOTs, measurements and S gates, but not a T gate.\n'
    + '- (b) Answer the question below.',
  done: '“Injection” is the channel ρ ↦ TρT†, without a T gate, and the question is answered.',
  features: ['circuit-measure', 'circuit-classical-control', 'circuit-inputs', 'circuit-outputs', 'gate-s', 'circuit-control', 'exercise-choice'],
  checks: [
    { kind: 'diagram', doc: 'Injection', equals: T_CHANNEL, only: ['ctrl', 'X', 'measure', 'S'],
      label: '(a) “Injection” is the channel ρ ↦ TρT†, from CNOTs, a measurement and S' },
    { kind: 'choice', id: 'why', label: '(b) Why an S fixes it',
      question: 'Without the correction, outcome 1 leaves T†|ψ⟩ on q0 instead of T|ψ⟩. Why is an S gate the right fix?',
      options: [
        'S T† = T, since T² = S. And S is a Clifford, which is cheap, as it must be for T, a gate in level 3 of the Clifford hierarchy',
        'S = T, so applying it again gives T',
        'S cancels the measurement',
        'Any Clifford gate would do',
      ],
      answer: 0,
      explain: 'T† = Z(−π/4) and S = Z(π/2), so S T† = Z(π/4) = T. In general a gate teleportation leaves a Pauli error, and the correction is '
        + 'U P U†, which for U in level k is in level k − 1 (PQS §6.5). For T that is a Clifford.',
      why: [null, 'S = Z(π/2) and T = Z(π/4): S = T², not T.', 'A measurement cannot be undone; the S acts on q0.', 'It has to turn T† into T, which only S does among these.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Injection', 2, [...cx(0, 0, 1), [1, 1, 'measure']], ['open', 'T']);
    c.setOutput(1, 'discard');
    c._undoStack = [];
    return withExercise(split('horizontal', 0.55, leaf('Circuit Editor', { docId: c.id }), leaf('Numbers Editor', { docId: c.id })));
  },
});

// 6.10: which gates are in level 3
exercises.push({
  title: 'Level 3 or not',
  level: 2,
  summary: 'Find which gates are in level 3 of the Clifford hierarchy, sending every Pauli to a Clifford (PQS Def. 6.5.1).',
  statement: 'A unitary is in level 3 of the Clifford hierarchy when conjugating any Pauli string by it gives a Clifford '
    + '(PQS Definition 6.5.1). For a circuit that is not Clifford, the Stabiliser View says whether it is in level 3.\n\n'
    + '- (a) The circuit **Try it** has a T gate. Change it to each gate in the question below in turn (a controlled gate is a '
    + 'control dot on q0 and the gate on q1, in the same step; Z(π/8) is a Z(θ) gate with θ = π/8), read the view, and tick '
    + 'the ones in level 3.\n'
    + '- (b) Answer the second question.',
  done: 'Both questions are answered.',
  features: ['stabiliser-view', 'stabiliser-hierarchy', 'gate-t', 'gate-z-phase', 'circuit-control', 'exercise-choice'],
  checks: [
    { kind: 'choice', id: 'which', label: '(a) Which are in level 3',
      question: 'Which of these are in level 3? Tick all that are.',
      options: ['T', 'Z(π/8)', 'Controlled-S', 'Controlled-T', 'Toffoli (on three qubits)'],
      answer: [0, 2, 4],
      explain: 'T, controlled-S and the Toffoli are in level 3. Z(π/8) = Z(2π/2⁴) is in level 4 (PQS §6.5), and controlled-T is not in level 3 either: '
        + 'conjugating an X on its control by it leaves a controlled phase that is not Clifford.',
      why: [null, 'Z(π/8) = Z(2π/2⁴), and PQS puts Z(2π/2ᵏ) in level k.', null, 'Try it: conjugate X on the control by it.', null] },
    { kind: 'choice', id: 'why', label: '(b) Why check only X and Z',
      question: 'The view only checks where X_q and Z_q go, not every Pauli string. Why is that enough?',
      options: [
        'Every Pauli string is a product of X’s and Z’s times a phase, U(PQ)U† = (UPU†)(UQU†), and a product of Cliffords is a Clifford',
        'Level 3 is closed under products',
        'Every Pauli string is either an X or a Z',
        'It is not enough; the view only gives an estimate',
      ],
      answer: 0,
      explain: 'Conjugation respects products, and the Cliffords form a group, so if each U X_q U† and U Z_q U† is Clifford, so is U P U† for every Pauli string P. Phases do not matter.',
      why: [null, 'Level 3 is not closed under products: T H T is not in it, though T and H are.', 'Y = iXZ, and a string has a Pauli on each qubit.', 'The check is exact, up to rounding.'] },
  ],
  ungraded: [],
  build() {
    const c = circuit('Try it', 3, [[0, 0, 'T']], open(3));
    c._undoStack = [];
    return withExercise(split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }), leaf('Stabiliser View', { docId: c.id })));
  },
});

export default {
  number: 6,
  prefix: 'pqs',
  part: 2,
  order: 16,
  title: 'Stabiliser theory',
  page: 'pqs06.html',
  demos,
  exercises,
};

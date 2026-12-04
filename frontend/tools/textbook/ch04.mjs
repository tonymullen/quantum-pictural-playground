/**
 * Chapter 4 — String diagrams (PQP ch. 4): its demos and exercise starters.
 *
 * Text: textbook/ch04.html. PQP numbers are checked against the authors' PDF
 * (printed pages 93–170). In PQP the cups and caps are unnormalised and the
 * yanking equations are what define them (§4.1.3, Thm 4.8); the Playground's
 * cup is |00⟩ + |11⟩, so they hold exactly here too.
 */
import {
  add, wire, proof, goalProof, richProof, diagram, leaf, split, withExercise, NT, Tensor,
} from '../demo-kit.mjs';
import { foldRegion } from '../../js/editors/DiagramEditor/Fold.js';

/** (g† ∘ g)†: g, then g turned over, folded into one box and the box turned over (PQP 4.28) — and g† ∘ g itself. */
const daggerOfGdg = (label, tensor) => d => {
  const i = inWire(d, 200, 340), a = add(d, NT.MORPHISM, 200, 260, { label, tensor }), b = add(d, NT.MORPHISM, 200, 160, { label, tensor });
  d.flipNode(b, 'adj'); wire(d, i, 0, a, 0); wire(d, a, 0, b, 0);
  const f = foldRegion(d, [a.id, b.id], `${label}†${label}`);
  d.flipNode(f, 'adj');
};
const gdg = (label, tensor) => d => {
  const i = inWire(d, 200, 340), a = add(d, NT.MORPHISM, 200, 260, { label, tensor }), b = add(d, NT.MORPHISM, 200, 160, { label, tensor });
  d.flipNode(b, 'adj'); wire(d, i, 0, a, 0); wire(d, a, 0, b, 0);
};
export { daggerOfGdg, gdg };

/* ---------------- Little diagrams ---------------- */

/**
 * Turn a node over as the inspector does (before wiring it): 'T' (rotated: transpose),
 * 'adj' (reflected top↔bottom: adjoint; a state becomes an effect), 'conj' (left↔right: conjugate).
 */
const flip = (d, n, how) => { d.flipNode(n, how); return n; };
const box = (d, label, x, y, how = null, tensor = undefined) => {
  const n = add(d, NT.MORPHISM, x, y, { label, tensor });
  return how ? flip(d, n, how) : n;
};
const inWire = (d, x, y) => add(d, NT.IDENTITY, x, y);
/** A complex 2×2 matrix from rows of [re, im] (or reals). */
const mat = rows => Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));

/** The snake (∩ ⊗ 1)(1 ⊗ ∪): in at the bottom left, out at the top right (PQP (4.8)). */
const snake = d => {
  const i = inWire(d, 120, 330), c = add(d, NT.CUP, 220, 300), k = add(d, NT.CAP, 150, 160), o = inWire(d, 260, 120);
  wire(d, i, 0, k, 0); wire(d, c, 0, k, 1); wire(d, c, 1, o, 0);
};
/** A plain wire. */
const plainWire = d => inWire(d, 200, 220);
/** A curl: the snake with a crossing, (∩ ⊗ 1)(σ ⊗ 1)(1 ⊗ ∪) — PQP's loop equation (4.10). */
const curl = d => {
  const i = inWire(d, 120, 360), c = add(d, NT.CUP, 230, 360), s = add(d, NT.SWAP, 160, 260), k = add(d, NT.CAP, 160, 160), o = inWire(d, 270, 140);
  wire(d, i, 0, s, 0); wire(d, c, 0, s, 1); wire(d, s, 0, k, 0); wire(d, s, 1, k, 1); wire(d, c, 1, o, 0);
};
/** f on a wire. */
const fOnWire = (label = 'f', how = null) => d => { const i = inWire(d, 200, 320), f = box(d, label, 200, 220, how); wire(d, i, 0, f, 0); };
/** f's input bent down and round to the left with a cup: a state of two wires (PQP (4.5), Thm 4.8). */
const fAsState = d => { const c = add(d, NT.CUP, 200, 320), f = box(d, 'f', 230, 220); wire(d, c, 1, f, 0); };
/** ...and bent back with a cap: f again. */
const fBentBack = d => {
  const i = inWire(d, 100, 360), c = add(d, NT.CUP, 200, 360), f = box(d, 'f', 230, 240), k = add(d, NT.CAP, 135, 170);
  wire(d, c, 1, f, 0); wire(d, i, 0, k, 0); wire(d, c, 0, k, 1);
};
/** A cap with f on its left or right leg (two open inputs below). */
const capWith = (onLeft, how = null) => d => {
  const a = inWire(d, 150, 330), b = inWire(d, 250, 330), k = add(d, NT.CAP, 200, 150);
  const f = box(d, 'f', onLeft ? 150 : 250, 240, how);
  if (onLeft) { wire(d, a, 0, f, 0); wire(d, f, 0, k, 0); wire(d, b, 0, k, 1); }
  else { wire(d, a, 0, k, 0); wire(d, b, 0, f, 0); wire(d, f, 0, k, 1); }
};
/** A cup with f on its left leg (PQP Prop. 4.30), or fᵀ on its right leg. */
const cupWith = (onLeft) => d => {
  const c = add(d, NT.CUP, 200, 330), f = box(d, 'f', onLeft ? 170 : 230, 220, onLeft ? null : 'T');
  const o = inWire(d, onLeft ? 230 : 170, 220);
  if (onLeft) { wire(d, c, 0, f, 0); wire(d, c, 1, o, 0); } else { wire(d, c, 1, f, 0); wire(d, c, 0, o, 0); }
};
/** The trace of a column of boxes (bottom first), looped round on the left with a cup and a cap (PQP Def. 4.34). */
const traceOf = labels => d => {
  const c = add(d, NT.CUP, 180, 380), k = add(d, NT.CAP, 180, 100);
  let prev = c, port = 1;
  labels.forEach((l, j) => { const b = box(d, l, 210, 300 - 90 * j); wire(d, prev, port, b, 0); prev = b; port = 0; });
  wire(d, prev, port, k, 1); wire(d, c, 0, k, 0);
};
/** A column g ∘ f ∘ … on one wire (bottom first). */
const column = labels => d => {
  let prev = inWire(d, 200, 360), port = 0;
  labels.forEach((l, j) => { const [name, how] = Array.isArray(l) ? l : [l, null]; const b = box(d, name, 200, 280 - 80 * j, how); wire(d, prev, port, b, 0); prev = b; });
};
/** PQP (4.65): fᵀ over gᵀ on the backwards-running middle of a snake. */
const timeReversed = d => {
  const i = inWire(d, 110, 380), c = add(d, NT.CUP, 220, 380), k = add(d, NT.CAP, 150, 90), o = inWire(d, 270, 120);
  const g = box(d, 'g', 190, 290, 'T'), f = box(d, 'f', 190, 190, 'T');
  wire(d, i, 0, k, 0); wire(d, c, 0, g, 0); wire(d, g, 0, f, 0); wire(d, f, 0, k, 1); wire(d, c, 1, o, 0);
};
/** Teleportation (PQP §4.4.4, (4.67)): ψ, a cup shared with Bob, Aleks's cap with an error, Bob's fix. */
const teleport = ({ error = true, fix = true } = {}) => d => {
  const s = add(d, NT.STATE, 110, 380, { label: 'ψ' }), c = add(d, NT.CUP, 230, 380), k = add(d, NT.CAP, 150, 110);
  wire(d, s, 0, k, 0);
  if (error) { const u = box(d, 'U', 190, 250, 'adj'); wire(d, c, 0, u, 0); wire(d, u, 0, k, 1); }
  else wire(d, c, 0, k, 1);
  if (fix) { const v = box(d, 'U', 270, 230, 'T'); wire(d, c, 1, v, 0); }
};
const stateOnWire = d => add(d, NT.STATE, 200, 260, { label: 'ψ' });
/** The quartet: f, fᵀ, f†, f̄ side by side (PQP p. 122). */
const quartet = (label, tensor) => d => {
  [[null, 90], ['T', 190], ['adj', 290], ['conj', 390]].forEach(([how, x]) => { const w = inWire(d, x, 320), b = box(d, label, x, 220, how, tensor); wire(d, w, 0, b, 0); });
};

const M = mat([[1, [0, 1]], [2, 3]]);          // a box with a concrete, unsymmetric, complex matrix
const G = mat([[1, 2], [0, [0, 1]]]);          // g for positivity: g†∘g is positive, g itself is not self-adjoint

/* ---------------- Demos ---------------- */

const demos = [];

demos.push({
  id: 'pqp04-tour',
  anchor: 'playground',
  name: '4.0 Cups, caps and sliding',
  description: 'The workbook for Chapter 4’s walkthrough: a snake to pull taut (PQP (4.8)); a box sliding round a cup '
    + 'and coming out transposed (Prop. 4.30); and the quartet f, fᵀ, f†, f̄ (PQP p. 122).',
  features: ['node-cup', 'node-cap', 'diagram-pull-taut', 'diagram-insert-snake', 'diagram-slide', 'proof-taut-step',
    'proof-check', 'rule-slide', 'diagram-transpose', 'diagram-adjoint', 'diagram-conjugate', 'proof-assumptions'],
  build() {
    const sn = diagram('A snake', snake);
    const sl = proof('Sliding round a cup (Prop. 4.30)', [
      { build: cupWith(true) },
      { build: cupWith(false), relation: '=', note: 'sliding: f on one leg of a cup is fᵀ on the other (PQP Prop. 4.30)' },
    ]);
    diagram('The quartet', quartet('f'));
    return split('horizontal', 0.5,
      leaf('Diagram Editor', { docId: sn.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Proof Editor', { proofId: sl.id, selected: 1 }));
  },
});

demos.push({
  id: 'pqp04-transpose',
  anchor: 'sec-4-2',
  name: '4.1 Transpose and trace',
  description: 'PQP §4.2: the transpose of f is f with its wires bent by a cup and a cap (Def. 4.23), drawn rotated '
    + '(4.15); the trace loops a box’s output back to its input (Def. 4.34).',
  features: ['node-cup', 'node-cap', 'node-box', 'diagram-transpose', 'proof-relation', 'proof-check'],
  build() {
    const tp = proof('The transpose is f bent round (Def. 4.23)', [
      { build: d => {   // (1 ⊗ ∩)(1 ⊗ f ⊗ 1)(∪ ⊗ 1): in at the bottom right, out at the top left
        const i = inWire(d, 280, 380), c = add(d, NT.CUP, 150, 380), f = box(d, 'f', 200, 240), k = add(d, NT.CAP, 240, 110), o = inWire(d, 110, 150);
        wire(d, c, 1, f, 0); wire(d, f, 0, k, 0); wire(d, i, 0, k, 1); wire(d, c, 0, o, 0); } },
      { build: fOnWire('f', 'T'), relation: '=', note: 'the transpose, drawn as f rotated (PQP (4.14), (4.15))' },
    ]);
    const tr = diagram('tr(f)', traceOf(['f']));
    return split('horizontal', 0.5,
      leaf('Proof Editor', { proofId: tp.id, selected: 0 }),
      leaf('Diagram Editor', { docId: tr.id, orientation: 'pqp', view: { fitted: true } }));
  },
});

demos.push({
  id: 'pqp04-adjoints',
  anchor: 'sec-4-3',
  name: '4.2 Adjoints, conjugates and unitaries',
  description: 'PQP §4.3: the quartet of a box with real numbers in it, M, Mᵀ, M†, M̄, side by side in the Numbers '
    + 'Editor; the inner product ⟨φ|ψ⟩ = φ† ∘ ψ (Def. 4.48); and U† ∘ U = 1 for a unitary U (Def. 4.56), '
    + 'checked under the assumption that U is unitary.',
  features: ['diagram-transpose', 'diagram-adjoint', 'diagram-conjugate', 'numbers-linked', 'numbers-matrix',
    'proof-assumptions', 'proof-check'],
  build() {
    const q = diagram('M, Mᵀ, M†, M̄', quartet('M', M));
    diagram('⟨φ|ψ⟩', d => { const s = add(d, NT.STATE, 200, 280, { label: 'ψ' }), e = flip(d, add(d, NT.STATE, 200, 160, { label: 'φ' }), 'adj'); wire(d, s, 0, e, 0); });
    const uu = proof('U† ∘ U = 1', [
      { build: column(['U', ['U', 'adj']]) },
      { build: plainWire, relation: '=', note: 'U is unitary (PQP Def. 4.56)' },
    ], { U: 'unitary' });
    return split('horizontal', 0.5,
      split('vertical', 0.5, leaf('Diagram Editor', { docId: q.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: q.id })),
      leaf('Proof Editor', { proofId: uu.id, selected: 0 }));
  },
});

demos.push({
  id: 'pqp04-quantum',
  anchor: 'sec-4-4',
  name: '4.3 The cup, separability and teleportation',
  description: 'PQP §4.4: the cup is not a product of two states (its Schmidt rank is 2), and teleportation without '
    + 'an error is a snake: ψ arrives at Bob exactly (PQP (4.67), with no error).',
  features: ['node-cup', 'node-cap', 'node-state', 'numbers-linked', 'numbers-schmidt', 'proof-check', 'rule-yank'],
  build() {
    const cup = diagram('The cup', d => add(d, NT.CUP, 200, 240));
    const tl = proof('Teleportation, with no error', [
      { build: teleport({ error: false, fix: false }) },
      { build: stateOnWire, relation: '=', note: 'the snake (PQP (4.8)): ψ arrives exactly' },
    ]);
    return split('horizontal', 0.5,
      split('vertical', 0.45, leaf('Diagram Editor', { docId: cup.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: cup.id })),
      leaf('Proof Editor', { proofId: tl.id, selected: 0 }));
  },
});

/* ---------------- Exercises (see ch03.mjs for the fields) ---------------- */

const exercises = [];

exercises.push({
  title: 'The yanking equations',
  level: 1,
  summary: 'Pull a snake taut; then prove the loop equation (4.10) from (4.8) and (4.9).',
  features: ['node-cup', 'node-cap', 'node-swap', 'diagram-pull-taut', 'proof-add-step', 'proof-edit-step',
    'proof-rule-note', 'rule-crossing', 'rule-yank', 'proof-goal', 'exercise-goal-progress', 'exercise-submit',
    'exercise-choice'],
  statement: 'In PQP the yanking equations are not proved: they are what a cup and a cap must satisfy (§4.1.3, '
    + 'equations (4.8) and (4.11); Theorem 4.8 says why). Pulling a wire taut is their picture.\n\n'
    + '- (a) In the diagram **A snake**, click the canvas and press **T** (Pull taut). Watch the preview straighten it (the scrubber runs it back and forth); **Enter** keeps the result, **Esc** cancels. The snake is a plain wire.\n'
    + '- (b) The proof **A curl is a wire** starts from a wire with a crossing in it and ends with the plain wire. Prove it with two rules, one after the other: (4.9) (a cup or cap absorbs a crossing), then (4.8) (the snake). That takes one diagram of your own in between; name the rule on each of the two steps in its **rule…** box. *Adapted from PQP Exercise 4.12.*',
  done: 'The Exercise Area shows ✓ Solved.',
  checks: [
    { kind: 'goal', proof: 'A curl is a wire', label: '(b) The proof is solved, naming both rules' },
  ],
  ungraded: ['(a) what pulling taut shows'],
  build() {
    const sn = diagram('A snake', snake);
    const p = goalProof('A curl is a wire', { build: curl }, { build: plainWire });
    return withExercise(split('vertical', 0.45,
      leaf('Diagram Editor', { docId: sn.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'A process is a state, bent',
  level: 1,
  summary: 'Process–state duality (Thm 4.8): bend f’s input round into a state, then bend it back.',
  features: ['diagram-delete', 'diagram-add-node', 'diagram-draw-wire', 'node-cup', 'node-cap', 'proof-add-step',
    'proof-edit-step', 'proof-rule-note', 'rule-yank', 'proof-goal', 'exercise-goal-progress', 'exercise-submit',
    'exercise-choice'],
  statement: 'PQP Theorem 4.8: a process f from A to B and a state of A ⊗ B are the same thing, through bending '
    + 'wires with a cup and a cap (process–state duality, equation (4.5)).\n\n'
    + '- (a) The diagram **f as a state** starts as f on its input wire. Bend f’s input down and round to the **left** with a cup: delete the input wire, add a cup to the left of f, and wire the cup’s right output into f’s input. You get a state with two outputs.\n'
    + '- (b) In the proof **Bend and unbend**, add a step between f and f: your state from (a), with its left output bent back up and over with a cap. Name the rule.\n'
    + '- (c) Which equation of §4.1.3 makes (b) true? *Compare PQP Exercise 4.9, the other direction.*',
  done: 'The Exercise Area shows ✓ Solved, and “f as a state” is f with its input bent by a cup.',
  checks: [
    { kind: 'diagram', doc: 'f as a state', equals: '(I \\otimes f)(\\sum_{i} |ii\\rangle)', nodes: { cup: [''], morphism: ['f'] }, label: '(a) “f as a state” is f with its input bent left by a cup' },
    { kind: 'goal', proof: 'Bend and unbend', label: '(b) The proof is solved' },
  ],
  ungraded: ['(c) which equation makes it true'],
  build() {
    diagram('f', fOnWire('f'));
    const st = diagram('f as a state', fOnWire('f'));   // f on its input wire: the student bends the input round
    const p = goalProof('Bend and unbend', { build: fOnWire('f') }, { build: fOnWire('f') });
    return withExercise(split('vertical', 0.45,
      leaf('Diagram Editor', { docId: st.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Proof Editor', { proofId: p.id, selected: 0 })));
  },
});

exercises.push({
  title: 'Sliding round a cap',
  level: 1,
  summary: 'The half of Prop. 4.30 PQP leaves out: f slides round a cap and comes out transposed.',
  features: ['proof-doc-select', 'proof-add-step', 'diagram-insert-snake', 'diagram-pull-taut', 'diagram-slide',
    'proof-rule-note', 'rule-yank', 'rule-taut', 'rule-slide', 'proof-goal', 'exercise-goal-progress',
    'exercise-submit'],
  statement: 'PQP Proposition 4.30 proves that a box on one leg of a **cup** is its transpose on the other leg, '
    + 'and says the same goes for a **cap**. Prove the cap case.\n\n'
    + '- (a) **Sliding round a cap — PQP’s way**: from f on the cap’s left leg to fᵀ (f rotated) on its right leg, with one step of your own. Press **＋ Step** to copy D₁. In the copy, click the wire between the input and f and press **Y** (Insert snake): the wire gets an S-bend, a cap and a cup, under f. Name the rule: (4.8), the yanking equation.\n'
    + '- Now look at that step: the big cap, f and the snake’s **cup** together are the definition of the transpose (Def. 4.23). To see it, select the big cap and the snake’s cup (Shift-click) and press **T**: just that stretch of wire is pulled taut, f with it, and f comes out on the other leg, transposed. That is D₃. Press **Esc** to keep your step as it was, and name the rule on D₃: Def. 4.23.\n'
    + '- (b) **Sliding round a cap — one click**: the same claim, in its own proof (choose it in the proof menu). Press **＋ Step**, select f in the copy and press **S** (Slide): it moves round the bend in one go. Name the rule: Prop. 4.30, sliding. *Adapted from PQP Proposition 4.30.*',
  done: 'The Exercise Area shows ✓ Solved for both proofs.',
  checks: [
    { kind: 'goal', proof: 'Sliding round a cap — PQP’s way', stepHas: { cup: 1, cap: 2 },
      stepHint: 'Solved, but not PQP’s way: none of your steps has the snake (a cap and a cup) under f — insert one with Y',
      label: '(a) Solved PQP’s way, through a snake' },
    { kind: 'goal', proof: 'Sliding round a cap — one click', label: '(b) Solved with Slide' },
  ],
  build() {
    const p = goalProof('Sliding round a cap — PQP’s way', { build: capWith(true) }, { build: capWith(false, 'T') });
    goalProof('Sliding round a cap — one click', { build: capWith(true) }, { build: capWith(false, 'T') });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'The quartet',
  level: 1,
  summary: 'Make Mᵀ, M†, M̄ from a box with numbers in it, and read their matrices.',
  features: ['diagram-doc-select', 'diagram-copy-paste', 'diagram-transpose', 'diagram-adjoint', 'diagram-conjugate',
    'numbers-linked', 'numbers-matrix', 'exercise-submit', 'exercise-choice'],
  statement: 'A box M has the matrix shown in the **Numbers Editor**. PQP draws its transpose, adjoint and '
    + 'conjugate by turning the box over (p. 122): Mᵀ is M rotated (Def. 4.23), M† is M reflected top to bottom '
    + '(§4.3.1), and M̄ is M reflected left to right (Def. 4.42).\n\n'
    + '- (a) Copy M into each of the diagrams **Mᵀ**, **M†** and **M̄** (Cmd/Ctrl+C, Cmd/Ctrl+V), and turn it over with the inspector’s **ᵀ**, **†** and **‾** buttons.\n'
    + '- (b) Look at each one in the Numbers Editor (choose it in its menu). Which matrix operation is each?\n'
    + '- (c) PQP defines M̄ as (M†)ᵀ (Def. 4.42). What do you get if you press **†** and then **ᵀ** on the same box?',
  done: 'Mᵀ, M† and M̄ are the transpose, adjoint and conjugate of M.',
  checks: [
    { kind: 'matrix', doc: 'Mᵀ', of: 'M', op: 'transpose', label: '(a) “Mᵀ” is the transpose of M' },
    { kind: 'matrix', doc: 'M†', of: 'M', op: 'adjoint', label: '(a) “M†” is the adjoint of M' },
    { kind: 'matrix', doc: 'M̄', of: 'M', op: 'conjugate', label: '(a) “M̄” is the conjugate of M' },
  ],
  ungraded: ['(b) which matrix operation each is', '(c) † then ᵀ'],
  build() {
    const m = diagram('M', d => { const i = inWire(d, 200, 320), b = box(d, 'M', 200, 220, null, M); wire(d, i, 0, b, 0); });
    diagram('Mᵀ', () => {}); diagram('M†', () => {}); diagram('M̄', () => {});
    return withExercise(split('vertical', 0.55,
      leaf('Diagram Editor', { docId: m.id, orientation: 'pqp', view: { fitted: true } }),
      leaf('Numbers Editor', { docId: m.id })));
  },
});

exercises.push({
  title: 'The trace goes round',
  level: 2,
  summary: 'Prove tr(g∘f) = tr(f∘g) by sliding a box round the loop (Prop. 4.35).',
  features: ['proof-add-step', 'diagram-slide', 'proof-rule-note', 'rule-slide', 'proof-goal',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'The trace of a process loops its output back round to its input with a cup and a cap (PQP '
    + 'Def. 4.34). PQP Proposition 4.35 proves tr(g∘f) = tr(f∘g) two ways: the two diagrams are deformations '
    + 'of each other, and boxes slide round the loop like beads on a necklace.\n\n'
    + '- Fill in the proof **tr(g∘f) = tr(f∘g)** the second way: slide g round the cap and the cup (**S**, or your own steps), naming each rule.\n'
    + '- Why can’t the trace tell g∘f and f∘g apart, even though g∘f ≠ f∘g in general?',
  done: 'The Exercise Area shows ✓ Solved.',
  checks: [
    { kind: 'goal', proof: 'tr(g∘f) = tr(f∘g)', label: 'The proof is solved' },
  ],
  ungraded: ['why the trace cannot tell them apart'],
  build() {
    const p = goalProof('tr(g∘f) = tr(f∘g)', { build: traceOf(['f', 'g']) }, { build: traceOf(['g', 'f']) });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'As if time flows backwards',
  level: 2,
  summary: 'PQP (4.65): boxes on the backwards-running part of a snake happen in reverse order.',
  features: ['proof-add-step', 'diagram-slide', 'proof-rule-note', 'rule-slide', 'proof-goal',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §4.4.3: in the diagram below, read upwards, fᵀ comes after gᵀ; but following the wire, f is '
    + 'applied first, then g. Equation (4.65) says the whole thing is g ∘ f.\n\n'
    + '- (a) Fill in the proof **Time reversed** from the snake with fᵀ and gᵀ to g ∘ f, sliding each box off the backwards part of the wire and naming the rules.\n'
    + '- (b) PQP reads the left-hand side two ways: operationally (a cup creates two systems, a cap ends them) and logically (follow the wire). Which reading makes the result look like time travel, and what does PQP say stops a cap being used to send information back in time?',
  done: 'The Exercise Area shows ✓ Solved, and you can answer (b).',
  checks: [
    { kind: 'goal', proof: 'Time reversed', label: '(a) The proof is solved' },
  ],
  ungraded: ['(b) the two readings, and what stops time travel'],
  build() {
    const p = goalProof('Time reversed', { build: timeReversed }, { build: column(['f', 'g']) });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Positive processes',
  level: 2,
  summary: 'g†∘g is positive and self-adjoint (Def. 4.60, Prop. 4.61); a projector from a normalised state.',
  features: ['diagram-doc-select', 'diagram-copy-paste', 'diagram-draw-wire', 'node-box', 'node-state',
    'diagram-adjoint', 'numbers-linked', 'numbers-properties', 'numbers-eigenvalues', 'proof-strict',
    'diagram-unfold', 'rule-fold', 'rule-adjoint', 'proof-goal', 'exercise-goal-progress', 'exercise-submit',
    'exercise-choice'],
  statement: 'PQP Definition 4.60: a process is **positive** if it is g† ∘ g for some g. Proposition 4.61: every '
    + 'positive process is self-adjoint. The box g here has numbers in it.\n\n'
    + '- (a) In the diagram **g†∘g**, build g† ∘ g: g first, then g turned over top to bottom (**†**). In the Numbers Editor, check that it is self-adjoint and positive, and look at its eigenvalues.\n'
    + '- (b) Why is g† ∘ g self-adjoint, from the picture alone? Prove it in the proof **g†∘g is self-adjoint**. Its first diagram is (g† ∘ g)†: g† ∘ g folded into a box, and the box turned over (†). What does † do to a diagram, PQP (4.28)? (Unfold the box.) The proof is *strict*: it holds in every process theory, so each step is checked picture for picture, with no numbers.\n'
    + '- (c) In the diagram **A projector**, build |+⟩⟨+|: the effect + (a state labelled + turned over with **†**) below the state +. PQP (4.52): for a normalised state ψ, ψ ∘ ψ† is a projector. Check it in the Numbers Editor.\n'
    + '- (d) Is g itself positive? Can you tell from its matrix entries?',
  done: 'The Numbers Editor shows g†∘g as positive and the projector as a projector, and the proof of (b) is solved.',
  checks: [
    { kind: 'matrix', doc: 'g†∘g', is: ['selfAdjoint', 'positive'], nodes: { morphism: ['g', 'g'] }, label: '(a) “g†∘g” is built from g twice, and is positive' },
    { kind: 'matrix', doc: 'A projector', is: ['projector'], rank: 1, label: '(c) “A projector” is a projector onto one state (rank 1)' },
    { kind: 'goal', proof: 'g†∘g is self-adjoint', label: '(b) g†∘g is self-adjoint: the proof is solved' },
  ],
  ungraded: ['(d) whether g is positive'],
  build() {
    const g = diagram('g', d => { const i = inWire(d, 200, 320), b = box(d, 'g', 200, 220, null, G); wire(d, i, 0, b, 0); });
    diagram('g†∘g', () => {}); diagram('A projector', () => {});
    const p = richProof('g†∘g is self-adjoint', { strict: true, given: daggerOfGdg('g', G), goal: gdg('g', G) });
    return withExercise(split('vertical', 0.45,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5,
        leaf('Diagram Editor', { docId: g.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: g.id }))));
  },
});

exercises.push({
  title: 'Unitaries compose',
  level: 2,
  summary: 'Assuming U and V unitary, prove V∘U and U⊗V are unitary (Prop. 4.57).',
  features: ['proof-doc-select', 'proof-assumptions', 'proof-add-step', 'proof-rule-note', 'diagram-rewrite-buttons',
    'rewrite-identity-region', 'rule-identity-region', 'rule-adjoint', 'proof-lines', 'proof-cite', 'rule-cite',
    'proof-goal', 'exercise-goal-progress', 'exercise-submit'],
  statement: 'PQP Definition 4.56: U is **unitary** if U† ∘ U = 1 and U ∘ U† = 1. Proposition 4.57 states that '
    + 'sequential and parallel composites of unitaries are unitary, without a proof. Both proofs here assume '
    + 'U and V are unitary (see **Assume** at the top of the editor).\n\n'
    + '- (a) **(V∘U)† ∘ (V∘U) = 1**: prove it, cancelling one pair of boxes at a time (one diagram of your own in between, a rule named on each step). What does † do to V ∘ U?\n'
    + '- (b) **(U⊗V)† ∘ (U⊗V) = 1**: prove it.\n'
    + '- (c) Unitarity needs the other equation too: **(V∘U) ∘ (V∘U)† = 1**. It is proof (a) turned upside down, with its boxes renamed, so prove it without drawing a step: ＋ Line… → *From another proof, renamed*. Which renaming turns (a) into this? *Adapted from PQP Proposition 4.57.*',
  done: 'The Exercise Area shows ✓ Solved for all three proofs.',
  checks: [
    { kind: 'goal', proof: '(V∘U)† ∘ (V∘U) = 1', label: '(a) is solved' },
    { kind: 'goal', proof: '(U⊗V)† ∘ (U⊗V) = 1', label: '(b) is solved' },
    { kind: 'goal', proof: '(V∘U) ∘ (V∘U)† = 1', label: '(c) is solved, from (a) renamed' },
  ],
  ungraded: [],
  build() {
    const a = { U: 'unitary', V: 'unitary' };
    const p = goalProof('(V∘U)† ∘ (V∘U) = 1', { build: column(['U', 'V', ['V', 'adj'], ['U', 'adj']]) }, { build: plainWire }, { assumptions: a });
    goalProof('(U⊗V)† ∘ (U⊗V) = 1', { build: d => {
      const l = inWire(d, 150, 350), r = inWire(d, 250, 350);
      const u = box(d, 'U', 150, 260), u2 = box(d, 'U', 150, 160, 'adj'), v = box(d, 'V', 250, 260), v2 = box(d, 'V', 250, 160, 'adj');
      wire(d, l, 0, u, 0); wire(d, u, 0, u2, 0); wire(d, r, 0, v, 0); wire(d, v, 0, v2, 0); } },
    { build: d => { inWire(d, 150, 250); inWire(d, 250, 250); } }, { assumptions: a });
    richProof('(V∘U) ∘ (V∘U)† = 1', { given: column([['V', 'adj'], ['U', 'adj'], 'U', 'V']), goal: plainWire, assumptions: a });
    return withExercise(leaf('Proof Editor', { proofId: p.id, selected: 0 }));
  },
});

exercises.push({
  title: 'Teleportation',
  level: 3,
  summary: 'PQP §4.4.4, (4.67): Aleks’s cap comes with an error U; Bob’s fix undoes it. Prove ψ arrives exactly.',
  features: ['proof-assumptions', 'proof-add-step', 'diagram-slide', 'rule-slide', 'rewrite-identity-region',
    'rule-identity-region', 'rule-yank', 'proof-rule-note', 'dirac-input', 'dirac-verify', 'proof-goal',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'PQP §4.4.4. Aleks has a state ψ and shares a cup with Bob. If Aleks could apply a plain **cap** to '
    + 'ψ and his half of the cup, the snake would deliver ψ to Bob exactly: no number, because PQP’s cups and caps '
    + 'are unnormalised (open the demo **4.3** to see it). But Aleks’s cap comes with an error U on his leg (drawn '
    + 'turned over), which he can’t choose; he phones Bob which one, and Bob applies a fix, Uᵀ.\n\n'
    + '- (a) Prove the proof **Teleportation with a fix**: the diagram is just ψ, assuming U is unitary. Three rules, so two diagrams of your own in between: slide the error round to Bob’s side (Prop. 4.30), cancel it against the fix, and yank (4.8), naming the rule on each step.\n'
    + '- (b) PQP calls one way of avoiding the fix *post-selection*. What is it, and why does PQP call it wasteful?\n'
    + '- (c) Write the diagram as a formula with ⊗ and ∘ (*adapted from PQP Exercise 4.90*), and check it in the Dirac editor.\n'
    + '- (d) Why does Bob need Aleks’s phone call, and why does that rule out sending ψ faster than light? Answer the question below.',
  done: 'The Exercise Area shows ✓ Solved, and you have answered (b)–(d).',
  checks: [
    { kind: 'goal', proof: 'Teleportation with a fix', label: '(a) The proof is solved, in at least two steps' },
    { kind: 'choice', id: 'p1', label: '(d) Why the phone call matters',
      question: 'Why does Bob need Aleks’s phone call, and why does that rule out sending ψ faster than light?',
      options: [
        'The call carries ψ itself, so ψ travels at the speed of the call.',
        'Without the call Bob cannot tell which error U to undo. Averaged over the errors Aleks might have got, Bob’s qubit is in the same state whatever ψ is, so nothing about ψ reaches him before the call does — and the call is no faster than light.',
        'Bob needs the call only to know when the cup was made; ψ itself reaches him at once.',
        'Without the call Bob still gets ψ, but only one time in four, so a little information does travel faster than light.',
      ],
      answer: 1,
      explain: 'Teleportation uses the shared cup and a classical message. Until the message (which error) arrives, what Bob holds does not depend on ψ at all, so no signal goes faster than the message.',
      why: ['The call carries two bits (which error), not ψ: a qubit state takes infinitely many numbers to describe.', null,
        'The cup was shared beforehand; the call is about which error happened.',
        'Without the fix Bob does not get ψ even sometimes, in a way he can recognise: averaged over the errors his qubit does not depend on ψ.'] },
  ],
  ungraded: ['(b) post-selection', '(c) the formula'],
  build() {
    const p = goalProof('Teleportation with a fix', { build: teleport() }, { build: stateOnWire }, { minSteps: 2, assumptions: { U: 'unitary' } });
    const t = diagram('Teleportation', teleport());
    return withExercise(split('vertical', 0.55,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      leaf('Dirac Formula Editor', { docId: t.id, autoGenerate: false })));
  },
});

exercises.push({
  title: 'The cup is not separable',
  level: 3,
  summary: 'Why no two states make a cup (Prop. 4.74), and what the Numbers Editor sees: Schmidt rank.',
  features: ['proof-form-contradiction', 'proof-strict', 'proof-hypotheses', 'proof-premises', 'diagram-insert-snake',
    'rule-yank', 'rule-hyp', 'rewrite-bend', 'rule-bend', 'diagram-doc-select', 'diagram-add-node', 'node-state',
    'node-cup', 'node-hadamard', 'node-x-spider', 'numbers-linked', 'numbers-schmidt', 'proof-goal',
    'exercise-goal-progress', 'exercise-submit', 'exercise-choice'],
  statement: 'A state of two wires is **⊗-separable** if it is two states side by side (PQP Def. 4.2). PQP '
    + 'Proposition 4.74: if the cup were separable, every process would be ∘-separable, a state after an effect, '
    + 'so “nothing ever happens” (Remark 4.7).\n\n'
    + '- (a) Prove Proposition 4.74 in the proof **The cup is not separable**, by contradiction: suppose the cup is ψ₁ ⊗ ψ₂ (H₁, at the top of the Proof Editor), and reach an equation that cannot hold (the premise beside it says which). The proof is *strict*: every step is a rule of every process theory, applied with the Playground. Start from the plain wire and put a snake in it (Y).\n'
    + '- (b) In the diagram **A product state**, put two states side by side (any labels with numbers: 0, 1, +, −). In the Numbers Editor, under **Entanglement**, it has one Schmidt coefficient. The cup has two.\n'
    + '- (c) In the diagram **The state of a unitary**, bend a unitary’s input with a cup: a cup with a unitary on one leg — the Hadamard (the yellow square), or an X (a red spider with phase π). A spider with no phase won’t do: on a wire it is a plain wire, so you would have the cup again. PQP calls such states maximally non-separable (Def. 4.80). Check that it has two Schmidt coefficients too.\n'
    + '- (d) “The cup’s matrix has rank 2”: which matrix? (Its four amplitudes as a column have rank 1.)',
  done: 'The proof of (a) is solved, and the Numbers Editor shows the Schmidt ranks in (b) and (c).',
  checks: [
    { kind: 'matrix', doc: 'A product state', schmidtRank: 1, label: '(b) “A product state” is a separable state of two wires' },
    { kind: 'matrix', doc: 'The state of a unitary', schmidtRank: 2, notEqual: 'The cup', nodes: { cup: [''] }, label: '(c) “The state of a unitary” is a cup with a box on one leg, and not separable' },
    { kind: 'goal', proof: 'The cup is not separable', label: '(a) The contradiction is reached' },
  ],
  ungraded: ['(d) which matrix has rank 2'],
  build() {
    const cup = diagram('The cup', d => add(d, NT.CUP, 200, 240));
    diagram('A product state', () => {}); diagram('The state of a unitary', () => {});
    const p = richProof('The cup is not separable', {
      form: 'contradiction', strict: true, given: plainWire,
      hypotheses: [[d => add(d, NT.CUP, 200, 240), d => { add(d, NT.STATE, 170, 240, { label: 'ψ₁' }); add(d, NT.STATE, 230, 240, { label: 'ψ₂' }); }]],
      premises: [{ name: 'Something happens (Remark 4.7)', text: 'the plain wire is not an effect followed by a state: if it were, every process would be ∘-separable, and nothing could ever happen',
        lhs: plainWire, rhs: d => { add(d, NT.EFFECT, 170, 280, { label: 'e' }); add(d, NT.STATE, 230, 160, { label: 's' }); } }],
    });
    return withExercise(split('vertical', 0.5,
      leaf('Proof Editor', { proofId: p.id, selected: 0 }),
      split('horizontal', 0.5,
        leaf('Diagram Editor', { docId: cup.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Numbers Editor', { docId: cup.id }))));
  },
});

export default {
  number: 4,
  title: 'String diagrams',
  page: 'ch04.html',
  demos,
  exercises,
};

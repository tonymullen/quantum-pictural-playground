/**
 * The Software tour: demos of the Playground's features (Demos ▸ Software tour).
 * The textbook's own demos and exercises are in ../textbook/.
 */
import {
  add, wire, scalar, R2, circuit, proof, leaf, split, copyInto,
  DocumentStore, DiagramDocument, ProofDocument, NT, derivedDiagram, pullTautChecked,
} from '../demo-kit.mjs';
import { rulesFor, applyRewrite, setProofLookup } from '../../js/editors/DiagramEditor/Rewrites.js';
import { applyEquation, equationsOf } from '../../js/editors/EquationEditor/ProofLogic.js';
import { foldRegion, unfoldBox, isFolded } from '../../js/editors/DiagramEditor/Fold.js';
import { insertSnake } from '../../js/editors/DiagramEditor/PullTaut.js';
import SumDocument from '../../js/editors/SumEditor/SumDocument.js';

export const DEMOS = [];

DEMOS.push({
  id: 'getting-started',
  name: 'Getting started: the Bell state',
  description: 'One state, four ways. The circuit (H, then CNOT, on |00⟩) prepares the Bell state; '
    + 'the Diagram Editor shows the same circuit as a PQP diagram; the proof simplifies that diagram, '
    + 'one checked rewrite at a time, to a cup; and the Dirac editor writes it out — click a saved formula '
    + 'to check another way of writing the same state. Edit the circuit and its diagram and Dirac follow '
    + '(the proof keeps its own copies).',
  features: ['gate-h', 'gate-x', 'circuit-control', 'circuit-inputs', 'link-circuit-diagram',
    'diagram-generated-readonly', 'proof-check', 'rule-colour', 'rule-fuse', 'rule-identity', 'rule-approx',
    'dirac-linked', 'dirac-saved-formulas', 'dirac-verify'],
  build() {
    const bell = circuit('Bell state', 2, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], ['0', '0']);
    const gen = derivedDiagram(bell);
    const p = proof('Bell state = cup', [
      { from: gen },
      { relation: '=', note: 'color change: H turns the X state into a Z state', build: d => {
        const s0 = add(d, NT.Z_SPIDER, 120, 520, { i: 0, o: 1 }), s1 = add(d, NT.X_SPIDER, 230, 520, { i: 0, o: 1 });
        const zc = add(d, NT.Z_SPIDER, 120, 360, { i: 1, o: 2 }), xt = add(d, NT.X_SPIDER, 230, 360, { i: 2, o: 1 });
        wire(d, s0, 0, zc, 0); wire(d, s1, 0, xt, 0); wire(d, zc, 1, xt, 1); scalar(d, R2, '1/√2'); } },
      { relation: '=', note: 'spider fusion (Z)', build: d => {
        const s1 = add(d, NT.X_SPIDER, 230, 520, { i: 0, o: 1 });
        const zc = add(d, NT.Z_SPIDER, 120, 360, { i: 0, o: 2 }), xt = add(d, NT.X_SPIDER, 230, 360, { i: 2, o: 1 });
        wire(d, s1, 0, xt, 0); wire(d, zc, 1, xt, 1); scalar(d, R2, '1/√2'); } },
      { relation: '=', note: 'spider fusion (X)', build: d => {
        const zc = add(d, NT.Z_SPIDER, 120, 360, { i: 0, o: 2 }), xt = add(d, NT.X_SPIDER, 230, 360, { i: 1, o: 1 });
        wire(d, zc, 1, xt, 0); scalar(d, R2, '1/√2'); } },
      { relation: '=', note: 'identity removal', build: d => {
        add(d, NT.Z_SPIDER, 170, 360, { i: 0, o: 2 }); scalar(d, R2, '1/√2'); } },
      { relation: '=', note: 'a phase-free Z spider with two outputs is a cup', build: d => {
        add(d, NT.CUP, 170, 360); scalar(d, R2, '1/√2'); } },
      { relation: '≈', note: 'drop the scalar', build: d => add(d, NT.CUP, 170, 360) },
    ]);
    // 2×2: circuit | its diagram over the proof | Dirac — all about the same state
    return split('horizontal', 0.5,
      split('vertical', 0.42, leaf('Circuit Editor', { docId: bell.id }),
        leaf('Proof Editor', { proofId: p.id, selected: 0 })),
      split('vertical', 0.5, leaf('Diagram Editor', { docId: gen.id, orientation: 'pqp', view: { fitted: true } }),
        leaf('Dirac Formula Editor', { docId: bell.id, formulas: [
          '\\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)',
          '|\\Phi^+\\rangle',
          '\\operatorname{CNOT} (|+\\rangle \\otimes |0\\rangle)',
        ] })));
  },
});

DEMOS.push({
  id: 'spider-rules',
  name: 'Spider rules',
  description: 'The basic ZX rewrites as checked proofs: spider fusion, color change, π-copy, and '
    + 'identity removal. Each uses symbolic phases, checked for random values.',
  features: ['node-z-spider', 'node-x-spider', 'node-hadamard', 'diagram-label', 'proof-check', 'rule-fuse',
    'rule-colour', 'rule-picopy', 'rule-identity', 'dirac-linked'],
  build() {
    const fusion = proof('Spider fusion', [
      { build: d => { const a = add(d, NT.Z_SPIDER, 200, 240, { label: 'α' }); const b = add(d, NT.Z_SPIDER, 200, 140, { label: 'β' }); wire(d, a, 0, b, 0); } },
      { build: d => add(d, NT.Z_SPIDER, 200, 190, { label: 'α+β' }), relation: '=', note: 'spider fusion' },
    ]);
    proof('Color change', [
      { build: d => { const h1 = add(d, NT.HADAMARD, 200, 270), z = add(d, NT.Z_SPIDER, 200, 190, { label: 'α' }), h2 = add(d, NT.HADAMARD, 200, 110);
        wire(d, h1, 0, z, 0); wire(d, z, 0, h2, 0); } },
      { build: d => add(d, NT.X_SPIDER, 200, 190, { label: 'α' }), relation: '=', note: 'color change' },
    ]);
    proof('π-copy', [
      { build: d => { const x = add(d, NT.X_SPIDER, 200, 270, { label: 'π' }), z = add(d, NT.Z_SPIDER, 200, 180, { i: 1, o: 2 }); wire(d, x, 0, z, 0); } },
      { build: d => { const z = add(d, NT.Z_SPIDER, 200, 270, { i: 1, o: 2 });
        const a = add(d, NT.X_SPIDER, 160, 170, { label: 'π' }), b = add(d, NT.X_SPIDER, 240, 170, { label: 'π' });
        wire(d, z, 0, a, 0); wire(d, z, 1, b, 0); }, relation: '=', note: 'π-copy' },
    ]);
    proof('Identity removal', [
      { build: d => { const a = add(d, NT.HADAMARD, 200, 250), b = add(d, NT.HADAMARD, 200, 150); wire(d, a, 0, b, 0); } },
      { build: d => add(d, NT.Z_SPIDER, 200, 200), relation: '=', note: 'H twice is a plain wire (a phase-free spider)' },
      { build: d => add(d, NT.IDENTITY, 200, 200), relation: '=', note: 'identity removal' },
    ]);
    return split('vertical', 0.7,
      leaf('Proof Editor', { proofId: fusion.id, selected: 1 }),
      leaf('Dirac Formula Editor', { docId: fusion.steps[0].diagram.id }));
  },
});

DEMOS.push({
  id: 'snake-equations',
  name: 'Snake equations',
  description: 'A cup followed by a cap straightens to a plain wire — the snake (yanking) equation — '
    + 'and a box f slides through the bend. f is symbolic: the check holds for random choices of f.',
  features: ['node-cup', 'node-cap', 'node-box', 'proof-check', 'rule-yank', 'dirac-linked'],
  build() {
    const snake = proof('Snake', [
      { build: d => { const cap = add(d, NT.CAP, 100, 110), cup = add(d, NT.CUP, 160, 210); wire(d, cup, 0, cap, 1); } },
      { build: d => add(d, NT.IDENTITY, 130, 160), relation: '=', note: 'snake equation' },
    ]);
    proof('A box through a snake', [
      { build: d => { const f = add(d, NT.MORPHISM, 88, 210, { label: 'f' }), cap = add(d, NT.CAP, 100, 110), cup = add(d, NT.CUP, 160, 280);
        wire(d, f, 0, cap, 0); wire(d, cup, 0, cap, 1); } },
      { build: d => add(d, NT.MORPHISM, 130, 190, { label: 'f' }), relation: '=', note: 'yank the wire straight' },
    ]);
    return split('vertical', 0.7,
      leaf('Proof Editor', { proofId: snake.id, selected: 0 }),
      leaf('Dirac Formula Editor', { docId: snake.steps[0].diagram.id }));
  },
});

DEMOS.push({
  id: 'sliding-round-bends',
  name: 'Sliding round bends',
  description: 'Proposition 4.30 of Picturing Quantum Processes: a box slides round a cup or a cap and '
    + 'comes out as its transpose (drawn rotated 180°). Each step here was made with the slide handle '
    + '(select a box on a cup or cap leg and press S), and every step is checked for a random box. '
    + 'The necklace strings three boxes along a snake, slides them onto one strand, and yanks it straight.',
  features: ['diagram-slide', 'diagram-transpose', 'proof-check', 'rule-slide', 'rule-yank'],
  build() {
    // Each step is a copy of the previous one, changed by one slide (exactly what the editor does)
    const slidThen = (prev, pick) => d => {
      const c = DiagramDocument.copyOf(prev);
      const node = [...c.nodes.values()].find(pick);
      c.slide(node, c.slideOptions(node)[0]);
      d.nodes = c.nodes; d.wires = c.wires;
    };
    const lbl = l => n => n.type.key === 'morphism' && n.label === l;

    const cup1 = new DiagramDocument('cup');
    { const cup = add(cup1, NT.CUP, 180, 260), f = add(cup1, NT.MORPHISM, 168, 160, { label: 'f' }); wire(cup1, cup, 0, f, 0); }
    const pCup = proof('A box round a cup', [
      { build: copyInto(cup1) },
      { build: slidThen(cup1, lbl('f')), relation: '=', note: 'slide (Prop. 4.30)' },
    ]);

    const cap1 = new DiagramDocument('cap');
    { const cap = add(cap1, NT.CAP, 180, 120), f = add(cap1, NT.MORPHISM, 168, 220, { label: 'f' }); wire(cap1, f, 0, cap, 0); }
    proof('A box round a cap', [
      { build: copyInto(cap1) },
      { build: slidThen(cap1, lbl('f')), relation: '=', note: 'slide (Prop. 4.30)' },
    ]);

    // The necklace: a → cap → b (↓) → cup → c, a snake with three beads
    const n0 = new DiagramDocument('necklace');
    {
      const a = add(n0, NT.MORPHISM, 120, 260, { label: 'a' });
      const cap = add(n0, NT.CAP, 160, 150);
      const b = add(n0, NT.MORPHISM, 200, 260, { label: 'b' });
      const cup = add(n0, NT.CUP, 240, 370);
      const c = add(n0, NT.MORPHISM, 280, 260, { label: 'c' });
      wire(n0, a, 0, cap, 0); wire(n0, cup, 0, b, 0); wire(n0, b, 0, cap, 1); wire(n0, cup, 1, c, 0);
    }
    const n1 = DiagramDocument.copyOf(n0); slidThen(n0, lbl('a'))(n1);
    const n2 = DiagramDocument.copyOf(n1); slidThen(n1, lbl('c'))(n2);
    proof('The necklace', [
      { build: copyInto(n0) },
      { build: copyInto(n1), relation: '=', note: 'slide a round the cap' },
      { build: copyInto(n2), relation: '=', note: 'slide c round the cup' },
      // The strand runs backwards through aᵀ b cᵀ, so the straight wire is (aᵀ b cᵀ)ᵀ = c bᵀ a:
      // a first (bottom), then bᵀ, then c
      { relation: '=', note: 'yank the snake straight: (aᵀ b cᵀ)ᵀ = c bᵀ a', build: d => {
        const a = add(d, NT.MORPHISM, 200, 300, { label: 'a' });
        const b = add(d, NT.MORPHISM, 200, 210, { label: 'b' }); b.flip = { v: true, h: true };
        const c = add(d, NT.MORPHISM, 200, 120, { label: 'c' });
        wire(d, a, 0, b, 0); wire(d, b, 0, c, 0); } },
    ]);
    return split('vertical', 0.72,
      leaf('Proof Editor', { proofId: pCup.id, selected: 1 }),
      leaf('Dirac Formula Editor', { docId: pCup.steps[0].diagram.id }));
  },
});

DEMOS.push({
  id: 'pulling-taut',
  name: 'Pulling wires taut',
  description: 'In Picturing Quantum Processes wires are pieces of string: only what connects to what matters. '
    + 'Pull a diagram taut and every snake straightens, needless crossings undo, and each box riding a wire '
    + 'slides along it — coming out transposed if it went round a bend. Every proof step here was made by '
    + '“⟿ Taut step” and is checked equal to the one before. On the right is a tangle to try yourself: '
    + 'press T (or ⟿) to watch it pull taut, scrub back and forth, then Apply.',
  features: ['diagram-pull-taut', 'proof-taut-step', 'proof-check', 'rule-taut', 'rule-swap', 'node-swap'],
  build() {
    // A taut step: a copy of the diagram, pulled taut exactly as the editor does it
    const taut = src => d => {
      const c = DiagramDocument.copyOf(src);
      const r = pullTautChecked(c);
      if (!r.ok) throw new Error(`pull taut failed: ${r.why}`);
      d.nodes = c.nodes; d.wires = c.wires;
    };
    const pull = (name, src, note = 'pull taut (yanking)') =>
      proof(name, [{ build: copyInto(src) }, { build: taut(src), relation: '=', note }]);

    const snake = new DiagramDocument('snake');
    { const cap = add(snake, NT.CAP, 100, 110), cup = add(snake, NT.CUP, 160, 210); wire(snake, cup, 0, cap, 1); }
    const first = pull('The snake straightens', snake);

    const boxSnake = new DiagramDocument('box');
    { const cap = add(boxSnake, NT.CAP, 100, 60), f = add(boxSnake, NT.MORPHISM, 160, 150, { label: 'f' }), cup = add(boxSnake, NT.CUP, 220, 240);
      wire(boxSnake, f, 0, cap, 1); wire(boxSnake, cup, 0, f, 0); }
    pull('A box through a snake comes out transposed', boxSnake, 'pull taut: f rode both bends — fᵀ');

    const neck = new DiagramDocument('necklace');
    {
      const a = add(neck, NT.MORPHISM, 120, 260, { label: 'a' }), cap = add(neck, NT.CAP, 160, 150);
      const b = add(neck, NT.MORPHISM, 200, 260, { label: 'b' }), cup = add(neck, NT.CUP, 240, 370);
      const c = add(neck, NT.MORPHISM, 280, 260, { label: 'c' });
      wire(neck, a, 0, cap, 0); wire(neck, cup, 0, b, 0); wire(neck, b, 0, cap, 1); wire(neck, cup, 1, c, 0);
    }
    pull('The necklace in one pull', neck, 'pull taut: a, then bᵀ, then c');

    const cross = new DiagramDocument('crossings');
    {
      const f = add(cross, NT.MORPHISM, 100, 320, { label: 'f' }), g = add(cross, NT.MORPHISM, 200, 320, { label: 'g' });
      const s1 = add(cross, NT.SWAP, 150, 230), s2 = add(cross, NT.SWAP, 150, 150);
      const h = add(cross, NT.MORPHISM, 100, 60, { label: 'h' }), k = add(cross, NT.MORPHISM, 200, 60, { label: 'k' });
      wire(cross, f, 0, s1, 0); wire(cross, g, 0, s1, 1); wire(cross, s1, 0, s2, 0); wire(cross, s1, 1, s2, 1);
      wire(cross, s2, 0, h, 0); wire(cross, s2, 1, k, 0);
    }
    pull('Two crossings undo', cross, 'pull taut: σ∘σ = 1');

    const two = new DiagramDocument('two outputs');
    {
      const ps = add(two, NT.STATE, 80, 330, { label: 'ψ' }), ph = add(two, NT.STATE, 300, 330, { label: 'φ' });
      const c1 = add(two, NT.CAP, 120, 100), c2 = add(two, NT.CUP, 190, 250), c3 = add(two, NT.CAP, 260, 140);
      wire(two, ps, 0, c1, 0); wire(two, c2, 0, c1, 1); wire(two, c2, 1, c3, 0); wire(two, ph, 0, c3, 1);
    }
    pull('Two states joined: one cap stays', two, 'pull taut: two outputs need exactly one cap');

    // A tangle to try: a double snake with five boxes (a ↑ b ↓ c ↑ d ↓ e ↑)
    const tangle = DocumentStore.add(new DiagramDocument('A tangle to pull taut'));
    {
      const a = add(tangle, NT.MORPHISM, 100, 300, { label: 'a' }), cap1 = add(tangle, NT.CAP, 140, 190);
      const b = add(tangle, NT.MORPHISM, 180, 300, { label: 'b' }), cup1 = add(tangle, NT.CUP, 220, 410);
      const c = add(tangle, NT.MORPHISM, 260, 300, { label: 'c' }), cap2 = add(tangle, NT.CAP, 300, 190);
      const dd = add(tangle, NT.MORPHISM, 340, 300, { label: 'd' }), cup2 = add(tangle, NT.CUP, 380, 410);
      const e = add(tangle, NT.MORPHISM, 420, 300, { label: 'e' });
      wire(tangle, a, 0, cap1, 0); wire(tangle, b, 0, cap1, 1); wire(tangle, cup1, 0, b, 0); wire(tangle, cup1, 1, c, 0);
      wire(tangle, c, 0, cap2, 0); wire(tangle, dd, 0, cap2, 1); wire(tangle, cup2, 0, dd, 0); wire(tangle, cup2, 1, e, 0);
    }
    { const check = DiagramDocument.copyOf(tangle); const r = pullTautChecked(check);
      if (!r.ok || r.beadsTransposed !== 2) throw new Error(`the tangle should pull taut with b and d transposed: ${JSON.stringify(r)}`); }
    tangle._undoStack = [];
    return split('horizontal', 0.55,
      leaf('Proof Editor', { proofId: first.id, selected: 0 }),
      leaf('Diagram Editor', { docId: tangle.id, orientation: 'pqp', view: { fitted: true } }));
  },
});

DEMOS.push({
  id: 'measurement-and-discarding',
  name: 'Measurement and discarding',
  description: 'The doubled picture of Picturing Quantum Processes: thick wires are quantum, thin wires '
    + 'classical. White dots with thin and thick legs measure (thick in, thin out), encode (thin in, thick '
    + 'out), copy and delete; ⏚ discards. The proofs: measuring then deleting is discarding, encoding then '
    + 'discarding is deleting, measuring then encoding is decoherence, discarding a pure state gives the '
    + 'Born rule, and a doubled unitary is causal.',
  features: ['node-white-dot', 'node-discard', 'diagram-thick', 'diagram-leg-thin-thick', 'diagram-process-kind',
    'diagram-strict-typing', 'proof-check', 'rule-fuse'],
  build() {
    const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
    const dot = (d, x, y, ins, outs) => {
      const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
      n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
      return n;
    };
    const p1 = proof('Measure, then delete = discard', [
      { build: d => { const m = dot(d, 200, 230, ['q'], ['c']), del = dot(d, 200, 150, ['c'], []); wire(d, m, 0, del, 0); } },
      { build: d => add(d, NT.DISCARD, 200, 190), relation: '=', note: 'spider fusion (white dots)' },
    ]);
    proof('Encode, then discard = delete', [
      { build: d => { const e = dot(d, 200, 230, ['c'], ['q']), ds = add(d, NT.DISCARD, 200, 150); wire(d, e, 0, ds, 0); } },
      { build: d => dot(d, 200, 190, ['c'], []), relation: '=', note: 'the discard is a white dot on the pair' },
    ]);
    proof('Measure, then encode = decoherence', [
      { build: d => { const m = dot(d, 200, 240, ['q'], ['c']), e = dot(d, 200, 140, ['c'], ['q']); wire(d, m, 0, e, 0); } },
      { build: d => dot(d, 200, 190, ['q'], ['q']), relation: '=', note: 'spider fusion' },
    ]);
    proof('Discarding a pure state: the Born rule', [
      { build: d => { const st = T(d, NT.STATE, 200, 240, { label: 'ψ' }), ds = add(d, NT.DISCARD, 200, 150); wire(d, st, 0, ds, 0); } },
      { build: d => { const st = add(d, NT.STATE, 200, 240, { label: 'ψ' }), ef = add(d, NT.STATE, 200, 150, { label: 'ψ' });
        d.flipNode(ef, 'adj'); wire(d, st, 0, ef, 0); }, relation: '=', note: 'the discard of ψ̂ is ⟨ψ|ψ⟩' },
    ]);
    proof('A doubled unitary is causal', [
      { build: d => { const h = T(d, NT.HADAMARD, 200, 240), ds = add(d, NT.DISCARD, 200, 150); wire(d, h, 0, ds, 0); } },
      { build: d => add(d, NT.DISCARD, 200, 190), relation: '=', note: 'Ĥ is unitary, so ⏚ ∘ Ĥ = ⏚' },
    ]);
    // A diagram to experiment with: a general state ρ, measured, the outcome copied
    const play = DocumentStore.create('diagram', 'Measure and copy');
    {
      const rho = T(play, NT.STATE, 200, 330, { label: 'ρ' }); rho.process = true;
      const m = dot(play, 200, 230, ['q'], ['c']);
      const cp = dot(play, 200, 140, ['c'], ['c', 'c']);
      wire(play, rho, 0, m, 0); wire(play, m, 0, cp, 0);
    }
    return split('horizontal', 0.6,
      leaf('Proof Editor', { proofId: p1.id, selected: 0 }),
      leaf('Diagram Editor', { docId: play.id, orientation: 'pqp', view: { fitted: true } }));
  },
});

DEMOS.push({
  id: 'causality',
  name: 'Causality',
  description: 'Proofs that need assumptions and sums (PQP ch. 8). A proof can assume things about its '
    + 'symbols — Φ causal, U unitary — shown in the bar above the steps; every check then uses random values '
    + 'satisfying them. Composing causal processes is causal; measuring is causal (a sum over a basis, Σᵢ); '
    + 'a unitary undoes itself; a doubled isometry is causal; and Σᵢ |i⟩⟨i| is the identity.',
  features: ['proof-assumptions', 'proof-check', 'diagram-sum-over', 'diagram-process-kind', 'node-white-dot',
    'node-discard', 'rule-resolve'],
  build() {
    const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
    const dot = (d, x, y, ins, outs) => {
      const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
      n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
      return n;
    };
    const proc = (d, x, y, label, ins, outs) => {
      const n = add(d, NT.MORPHISM, x, y, { label, i: ins.length, o: outs.length });
      n.thick = true; n.process = true;
      n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
      return n;
    };
    const p1 = proof('Composing causal processes', [
      { build: d => { const phi = proc(d, 200, 330, 'Φ', ['q'], ['q', 'c']), psi = proc(d, 188, 220, 'Ψ', ['q'], ['q']);
        const ds = add(d, NT.DISCARD, 188, 130), del = dot(d, 250, 230, ['c'], []);
        wire(d, phi, 0, psi, 0); wire(d, psi, 0, ds, 0); wire(d, phi, 1, del, 0); } },
      { relation: '=', note: 'Ψ is causal', build: d => { const phi = proc(d, 200, 330, 'Φ', ['q'], ['q', 'c']);
        const ds = add(d, NT.DISCARD, 188, 230), del = dot(d, 250, 230, ['c'], []); wire(d, phi, 0, ds, 0); wire(d, phi, 1, del, 0); } },
      { relation: '=', note: 'Φ is causal', build: d => add(d, NT.DISCARD, 200, 280) },
    ], { 'Φ': 'causal', 'Ψ': 'causal' });
    proof('Measuring is causal', [
      { build: d => { const m = dot(d, 200, 240, ['q'], ['c']), del = dot(d, 200, 150, ['c'], []); wire(d, m, 0, del, 0); } },
      { relation: '=', note: 'delete = Σᵢ ⟨i|  (8.14)', build: d => { d.sumIndices = ['i'];
        const m = dot(d, 200, 240, ['q'], ['c']), e = add(d, NT.EFFECT, 200, 150, { label: 'i' }); wire(d, m, 0, e, 0); } },
      { relation: '=', note: 'measuring then ⟨i| = doubled ⟨i|  (8.6)', build: d => { d.sumIndices = ['i'];
        T(d, NT.EFFECT, 200, 190, { label: 'i' }); } },
      { relation: '=', note: 'Σᵢ doubled ⟨i| = ⏚  (5.37)', build: d => add(d, NT.DISCARD, 200, 190) },
    ]);
    proof('A unitary undoes itself', [
      { build: d => { const u = add(d, NT.MORPHISM, 200, 240, { label: 'U' }), ud = add(d, NT.MORPHISM, 200, 140, { label: 'U' });
        d.flipNode(ud, 'adj'); wire(d, u, 0, ud, 0); } },
      { relation: '=', note: 'U†U = 1', build: d => add(d, NT.IDENTITY, 200, 190) },
    ], { U: 'unitary' });
    proof('A doubled isometry is causal', [
      { build: d => { const f = T(d, NT.MORPHISM, 200, 240, { label: 'V', o: 2 }), a = add(d, NT.DISCARD, 188, 140), b = add(d, NT.DISCARD, 212, 140);
        wire(d, f, 0, a, 0); wire(d, f, 1, b, 0); } },
      { relation: '=', note: 'V̂ is causal since V†V = 1', build: d => add(d, NT.DISCARD, 200, 190) },
    ], { V: 'isometry' });
    proof('Resolution of the identity', [
      { build: d => { d.sumIndices = ['i']; add(d, NT.EFFECT, 200, 240, { label: 'i' }); add(d, NT.STATE, 200, 140, { label: 'i' }); } },
      { relation: '=', note: 'Σᵢ |i⟩⟨i| = 1', build: d => add(d, NT.IDENTITY, 200, 190) },
    ]);
    return leaf('Proof Editor', { proofId: p1.id, selected: 0 });
  },
});

DEMOS.push({
  id: 'ghz-state',
  name: 'GHZ state',
  description: 'Three qubits: H, then a staircase of CNOTs, prepares (|000⟩ + |111⟩)/√2. '
    + 'Compare the circuit with its PQP diagram — each CNOT is a green and a red spider joined by a leg.',
  features: ['gate-h', 'gate-x', 'circuit-control', 'circuit-inputs', 'link-circuit-diagram', 'dirac-linked',
    'dirac-generate'],
  build() {
    const ghz = circuit('GHZ', 3, [[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X'], [2, 1, 'ctrl'], [2, 2, 'X']], ['0', '0', '0']);
    return split('vertical', 0.6,
      split('horizontal', 0.45, leaf('Circuit Editor', { docId: ghz.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(ghz).id, orientation: 'pqp', view: { fitted: true } })),
      leaf('Dirac Formula Editor', { docId: ghz.id }));
  },
});

DEMOS.push({
  id: 'teleportation',
  name: 'Quantum teleportation',
  description: 'Alice holds a qubit (q0) and half of a Bell pair (q1); Bob holds the other half (q2). '
    + 'She measures q0 and q1 in the Bell basis — the wires turn classical (double lines) — and Bob corrects '
    + 'with an X and a Z controlled by her two bits. Because the circuit measures, its PQP diagram is doubled: '
    + 'thick quantum wires, thin classical ones, white dots for the measurements and the classical controls. '
    + 'The proof checks that the whole process, with the bits discarded, is just a wire: the state arrives intact.',
  features: ['gate-h', 'gate-x', 'gate-z', 'circuit-control', 'circuit-measure', 'circuit-classical-control',
    'circuit-outputs', 'link-circuit-diagram', 'diagram-thick', 'proof-check'],
  build() {
    const c = circuit('Teleportation', 3, [
      [0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'],                     // Bell pair on q1, q2
      [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'],                     // Bell-basis measurement…
      [4, 0, 'measure'], [4, 1, 'measure'],
      [5, 1, 'ctrl'], [5, 2, 'X'], [6, 0, 'ctrl'], [6, 2, 'Z'],     // …and Bob's corrections
    ], ['open', '0', '0']);
    c.setOutput(0, 'discard'); c.setOutput(1, 'discard');
    c._undoStack = [];
    const diagram = derivedDiagram(c);
    const p = proof('Teleportation is a wire', [
      { from: diagram },
      { relation: '=', note: 'teleportation: measure, correct, discard the bits = the identity channel',
        build: d => { const w = add(d, NT.IDENTITY, 200, 200); w.thick = true; } },
    ]);
    return split('vertical', 0.55,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: c.id }),
        leaf('Diagram Editor', { docId: diagram.id, orientation: 'pqp', view: { fitted: true } })),
      leaf('Proof Editor', { proofId: p.id, selected: 1 }));
  },
});

/* ---------------- Channels ---------------- */

DEMOS.push({
  id: 'stinespring',
  name: 'Stinespring dilation: channels as diagrams',
  description: 'A channel as Stinespring drew it: bring in an environment in a pure state, act with a unitary on system and '
    + 'environment together, then discard the environment (⏚). In the Circuit Editor that is an ancilla wire with a fixed '
    + 'input and a ⏚ output; its PQP diagram is the doubled picture of that dilation (PQP §6.2–6.4). Bit flip (Stinespring): '
    + 'an ancilla in |+⟩ controls an X on the system — the channel ρ ↦ ½ρ + ½XρX. Bit flip (Kraus) is the same channel '
    + 'written as a mixture of doubled unitaries, ½ Î + ½ X̂ (Diagram Editor, bottom right); the Dirac editor verifies the '
    + 'Kraus formula against the dilation. Dephasing (Stinespring), in the circuit menu: a CNOT copies the system’s basis '
    + 'value into an ancilla in |0⟩, which is discarded — ρ ↦ |0⟩⟨0|ρ|0⟩⟨0| + |1⟩⟨1|ρ|1⟩⟨1|, which also verifies as '
    + '½ρ + ½ZρZ: one channel, two sets of Kraus operators. Amplitude damping (Stinespring), also in the menu: the system '
    + 'controls Ry(θ) on an ancilla in |0⟩, which hands the excitation back with a CNOT; γ = sin²(θ/2), so θ = π/3 decays '
    + 'with probability ¼. Change θ in the inspector (a multiple of π, radians, or a symbol).',
  features: ['circuit-inputs', 'circuit-control', 'circuit-outputs', 'gate-x', 'gate-ry', 'link-circuit-diagram', 'mix-editor',
    'mix-mode-mix', 'mix-picture', 'dirac-familiar-pqp', 'dirac-verify', 'dirac-saved-formulas'],
  build() {
    const deph = circuit('Dephasing (Stinespring)', 2, [[0, 0, 'ctrl'], [0, 1, 'X']], ['open', '0']);
    const flip = circuit('Bit flip (Stinespring)', 2, [[0, 0, 'X'], [0, 1, 'ctrl']], ['open', '+']);
    const damp = circuit('Amplitude damping (Stinespring)', 2, [[0, 0, 'ctrl'], [0, 1, 'RY', 'π/3'], [1, 1, 'ctrl'], [1, 0, 'X']], ['open', '0']);
    for (const c of [deph, flip, damp]) { c.setOutput(1, 'discard'); c._undoStack = []; }
    const none = circuit('Do nothing', 1, [], ['open']), x = circuit('Flip', 1, [[0, 0, 'X']], ['open']);
    const s = DocumentStore.add(new SumDocument('Bit flip (Kraus)'));
    s.mode = 'mix'; s.addTerm(none.id, '1/2'); s.addTerm(x.id, '1/2'); s._undoStack = [];
    const half = (P) => `\\rho \\mapsto \\tfrac{1}{2}\\,\\rho + \\tfrac{1}{2}\\,${P}\\rho ${P}`;
    const formulas = [
      { docId: flip.id, text: half('X') },
      { docId: deph.id, text: '\\rho \\mapsto |0\\rangle\\langle 0|\\,\\rho\\,|0\\rangle\\langle 0| + |1\\rangle\\langle 1|\\,\\rho\\,|1\\rangle\\langle 1|' },
      { docId: deph.id, text: half('Z') },
      { docId: damp.id, text: '\\rho \\mapsto (|0\\rangle\\langle 0| + \\tfrac{\\sqrt{3}}{2}|1\\rangle\\langle 1|)\\,\\rho\\,(|0\\rangle\\langle 0| + \\tfrac{\\sqrt{3}}{2}|1\\rangle\\langle 1|) + \\tfrac{1}{4}|0\\rangle\\langle 1|\\,\\rho\\,|1\\rangle\\langle 0|' },
    ];
    return split('vertical', 0.55,
      split('horizontal', 0.5, leaf('Circuit Editor', { docId: flip.id }),
        leaf('Diagram Editor', { docId: derivedDiagram(flip).id, orientation: 'pqp', view: { fitted: true } })),
      split('horizontal', 0.5,
        leaf('Dirac Formula Editor', { docId: flip.id, text: half('X'), notation: 'familiar', authored: true, formulas }),
        leaf('Diagram Editor', { docId: s.id, orientation: 'pqp', view: { fitted: true } })));
  },
});

/* ---------------- Kinds of proof ---------------- */

DEMOS.push({
  id: 'kinds-of-proof',
  name: 'Kinds of proof',
  description: 'Finished proofs, one of each kind the Proof Editor checks: the contradiction is open, and the rest are in its Proof menu. '
    + '“g†∘g is self-adjoint” is a strict proof: it holds in every process theory, and each step is the step before '
    + 'with a rule applied, checked picture for picture rather than with numbers. “The cup is not separable” is a proof '
    + 'by contradiction: it supposes cup = ψ₁ ⊗ ψ₂ (H₁) and reaches an equation that cannot hold (P₁). “If f ≈ 0 then '
    + 'f = 0” has lines: L₂ uses its hypothesis, and L₃ follows from L₂ by no zero-divisors. “(V∘U)∘(V∘U)† = 1” draws '
    + 'no step at all: it is “(V∘U)†∘(V∘U) = 1” with its boxes renamed. “H H |i⟩ = |i⟩” is split into cases, i = 0 and '
    + 'i = 1; “⟨i|i⟩ = 1” is checked for every value of i at once; and “X and Z do not commute” is a witness, a '
    + 'counterexample worked out exactly. Hover a step’s ✓ to see how it was checked, and open the Rule Reference (📖) '
    + 'to look up the rules they use.',
  features: ['proof-strict', 'proof-form-contradiction', 'proof-hypotheses', 'proof-premises', 'proof-lines',
    'proof-line-derived', 'proof-cite', 'proof-form-cases', 'proof-for-all', 'proof-form-witness',
    'proof-assumptions', 'proof-check', 'rules-reference', 'diagram-unfold', 'rule-fold', 'rule-adjoint', 'rule-yank',
    'rule-hyp', 'rule-bend', 'rule-zero', 'rule-nozero', 'rule-cite', 'rule-identity-region', 'rule-hh',
    'rule-deform', 'rule-orthonormal'],
  build() {
    setProofLookup(id => DocumentStore.get(id));
    const mk = build => { const d = new DiagramDocument('part'); build(d); return d; };
    const pos = (d, n) => [...d.nodes.keys()].indexOf(n.id);
    const nodes = (d, pred) => [...d.nodes.values()].filter(pred);
    const byLabel = l => n => n.label === l, byType = t => n => n.type.key === t;
    const newProof = (name, props = {}) => { const p = DocumentStore.add(new ProofDocument(name)); Object.assign(p, props); return p; };
    // the next step: a copy of step i with a rewrite applied (as the Proof Editor does it, ops recorded)
    const rewrite = (p, i, pick, ruleId) => {
      p.duplicateStep(i);
      const d = p.steps[i + 1].diagram, sel = pick(d);
      const rule = rulesFor(d, sel.map(n => n.id)).find(r => r.id === ruleId);
      if (!rule) throw new Error(`Kinds of proof: no rule ${ruleId} at step ${i + 2} of ${p.name}`);
      const at = sel.map(n => pos(d, n));
      const res = applyRewrite(d, rule);
      if (!res.ok) throw new Error(res.why);
      p.setOps(i + 1, [{ op: 'rewrite', rule: ruleId, sel: at }]); p.setRelation(i + 1, res.relation); p.setNote(i + 1, rule.name);
    };
    const useHyp = (p, i, pick, eq) => {
      p.duplicateStep(i);
      const d = p.steps[i + 1].diagram, sel = pick(d), at = sel.map(n => pos(d, n));
      const why = applyEquation(d, sel.map(n => n.id), equationsOf(p).find(e => e.id === eq), '→');
      if (why) throw new Error(why);
      p.setOps(i + 1, [{ op: 'hyp', eq, dir: '→', sel: at }]); p.setRelation(i + 1, '='); p.setNote(i + 1, `by hypothesis ${eq}`);
    };
    const plain = d => add(d, NT.IDENTITY, 200, 220);
    const finish = p => { p._undoStack = []; p.goal = { minSteps: 1, relation: '=' }; return p; };

    // 1. Strict: g†∘g is self-adjoint — (g†∘g)† is the box turned over; unfolding it reflects the picture (4.28)
    const gdg = d => { const i = add(d, NT.IDENTITY, 200, 340), a = add(d, NT.MORPHISM, 200, 260, { label: 'g' }), b = add(d, NT.MORPHISM, 200, 160, { label: 'g' }); d.flipNode(b, 'adj'); wire(d, i, 0, a, 0); wire(d, a, 0, b, 0); return [a, b]; };
    const sa = newProof('g†∘g is self-adjoint', { strict: true });
    sa.insertDiagram(mk(d => { const [a, b] = gdg(d); const f = foldRegion(d, [a.id, b.id], 'g†g'); d.flipNode(f, 'adj'); }));
    sa.duplicateStep(0);
    { const d = sa.steps[1].diagram, box = nodes(d, isFolded)[0]; sa.setOps(1, [{ op: 'unfold', node: pos(d, box) }]); unfoldBox(d, box); sa.setRelation(1, '='); sa.setNote(1, 'The adjoint reflects the picture (4.28)'); }
    sa.insertDiagram(mk(d => gdg(d))); sa.setRelation(2, '=');
    for (const st of sa.steps) st.source = null;
    finish(sa);

    // 2. Contradiction (strict): suppose cup = ψ₁ ⊗ ψ₂; then the plain wire is an effect followed by a state
    const ct = newProof('The cup is not separable', { form: 'contradiction', strict: true });
    ct.addHypothesis(mk(d => add(d, NT.CUP, 200, 240)), mk(d => { add(d, NT.STATE, 170, 240, { label: 'ψ₁' }); add(d, NT.STATE, 230, 240, { label: 'ψ₂' }); }), { given: true });
    ct.addPremise('Something happens (Remark 4.7)', mk(plain), mk(d => { add(d, NT.EFFECT, 170, 280, { label: 'e' }); add(d, NT.STATE, 230, 160, { label: 's' }); }),
      'the plain wire is not an effect followed by a state: if it were, every process would be ∘-separable, and nothing could ever happen', { given: true });
    ct.insertDiagram(mk(d => { const a = add(d, NT.IDENTITY, 200, 300), b = add(d, NT.IDENTITY, 200, 140); wire(d, a, 0, b, 0); }));
    ct.duplicateStep(0);
    { const d = ct.steps[1].diagram; insertSnake(d, d.wires[0]); ct.setRelation(1, '='); ct.setNote(1, 'Yanking (4.8)'); }
    useHyp(ct, 1, d => nodes(d, byType('cup')), 'H1');
    rewrite(ct, 2, d => { const cap = nodes(d, byType('cap'))[0]; return nodes(d, n => n.type.key === 'state' && d.wires.some(w => w.fromNodeId === n.id && w.toNodeId === cap.id)); }, 'bend');
    for (const st of ct.steps) st.source = null;
    finish(ct);

    // 3. Lines: f ≈ 0 ⇒ f = 0 (strict), using H₁, then a line by no zero-divisors
    const nz = newProof('If f ≈ 0 then f = 0', { strict: true, assumptions: { λ: 'nonzero', μ: 'nonzero' } });
    const zeroWire = mu => d => { if (mu) add(d, NT.SCALAR, 80, 220, { label: 'μ' }); add(d, NT.SCALAR, 130, 220, { label: '0' }); plain(d); };
    nz.addHypothesis(mk(d => { add(d, NT.SCALAR, 100, 220, { label: 'λ' }); add(d, NT.MORPHISM, 200, 220, { label: 'f' }); }), mk(zeroWire(true)), { given: true });
    nz.insertDiagram(mk(d => add(d, NT.MORPHISM, 200, 220, { label: 'f' }))); nz.insertDiagram(mk(zeroWire(false))); nz.setRelation(1, '=');
    const L2 = nz.addPart({ steps: [DiagramDocument.copyOf(nz.hypotheses[0].lhs)] });
    useHyp(nz, 0, d => [...d.nodes.values()], 'H1');
    rewrite(nz, 1, d => nodes(d, byType('scalar')), 'zero');
    nz.addPart({ from: { rule: 'nozero', line: L2, scalar: 'λ' } });
    for (const part of nz.parts) for (const st of part.steps) st.source = null;
    finish(nz);

    // 4. Another proof, renamed: (V∘U)∘(V∘U)† = 1 is (V∘U)†∘(V∘U) = 1 with U → V†, V → U†
    const column = labels => d => { let prev = add(d, NT.IDENTITY, 200, 380); labels.forEach(([l, adj], k) => { const b = add(d, NT.MORPHISM, 200, 300 - 80 * k, { label: l }); if (adj) d.flipNode(b, 'adj'); wire(d, prev, 0, b, 0); prev = b; }); };
    const uni = { U: 'unitary', V: 'unitary' };
    const a = newProof('(V∘U)†∘(V∘U) = 1', { assumptions: { ...uni } });
    a.insertDiagram(mk(column([['U'], ['V'], ['V', 1], ['U', 1]])));
    rewrite(a, 0, d => nodes(d, byLabel('V')), 'identity-region');
    rewrite(a, 1, d => nodes(d, byLabel('U')), 'identity-region');
    for (const st of a.steps) st.source = null;
    finish(a);
    const c = newProof('(V∘U)∘(V∘U)† = 1', { assumptions: { ...uni } });
    c.insertDiagram(mk(column([['V', 1], ['U', 1], ['U'], ['V']]))); c.insertDiagram(mk(plain)); c.setRelation(1, '=');
    c.addPart({ from: { rule: 'cite', proof: a.name, rename: { U: 'V†', V: 'U†' } } });
    for (const part of c.parts) for (const st of part.steps) st.source = null;
    finish(c); c.active = 1;

    // 5. Cases: H H |i⟩ = |i⟩, one line for i = 0 and one for i = 1
    const hh = l => d => { const s = add(d, NT.STATE, 200, 320, { label: l }), x = add(d, NT.HADAMARD, 200, 230), y = add(d, NT.HADAMARD, 200, 150); wire(d, s, 0, x, 0); wire(d, x, 0, y, 0); };
    const cs = newProof('H H |i⟩ = |i⟩');
    cs.insertDiagram(mk(hh('i'))); cs.insertDiagram(mk(d => add(d, NT.STATE, 200, 320, { label: 'i' }))); cs.setRelation(1, '=');
    finish(cs);
    cs.splitCases('i');
    for (const k of [1, 2]) { cs.openPart(k); rewrite(cs, 0, d => nodes(d, byType('hadamard')), 'hh'); cs.setNote(2, 'Only connectivity matters'); }
    for (const part of cs.parts) for (const st of part.steps) st.source = null;
    cs.active = 0;

    // 6. For all i: ⟨i|i⟩ = 1, checked for i = 0 and i = 1 at once
    const fa = newProof('⟨i|i⟩ = 1', { forAll: ['i'] });
    fa.insertDiagram(mk(d => { const s = add(d, NT.STATE, 200, 300, { label: 'i' }), e = add(d, NT.EFFECT, 200, 180, { label: 'i' }); wire(d, s, 0, e, 0); }));
    fa.insertDiagram(mk(d => add(d, NT.SCALAR, 200, 240, { label: '1' }))); fa.setRelation(1, '='); fa.setNote(1, 'Orthonormal basis (Def. 5.5)');
    for (const st of fa.steps) st.source = null;
    fa._undoStack = [];

    // 7. A witness: Z X |0⟩ ≠ X Z |0⟩
    const xz = (first, second) => d => { const s = add(d, NT.STATE, 200, 320, { label: '0' }), p1 = add(d, first, 200, 230, { label: 'π' }), p2 = add(d, second, 200, 150, { label: 'π' }); wire(d, s, 0, p1, 0); wire(d, p1, 0, p2, 0); };
    const w = newProof('X and Z do not commute', { form: 'witness' });
    w.insertDiagram(mk(xz(NT.X_SPIDER, NT.Z_SPIDER))); w.insertDiagram(mk(xz(NT.Z_SPIDER, NT.X_SPIDER))); w.setRelation(1, '≠');
    for (const st of w.steps) st.source = null;
    w._undoStack = []; w.goal = { minSteps: 0 };

    for (const p of [sa, ct, nz, a, c, cs, fa, w]) {
      const g = p.goalStatus();
      if (g && !g.solved) throw new Error(`Kinds of proof: “${p.name}” is not solved — ${g.message}`);
    }
    return split('horizontal', 0.64,
      leaf('Proof Editor', { proofId: ct.id, selected: 3 }),
      leaf('Rule Reference', {}));
  },
});

DEMOS.push({
  id: 'approximating-gates',
  name: 'Approximating any gate with H and T',
  description: 'Ry(π/3) is not a Clifford+T gate, so no circuit of H and T gates is exactly it, but they come as close as '
    + 'you like. The Approximation View draws every word of H and T gates up to a T-count as a point of the Bloch ball: '
    + 'drag the slider and watch the ball fill in, and turn it by dragging. Below, the best word at each T-count, the '
    + 'error against the T-count, and the Solovay–Kitaev algorithm, level by level. Click a level to see its group '
    + 'commutator drawn, and open any word as a circuit. Change the target in the Circuit Editor, Z(π/7) say, and '
    + 'everything follows. (Textbook: Part II, §11.1.2 and the Solovay–Kitaev theorem.)',
  features: ['approx-view', 'approx-cloud', 'approx-best', 'approx-chart', 'approx-sk', 'approx-commutator', 'approx-open', 'gate-ry'],
  build() {
    const c = circuit('Ry(π/3)', 1, [[0, 0, 'RY', 'π/3']]);
    return split('vertical', 0.2, leaf('Circuit Editor', { docId: c.id }),
      leaf('Approximation View', { docId: c.id, cloudT: 7, picture: 'ball', depth: 3, level: 1 }));
  },
});

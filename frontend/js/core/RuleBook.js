/**
 * RuleBook — every named rule a proof step can use: what it says, where PQP
 * states it, how to apply it in the Playground, whether it holds in every
 * process theory or only in linear maps, and how a strict proof checks it.
 *
 *   check:
 *     'picture'   the two diagrams are the same picture (Picture.js): only
 *                 connectivity matters, so yanking, crossings and redrawing
 *     'op'        the step is the previous one with the rule applied by the
 *                 Playground (a rewrite, a slide, an unfold, a hypothesis …),
 *                 replayed and compared picture for picture
 *     'numeric'   checked with numbers (random values for symbols): it holds
 *                 for linear maps, so a strict proof cannot use it
 *   theory: 'any' (every process theory) | 'linear' (linear maps, PQP ch. 5)
 *   pqs: the rule's name in Picturing Quantum Software (Kissinger and van de
 *        Wetering), e.g. 'sp' for spider fusion — shown beside PQP's
 *
 * Inference rules (kind: 'inference') turn whole equations into equations —
 * a line of a proof that follows from another line, or from another proof.
 */

export const FAMILIES = [
  ['wiring', 'Wiring: only connectivity matters'],
  ['bends', 'Bends: cups, caps and turning over'],
  ['boxes', 'Boxes and assumptions'],
  ['numbers', 'Numbers'],
  ['given', 'Hypotheses, lines and other proofs'],
  ['spiders', 'Spiders (ZX)'],
  ['graphlike', 'Graph-like diagrams (PQS)'],
  ['hbox', 'H-boxes (PQS)'],
  ['linear', 'Linear maps'],
];

export const RULES = [
  // ---- wiring ----
  { id: 'deform', family: 'wiring', name: 'Only connectivity matters', ref: 'PQP §3.1.2', chapter: 3, theory: 'any', check: 'picture',
    statement: 'Two diagrams with the same pieces, each the same way up, joined in the same way, are equal: moving pieces about, and bending or crossing wires, changes nothing.',
    how: 'Drag pieces to redraw. A step that only redraws needs no rule named.' },
  { id: 'yank', family: 'wiring', name: 'Yanking (4.8)', ref: 'PQP (4.8), (4.11)', chapter: 4, theory: 'any', check: 'picture',
    statement: 'A cap and a cup joined in a snake are a plain wire.',
    how: 'T (Pull taut), or ⟿ Taut step.' },
  { id: 'crossing', family: 'wiring', name: 'A cup or cap absorbs a crossing (4.9)', ref: 'PQP (4.9)', chapter: 4, theory: 'any', check: 'picture',
    statement: 'A cup (or cap) followed by a swap of its two legs is the same cup (cap): cups and caps are symmetric.',
    how: 'T (Pull taut) removes the crossing.' },
  { id: 'swap', family: 'wiring', name: 'Two swaps undo each other', ref: 'PQP §3.1', chapter: 3, theory: 'any', check: 'picture',
    statement: 'Crossing two wires twice is no crossing: σ ∘ σ = 1.',
    how: 'T (Pull taut).' },
  { id: 'taut', family: 'wiring', name: 'Pull taut', ref: 'PQP §4.1–4.3', chapter: 4, theory: 'any', check: 'op',
    statement: 'Pull the wires straight: snakes vanish, crossings go, and a box that goes round a bend comes out as its transpose.',
    how: 'T, or ⟿ Taut step (select two pieces first to pull just the string between them).' },
  // ---- bends ----
  { id: 'slide', family: 'bends', name: 'Slide round a cup or cap (Prop. 4.30)', ref: 'PQP Prop. 4.30', chapter: 4, theory: 'any', check: 'op',
    statement: 'A box on one leg of a cup is its transpose on the other leg; the same for a cap.',
    how: 'Select the box, S (or its ↷ handle).' },
  { id: 'bend', family: 'bends', name: 'Bend round a cap (transpose)', ref: 'PQP Def. 4.23', chapter: 4, theory: 'any', check: 'op',
    statement: 'A state bent round a cap is its transpose, an effect; an effect bent round a cup is a state.',
    how: 'Select the state (or effect), S, or the rewrite in the inspector.' },
  { id: 'adjoint', family: 'bends', name: 'The adjoint reflects the picture (4.28)', ref: 'PQP (4.28)', chapter: 4, theory: 'any', check: 'op',
    statement: 'The adjoint of a diagram is its mirror image top to bottom, each piece turned over: (g ∘ f)† = f† ∘ g†, (f ⊗ g)† = f† ⊗ g†.',
    how: 'Fold the diagram into a box (B), turn the box over with †, then unfold it (U).' },
  { id: 'fold', family: 'bends', name: 'Fold or unfold a box', ref: 'PQP §3.1 (boxes are diagrams)', chapter: 3, theory: 'any', check: 'op',
    statement: 'A box made by folding part of a diagram means exactly what is folded into it.',
    how: 'Select the pieces, B to fold; U to unfold.' },
  // ---- boxes ----
  { id: 'identity-box', family: 'boxes', name: 'Remove identity box (3.4)', ref: 'PQP (3.4), Def. 3.8(b)', chapter: 3, theory: 'any', check: 'op',
    statement: 'An identity box joined to other boxes vanishes: 1 ∘ f = f = f ∘ 1.',
    how: 'Select the identity box, then the rewrite in the inspector.' },
  { id: 'identity-region', family: 'boxes', name: 'Remove identity (assumption)', ref: 'PQP Def. 4.56 (unitary), 4.53 (isometry)', chapter: 4, theory: 'any', check: 'op',
    statement: 'A part that is the identity by an assumption — V† ∘ V for V unitary or an isometry, V ∘ V† for V unitary — is a plain wire.',
    how: 'Assume the property (Assume: at the top), select the part, then the rewrite.' },
  { id: 'hh', pqs: 'hh', family: 'boxes', name: 'Cancel H·H', ref: 'PQP (3.7 exercise), Def. 5.91', chapter: 3, theory: 'linear', check: 'op',
    statement: 'Two Hadamards in a row are a plain wire: H ∘ H = 1.',
    how: 'Select the two H boxes, then the rewrite.' },
  // ---- numbers ----
  { id: 'numbers', family: 'numbers', name: 'Multiply numbers', ref: 'PQP §3.4.1', chapter: 3, theory: 'any', check: 'op',
    statement: 'Numbers (diagrams with no wires) side by side multiply; a number 1 is the empty diagram; λ and 1/λ cancel when λ is not zero.',
    how: 'Edit the step by hand (＋ Step), naming this rule.' },
  { id: 'zero', family: 'numbers', name: 'Zero eats everything (3.27)', ref: 'PQP (3.27)', chapter: 3, theory: 'any', check: 'op',
    statement: 'A diagram with the number 0 in it is the zero process of its type: any two with 0 in them and the same wires are equal.',
    how: 'Edit the step by hand (＋ Step), naming this rule.' },
  { id: 'approx', family: 'numbers', name: 'Up to a non-zero number (Def. 3.39)', ref: 'PQP Def. 3.39', chapter: 3, theory: 'any', check: 'op',
    statement: 'f ≈ g when λ f = μ g for non-zero numbers λ, μ: adding or removing a non-zero number gives ≈.',
    how: 'Set the step’s relation to ≈.' },
  { id: 'nozero', family: 'numbers', name: 'No zero-divisors', ref: 'PQP Exercise 3.40', chapter: 3, theory: 'any', check: 'inference', kind: 'inference',
    statement: 'In a theory with no zero-divisors, if λ f = 0 and λ is not zero, then f = 0.',
    how: '＋ Line ▾ → From a line, by no zero-divisors (choose λ; λ must be assumed non-zero).' },
  // ---- given ----
  { id: 'hyp', family: 'given', name: 'By hypothesis', ref: '—', chapter: 3, theory: 'any', check: 'op',
    statement: 'Replace one side of a hypothesis (an equation the proof is given, or supposes) by the other.',
    how: 'Select the pieces that are one side of it, then Use H₁ → (or ←) in the Hypotheses bar.' },
  { id: 'line', family: 'given', name: 'By an earlier line', ref: '—', chapter: 3, theory: 'any', check: 'op',
    statement: 'A line already proved is an equation like any other: replace one side by the other.',
    how: 'Select the pieces, then Use L₁ → (or ←) in the Hypotheses bar.' },
  { id: 'cite', family: 'given', name: 'Another proof, renamed', ref: '—', chapter: 3, theory: 'any', check: 'inference', kind: 'inference',
    statement: 'A proved equation holds for any boxes put in place of its symbols (with the same assumptions): the same proof, with the names changed.',
    how: '＋ Line ▾ → From another proof, renamed.' },
  { id: 'dagger-eq', family: 'given', name: 'Take the adjoint of both sides', ref: 'PQP (4.28)', chapter: 4, theory: 'any', check: 'inference', kind: 'inference',
    statement: 'If f = g then f† = g†: reflect both sides top to bottom.',
    how: '＋ Line ▾ → From a line, by taking the adjoint.' },
  // ---- spiders ----
  { id: 'fuse', pqs: 'sp', family: 'spiders', name: 'Fuse spiders', ref: 'PQP Thm 8.34 (8.42); with phases Thm 9.15 (9.19)', chapter: 8, theory: 'linear', check: 'op',
    statement: 'Two spiders of the same color joined by a wire are one spider; their phases add. The wire may be bent: spiders joined through a cup or a cap fuse too (only connectivity matters, PQS Remark 3.2.2). In a proof with “for all a”, a phase aπ is a measurement outcome (a is 0 or 1), so 2aπ adds up to 0. White dots fuse the same way, whether the wire between them is thin or thick, and each other leg stays as thick as it was (Thm 8.72). A strict proof may fuse phase-free spiders and white dots: spiders fuse by definition in every theory that has them, relations and Spekkens’ toy theory included (PQP §11.2). Phases add differently from theory to theory, so fusing spiders with phases is for linear maps.', strictWhen: 'phase-free spiders or white dots', how: 'Select the spiders, then the rewrite.' },
  { id: 'unfuse-phase', pqs: 'sp', family: 'spiders', name: 'Unfuse the phase', ref: 'PQS (sp), §3.2.1 (fusion read backwards); PQP Thm 9.15', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Spider fusion read from right to left: a spider with phase α is a phase-free spider of the same color joined by one wire to a one-legged spider with phase α.', how: 'Select the spider, then the rewrite.' },
  { id: 'unfuse-legs', pqs: 'sp', family: 'spiders', name: 'Unfuse legs', ref: 'PQS (sp), §3.2.1 (fusion read backwards); PQP Thm 8.34', chapter: 8, theory: 'linear', check: 'op',
    statement: 'Spider fusion read from right to left: any of a spider’s legs can move onto a new phase-free spider of the same color, joined to it by one wire. With one leg, that is an identity spider put on the leg, (id) backwards.', how: 'Select the spider and the pieces its legs go to (a Wire piece for an open leg), then the rewrite.' },
  { id: 'identity', pqs: 'id', family: 'spiders', name: 'Remove identity (spider)', ref: 'PQP (8.39)', chapter: 8, theory: 'linear', check: 'op',
    statement: 'A phase-free spider with one leg in and one out is a plain wire. With both legs inputs (or both outputs) it is a cap (or a cup), a bent wire (PQS Remark 3.2.2). So is a white dot with one thin leg in and one thin leg out; with thick legs it is decoherence, not a wire. A strict proof may use it.', strictWhen: 'always (the spider is phase-free)', how: 'Select it, then the rewrite.' },
  { id: 'colour', pqs: 'cc', family: 'spiders', name: 'Color change', ref: 'PQP (9.125)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Z(α) = H X(α) H on every leg.', how: 'Select the spider, then the rewrite.' },
  { id: 'picopy', pqs: 'π', family: 'spiders', name: 'π-copy', ref: 'PQP Prop. 9.116, (9.119)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'X(π) passes through Z(α), which becomes Z(−α). The X(π) may sit on a bent wire, with both legs inputs or both outputs: the wire stays bent, a cup or a cap. In a proof with “for all a”, X(aπ) (a measured outcome) copies through a spider whose phase c is a number, which becomes (−1)ᵃc = c − 2c·aπ (PQS’s π/4 − aπ/2 in magic state injection).', how: 'Select the X(π) and the spider, then the rewrite.' },
  { id: 'copy', pqs: 'sc', family: 'spiders', name: 'Copy state', ref: 'PQP (8.21); Prop. 9.68 (9.73); PQS §3.2.4 (the case of (sc) with no other legs)', chapter: 8, theory: 'linear', check: 'op',
    statement: 'A basis state copies through a phase-free spider: an X-spider basis state through a Z spider (and the other way round), and a computational basis state or effect — 0, 1, or a summed index i — through a Z spider, thin or doubled, or through a white dot, where each copy is as thick as its leg.', how: 'Select the state, then the rewrite.' },
  { id: 'discard-leg', family: 'spiders', name: 'Fuse ⏚ into a spider (Thm 8.72)', ref: 'PQP (8.70), Def. 8.71, Thm 8.72; (8.63)', chapter: 8, theory: 'linear', check: 'op',
    statement: '⏚ is a white dot with one thick leg (8.70), and anything fused with a white dot is a white dot (Thm 8.72): ⏚ on a leg of a quantum spider (a doubled Z spider) or of a white dot leaves one white dot without that leg. The doubled copy spider with one output discarded is decoherence.',
    how: 'Select the ⏚ (or the spider and its ⏚), then the rewrite.' },
  { id: 'bialgebra', pqs: 'sc', family: 'spiders', name: 'Strong complementarity (bialgebra)', ref: 'PQP Thm 9.70, (9.74); Remark* 9.71', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A phase-free Z spider and a phase-free X spider joined by one wire are a complete bipartite graph: an X spider for each of the Z spider’s other legs and a Z spider for each of the X spider’s, every new X joined to every new Z (up to a non-zero number).',
    how: 'Select the two spiders, then the rewrite.' },
  { id: 'euler', pqs: 'eu', family: 'spiders', name: 'Euler decomposition of H', ref: 'PQP (9.120), Prop. 9.117', chapter: 9, theory: 'linear', check: 'op',
    statement: 'The Hadamard is three phase spiders in a row, Z(π/2), X(π/2), Z(π/2), up to a non-zero number (PQP’s color changer); and three such spiders are H.',
    how: 'Select the H (or the three spiders), then the rewrite.' },
  { id: 'hopf', family: 'spiders', name: 'Disconnect (complementarity)', ref: 'PQP (9.30)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Two wires between a Z and an X spider disconnect. A strict proof may use it on phase-free spiders: the copy and parity spiders of relations are complementary too (PQP §11.2.1).', strictWhen: 'phase-free spiders', how: 'Select the two spiders, then the rewrite.' },
  // ---- graph-like diagrams (PQS ch. 5, 7): in the Diagram Editor's Graph-like ▾ menu ----
  { id: 'lc-remove', pqs: 'lc', family: 'graphlike', name: 'Remove by local complementation (5.10)', ref: 'PQS Lemma 5.2.9, (5.10); Remark 5.2.10', chapter: 9, theory: 'linear', check: 'op',
    statement: 'In a graph-like diagram (Z spiders joined by Hadamard edges), an internal spider with phase ±π/2 can be removed: the edges among its neighbors are complemented, and each neighbor gets ∓π/2 (up to a non-zero number).',
    how: 'Select the ±π/2 spider, then choose Remove by local complementation in the Graph-like menu of the row of rewrites.' },
  { id: 'pivot-remove', pqs: 'p', family: 'graphlike', name: 'Remove by pivoting (Lemma 5.2.11)', ref: 'PQS Lemma 5.2.11, Def. 5.2.6', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Two internal spiders u, v with phases jπ and kπ, joined by a Hadamard edge, can be removed: the edges between their other neighbors are complemented across the three sets (only u’s, only v’s, both), which get kπ, jπ and (j + k + 1)π (up to a non-zero number).',
    how: 'Select the two spiders, then choose Remove by pivoting in the Graph-like menu of the row of rewrites.' },
  { id: 'gadget-fuse', pqs: 'gf', family: 'graphlike', name: 'Fuse phase gadgets (gf)', ref: 'PQS §7.1.2, (gf)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Two phase gadgets (a Z phase on a phase-free X hub) joined to the same spiders are one gadget, with the two phases added.',
    how: 'Select the two gadgets’ phase spiders, then choose Fuse phase gadgets in the Graph-like menu of the row of rewrites.' },
  { id: 'gadget-walk', pqs: '(7.14)–(7.16)', family: 'graphlike', name: 'Walk a phase gadget through a CNOT (7.14)–(7.16)', ref: 'PQS §7.1.2, (7.14)–(7.16); Exercise 7.2', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A phase gadget on a spider beside one end of a CNOT moves to the other side of that end. Past the control (a Z spider) nothing changes (7.14). Past the target (an X spider) it gains a leg on the control (7.15), or loses the one it had there (7.16).',
    how: 'Select the gadget’s phase spider and the CNOT spider it should walk past (and the CNOT’s other spider too, if the rewrite cannot tell which it is), then choose Walk a phase gadget in the Graph-like menu of the row of rewrites.' },
  // ---- H-boxes (PQS §10.2): in the Diagram Editor's H-box ▾ menu ----
  { id: 'hbox-fuse', pqs: '(10.24)', family: 'hbox', name: 'Fuse H-boxes (10.24)', ref: 'PQS (10.24), Figure 10.1', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Two H-boxes joined by a Hadamard edge are one H-box with all their other legs, if one of them is phase-free; the other one’s phase is kept. (Spiders fuse along a plain wire; H-boxes fuse along a Hadamard.)',
    how: 'Select the two H-boxes, then choose Fuse H-boxes in the H-box menu of the row of rewrites.' },
  { id: 'hbox-spider', pqs: '(10.20)', family: 'hbox', name: 'One-legged H-box ↔ Z spider (10.20)', ref: 'PQS (10.20), (10.21)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'An H-box with one leg and phase α is 1/√2 times a Z spider with one leg and phase α. So a one-legged H-box labeled 0 is |+⟩ and a phase-free one is |−⟩, up to a number (10.21).',
    how: 'Select the one-legged H-box (or, in a diagram with H-boxes, the one-legged Z spider), then choose it in the H-box menu.' },
  { id: 'hbox-had', pqs: '(10.11)', family: 'hbox', name: 'H-box ↔ Hadamard (10.11)', ref: 'PQS (10.10), (10.11)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'An H-box with no label has phase π, and a phase-free H-box with one input and one output is the Hadamard gate.',
    how: 'Select the H-box (or, in a diagram with H-boxes, a Hadamard), then choose it in the H-box menu.' },
  { id: 'zh-bialgebra', pqs: '(10.29)', family: 'hbox', name: 'ZH bialgebra (10.29)', ref: 'PQS (10.27)–(10.29), Figure 10.1', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A phase-free H-box and a phase-free X spider joined by one wire are a complete bipartite graph: a Z spider for each of the H-box’s other legs and a phase-free H-box for each of the X spider’s, every new Z joined to every new H-box. It is strong complementarity with AND in place of XOR.',
    how: 'Select the H-box and the X spider, then choose ZH bialgebra in the H-box menu.' },
  { id: 'hbox-double', pqs: '(10.34)', family: 'hbox', name: 'Two wires from a Z spider into an H-box are one (10.34)', ref: 'PQS (10.33), (10.34), Figure 10.1', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A Z spider joined to an H-box by two wires is joined to it by one: copying a value and taking the AND of the copies gives the value back.',
    how: 'Select the Z spider and the H-box, then choose it in the H-box menu.' },
  { id: 'hbox-pi', pqs: '(10.34)', family: 'hbox', name: 'Z(π) on an H-box: X(π) on its other legs (10.34)', ref: 'PQS (10.33)–(10.35), Figure 10.1', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A phase-free H-box with a one-legged Z(π) on one leg is a one-legged X(π) on each of its other legs, up to a number: the only way for AND to give 1 is for every input to be 1.',
    how: 'Select the H-box and the Z(π), then choose it in the H-box menu.' },
  { id: 'hbox-one', pqs: '(10.25)', family: 'hbox', name: 'H-box absorbs |1⟩ (10.25)', ref: 'PQS (10.25)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A one-legged X(π), which is |1⟩ up to a number, on a leg of an H-box is absorbed: that leg goes and the phase stays. A control of a Toffoli set to |1⟩ leaves a CNOT (10.26).',
    how: 'Select the H-box and the X(π), then choose it in the H-box menu.' },
  { id: 'hbox-zero', pqs: '(10.30)', family: 'hbox', name: '|0⟩ into an H-box: Z on its other legs (10.30)', ref: 'PQS (10.30), (10.32)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'A one-legged phase-free X spider, which is |0⟩ up to a number, on a leg of an H-box breaks it up: a one-legged phase-free Z spider on each of its other legs. A control of a Toffoli set to |0⟩ leaves the identity (10.31).',
    how: 'Select the H-box and the X spider, then choose it in the H-box menu.' },
  { id: 'hbox-fourier', pqs: 'Thm 10.2.2', family: 'hbox', name: 'Graphical Fourier transform (Thm 10.2.2)', ref: 'PQS Theorem 10.2.2, (10.48)–(10.50)', chapter: 9, theory: 'linear', check: 'op',
    statement: 'An H-box with n legs and phase α is n Z spiders, one on each leg, with a phase gadget on every non-empty subset of them: a subset of size d gets phase (−1)^(d−1) α/2^(n−1). A gadget on one spider is just a phase on it.',
    how: 'Select an H-box with at most four legs, then choose Graphical Fourier transform in the H-box menu.' },
  { id: 'hbox-fourier-back', pqs: 'Thm 10.2.2', family: 'hbox', name: 'Graphical Fourier transform, back to an H-box (Thm 10.2.2)', ref: 'PQS Theorem 10.2.2, read from right to left', chapter: 9, theory: 'linear', check: 'op',
    statement: 'Theorem 10.2.2 the other way: n Z spiders with phase u, and a phase gadget with phase (−1)^(d−1) u on every set of d ≥ 2 of them, are one H-box with phase 2^(n−1) u on their other legs. Gadgets on the same set add up first. (PQS’s inverse transform, Theorem 10.2.3, is a different equation: it turns one gadget into many H-boxes.)',
    how: 'Select the Z spiders and every gadget’s two spiders (at most four Z spiders), then choose it in the H-box menu. Seven ±π/4 gadgets on three wires become a CCZ.' },
  // ---- linear maps ----
  { id: 'discard-sum', family: 'linear', name: 'Discard as a sum over a basis (6.37)', ref: 'PQP (6.37)', chapter: 6, theory: 'linear', check: 'op',
    statement: 'Discarding is the doubled basis effects added up: ⏚ = Σᵢ ⟨i|^ (the doubled cap, decomposed in a basis).',
    how: 'Select the ⏚, then the rewrite (and back: select a doubled effect i that is summed over).' },
  { id: 'resolve', family: 'linear', name: 'Resolution of the identity (5.17)', ref: 'PQP Thm 5.31, (5.17)', chapter: 5, theory: 'linear', check: 'numeric',
    statement: 'For an orthonormal basis, the plain wire is Σᵢ |i⟩⟨i|: the effect i followed by the state i, summed over i.',
    how: 'Edit the step by hand: an effect i below a state i on the wire, and i in Σ over.' },
  { id: 'orthonormal', family: 'linear', name: 'Orthonormal basis (Def. 5.5)', ref: 'PQP Def. 5.5', chapter: 5, theory: 'linear', check: 'numeric',
    statement: '⟨i|j⟩ = 1 if i = j and 0 otherwise.', how: 'Edit the step by hand, naming this rule.' },
  { id: 'evaluate', family: 'linear', name: 'Work out the numbers', ref: 'PQP §5.1', chapter: 5, theory: 'linear', check: 'numeric',
    statement: 'A part with no symbols in it is the matrix it works out to: replace it by an equal one (for example ⟨0|1⟩ by 0, H|0⟩ by |+⟩).',
    how: 'Edit the step by hand, naming this rule.' },
  { id: 'sum', family: 'linear', name: 'Sums are linear', ref: 'PQP §5.1.6', chapter: 5, theory: 'linear', check: 'numeric',
    statement: 'Composing with a sum is the sum of the composites, and Σ moves past anything that does not depend on its index.',
    how: 'Edit the step by hand, naming this rule.' },
  { id: 'matrix', family: 'linear', name: 'Matrix algebra', ref: 'PQP Ch. 5', chapter: 5, theory: 'linear', check: 'numeric',
    statement: 'Any equation of linear maps, checked with numbers (random values for symbols).',
    how: 'Edit the step by hand, naming the fact you use.' },
];

const BY_ID = new Map(RULES.map(r => [r.id, r]));
export const ruleById = id => BY_ID.get(id) || null;

/** The rule a step's note names (by id, or by its name, case and spacing aside), or null. */
export function ruleNamed(note) {
  const t = String(note || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!t) return null;
  return RULES.find(r => r.id === t || r.name.toLowerCase() === t || t.startsWith(r.name.toLowerCase())) || null;
}

/** Rules matching a search: every word must appear in the name, statement, reference or family. */
/** A search word in American spelling, as the rules are written (color → color, stabilize → stabilize, gray → gray, …). */
const americanWord = w => w.replace(/our(?=s?$|ed|ing|hood)/, 'or')
  .replace(/^(stabil|optim|normal|general|synthes|character|recogn|summar|minim|maxim|organ|real|special|visual|symbol|factor|linear|diagonal|parametr|random|local|emphas)is(?=e|es|ed|er|ers|ing|ation|ations)/, '$1iz')
  .replace(/^analys(e|ed|ing)$/, 'analyz$1')
  .replace(/^gr[e]y/, 'gray').replace(/^cent[r]e/, 'center')   // (bracketed, so a spelling sweep leaves the British patterns alone).replace(/^(label|model|cancel|signal)l(ed|ing)$/, '$1$2');

export function searchRules(q) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean).map(americanWord);
  const fam = new Map(FAMILIES);
  return RULES.filter(r => {
    const text = `${r.name} ${r.statement} ${r.ref} ${r.pqs ? `pqs (${r.pqs})` : ''} ${fam.get(r.family)} ${r.theory === 'any' ? 'any theory strict' : 'linear maps'}`.toLowerCase();
    return words.every(w => text.includes(w));
  });
}

/** May a strict proof use this rule? (It must hold in every process theory, and be checked without numbers.) */
export const strictAllows = r => !!r && r.theory === 'any' && r.check !== 'numeric';

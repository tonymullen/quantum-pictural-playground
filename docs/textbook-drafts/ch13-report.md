# Chapter 13 — Quantum resources: report

Files:
- `frontend/textbook/ch13.html`
- `frontend/tools/textbook/ch13.mjs`
- `SCRATCH/pqp-ch13-notes.md` (citation sheet)
- `SCRATCH/ch13probe/verify.mjs` (a scratch script: builds every starter, checks that nothing passes on it, then builds a solved state and checks that everything passes)

`node tools/build-demos.mjs --only 13 --out SCRATCH/build-ch13` passes: 17 workbooks (7 demos, 10 exercises) and no warnings. `verify.mjs` reports 0 checks passing on every starter, all passing on every solved state, and a wrong W triangle rejected. Every feature id is in `FEATURES`. Every figure's demo and document name exists, every exercise id matches, and every demo anchor exists in the HTML.

## 1. Summary

The chapter covers PQP §13.1–13.3:
- **Resource theories:** free processes, the conversion preorder and preordered monoid, conversion rates, measures.
- **Purity:**
  - unital maps, and the maximally mixed state as the one free state;
  - the noise map on the Bloch ball;
  - majorisation and doubly stochastic maps, and Theorem 13.25;
  - von Neumann entropy.
- **LOCC:** one-way form (13.19), and Theorem 13.35 (Nielsen) with the Bell state as LOCC-maximal.
- **SLOCC:**
  - rank and Schmidt rank, and the two two-qubit classes;
  - the three-qubit classification, with GHZ against W;
  - PQP's triangle form of W (Ex. 13.45).
- **Anti-spiders:** (13.36)–(13.44), Prop. 13.47, Thm 13.52.
- **Arithmetic:** spiders as ×, anti-spiders as +, distributivity; Thm 13.53.

Left out:
- Remark* 13.8;
- Exercises* 13.32 and 13.36;
- the step-by-step diagrammatic proofs of Lemma 13.24 and Theorem 13.35 (summarised in prose only);
- the general proof of Prop. 13.50.

Demos:
- `pqp13-tour`: noisy |+⟩ mix, Numbers (ρ, Bloch), GHZ circuit with Amplitude Viewer parts.
- `pqp13-resources`: a conversion (13.1); the CNOT-twice proof, Remark 13.2.
- `pqp13-purity`: the proof that a unitary is unital; a radius-½ qubit; the noise mix.
- `pqp13-locc`: the one-way LOCC figure (13.19); Bell and less-entangled pairs; Bob's half.
- `pqp13-ghz-w`: GHZ spider; W box; the proof that GHZ with one qubit discarded is the white dot Σ|ii⟩⟨ii|.
- `pqp13-anti`: anti-spider boxes; three proofs: spider loop = wire, anti-spider fusion (13.38), anti-spider snake (13.39).
- `pqp13-arith`: the proof that spiders multiply (2: and 3: make 6:).

## 2. Exercises

| # | Title | Level | Machine-checked | Not checked | Features |
|---|---|---|---|---|---|
| 13.1 | Free and costly processes | ★ | circuit makes Schmidt rank 2 (`matrix`); 3 choice (Remark 13.2, preorder vs partial order, what a measure rules out) | — | circuit-place-gates, circuit-control, gate-h, gate-x, numbers-linked, numbers-schmidt, exercise-choice, exercise-submit |
| 13.2 | The one free state | ★ | half a Bell pair = ½I (`diagram` vs a density matrix); choice: tick the unital maps; choice: why the free state is unique | (b) the same state as a mix (no check kind for sums) | circuit-place-gates, circuit-control, circuit-outputs, gate-h, gate-x, numbers-state-vector-density, numbers-purity, numbers-bloch, mix-editor, mix-mode-mix, exercise-choice, exercise-submit |
| 13.3 | Purity and the Bloch ball | ★ | “ρ along x” = ¾\|+⟩⟨+\| + ¼\|−⟩⟨−\|; choice: Bloch length; choice: noise length 1−p; choice: which conversion is free | — | circuit-place-gates, gate-h, gate-x-phase, circuit-outputs, numbers-linked, numbers-bloch, numbers-purity, numbers-state-vector-density, mix-editor, mix-param-sliders, exercise-choice, exercise-submit |
| 13.4 | Majorisation, purity and entropy | ★★ | 4 choice: majorisation (neither); larger tr ρ²; smaller entropy; what the two numbers prove | (a) reading the states | mix-editor, mix-mode-mix, mix-result, numbers-linked, numbers-state-vector-density, numbers-purity, numbers-properties, exercise-choice, exercise-submit |
| 13.5 | Schmidt coefficients and rank | ★★ | P and Q bent into states (`matrix` with `of`/`op: 'state'`, `schmidtRank` 1 and 2, nodes); choice: Schmidt = singular values; choice: reduced spectrum; choice: SLOCC conversions (tick all) | — | diagram-add-node, node-cup, node-box, diagram-copy-paste, diagram-draw-wire, numbers-schmidt, numbers-eigenvalues, numbers-linked, exercise-choice, exercise-submit |
| 13.6 | An LOCC conversion | ★★ | the protocol circuit ends in √3/2\|00⟩+½\|11⟩ whatever the outcome (`diagram` vs a 4×4 density matrix, with the ancilla measured and discarded); choice: which part is communication; choice: Thm 13.35's condition; choice: not back | that the gates respect the labs (only the choice question asks) | circuit-place-gates, circuit-control, circuit-measure, circuit-classical-control, circuit-outputs, gate-x-phase, gate-x, gate-s, numbers-state-vector-density, numbers-purity, exercise-choice, exercise-submit |
| 13.7 | GHZ and W as diagrams | ★★ | GHZ from one Z spider; PQP's triangle (`diagram` equals i√6/4(\|011⟩+\|101⟩+\|110⟩), three X spiders); choice: the number; choice: cuts don't distinguish them | — | node-z-spider, node-x-spider, diagram-legs, diagram-spider-legs, diagram-label, diagram-draw-wire, dirac-input, dirac-verify, numbers-schmidt, exercise-choice, exercise-submit |
| 13.8 | GHZ and W are not SLOCC-equivalent | ★★★ | GHZ and W doubled with one leg discarded (density matrices); GHZ after ⟨0\| and ⟨1\| are products; W after ⟨+\| is entangled (`schmidtRank`); choice: which effects split W; choice: the proof | — | diagram-copy-paste, diagram-thick, node-discard, node-effect, node-z-spider, node-state, diagram-draw-wire, numbers-schmidt, numbers-state-vector-density, numbers-purity, exercise-choice, exercise-submit |
| 13.9 | Exploding spiders | ★★★ | spider loop = I; anti-spider loop = 2\|1⟩⟨0\|; double loop has rank 0 (13.44); 3 choice (separation, why the double loop is 0, Prop. 13.47) | — | diagram-copy-paste, node-z-spider, node-box, diagram-legs, diagram-draw-wire, numbers-matrix, numbers-properties, dirac-generate, exercise-choice, exercise-submit |
| 13.10 | Spiders multiply, anti-spiders add | ★★★ | Multiply = 6:; Add = 5:; goal proof “Times distributes over plus” with a symbolic phase α; choice on Thm 13.53 | — | diagram-copy-paste, node-state, node-z-spider, node-box, diagram-label, diagram-draw-wire, dirac-generate, proof-goal, proof-add-step, proof-edit-step, proof-check, proof-rule-note, rule-evaluate, exercise-goal-progress, exercise-choice, exercise-submit |

Levels: ★ 3, ★★ 4, ★★★ 3.

**Redesigns against the outline:**
- **New exercise 13.1** (Free and costly processes, §13.1). The outline's first ten all came from §13.2–13.3, and the general resource-theory ideas needed an exercise of their own: Remark 13.2, the preorder, and measures.
- **Outline 1 (free processes in purity)** became 13.2. It is a build (half a Bell pair = ½I) plus a tick-all question over six processes.
- **Outline 2 (purity by Bloch radius)** became 13.3. It adds a graded build: rotate a mixed state to the x axis.
- **Outline 3 (majorisation) and outline 7 (an impurity monotone)** are merged into 13.4. A chosen pair of states (PQP's own incomparable pair from p. 818, padded to two qubits) makes both points at once:
  - majorisation says the two are incomparable;
  - tr ρ² and the von Neumann entropy disagree about them, each ruling out one direction.
  This is the cleanest illustration of §13.1.3, and it also frees a ★★ slot. Majorisation has no tool, so the spectra are read off diagonal states.
- **Outline 5 (Schmidt coefficients from a matrix)** is 13.5. It uses process–state duality, so the Schmidt coefficients come out as a box's singular values, which is Def. 13.41 and Remark 13.42 exactly. Q is chosen so that no entry shows them.
- **Outline 4 (an LOCC conversion)** is 13.6: a real circuit protocol, with an ancilla, a measurement, classically controlled X on both sides and a phase fix. It is checked as a density matrix, so it fails unless it works for every outcome. Theorem 13.35's condition is asked as a question.
- **Outline 6 (GHZ and W as diagrams)** is 13.7, adapted from PQP Exercise 13.45 (the triangle).
- **Outline 8 (not SLOCC-equivalent)** is 13.8. PQP gives no proof, only the discarding contrast on p. 845, so the exercise uses a short standard argument that the Playground can check piece by piece: GHZ's class has two independent one-qubit effects that leave a product, and W has one. The discarding contrast is checked too.
- **Outline 9 (exploding spiders)** is 13.9: the loop contrast (13.41) and the double loop (13.44, PQP Ex.* 13.51) as builds with matrix checks.
- **Outline 10 (arithmetic)** is 13.10: × and + on generalised phase states, plus a goal proof of distributivity (p. 854).

## 3. Features used

| Feature | Where |
|---|---|
| mix-editor | tour, purity; 13.2, 13.3, 13.4 |
| mix-mode-mix | tour; 13.2, 13.4 |
| mix-param-sliders | tour, purity; 13.3 |
| mix-result | tour; 13.4 |
| mix-live-terms | tour |
| numbers-linked | tour, locc; 13.1, 13.3, 13.4, 13.5 |
| numbers-state-vector-density | tour, ghz-w; 13.2, 13.3, 13.4, 13.6, 13.8 |
| numbers-purity | tour, purity, ghz-w; 13.2, 13.3, 13.4, 13.6, 13.8 |
| numbers-bloch | tour, purity; 13.2, 13.3 |
| numbers-schmidt | tour, locc, ghz-w; 13.1, 13.5, 13.7, 13.8 |
| numbers-eigenvalues | 13.5 |
| numbers-properties | 13.4, 13.9 |
| numbers-matrix | anti, arith; 13.9 |
| amp-wires | tour, locc |
| amp-entangled-note | tour, locc |
| amp-mixed | tour |
| circuit-place-gates | 13.1, 13.2, 13.3, 13.6 |
| circuit-control | 13.1, 13.2, 13.6 |
| circuit-outputs | tour, purity, locc; 13.2, 13.3, 13.6 |
| circuit-measure | 13.6 |
| circuit-classical-control | 13.6 |
| gate-h | 13.1, 13.2, 13.3 |
| gate-x | 13.1, 13.2, 13.6 |
| gate-x-phase | purity; 13.3, 13.6 |
| gate-s | 13.6 |
| diagram-process-kind | resources, locc |
| diagram-thick | resources, purity, locc, ghz-w; 13.8 |
| diagram-leg-thin-thick | locc |
| node-white-dot | purity, ghz-w |
| node-discard | ghz-w; 13.8 |
| node-z-spider | ghz-w, anti, arith; 13.7–13.10 |
| node-x-spider | 13.7 |
| node-state | ghz-w, arith; 13.8, 13.10 |
| node-effect | 13.8 |
| node-box | resources, anti; 13.5, 13.9, 13.10 |
| node-cup | 13.5 |
| diagram-add-node | 13.5 |
| diagram-copy-paste | 13.5, 13.8, 13.9, 13.10 |
| diagram-draw-wire | 13.5, 13.7–13.10 |
| diagram-legs | 13.7, 13.9 |
| diagram-spider-legs | 13.7 |
| diagram-label | 13.7, 13.10 |
| dirac-input | 13.7 |
| dirac-verify | 13.7 |
| dirac-generate | arith; 13.9, 13.10 |
| proof-check | resources, purity, ghz-w, anti, arith; 13.10 |
| proof-rule-note | resources, anti; 13.10 |
| proof-assumptions | purity |
| proof-goal | 13.10 |
| proof-add-step | 13.10 |
| proof-edit-step | 13.10 |
| rule-evaluate | 13.10 |
| exercise-goal-progress | 13.10 |
| exercise-choice | all exercises |
| exercise-submit | all exercises |

No `new:` ids were needed.

## 4. Gaps

1. **Sums have no check kind.**
   - Wanted by: 13.2(b) (½|0⟩ + ½|1⟩ as a mix), and 13.3 and 13.4, which would like students to build mixes (noise at a given p, a state σ that ρ majorises).
   - Suggestion: let `diagram` / `matrix` checks find documents of kind `'sum'` (`byName(store, 'sum', …)`) and evaluate them with `SumDocument.evaluate()`. Its `{ tensor, kinds }` is already the doubled form that `SyncController.check` handles. A `mix` field could also check the mode and the number of terms.
2. **No spectrum for a mixed ρ in the Numbers Editor.**
   - The panel shows ρ, rank and tr ρ², but not ρ's eigenvalues: `_process` never calls `_properties` on ρ.
   - Wanted by: 13.4, and Theorems 13.25 and 13.35 (majorisation of spectra). The exercise works around it with diagonal states.
   - Suggestion: in `_process` for a state, add “Eigenvalues (spectrum): …” from `hermitianEigenvalues(rho / tr ρ)`, and the von Neumann entropy (base 2) next to the purity.
3. **No majorisation tool or check.**
   - Suggestion: a check kind `{ kind: 'spectrum', doc, majorises?: docName, majorisedBy?: docName, entropy?: number }` built on the eigenvalues above. Optionally, a "Compare" line in the Numbers Editor showing the partial sums of two linked states.
4. **The grader's `matrix` check rejects doubled diagrams.**
   - `numbersOf` returns null when `ir.doubled`, so `rank`, `is` and `schmidtRank` cannot test a mixed state.
   - Wanted by: 13.8 (an entangled mixed state: W with one qubit discarded is checked by its exact density matrix instead).
   - Suggestion: for a doubled state, apply the properties to ρ (`densityOf`), and add `purity: x` and `separable` for two qubits (the PPT test).
5. **`schmidtRank` handles only two-qubit states (4 × 1).**
   - Wanted by: 13.7 and 13.8, which would like "Schmidt rank 2 across every cut of three qubits".
   - Suggestion: `schmidtRank: { cut: k, rank: r }` using `schmidtCoefficients(T, k)` for any n.
6. **Students cannot type a box's or a state's matrix.**
   - The W state, the anti-spiders A (13.36) and the generalised phase states λ: are set in code in the starters.
   - Wanted by: 13.8, 13.9, 13.10, and any exercise where students build their own anti-spider or try other λ.
   - Suggestion: the inspector matrix field planned in curriculum-outline §5, item 7.
7. **No anti-spider (W) node and no rewrite rules for it.**
   - Fusion (13.38), explosion (13.40) and the copy law are only checked numerically, so the distributivity proof in 13.10 cannot be strict.
   - Suggestion: an `NT.W_SPIDER` node of any arity with the matrix of (13.36). Add RuleBook entries "anti-spider fusion (one wire)", "explosion (two wires)" and "λ copies through the anti-spider", and one-click rewrites for the first two. This is also the qubit ZW calculus PQP alludes to on p. 854.
8. **⏚ cannot be turned into the maximally mixed state.**
   - `flipNode(discard, 'adj')` produces a node whose evaluation is still a 2-input effect (a proof step with it reports "2 inputs and 0 outputs"), and wiring it fails.
   - Wanted by: §13.2's pictures of (13.3). The chapter uses a white dot with one thick leg instead.
   - Suggestion: support the adjoint of discard as a state (Σ|i⟩⟨i|), perhaps with an automatic 1/D for "maximally mixed state".
9. **No noise map as a single piece.**
   - (13.4) can only be built as a mix of whole states.
   - Suggestion: a Mix term that is a process (a mix of channels: (1−p)·id + p·replace-by-I/2), or a circuit "depolarize(p)" gate.
10. **Locality cannot be checked.**
    - Wanted by: 13.6, which should check that the protocol only uses gates inside Aleks's lab {q0, q2} and Bob's {q1}, plus classically controlled gates.
    - Suggestion: a `circuit` check field `parties: [[0, 2], [1]]` that rejects any quantum two-qubit gate across parties, while allowing controls from measured wires.
11. **No ≈ (up to a number) option in `diagram` checks.**
    - Wanted by: 13.7, where Exercise 13.45 is "≈". The check uses the exact factor i√6/4, which the student does not have to know.
    - Suggestion: an `upTo: 'scalar'` flag that accepts `r.status === 'equivalent'`.

## 5. Citations

Every PQP number cited in the HTML and the module is on the citation sheet. Page numbers were rechecked by script against the page markers; one fix was made on the sheet: Ex.* 13.36 is on p. 839.

Other works cited:
- `nc2010`: §2.4, §2.4.3, §2.5, §8.3.4, §11.3, §12.5.1, cited with their titles. The titles and numbers were checked against the CUP front-matter PDF (fetched 2026-12-03). I could not see the text, so these are section-level citations by title, as in chapters 4–5.

New bib entries proposed (keys used in ch13.html; they render as “[? key]” until merged):
```js
nielsen1999: {
  short: 'Nielsen 1999',
  authors: 'M. A. Nielsen',
  title: 'Conditions for a class of entanglement transformations',
  journal: 'Physical Review Letters', volume: '83', issue: '2', pages: '436–439', year: 1999,
  doi: '10.1103/PhysRevLett.83.436',
  note: 'Nielsen’s theorem: pure bipartite LOCC conversion by majorisation (PQP Thm 13.35 is taken from it).',
  checked: 'Crossref record for doi:10.1103/PhysRevLett.83.436 (title, author, volume, issue, pages, year).',
},
dur2000: {
  short: 'Dür, Vidal & Cirac 2000',
  authors: 'W. Dür, G. Vidal and J. I. Cirac',
  title: 'Three qubits can be entangled in two inequivalent ways',
  journal: 'Physical Review A', volume: '62', issue: '6', pages: '062314', year: 2000,
  doi: '10.1103/PhysRevA.62.062314',
  note: 'The SLOCC classification of three qubits: GHZ and W (PQP Thm 13.44).',
  checked: 'Crossref record for doi:10.1103/PhysRevA.62.062314.',
},
coecke2010: {
  short: 'Coecke & Kissinger 2010',
  authors: 'Bob Coecke and Aleks Kissinger',
  title: 'The compositional structure of multipartite quantum entanglement',
  journal: 'Automata, Languages and Programming (ICALP 2010), Part II, Lecture Notes in Computer Science',
  volume: '6199', pages: '297–308', year: 2010,
  doi: '10.1007/978-3-642-14162-1_25',
  note: 'GHZ and W as spiders and anti-spiders (PQP §13.3.3). Longer version: arXiv:1002.2540.',
  checked: 'Springer chapter page and the arXiv abstract page (arXiv:1002.2540).',
},
```
`formatEntry` treats `journal` as the venue. For `coecke2010` the integrator may prefer a `booktitle` field.

Not cited, though PQP §13.5 names them: Alberti & Uhlmann 1982 and Lo & Popescu 2001. The text mentions them by name as PQP's sources, with no bib key.

## 6. Open questions for the author

1. **tr ρ² as a purity measure.** It is not in PQP. 13.4 uses it, with a one-line justification (Birkhoff, plus convexity). Is going beyond PQP acceptable here? The alternative is to compare entropy with another PQP-free number, or drop the purity half.
2. **The non-equivalence argument in 13.8.** It is a standard one, but not PQP's (PQP gives no proof of Thm 13.44). Is it OK as a ★★★?
3. **The W triangle.** Its exact form is described in the book and the statement, because PQP shows it. Should the figure be drawn in the book? I left it out so that the exercise is still a build.
4. **13.6 gives a fair amount of structure.** The hints name X(π/3), the CNOT to the ancilla, the correction and the phase fix. Is that the right level for ★★, or should it be ★★★ with fewer hints?
5. **Labels for the anti-spiders.** They are all labelled `A` whatever their arity, with PQP's grey triangle not available. Should a W/anti-spider node (Gap 7) come before this chapter ships?

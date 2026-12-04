# Chapter 11 — Quantum foundations: report

Files: `frontend/textbook/ch11.html`, `frontend/tools/textbook/ch11.mjs`, `SCRATCH/pqp-ch11-notes.md` (citation sheet), this report.
Build: `node tools/build-demos.mjs --only 11 --out SCRATCH/build-ch11` passes (4 demos + 10 exercises, no warnings).
Solution test: `SCRATCH/ch11work/grade.mjs` builds every starter, solves it with the Playground's own rewrites, hypotheses and edits, and grades it. Every exercise passes all its checks when solved; no starter passes more than one check (Ex 2's "XXX still makes |GHZ⟩" holds before any gate is added, so it is paired with a `minColumns` check).

## 1. Summary

The chapter covers PQP §11.1 (realism and locality, refinements, the Bell example, GHZ–Mermin scenarios, the overall parity, drawing the contradiction with the "locality Spaghetti Monster") and §11.2 (complementary spiders in relations, spek, Clifford maps vs spek, the phase groups Z₄ and Z₂×Z₂, the spek ZX-calculus and its completeness, no non-locality in spek, ontic vs epistemic states). Left out: the starred exercises 11.8 and 11.13; the details of the spek ZX rules (Def. 11.7 is described, not drawn), Exercises 11.5/11.6/11.10 (spek spiders, dodo rules), and Example 11.9 beyond one sentence. Relations and spek can't be computed, so that side is taught through choice questions. The quantum side of every claim is computed or proved.

Conventions: the chapter follows PQP's colours. The GHZ state is the grey (Playground red) spider, settings are red phases (0 = "Z", π/2 = "Y"), and outcomes are read by the white measurement dot. The Two-notations box and Ex 2 give the familiar version, (|000⟩+|111⟩)/√2 with Mermin's X/Y operators. Colour change connects the two. In the local model the hidden values are named a, p, b, q, c, r for z_A, y_A, z_B, y_B, z_C, y_C.

## 2. Exercises

| # | Title | Level | Machine-checked | Not checked | Features (main) |
|---|---|---|---|---|---|
| 1 | GHZ is one spider | ★ | goal proof (circuit diagram → green 3-leg spider · 1/√2); choice | — | circuit-show-diagram, rewrite-colour-change/fuse/identity-spider, proof-goal |
| 2 | Mermin's operators | ★ | XYY circuit = −GHZ; XXX circuit (minColumns + = GHZ); measured X,Y,Y circuit = odd distribution; choice (Mermin's product argument) | — | gate-x/y/h/s, circuit-measure, numbers-outcomes, dirac-verify |
| 3 | The overall parity is odd | ★ | goal proof (phases 0,π,π,π fuse to π); 2 choices | — | rewrite-fuse, proof-goal |
| 4 | Phases on the GHZ legs | ★★ | goal proof (doubled, symbolic α+β+γ); diagram check of Scenario ZYY (only odd outcomes, three measurement dots); choice | — | diagram-thick, node-white-dot, rewrite-fuse, dirac-verify |
| 5 | Four parties | ★★ | diagram check (4-leg GHZ with odd outcomes); 2 choices (four Y's; which scenario set gives a contradiction) | — | diagram-thick, diagram-label, dirac-verify |
| 6 | The locality Spaghetti Monster | ★★ | goal proof (overall parity of a local model, as a process on the six values, = |0⟩ ⊗ deletes; minSteps 3); choice | — | rewrite-fuse, rewrite-hopf, rule-numbers |
| 7 | Drawing a contradiction | ★★★ | contradiction proof (H₁: scenario parities = |0111⟩ for a symbolic hidden state λ; H₂: λ normalised; premise "odd is not even"); 2 choices | — | proof-form-contradiction, proof-hypotheses, proof-premises, rule-hyp |
| 8 | Spiders in relations (*adapted from PQP Exercise 11.1*) | ★ | XOR diagram; parity-state diagram; goal proof (complementarity in linear maps); 2 choices | — | node-x-spider, numbers-colour-map, rewrite-hopf |
| 9 | Two phase groups | ★★ | goal proof X(π/2)⁴ = wire; witness X(π/2)² ≠ wire (plus a `proof` check that D₁ is still X(π/2)²); 2 choices | — | proof-form-witness, rewrite-fuse, rewrite-identity-spider |
| 10 | No contradiction in spek | ★★★ | goal proof (twelve phases with symbolic Y phase y fuse to 6y); 3 choices | — | rewrite-fuse, diagram-label |

There are no `ungraded` parts.

**Redesigns against the outline:**
- Outline 1 ("GHZ from a circuit; read it as one spider") became a goal proof from the circuit's own diagram, using the Chapter 9 rewrites.
- Outline 2–3 (measure in X/Y; Mermin products by phase arithmetic) were split into Ex 3 (the overall parity by fusion), Ex 4 (PQP's doubled picture with symbolic phases and the ZYY distribution) and Ex 2 (the familiar operator form).
- Outline 4 ("drawing a contradiction") became two exercises. Ex 6 is the computation (complementarity, all concrete, so every rewrite adds its exact number). Ex 7 is the contradiction proof. Its supposition is about a symbolic hidden state λ. A supposition about a concrete process would be refutable by the checker at once, so the "contradiction" would be trivial.
- Outline 5 (four-party) is Ex 5. Outline 6 (a CHSH-style Dirac calculation) was replaced by Mermin's own operator form in Ex 2. It is the familiar version of *this* argument, and it can be checked exactly.
- Outline 7–10 were on paper. They became Ex 8 (relations, via the non-zero pattern of the red spider, plus PQP Exercise 11.1's complementarity in linear maps), Ex 9 (Z₄ vs Z₂×Z₂: an order-4 proof and an order-not-2 witness in quantum theory, with spek arithmetic as choices) and Ex 10 (the symbolic overall parity 6y, with spek's (0,0) and the ontic/epistemic explanation as choices).
- Levels: ★ 1, 2, 3, 8; ★★ 4, 5, 6, 9; ★★★ 7, 10.

## 3. Features used

| Feature | Demos / exercises |
|---|---|
| amp-circles, amp-split-outcome | pqp11-tour |
| circuit-doc-select, circuit-measure | pqp11-tour, ex2 |
| circuit-place-gates, gate-x, gate-y | ex2 |
| gate-h, gate-s | pqp11-tour, ex2 |
| circuit-show-diagram, link-circuit-diagram, rewrite-colour-change, rule-colour | ex1 |
| diagram-add-node, diagram-draw-wire, diagram-legs | ex8 |
| diagram-doc-select | pqp11-local, ex4, ex8 |
| diagram-label | pqp11-tour, ex4, ex5, ex10 |
| diagram-rewrite-buttons | ex1, ex3, ex6, ex10 |
| diagram-thick, node-white-dot | pqp11-tour, pqp11-nonlocality, ex4, ex5 |
| dirac-linked, dirac-verify | ex2, ex4, ex5 |
| exercise-choice, exercise-submit | ex1–ex10 |
| exercise-goal-progress, proof-goal | ex1, ex3, ex4, ex6, ex7, ex8, ex9, ex10 |
| node-cup, proof-check | pqp11-nonlocality |
| node-scalar | pqp11-local |
| node-state | pqp11-nonlocality, pqp11-local, ex7 |
| node-x-spider | all demos; ex3–ex10 |
| node-z-spider | pqp11-local, ex1, ex6, ex7, ex8 |
| numbers-colour-map, numbers-matrix | pqp11-quantumlike, ex8 |
| numbers-linked | pqp11-tour, pqp11-quantumlike, ex2, ex8 |
| numbers-outcomes | pqp11-tour, ex2 |
| proof-add-step | ex7, ex9 |
| proof-edit-step, proof-form-contradiction, proof-hypotheses, proof-premises, rule-hyp | ex7 |
| proof-form-witness | ex9 |
| proof-relation | pqp11-nonlocality, ex9 |
| proof-rule-note, rule-evaluate, rule-numbers | ex6, ex7 |
| rewrite-fuse, rule-fuse | pqp11-nonlocality, pqp11-quantumlike, ex1, ex3, ex4, ex6, ex9, ex10 |
| rewrite-hopf, rule-hopf | ex6, ex8 |
| rewrite-identity-spider, rule-identity | ex1, ex9 |

No `new:` ids.

## 4. Gaps

1. **Spider rules are "linear maps only" in strict mode** (ex 6, 7, 8, 10). RuleBook marks fuse, hopf, copy and colour change `theory: 'linear'`. In fact fusion and complementarity are what PQP uses in relations and spek (§11.2). The locality argument of §11.1.3 is exactly a proof that should be checkable *in any theory with a strongly complementary pair*. *Suggestion:* a proof option "theory: spiders" (or per-rule `theory: 'spiders'`), so that strict proofs may use fuse/hopf/copy picture-for-picture with the numbers not consulted. Ex 6 could then be strict and say "this holds in spek too".
2. **No computation in relations or spek** (ex 8–10). *Suggestion:* a Boolean "process theory" switch for the evaluator: matrices over the booleans (OR/AND), with spiders interpreted relationally. spek's system IV could be two bits with the six allowed states as 2-element supports. That would turn ex 8–10's choice questions into checks.
3. **The checker is slow on spiders with many legs.** A red spider with 12 inputs fed by states took about 7 s per check (10 legs 0.3 s, 8 legs 17 ms). The exercises were designed to avoid it: scenario spiders of 3 legs, hints to disconnect early. A student who fuses everything first in Ex 6 will wait. *Suggestion:* contract phase-free spiders as sparse delta/parity tensors, or contract states into spiders before expanding.
4. **LaTeX phases are not read as phases** (ex 4, 5). `\frac{\pi}{2}` in a spider label is treated as a symbol (`Phase.parse` accepts `π/2`, `\pi/2`, `pi/2`). The book tells students to type `π/2`. *Suggestion:* let `Phase.parse` accept `\frac{a\pi}{b}` and `\tfrac`.
5. **No check that a witness shows a particular claim** (ex 9). A generic witness (`claim: null`) is solved by any two different concrete diagrams. I added a `proof` check with `first: 'X'` so D₁ can't be changed. *Suggestion:* a `goal` option `{ lhsIs, rhsIs }` naming diagrams (or formulas) the witness's sides must equal.
6. **No grader check on step contents of a contradiction** (ex 7). The student may skip the Spaghetti Monster with one numeric step (allowed, since it was proved in ex 6). If the author wants it redone, `stepHas` would need to work for contradiction lines too (it does count `p.steps`, so `{ 'x-spider': 1 }` could be added. I left it out on purpose).

## 5. Citations

Every PQP number cited in the HTML and the generator is on `SCRATCH/pqp-ch11-notes.md`: §11.1–11.2.5, §11.3, (11.1), (11.2), (11.3), Exercise 11.1, Def. 11.2, Prop. 11.3, Remark 11.4, Def. 11.7, Example 11.9, Thms 11.11, 11.12, Exercises* 11.8 and 11.13 (as not covered), plus the cross-references (10.26), (10.49), (10.61), (10.69), §9.3.5 and Example 5.6. Example 5.6 is cited only as "PQP recalls Example 5.6", from p. 722, since I didn't have Chapter 5's text. Figures were checked on the rendered PDF pages (Ghostscript at 80–200 dpi). Pictures are redrawn in the Playground, and the PQP text is paraphrased throughout.

Existing keys used: `pqp`. **New entries proposed** (keys used in ch11.html):

```js
mermin1990: { short: 'Mermin 1990', authors: 'N. David Mermin', title: 'Quantum mysteries revisited',
  journal: 'American Journal of Physics', volume: '58', issue: '8', pages: '731–734', year: 1990, doi: '10.1119/1.16503',
  note: 'The GHZ argument in its present form, with the operators XXX, XYY, YXY, YYX.',
  checked: 'Crossref record for doi:10.1119/1.16503; PQP bibliography p. 893 and §11.4.' },
greenberger1990: { short: 'Greenberger et al. 1990', authors: 'Daniel M. Greenberger, Michael A. Horne, Abner Shimony and Anton Zeilinger',
  title: 'Bell’s theorem without inequalities', journal: 'American Journal of Physics', volume: '58', issue: '12', pages: '1131–1143',
  year: 1990, doi: '10.1119/1.16243', note: 'The GHZ state and argument.',
  checked: 'Crossref record for doi:10.1119/1.16243; PQP bibliography p. 889 and §11.4.' },
bell1964: { short: 'Bell 1964', authors: 'J. S. Bell', title: 'On the Einstein Podolsky Rosen paradox',
  journal: 'Physics Physique Fizika', volume: '1', issue: '3', pages: '195–200', year: 1964, doi: '10.1103/PhysicsPhysiqueFizika.1.195',
  note: 'The first non-locality proof (Bell’s theorem).', checked: 'Crossref record for the DOI; PQP bibliography p. 881.' },
spekkens2007: { short: 'Spekkens 2007', authors: 'Robert W. Spekkens', title: 'Evidence for the epistemic view of quantum states: A toy theory',
  journal: 'Physical Review A', volume: '75', issue: '3', pages: '032110', year: 2007, doi: '10.1103/PhysRevA.75.032110', arxiv: 'quant-ph/0401052',
  note: 'Spekkens’ toy theory.',
  checked: 'arXiv abstract page quant-ph/0401052 (journal ref. Phys. Rev. A 75, 032110 (2007), DOI as above; the arXiv title reads “In defense of the epistemic view of quantum states: a toy theory”); PQP bibliography p. 895 gives the published title. Crossref was rate-limited — please confirm the published title.' },
coecke2011phase: { short: 'Coecke, Edwards & Spekkens 2011', authors: 'Bob Coecke, Bill Edwards and Robert W. Spekkens',
  title: 'Phase groups and the origin of non-locality for qubits', journal: 'Electronic Notes in Theoretical Computer Science',
  volume: '270', issue: '2', pages: '15–36', year: 2011, doi: '10.1016/j.entcs.2011.01.021', arxiv: '1003.5005',
  note: 'The phase group as the difference between qubits and the toy theory.',
  checked: 'arXiv abstract page 1003.5005 (journal ref. and DOI); PQP bibliography p. 885 (“2011b”).' },
backens2015: { short: 'Backens & Nabi Duman 2016', authors: 'Miriam Backens and Ali Nabi Duman',
  title: 'A complete graphical calculus for Spekkens’ toy bit theory', journal: 'Foundations of Physics', volume: '46', pages: '70–103', year: 2016,
  doi: '10.1007/s10701-015-9957-7', arxiv: '1411.1618',
  note: 'The spek ZX-calculus and its completeness (PQP Thm 11.11). PQP cites the arXiv version as 2015.',
  checked: 'arXiv abstract page 1411.1618 (journal ref. Found. Phys. 46, 70 (2016), DOI). The page range 70–103 is from memory of the article: please confirm; otherwise give pages: "70".' },
```

The key `backens2015` keeps PQP's year in the name; rename to `backens2016` if preferred (one occurrence in ch11.html). Not cited: Hardy & Spekkens 2010 (the chapter epigraph), Einstein et al. 1935, Coecke et al. 2016a (the diagrammatic proof).

## 6. Open questions

1. **Colours.** I followed PQP's grey-GHZ picture (red spiders in the Playground) for the diagrams, and used the familiar green GHZ only in circuits (Ex 1, 2). Is that split right, or should the diagrams use the familiar green GHZ with X/Y measurements throughout?
2. **Ex 7.** The supposition H₁ is joint: all four parities are 0,1,1,1. PQP argues per hidden value. Is a joint statement about λ acceptable, or should it be four hypotheses?
3. **Relations via non-zero patterns.** Ex 8 and §11.2.1 use our own observation that phase-free Z/X spiders have non-negative entries, so their non-zero patterns compose as relations. It is flagged as going beyond PQP. Keep it?
4. **The Bell demo's last step** reads the doubled-cup measurement as a thin cup "=" (checked exactly). PQP writes it the same way (p. 717).
5. **Ex 6 cost.** If the slow 12-leg check (Gap 3) can't be fixed soon, should the exercise force the order with locked intermediate steps?

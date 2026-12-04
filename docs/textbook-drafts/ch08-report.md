# Chapter 8 report — Picturing classical-quantum processes

Files:
- `frontend/textbook/ch08.html`
- `frontend/tools/textbook/ch08.mjs`
- `SCRATCH/pqp-ch08-notes.md` (citation sheet)
- test scripts in `SCRATCH/ch08tests/` (`grade.mjs` builds a solved state for every exercise and grades it; `wrong.mjs` checks wrong circuits fail)

`node tools/build-demos.mjs --only 8 --out SCRATCH/build-ch08` passes, 15 workbooks, no warnings. Every exercise grades 0/n on its starter and n/n on a scripted solution (grade.mjs). Wrong circuits (swapped dense-coding controls, a missing teleportation correction, half a swapping correction, a quantum instead of a classical control) fail.

## 1. Summary

Covers PQP §8.1–8.4: thin classical wires, measure/encode, cq-maps, deleting and causality (§8.1); classical maps, copy, delete, match, spiders, fusion, the spider equations as a definition of ONBs, completeness (§8.2); measure/encode as spiders, decoherence, classical/quantum/bastard spiders, mixing, impure entanglement (§8.3); ONB and non-demolition measurements, controlled unitaries, teleportation, dense coding, swapping, von Neumann measurements, POVMs (§8.4).

Left out or only mentioned: §8.2.5 (spectral/SVD with spiders: cited, not built), the classical-probability material of §8.2.1–8.2.2 (stochastic maps, Bayesian inversion, Example 8.27), §8.3.5 beyond Thm 8.82, POVMs and Naimark (§8.4.7, mentioned; Chapter 7 is being written separately), §8.6* entirely.

Demos: `pqp08-tour` (playground), `pqp08-classical` (sec-8-1), `pqp08-spiders` (sec-8-2), `pqp08-quantum` (sec-8-3), `pqp08-protocols` (sec-8-4). 15 figures, all from demo diagrams/proofs (names checked against the built JSON; one is a circuit’s generated diagram, “Measure, then a controlled X · diagram”).

## 2. Exercises

| # | Title | ★ | Machine-checked | Not checked | Features (main) |
|---|---|---|---|---|---|
| 8.1 | Copying basis states | 1 | goal (for-all i) (8.21); witness + not copied; 2 choices | — | node-white-dot, proof-for-all, proof-goal, proof-form-witness, dirac-generate |
| 8.2 | Spiders fuse | 1 | 2 goals (tangle → one dot; yanking as fusion); diagram “no legs” = 2; choice | — | node-white-dot, diagram-spider-legs, rule-fuse, diagram-paste-replace |
| 8.3 | Decoherence | 1 | goals (8.58), Lemma 8.63; witness ≠ identity; diagram decohered |+⟩ (formula); choice (Ex. 8.65) | — | diagram-leg-thin-thick, numbers-process, numbers-bloch, numbers-state-vector-density |
| 8.4 | Dense coding | 2 | circuit equals the identity-on-bits channel (familiar formula); 2 choices (Remark 8.2; D²) | — | circuit-measure, circuit-classical-control, numbers-outcomes |
| 8.5 | A classically controlled X | 2 | circuit (measure + classical control, formula); goal (8.82) for all i; goal (8.84); choice (Prop. 8.87) | — | circuit-classical-control, link-circuit-diagram, node-x-spider, proof-for-all |
| 8.6 | Teleportation with spiders | 2 | circuit = ρ ↦ ρ; goal (8.92) without correction; choice (8.91 outcomes) | — | circuit-classical-control, diagram-process-kind, node-box, numbers-outcomes |
| 8.7 | Mixing with spiders | 2 | goal: encoded uniform = cup with a leg discarded; goal: Σᵢ pᵢ|i⟩⟨i| = encoded p (Σ); 2 choices | building the mix in the Mix & Superpose Editor (no check kind) | mix-editor, mix-record, mix-compare, diagram-sum-over |
| 8.8 | Entanglement swapping | 2 | circuit ends in the Bell state (formula); 2 choices | — | amp-split-outcome, circuit-classical-control |
| 8.9 | Which spiders are causal? | 3 | strict proof with hypotheses (causal maps compose); goal (a causal bastard spider); witness (2-input dot not causal); 3 choices (tick-all, normalising, quantum vs bastard) | — | proof-strict, proof-hypotheses, rule-hyp, node-z-spider |
| 8.10 | If it behaves like a spider, it is one | 3 | 2 diagram checks (C copies |0⟩, |+⟩); goal copy∘match = wire; witness C†C ≠ 1; 2 choices | counit/coassociativity of C (ungraded) | node-box, diagram-adjoint, proof-form-witness, dirac-verify |

Full feature arrays are in ch08.mjs.

### Redesigns against the outline

1. **8.1** as planned; the “non-basis state does not copy” part is a witness proof (≠), plus a choice on why (Thm 8.18 via Thm 4.85).
2. **8.2** as planned, plus yanking as fusion (8.36) and Ex. 8.37 (spider with no legs = 2), a diagram check.
3. **8.3**: “prove measuring then encoding is decoherence” is PQP’s *definition* (Def. 8.61), so the proof would be trivial (it is in the tour as a demo). Replaced by (8.58), Lemma 8.63, decoherence ≠ identity (Prop. 8.62’s weaker cousin) and Ex. 8.65 via the Numbers Editor.
4. **8.4 dense coding**: built in the Circuit Editor with classical control (Aleks’s bits are measured qubits so all four inputs are checked at once by one familiar-form formula). The spider derivation (8.93) uses a generic controlled unitary, which the app cannot assume (Gap 3).
5. **8.5 controlled unitary**: the outline’s “both forms” = (8.82) for each i and (8.84) with spiders, for a concrete Û (classically controlled X built from a dot and a thick X spider, exactly as the Circuit Editor generates it), plus the circuit form.
6. **8.6 teleportation**: PQP’s spider proof (8.88) relies on Prop. 8.89 for a *symbolic* controlled unitary; not checkable (Gap 3). Instead: the circuit (checked ρ ↦ ρ), and a spider proof of (8.92) — no correction gives noise — which uses (8.60) and causality and is concrete apart from ρ. “Shorter than ch. 6’s” could not be compared (ch. 6 is being written now).
7. **8.7 mixing**: as planned (maximally mixed = spider + discard), plus the sum-free form of mixing as a goal with Σ, and the Mix & Superpose Editor (ungraded build, graded by choices).
8. **8.8 swapping**: circuit version with corrections on Bob only (standard form), not PQP’s (8.94) with a non-demolition measurement and copied outcome; checked by formula; Amplitude Viewer split by outcome for the “before correction” question (verified: outcome q1=0, q2=1 gives B₁).
9. **8.9 bastard spiders/causality**: as planned (Ex. 8.38 generalised), with PQP’s p. 466 composition-of-causal-maps proof added as the chapter’s one **strict** proof (hypotheses H₁, H₂ for Φ, Ψ causal). The spider rules are `theory: 'linear'` so strict mode cannot be used for the fusion parts.
10. **8.10**: concrete candidate C copying |0⟩ and |+⟩ (non-orthogonal); it even has a counit and is coassociative, but C†C ≠ 1. Graded by diagram checks + witness + choices.

## 3. Features used

(demo/exercise ids; `ex` = exercise number)

- node-white-dot: tour, classical, spiders, quantum, protocols, ex1–3, 5–7, 9, 10
- diagram-leg-thin-thick: tour, classical, quantum, ex3
- diagram-thick: tour, quantum, protocols, ex3, ex5, ex9
- diagram-process-kind: classical, ex6, ex9
- diagram-strict-typing: tour
- diagram-legs: tour, spiders, ex2; diagram-spider-legs: spiders, ex2
- diagram-sum-over: classical, ex7; rule-sum: classical, ex7
- diagram-paste-replace: ex2; diagram-copy-paste, diagram-adjoint: ex10; diagram-add-node, diagram-draw-wire: ex2; diagram-label: ex1; diagram-doc-select: tour; diagram-generated-readonly: protocols
- node-discard: classical, quantum, protocols, ex6, ex7, ex9; node-state: tour, ex1, ex3, ex10; node-box: ex6, ex10; node-cup: ex7; node-x-spider: protocols, ex5; node-z-spider: quantum, ex9
- circuit-measure, circuit-classical-control: protocols, ex4, ex5, ex6, ex8; circuit-place-gates: ex4–6, ex8; circuit-outputs: ex4, 6, 8; circuit-show-diagram: protocols, ex4, ex5; circuit-control, circuit-inputs: ex4; gate-x, gate-z: ex4, 6, 8; link-circuit-diagram: protocols, ex5
- numbers-linked: tour, spiders, quantum, ex3, 4, 8; numbers-process: tour, quantum, ex3; numbers-outcomes: tour, ex4, ex6; numbers-state-vector-density, numbers-bloch: quantum, ex3; numbers-matrix: spiders; numbers-purity: ex7
- amp-split-outcome, amp-wires, amp-mixed: ex8
- mix-editor, mix-mode-mix, mix-compare, mix-record, mix-result: ex7
- dirac-generate: spiders, ex1; dirac-verify: ex10
- proof-check: all demos; proof-rule-note: classical, spiders, quantum, protocols, ex1–3, 5–7, 9, 10; proof-goal, proof-add-step, proof-edit-step: ex1–3, 5–7, 9, 10; proof-for-all: classical, spiders, ex1, ex5; proof-form-witness, proof-relation: ex1, 3, 9, 10; proof-assumptions: classical; proof-strict, proof-hypotheses, rule-hyp: ex9; rule-fuse: spiders, quantum, ex2
- exercise-submit, exercise-choice: all exercises; exercise-goal-progress: all but ex4, ex8

No `new:` ids were needed.

Not used though relevant: the one-click rewrites (rewrite-fuse, rewrite-identity-spider, rewrite-copy-state) — they do not apply to white dots (Gap 1); proof-strict for spider steps (Gap 2).

## 4. Gaps

1. **One-click spider rewrites do not act on white dots.** `Rewrites.js` limits fuse / identity / copy-state to `z-spider`/`x-spider` (`SPIDERS` set); `rulesFor` returns nothing for selected dots (tested). Every exercise with dots (8.1–8.3, 8.5–8.7, 8.9, 8.10) therefore has hand-drawn steps checked numerically. *Suggestion:* extend the fuse rule to `dot` nodes (two connected dots → one dot whose legs are the union, keeping each leg’s thin/thick type; thick legs fuse through thick wires, thin through thin — PQP Thm 8.72 says any wire between dots fuses), the identity rule to a dot with one thin in and one thin out (and *not* thick-in/thick-out, which is decoherence), the copy rule to a thin basis state into a dot with thin outputs, and a new “dot with one thick leg ↔ discard” rule ((8.70)). Then name them in RuleBook.
2. **Strict mode cannot use spider rules.** RuleBook gives `fuse`, `identity`, `copy` `theory: 'linear'`, so strict proofs exclude them. PQP introduces spiders in any process theory (§8.6.1 notes the definitions need no vector-space structure; Thm 8.34 is proved with matrices, but †-SCFAs make sense in any dagger SMC). *Suggestion:* a `theory: 'any'` variant for fusion of white dots (once Gap 1 exists, checked by `op` replay), so 8.2 and 8.9 could be strict.
3. **No assumption “controlled unitary/isometry” or “spider family”.** PQP’s symbolic proofs of teleportation (8.88), dense coding (8.93), swapping (8.94) and Prop. 8.89 assume Û satisfies (8.84)/(8.85). The Proof Editor’s assumptions are unitary/isometry/causal/nonzero only. Wanted by 8.4, 8.5, 8.6, 8.8 (worked around with concrete qubit circuits). *Suggestion:* an assumption `controlled-unitary` for a general process box with one thin input, sampled as Σᵢ |i⟩⟨i| ⊗ Ûᵢ with random unitaries (ProofCheck already samples causal processes via `legGroups`).
4. **No grader check for sums (Mix & Superpose).** Exercise 8.7 (c) is ungraded. *Suggestion:* a `kind: 'sum'` check: `{ doc, mode, terms: [names], weights?, record? }`, or `equals` a familiar formula via `SumDocument.generateDirac` + `SyncController.check`.
5. **`matrix` checks refuse doubled diagrams** (`numbersOf` returns null when `ir.doubled`). So properties such as “decoherence is a projector” or “this cq-map is causal” cannot be checked as matrix properties; I used goal proofs and familiar-form `diagram` checks instead. *Suggestion:* let `matrix` read the doubled (CPM) matrix, with `is: ['causal']` and a `process` flag.
6. **Witness proofs are open-ended.** A witness goal is solved by *any* concrete ≠; the given D₁ is not locked and D₂ is free, so 8.1(b), 8.3(c), 8.9(c), 8.10(c) cannot insist on the intended counterexample. *Suggestion:* allow a witness with locked D₁ and a `claim: { lhs: <diagram> }` or `stepHas`-like constraint on D₂ (e.g. a named target diagram).
7. **Circuit steps: empty columns are dropped**, so a starter cannot leave blank steps for the student (found when building 8.4; the statement now says to insert a new step). Minor; maybe an explicit empty column option for starters.
8. **Formula checks need inputs left open** (8.4, 8.5): a picker set to |0⟩/|1⟩ changes the process type and the check fails. Statements say so; a check option “for every basis input” would be friendlier.

## 5. Citations

All PQP numbers cited in ch08.html and ch08.mjs are on the citation sheet (sections, results, equations, page numbers verified in `pqp-text/ch08.txt`; Thm 4.85, Thm 6.73, Prop. 6.75 verified by searching the PDF text; (8.82)–(8.94) diagrams checked on rendered PDF pages 545–552). Def. 5.2 and (5.50) are cited as in Chapter 5.

Existing bib keys used: `pqp`, `nc2010` (§1.3.7, §2.2.5, §2.2.6, §2.3, §2.4.1, §8.3.3, §8.3.6 — all verified against the Cambridge front-matter table of contents, fetched 2026-12-03; §2.3 is “Application: superdense coding”, §8.3.3 “Bit flip and phase flip channels”, §8.3.6 “Phase damping”), `bennett1993`, `wootters1982`, `dieks1982`. The claim that the complete dephasing channel is the phase-flip channel at p = ½ is a one-line calculation, not cited to N&C.

**Proposed new entries** (keys already used in ch08.html):

```js
bennettwiesner1992: {
  short: 'Bennett & Wiesner 1992',
  authors: 'Charles H. Bennett and Stephen J. Wiesner',
  title: 'Communication via one- and two-particle operators on Einstein-Podolsky-Rosen states',
  journal: 'Physical Review Letters', volume: '69', issue: '20', pages: '2881–2884', year: 1992,
  doi: '10.1103/PhysRevLett.69.2881',
  note: 'Dense (superdense) coding.',
  checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.69.2881), 2026-12-03.',
},
coecke2013: {
  short: 'Coecke, Pavlović & Vicary 2013',
  authors: 'Bob Coecke, Dusko Pavlovic and Jamie Vicary',
  title: 'A new description of orthogonal bases',
  journal: 'Mathematical Structures in Computer Science', volume: '23', issue: '3', pages: '555–567', year: 2013,
  doi: '10.1017/S0960129512000047',
  note: 'Orthonormal bases as commutative †-Frobenius algebras (spiders); PQP’s “Coecke et al. (2013b)”.',
  checked: 'The publisher’s record (Crossref, doi:10.1017/S0960129512000047; published online 2012, volume 23 is 2013), 2026-12-03.',
},
zukowski1993: {
  short: 'Żukowski et al. 1993',
  authors: 'M. Żukowski, A. Zeilinger, M. A. Horne and A. K. Ekert',
  title: '“Event-ready-detectors” Bell experiment via entanglement swapping',
  journal: 'Physical Review Letters', volume: '71', issue: '26', pages: '4287–4290', year: 1993,
  doi: '10.1103/PhysRevLett.71.4287',
  note: 'Entanglement swapping.',
  checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.71.4287), 2026-12-03.',
},
```

`coecke2013` is cited at work level (`data-loc="whole paper"`; the text was not read). If another chapter proposes a different key for the same paper, merge to one.

## 6. Open questions for the author

1. Thick phase-free Z spider as PQP’s **quantum spider**: I teach it this way (Def. 8.68) though green spiders are otherwise kept for Chapter 9. OK, or should the quantum spider wait?
2. Exercises 8.4–8.8 lean on the Circuit Editor rather than spider proofs of PQP’s symbolic protocols (Gap 3). If a controlled-unitary assumption is added, 8.6 and 8.8 could become PQP’s own proofs (8.88), (8.94).
3. Exercise 8.4 encodes Aleks’s classical bits as measured qubits (open inputs) so one formula checks all four messages. Acceptable, or would you prefer four separate post-selected circuits?
4. The chapter has 10 exercises with several multi-part ones (8.9 has six checks). Trim 8.9 (d) to one question?
5. Mixing (8.7 c) is ungraded until a sum check exists (Gap 4).

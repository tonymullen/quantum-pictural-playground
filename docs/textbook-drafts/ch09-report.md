# Chapter 9 report — Picturing phases and complementarity

Files:
- `frontend/textbook/ch09.html`: the chapter page.
- `frontend/tools/textbook/ch09.mjs`: 6 demos and 10 exercise starters.
- `SCRATCH/pqp-ch09-notes.md`: the citation sheet.
- This report.
- Scratch checks in `SCRATCH/ch09work/`:
  - `solve.mjs` solves every starter the intended way and grades it;
  - `neg.mjs` grades wrong answers;
  - `probe*.mjs` probe the app's conventions.

`node tools/build-demos.mjs --only 9 --out SCRATCH/build-ch09` passes with 16 workbooks and no warnings. `solve.mjs` gives every starter 0/n and every intended solution n/n. `neg.mjs` confirms that wrong work fails:
- a state triangle in place of the spider (Ex 9.3);
- Aleks encoding in Z where he should use X (Ex 9.7);
- a missing Z correction, or the CNOT the wrong way round (Ex 9.8).

The HTML's demo ids, figure names, exercise ids and demo anchors were cross-checked against the build.

## 1. Summary

**What the chapter covers.** It follows PQP §9.1–9.4 (printed pp. 560–667).
- **§9.1:** unbiased and phase states, phase spiders, measurement killing phases, phase fusion, the phase group, phase gates, and phases on a GHZ state.
- **§9.2:** complementarity as spider detachment, mutual unbiasedness, the Z/X/Y bases, the CNOT from complementarity (Prop. 9.50), and the "colours of classical data".
- **§9.2.5–9.2.7:** incompatible measurements, BB84 and E91, teleportation from spiders, and state transfer.
- **§9.3:** strong complementarity and the bialgebra law, monogamy, the CNOT forms, three CNOTs making a swap, the classical subgroup and π-copy, parity maps, and the classification.
- **§9.4:** ZX-diagrams, universality and Euler angles, Clifford diagrams, the four-rule calculus, colour change and H as three π/2 gates, graph states, local complementation, completeness (stated), and Clifford+T.

**What it leaves out:**
- the starred material (Exercise* 9.8, Example* 9.29, §9.6);
- PQP's step-by-step derivations in §9.4.3–9.4.5, which are stated but not reproduced.

**Colours.** PQP's white/grey are the app's green Z and red X; the page says so in "In the Playground" and in §9.2.

**Doubled vs single wires.** PQP §9.1–9.3 are mostly doubled. The chapter works on single wires, as PQP §9.4 does (Remark 9.97), except for Theorem 9.11, which uses thick spiders and the white dot.

## 2. Exercises

| # | Title | Level | Machine-checked | Not checked | Features (main) |
|---|---|---|---|---|---|
| 9.1 | Phases add up | ★ | 3 goal proofs (α+β fusion; α, β, −α → β; thick phase state + phase gate, measured = white dot); 1 choice (Cor. 9.17) | — | rewrite-fuse, proof-goal, node-white-dot, diagram-thick, new:rewrite-measure-phase |
| 9.2 | T twice is S | ★ | circuit has ≥2 steps and equals S; goal T∘T = S; goal S·S† = wire; choice (Bloch rotation) | — | gate-t, gate-s, gate-z-phase, rewrite-fuse, rewrite-identity-spider |
| 9.3 | An unbiased state | ★ | ⟨0\|+i⟩, ⟨1\|+i⟩, ⟨+\|+i⟩ built from the Z(π/2) spider (no state triangles) with exact values; 2 choices (unbiased for Z and X; the equator) | — | node-z-spider, node-effect, numbers-bloch |
| 9.4 | Colour change, and back again | ★ | goal H Z(α) H = X(α); goal H X(α) H H X(β) H = Z(α+β); "Three phase gates" = e^{iπ/4} H with no H box; choice (global phase) | — | rewrite-colour-change, rewrite-hh, dirac-verify |
| 9.5 | CNOT twice is nothing | ★★ | goal CNOT∘CNOT = 1 with =, numbers kept; 2 choices ((9.25); self-adjoint + unitary) | — | rewrite-fuse, rewrite-hopf, rewrite-numbers |
| 9.6 | Pushing a NOT through a CNOT | ★★ | goals: X on control → X⊗X; Z on target → Z⊗Z; tick-all choice (Pauli propagation) | — | rewrite-pi-copy, rewrite-fuse, proof-edit-step |
| 9.7 | BB84 and the eavesdropper | ★★ | "Same basis" = \|1⟩⟨1\|; "Different bases" = uniform; "Dave in the wrong basis" ≥4 steps, joint distribution uniform; 2 choices (Dave learns nothing and disturbs; Bob's success 3/4) | (d) the Mix & Superpose step | circuit-measure, numbers-outcomes, mix-editor |
| 9.8 | Teleportation with complementary measurements | ★★ | "Teleportation" = ρ ↦ ρ; "State transfer" (Example 9.60) = ρ ↦ ρ; choice (why the first attempt separates) | — | circuit-classical-control, circuit-measure, circuit-outputs |
| 9.9 | Three CNOTs make a swap | ★★★ | circuit has ≥3 steps and equals SWAP; goal 3 CNOTs ≈ SWAP (with one hand-drawn bialgebra step, checked with numbers); 2 choices (4-cycles; monogamy, Thm 9.65) | — | rewrite-hopf, proof-edit-step, proof-rule-note, new:rewrite-bialgebra |
| 9.10 | A Clifford circuit in graph form | ★★★ | goal: the ZX diagram of \|00⟩, H, CNOT, H ≈ the 2-vertex graph state, with every step naming its rule; 2 choices (local complementation of a path; completeness) | — | rewrite-colour-change, rewrite-fuse, rewrite-identity-spider |

Every exercise has 2–3 hints in the book. None says the answer.

### Redesigns against the outline (§3, Chapter 9)

1. **Ex 1 (phase fusion).** As planned. A doubled part was added for Theorem 9.11 (measurement kills phases), PQP's other defining feature of phases.
   - That step has no rewrite, so the claim is checked with numbers and the student names the rule.
   - An extra thick phase gate gives the student a real fusion step first. A goal needs at least one step between its ends, and `minSteps: 0` is treated as 1.
2. **Ex 2 (S, T, Z(θ); T∘T = S).** As planned.
   - S·S† = wire was added (Prop. 9.23).
   - Z(θ) appears in the statement and in the Bloch-rotation question. A separate Z(θ) part would only repeat the S and T parts.
3. **Ex 3 (unbiasedness).** "|⟨+|i⟩|² = ½" became the Y-state |+i⟩ built as PQP builds it: the Z phase state π/2 times 1/√2, (9.45).
   - The app has no Y-basis state labels, only 0, 1, + and −. That suits PQP's point that Y states are phase states.
   - The probabilities are left to a choice question, because the grader checks amplitudes.
4. **Ex 4 (colour change).** Kept, plus a "back again" chain that uses H·H.
   - Part (c) adds PQP's colour changer (9.120) and its global phase. This is graded through the Dirac editor (e^{iπ/4} H).
5. **Ex 5 (CNOT∘CNOT = 1).** As planned, with the claim "=", so the student must keep the numbers. Choice questions cover Prop. 9.50's reasoning.
6. **Ex 6 (π-copy through a CNOT).** As planned, as two goal proofs plus a Pauli-propagation tick-all.
   - One step in each is fusion read backwards, drawn by hand. There is no unfuse rewrite.
   - PQP's own source for this is Example 9.81, which uses (9.88)/(9.85).
7. **Ex 7 (BB84).** The outline said "show an eavesdropper measuring in the wrong basis learns nothing and disturbs the state". This is done with circuits.
   - Dave cannot measure and pass on a classical wire in the Circuit Editor, because a gate on a measured wire is refused. He therefore copies in Z onto his own qubit with a CNOT and measures that qubit. This is a non-demolition measurement, the strategy PQP describes (p. 603).
   - The joint distribution of Bob's and Dave's bits, uniform, is graded with the `diagram` check against a classical density formula. That check works for measured circuits: `\frac{1}{4}(…)` verifies.
   - *Adapted from PQP Exercise* 9.55*: the 3/4 question.
   - The Mix & Superpose Editor is used for Dave's random choice, but ungraded.
8. **Ex 8 (teleportation).** As planned, in circuits: the student adds Bob's classically controlled corrections, graded against ρ ↦ ρ.
   - Added: PQP Example 9.60 (state transfer with |+⟩, one CNOT, one measurement, one correction), and the "first attempt" question.
   - PQP's own spider proof (9.60)–(9.62) is doubled, with bastard spiders of both colours. The app has only the Z white dot, so the proof is not set as an exercise.
9. **Ex 9 (three CNOTs = SWAP).** As planned. The bialgebra step is drawn by hand and checked with numbers, and the rest are one-click rewrites.
   - The claim is ≈, as PQP's (9.72) is.
   - The intended solution is confirmed in `solve.mjs`: bialgebra by hand, fuse, fuse, disconnect, identity, identity, then a crossing equal to the swap.
10. **Ex 10 (Clifford circuit normal form).** "Simplify a small Clifford circuit to a normal form" became PQP's graph form (Prop. 9.122), for the Bell circuit with an extra H, which is a 2-vertex graph state.
    - The whole of Prop. 9.122 or local complementation would be too large to rewrite in the app. Local complementation and completeness are covered by choice questions instead.

**Demos.** The demos deliberately avoid giving the exercises' answers.
- The CNOT² proof, the NOT-through-CNOT proof and a full teleportation circuit were taken out of the demos.
- The software tour still has the teleportation circuit with corrections (`teleportation`), which partly gives away Ex 9.8(a). The integrator may want to note this.

## 3. Features used

| Feature | Where |
|---|---|
| node-z-spider | all demos except protocols; Ex 1–6, 9, 10 |
| node-x-spider | tour, complementarity, strong, zx; Ex 4–6, 9, 10 |
| node-hadamard | zx; Ex 4, 10 |
| node-scalar | complementarity, strong; Ex 3, 5 |
| node-effect | Ex 3 |
| node-white-dot, diagram-thick | phases; Ex 1 |
| diagram-leg-thin-thick | phases |
| node-swap | Ex 9 |
| diagram-label | tour, phases; Ex 1, 3, 4 |
| diagram-legs | tour |
| diagram-rewrite-buttons | tour; Ex 1, 5 |
| diagram-copy-paste | Ex 3 |
| rewrite-fuse / rule-fuse | tour, phases; Ex 1, 2, 4 (rewrite), 5, 6, 9, 10 |
| rewrite-identity-spider / rule-identity | Ex 2, 5, 9 (rewrite), 10 |
| rewrite-hopf / rule-hopf | complementarity; Ex 5, 9 |
| rewrite-numbers / rule-numbers | Ex 5 |
| rewrite-colour-change / rule-colour | zx; Ex 4, 10 |
| rewrite-hh / rule-hh | Ex 4 |
| rewrite-pi-copy / rule-picopy | Ex 6 |
| rewrite-copy-state / rule-copy | zx (π-copy (9.119) is done by "Copy state" when the π spider is a one-legged state) |
| proof-check | all demos except protocols; Ex 1, 2, 4–6, 9, 10 |
| proof-goal | Ex 1, 2, 4, 5, 6, 9, 10 |
| proof-rule-note | phases, strong; Ex 1, 9, 10 |
| proof-relation | zx; Ex 9, 10 |
| proof-add-step | Ex 6, 9 |
| proof-edit-step | Ex 6, 9, 10 |
| gate-s, gate-t, gate-z-phase | tour; Ex 2 |
| gate-h | protocols; Ex 7 |
| gate-x | protocols; Ex 7, 8, 9 |
| gate-z | Ex 8 |
| circuit-place-gates | Ex 2, 7, 8, 9 |
| circuit-control | protocols; Ex 7, 8, 9 |
| circuit-measure | protocols; Ex 7, 8 |
| circuit-classical-control | Ex 8 |
| circuit-inputs | protocols; Ex 7, 8 |
| circuit-outputs | Ex 8 |
| circuit-qubits | Ex 7 |
| circuit-show-diagram, link-circuit-diagram | tour; Ex 2, 8, 10 |
| numbers-linked | tour, complementarity, protocols, strong; Ex 7 |
| numbers-matrix | tour, complementarity, strong; Ex 2, 3, 9 |
| numbers-bloch | complementarity; Ex 3 |
| numbers-outcomes | protocols; Ex 7 |
| numbers-process | Ex 8 |
| dirac-linked | phases, zx |
| dirac-generate | phases |
| dirac-verify | zx; Ex 4 |
| mix-editor, mix-mode-mix, mix-result | Ex 7 (ungraded part) |
| exercise-choice | Ex 1–10 |

**New ids:**
- `new:rewrite-bialgebra` (strong demo, Ex 9): a one-click strong complementarity (bialgebra) rewrite. See Gap 1.
- `new:rewrite-measure-phase` (Ex 1): a rewrite fusing a thick phase spider into the white dot that measures it, dropping the phase (PQP Thm 9.11 / Exercise 9.13, "bastard spider fusion"). See Gap 2.

## 4. Gaps

1. **No bialgebra (strong complementarity) rewrite or named rule.**
   - **Wanted by:** Ex 9.9, the strong demo, and any 4-cycle in Ch. 12.
   - **Today:** the step is drawn by hand, checked with numbers, with a free-text rule note. It cannot be used in a strict proof, and the Rule Reference has nothing to point to.
   - **Suggestion:**
     - Add `bialgebra` to `Rewrites.js`. It matches a selection of two Z and two X spiders, phase-free and of matching thickness, forming K₂,₂: each Z joined to each X by exactly one wire. It replaces them with one X spider carrying the Z spiders' outside legs, joined by one wire to one Z spider carrying the X spiders' outside legs, and adds the scalar (1/√2 for qubits) when the sides are numeric.
     - Also allow the reverse: select an X–Z pair joined by one wire, phase-free, each with two outside legs, and expand to K₂,₂.
     - Add the RuleBook entry `{ id: 'bialgebra', family: 'spiders', name: 'Strong complementarity (bialgebra)', ref: 'PQP (9.64), Thm 9.70', chapter: 9, theory: 'linear', check: 'op' }`.
     - Later, generalise to K_{m,n} → two spiders (Thm 9.70, (9.74)).
2. **No rewrite for "measuring a phase spider kills its phase" or for bastard-spider fusion.**
   - **Wanted by:** Ex 9.1(c) and the phases demo.
   - **Today:** fuse does not combine a thick Z spider with the white dot. The step is checked with numbers and the rule named by hand.
   - **Suggestion:**
     - Let `fuse` join a thick Z spider and a white dot joined by a thick wire into a white dot, keeping the leg thickness.
     - Drop the phase when any leg of the result is thin, which is PQP (9.15)/(9.17), and name it in RuleBook (ref PQP Thm 9.11, Exercise 9.13).
3. **No "unfuse" rewrite.**
   - **Wanted by:** Ex 9.6 and Ex 9.10, which need fusion read backwards (split a phase off onto a leg, or insert a phase-free identity spider). The student draws this by hand.
   - **Suggestion:**
     - Add an "Unfuse" or "Split phase" rewrite: select a spider, then a leg or a phase, and it becomes two spiders joined by a wire. The common case is moving a phase onto a chosen leg.
     - Add an "Insert identity spider" rewrite on a selected wire.
4. **The rule references for the spider rewrites are wrong.** In `Rewrites.js` and `RuleBook.js`:
   - colour change cites "PQP (9.2)"; it should be **(9.125)** (Thm 9.119; for all α, (9.132));
   - π-copy cites "(9.4)"; it should be **(9.119)** (Prop. 9.116; qubits (9.85));
   - disconnect cites "(9.3)"; it should be **(9.30)–(9.32)** (complementarity up to a number; Def. 9.27).

   In PQP, (9.2) is the core complementarity equation and (9.3)/(9.4) define unbiasedness. Fusion's "(8.1)" and copy's "(8.4)" are Chapter 8's to verify.
5. **No strict ZX proofs.** Every spider rule is `theory: 'linear'`, so `strictAllows` rejects them and no ZX proof can be strict. The ZX exercises are therefore non-strict goal proofs, where any numerically true hand-drawn step passes.
   - **Suggestion:** a separate "rules only" mode, or a "ZX-strict" flag, that accepts only `check: 'op'` steps of the spider family (no numeric steps), even if the rules hold only for linear maps. Ex 9.4, 9.5 and 9.6(a, b), apart from the unfuse step, could then insist on rewrites.
6. **No way to require a particular rule in a goal.** `goal.stepHas` counts node types. It cannot say "uses the hopf rewrite", or "is not just the goal pasted in with a note".
   - **Suggestion:** `stepUses: ['hopf']`, checked against the recorded `ops` of the student's steps.
7. **No grader check for sums or mixes.**
   - **Wanted by:** Ex 9.7(d), which is ungraded. It would check that Bob's success probability under a 50/50 mix of Dave's strategies is 3/4.
   - **Suggestion:** `{ kind: 'sum', doc, mode?, equals }`, comparing the SumDocument's result with a formula, as `diagram` does with `SyncController.check`.
8. **No Y-basis labels.** The labels +i and −i are not states or effects, in diagrams or in circuit inputs/outputs. This is pedagogically fine here, since PQP builds them from phases. Ex 9.54 (Y-measurement), though, has to be done with S† and H by hand.
   - **Suggestion:** labels `+i`/`-i` (also `i`, which clashes with Σ indices) in Interpret.js/DiracEval, and circuit I/O `+i`, `−i`.
9. **Only a Z-coloured classical spider.** The app has no grey bastard spider (X measurement as one node), so PQP's doubled teleportation proof (9.60)–(9.62) and its BB84 diagrams cannot be drawn as PQP draws them. Measurement in X is H then the white dot.
   - **Suggestion:** a colour option on the white dot (Z / X), with fusion and the golden rule (9.53) enforced by typing.
10. **Possible circuit bug.** `circuit()` with an empty first column gave a wrong result: cells starting at t = 1 made |00⟩⟨00| fail to verify, and the same circuit starting at t = 0 verified (`probe7.mjs`). This may be a `setCell` padding issue in CircuitDocument when t exceeds the current length. Worth a look; my starters avoid it.

## 5. Citations

Every PQP number cited in `ch09.html` and in the exercise statements is on the citation sheet (`SCRATCH/pqp-ch09-notes.md`). Each was checked against the text extraction, and the figures against rendered PDF pages: 599, 611, 616–617 (printed), 626, 631, 634–635 and 671 (PDF).

Page-only citations, each on the sheet:
- p. 565 (phase := destroyed data);
- p. 572;
- p. 575;
- pp. 578–579;
- p. 601;
- pp. 603–606;
- p. 612;
- p. 613;
- p. 614;
- p. 655;
- p. 665;
- p. 667.

The one short quotation, "which is sometimes just a nice way of saying 'you're stuck'" (p. 612), is under a dozen words.

**Existing keys used:**
- `pqp`;
- `nc2010` at §1.3.7, §2.1.3, §4.2, §4.3, §10.5.2, §10.5.4 and §12.6.3. All section numbers and titles were checked on the publisher's front matter, fetched 2026-12-03: assets.cambridge.org/97811070/02173/frontmatter/9781107002173_frontmatter.pdf. The titles are: Example: quantum teleportation; The Pauli matrices; Single qubit operations; Controlled operations; Unitary gates and the stabilizer formalism; The Gottesman–Knill theorem; Quantum key distribution. I have not seen the section text, so they are cited at section level only.
- `bennett1993`.

**Proposed new entries.** These keys are used in the HTML and render "[? key]" until merged. Each was checked against Crossref (api.crossref.org/works/DOI), or arXiv for the last.

```js
bennett1984: {
  short: 'Bennett & Brassard 1984',
  authors: 'Charles H. Bennett and Gilles Brassard',
  title: 'Quantum cryptography: Public key distribution and coin tossing',
  journal: 'Theoretical Computer Science', volume: '560', pages: '7–11', year: 2014, doi: '10.1016/j.tcs.2014.05.025',
  note: 'BB84. First published in the Proceedings of the IEEE International Conference on Computers, Systems and Signal Processing, Bangalore, 1984; cited here in its 2014 reprint, the version with a DOI.',
  checked: 'The publisher’s record (Crossref, doi:10.1016/j.tcs.2014.05.025). The 1984 proceedings details are as the reprint gives them; not checked against the proceedings.',
},
ekert1991: {
  short: 'Ekert 1991',
  authors: 'Artur K. Ekert',
  title: 'Quantum cryptography based on Bell’s theorem',
  journal: 'Physical Review Letters', volume: '67', pages: '661–663', year: 1991, doi: '10.1103/PhysRevLett.67.661',
  note: 'E91: key distribution from shared entanglement.',
  checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.67.661).',
},
coecke2011: {
  short: 'Coecke & Duncan 2011',
  authors: 'Bob Coecke and Ross Duncan',
  title: 'Interacting quantum observables: categorical algebra and diagrammatics',
  journal: 'New Journal of Physics', volume: '13', pages: '043016', year: 2011, doi: '10.1088/1367-2630/13/4/043016',
  note: 'The ZX-calculus: phases, complementarity and strong complementarity (PQP §9.7).',
  checked: 'The publisher’s record (Crossref, doi:10.1088/1367-2630/13/4/043016).',
},
backens2014: {
  short: 'Backens 2014',
  authors: 'Miriam Backens',
  title: 'The ZX-calculus is complete for stabilizer quantum mechanics',
  journal: 'New Journal of Physics', volume: '16', pages: '093021', year: 2014, doi: '10.1088/1367-2630/16/9/093021',
  note: 'Completeness for Clifford (stabilizer) maps, PQP Thm 9.128 (PQP §9.7 cites it as Backens 2014a).',
  checked: 'The publisher’s record (Crossref, doi:10.1088/1367-2630/16/9/093021).',
},
vandewetering2020: {
  short: 'van de Wetering 2020',
  authors: 'John van de Wetering',
  title: 'ZX-calculus for the working quantum computer scientist',
  journal: 'arXiv', volume: '2012.13966', pages: 'preprint', year: 2020, doi: '10.48550/arXiv.2012.13966',
  note: 'A survey of the ZX-calculus as used today.',
  checked: 'The arXiv abstract page (arxiv.org/abs/2012.13966, v1 of 27 December 2020; no journal reference listed).',
},
```

`formatEntry` treats anything with `journal` as an article, so the arXiv entry renders as "arXiv 2012.13966, preprint, 2020". The integrator may prefer a `url` form instead.

**Not proposed.** Jeandel et al. 2017, Ng & Wang 2017 and Perdrix 2005 are mentioned only through PQP's own text and cited as PQP p. 667 / Example 9.60, not as separate works.

## 6. Open questions for the author

1. **Exercises with one-click answers.** Ex 9.2(b) and 9.4(a) are a single rewrite each. Is that enough for ★, or would you rather merge them?
2. **BB84 with Dave.** Ex 9.7 models Dave as a CNOT copy onto his own qubit, a non-demolition measurement, rather than "measure and resend". Is that acceptable, or should "measure and re-prepare" be supported?
   - This would need a classically controlled preparation, or allowing gates after measurement to act on a re-encoded wire.
3. **≈ or = for Ex 9.9 and 9.10.** Both claims are ≈, to spare the student the bialgebra and colour-change numbers. Do you want = (with the numbers tracked) for a harder ★★★?
4. **Software tour teleportation.** It contains the full corrected circuit, which partly answers Ex 9.8(a). Move it, or keep it?
5. **The colour remark.** Should the page add a one-line legend figure (green = PQP white, red = PQP grey), or is the sentence in "In the Playground" enough?
6. **Gap 4 fixes.** Should the integrator fix the wrong RuleBook/Rewrites references, or will you? They are visible to students in rule notes ("colour change … (PQP 9.2)"). The chapter text cites the right numbers.

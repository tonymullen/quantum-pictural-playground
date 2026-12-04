# Chapter 12 — Quantum computation: report

Files:
- `frontend/textbook/ch12.html`: the chapter page
- `frontend/tools/textbook/ch12.mjs`: 4 demos and 10 exercise starters
- `SCRATCH/pqp-ch12-notes.md`: the citation sheet
- `node tools/build-demos.mjs --only 12 --out SCRATCH/build-ch12`: passes, 14 workbooks, no warnings
- `node tools/feature-coverage.mjs --check`: passes

## 1. Summary

The chapter follows PQP §12.1–12.3 (printed pp. 741–799).

**§12.1, the circuit model**
- A circuit is a ZX diagram made of gate pieces.
- CZ from a CNOT by colour change (Def. 12.3).
- The α-box and CZ(α) (Props 12.4–12.7, (12.9)), CX(α), controlled-U and the multiplexor ((12.10)–(12.12)).
- Universality (Thm 12.14).

**§12.2, algorithms**
- Oracles (Prop. 12.15) and phase kickback.
- Deutsch–Jozsa ((12.16)–(12.17), the algorithm on pp. 769–770).
- Search: d, λ = 2/N, the one-in-four case, Grover iteration.
- The hidden subgroup problem ((12.26), (12.31), Exercise 12.20, period finding, Exercise 12.22).

**§12.3, MBQC**
- The one-way model and graph and cluster states (Def. 9.120, Def. 12.23).
- Xα- and Z-measurements.
- Feed-forward ((12.34)–(12.35)), classical wires ((12.36)–(12.39)).
- Brickwork universality (Thm 12.29).

**Left out or only summarised**
- The cosine–sine decomposition (Prop. 12.12) and the Toffoli and controlled-U constructions: described, not built.
- The group-theoretic encodings (12.22)–(12.25) and Lemma 12.19: described; only the smallest Simon case is done.
- The brickwork state is not built.
- PQP's starred exercises.
- The §12.1.1 worked example: it needs strong complementarity (see Gaps).

**Demos**
- `pqp12-tour`: Deutsch's algorithm on one bit, with the oracle as a group, a bookmark, measurement, the doubled diagram, outcome bars and amplitudes.
- `pqp12-gates`:
  - CZ as in Def. 12.3;
  - a proof that CZ is symmetric (SWAP·CZ·SWAP);
  - the (12.9) circuit with a symbolic α, which verifies against diag(1, 1, 1, e^{iα}).
- `pqp12-algorithms`:
  - PQP's oracle diagram for the constant f = 1, then the oracle on |1⟩|0⟩ and the phase-kickback diagram;
  - Grover on 3 qubits with two rounds and bookmarks. The marked string's probability is 0.78 after one round and 0.95 after two.
- `pqp12-mbqc`:
  - a line graph state, as a circuit and as a Def. 9.120 ZX diagram;
  - one uncorrected Xα step, with the Amplitude Viewer split by outcome.

## 2. Exercises

| # | Title | ★ | Machine-checked | Not checked | Features |
|---|---|---|---|---|---|
| 1 | A circuit as a ZX diagram | 1 | goal proof: CNOT∘CNOT (generated diagram) = two wires; choice: the missing rule is strong complementarity | — | circuit-show-diagram, link-circuit-diagram, proof-goal, proof-edit-step, proof-add-step, diagram-rewrite-buttons, rewrite-fuse, rewrite-hopf, rewrite-identity-spider, rewrite-numbers, exercise-choice |
| 2 | CZ from a CNOT | 1 | the circuit is CZ; its diagram has the CNOT's X spider and 2 H's; goal proof H·CNOT·H = Def. 12.3 CZ, with `stepHas` forcing the colour-change route; choice: CZ is symmetric | — | circuit-place-gates, gate-h, dirac-verify, proof-goal, diagram-rewrite-buttons, rewrite-colour-change, rewrite-hh, proof-edit-step, exercise-choice |
| 3 | An oracle, and phase kickback | 1 | two diagrams: U_f (f = NOT) on 0,0 and on +,−, with the states and the box f fixed; choice: Prop. 12.15 | (a) and (b): the readings | diagram-copy-paste, node-state, diagram-draw-wire, diagram-label, node-box, dirac-verify, numbers-matrix, exercise-choice |
| 4 | Any one-qubit gate from phases | 2 | the circuit is ρ ↦ HρH; its diagram has no H box (so it is made of X/Z phases); choice: Thm 12.14 needs CNOT | (b): a zero angle, why three | circuit-place-gates, gate-x-phase, gate-z-phase, diagram-label, circuit-outputs, dirac-verify, dirac-familiar-pqp, exercise-choice |
| 5 | Deutsch–Jozsa on two bits | 2 | three circuits give 00, 11, 01 with certainty; choice: which is constant | (c): the classical query count | circuit-place-gates, gate-h, circuit-measure, circuit-outputs, circuit-group, circuit-select-copy, circuit-doc-select, numbers-outcomes, exercise-choice |
| 6 | Grover's search on two qubits | 2 | measured outcome is the marked string (10) with probability 1; two choices: the state after the oracle, and λ = 1/2 | — | circuit-place-gates, gate-h, gate-x, gate-z, circuit-control, circuit-measure, circuit-group, circuit-bookmark, amp-follows-bookmark, amp-circles, numbers-outcomes, exercise-choice |
| 7 | A hidden subgroup | 2 | outcome distribution ½|00⟩ + ½|10⟩; choice: H = {00, 01} | (c): one-bit DJ as an HSP (PQP Ex. 12.22) | circuit-place-gates, gate-h, circuit-measure, circuit-group, circuit-outputs, numbers-outcomes, exercise-choice |
| 8 | Graph states | 2 | the circuit is the line-of-3 graph state; the ZX diagram is the triangle graph state with three H's; choice: the order of the CZs | — | circuit-inputs, circuit-place-gates, circuit-control, gate-z, diagram-add-node, node-z-spider, node-hadamard, diagram-legs, diagram-draw-wire, dirac-verify, circuit-show-diagram, exercise-choice |
| 9 | A gate by measurement | 3 | the circuit is the channel ρ ↦ H Z(α) ρ (H Z(α))† for random α (fails without the correction); choice: the X error | (b): what the Amplitude Viewer shows | circuit-place-gates, gate-z-phase, diagram-label, gate-h, circuit-measure, circuit-classical-control, gate-x, circuit-outputs, circuit-inputs, amp-split-outcome, dirac-verify, dirac-familiar-pqp, exercise-choice |
| 10 | Two measurements: X(β) after Z(α) | 3 | the circuit is the channel X(β)Z(α) for random α, β (fails with only the X correction); choice: why the first error also needs a Z on q2 (12.34) | (c): the adapted angle (p. 791) | circuit-place-gates, gate-z-phase, diagram-label, gate-h, circuit-measure, circuit-classical-control, gate-x, gate-z, circuit-outputs, amp-split-outcome, dirac-verify, exercise-choice |

Levels: three ★, five ★★, two ★★★, as in the outline.

**Verification.** A scratch script (`SCRATCH/ch12x/solve.mjs`) builds every starter, grades it, builds the solved state and grades again:
- Every exercise is 0/n on its starter and n/n when solved.
- The proofs in Exercises 1 and 2 are solved with the app's own one-click rewrites:
  - Ex. 1: fuse ×2, then hopf, identity ×2, numbers;
  - Ex. 2: colour, then hh ×2.
- Wrong answers fail:
  - Ex. 9 without the correction;
  - Ex. 10 with only the X correction;
  - Ex. 4 with a bare H gate;
  - Ex. 2 with a Z in place of the CNOT's X.

**Redesigns against the outline (§3, Chapter 12)**
- **1 "Turn a circuit into ZX and simplify it".** PQP's §12.1.1 example needs strong complementarity, which the app lacks. I used CNOT∘CNOT, which fusion, complementarity (hopf) and identity do in six one-click steps. A choice question names the missing rule.
- **3 "An oracle as a box, and phase kickback".** I built PQP's own oracle picture (copy, box f with a matrix in code, XOR, √2) as a diagram rather than a circuit. That keeps it next to Prop. 12.15.
- **4 Euler and universality.** A pure circuit is checked exactly, so a global phase would reject correct Euler angles. The starter therefore has a second, discarded wire, which makes the circuit a quantum process (PQP's Û, where global phases vanish). The statement explains this. The structure is checked through the circuit's generated diagram (no H box).
- **6 Grover.** I followed PQP's construction: an ancilla in |−⟩ (the X-π state), N = 4, one marked string, success with certainty. The diffusion H X CZ X H is −d; the statement and a hint say the sign is invisible after measurement.
- **7 Simon's problem.** f(x) = x₀ on two bits, H = {00, 01}, H^⊥ = {00, 10}. I chose this H so that H ≠ H^⊥ and the student must actually take the annihilator.
- **8 "Build a linear cluster state and a graph state".**
  - The line of three is done as a circuit.
  - The triangle is done as a ZX diagram, because its Def. 9.120 diagram happens to be exactly normalised (the line's needs a factor 1/√2).
- **9–10 MBQC.**
  - Done in the Circuit Editor with measurement and classical control. An Xα-measurement is Z(α), H, measure.
  - Ex. 10 is X(β)∘Z(α): Z(α) first. The outline wrote "Z(α)∘X(β)"; the measurement order fixes which comes first, and I state it explicitly.
  - Ex. 10 is "for every α, β" via symbolic phases and random substitution, not a diagrammatic proof. PQP's own diagrammatic feed-forward proofs (Exercise 12.26, (12.36)–(12.39)) are not set as exercises: they need strong complementarity ((12.38)) and, practically, Simplify (see Gaps).
  - Ex. 10 deliberately lets the student discover PQP (12.34): the X correction alone fails the check.

## 3. Features used

| Feature | Demos | Exercises |
|---|---|---|
| circuit-group | tour, algorithms | 5, 6, 7 |
| circuit-bookmark | tour, algorithms | 6 |
| circuit-measure | tour, algorithms, mbqc | 5, 6, 7, 9, 10 |
| circuit-classical-control | — | 9, 10 |
| circuit-outputs | tour | 4, 5, 7, 9, 10 |
| circuit-inputs | tour, mbqc | 8, 9 |
| circuit-control | tour, gates | 6, 8 |
| circuit-place-gates | — | 2, 4–10 |
| circuit-select-copy | — | 5 |
| circuit-doc-select | — | 5 |
| circuit-show-diagram | tour, mbqc | 1, 8 |
| link-circuit-diagram | tour | 1 |
| gate-h | tour, mbqc | 2, 5, 6, 7, 9, 10 |
| gate-x | tour, gates | 6, 9, 10 |
| gate-z | mbqc | 6, 8, 10 |
| gate-z-phase | gates, mbqc | 4, 9, 10 |
| gate-x-phase | — | 4 |
| numbers-outcomes | tour, algorithms | 5, 6, 7 |
| numbers-matrix | gates | 3 |
| amp-follows-bookmark | tour, algorithms | 6 |
| amp-circles | tour, algorithms, mbqc | 6 |
| amp-split-outcome | mbqc | 9, 10 |
| node-z-spider | gates, algorithms, mbqc | 8 |
| node-x-spider | algorithms | — |
| node-hadamard | gates, mbqc | 8 |
| node-swap | gates | — |
| node-box | algorithms | 3 |
| node-state | algorithms | 3 |
| diagram-copy-paste | — | 3 |
| diagram-draw-wire | — | 3, 8 |
| diagram-label | — | 3, 4, 9, 10 |
| diagram-add-node | — | 8 |
| diagram-legs | — | 8 |
| diagram-rewrite-buttons | — | 1, 2 |
| rewrite-fuse | — | 1 |
| rewrite-hopf | — | 1 |
| rewrite-identity-spider | — | 1 |
| rewrite-numbers | — | 1 |
| rewrite-colour-change | — | 2 |
| rewrite-hh | — | 2 |
| proof-check | gates | — |
| proof-goal | — | 1, 2 |
| proof-edit-step | — | 1, 2 |
| proof-add-step | — | 1 |
| dirac-verify | gates, algorithms, mbqc | 2, 3, 4, 8, 9, 10 |
| dirac-familiar-pqp | — | 4, 9 |
| exercise-choice | — | all |

There are no `new:` ids.

Two existing features carry more weight than their tags suggest:
- Symbolic phases in circuit gates, checked by random substitution, are covered by `gate-z-phase` with `diagram-label`.
- Verifying a doubled circuit against "ρ ↦ …" or a probability distribution is covered by `dirac-verify`.

## 4. Gaps

1. **Strong complementarity (bialgebra) rewrite and named rule.**
   - Wanted by: Ex. 1(c), which is now a choice question; the §12.1.1 worked example ((12.1), (12.2), PQP Ex. 12.2); PQP Ex. 12.8 ((12.9) has a 4-cycle); the proof of Prop. 12.6; (12.38) in feed-forward. (Already outline §5 item 5.)
   - Suggestion: a rewrite in `Rewrites.js`:
     - selection: a Z spider and an X spider joined by one wire, each phase-free;
     - result: the complete bipartite graph of X spiders on the Z's other legs and Z spiders on the X's other legs, with the scalar;
     - also the reverse, matching a K_{2,2} 4-cycle.
   - Plus a RuleBook entry so that strict proofs can name it.
2. **Simplify** (outline §9 item 2).
   - It bit for: PQP Ex. 12.26 and the feed-forward derivations ((12.34)–(12.39)) on generated MBQC diagrams. A 3-qubit pattern's doubled diagram has dozens of nodes, and doing it by hand step by step is impractical, so Ex. 9–10 are checked semantically instead of proved.
   - Suggestion: a "Simplify" button on a proof step that repeatedly applies fuse, identity, hh, colour change toward a graph-like form and π-copy, and appends each rewrite as a recorded step. It could be disabled per exercise.
3. **A grader check of a circuit's contents.**
   - Wanted by: Ex. 2(a) and 4(a). Without one, the student could place a ready-made CZ or H.
   - The workaround: a `diagram` check with `nodes` on the circuit's generated diagram (`"<circuit> · diagram"`, which follows the circuit and is relinked when a workbook opens). It is fragile: it depends on the derived name and on how gates are drawn.
   - Suggestion: a `circuit` check field `gates: { XP: '≥1', H: 0 }` or `only: ['P', 'XP']` counting cells.
4. **An opaque gate in a circuit (an oracle box with a matrix).**
   - Wanted by: Ex. 5–7. Oracles are groups, which a student can expand.
   - Suggestion: a "custom gate" cell type holding a unitary tensor (set in code, or later from the inspector), drawn as a labelled box and generated as a box in the ZX diagram. Alternatively, a `locked` flag on groups for exercises.
5. **Classically controlled phases with a parameter computed from an outcome** (adapting the next angle, PQP p. 791).
   - Wanted by: Ex. 10(c), which is ungraded. The circuit can only do it as an extra classically controlled Z(−2β) before the measurement.
   - Suggestion: a measurement-angle cell `Xα` with a "sign from bit s" option. This is low priority.
6. **No probability-distribution check kind.**
   - Not needed, because a `diagram` check of a measured circuit against "½|00⟩ + ½|10⟩" works.
   - Suggestion: document this in the ExerciseGrader header, where it is not mentioned. It is the natural way to grade algorithms.

## 5. Citations

- Every PQP number cited in the HTML and in the statements is on `SCRATCH/pqp-ch12-notes.md`:
  - sections 12.1–12.3.5;
  - Def. 12.3, 12.23; Props 12.4, 12.6, 12.7, 12.12, 12.15; Remarks 12.16, 12.17; Thms 12.14, 12.29;
  - equations (12.1), (12.2), (12.9)–(12.12), (12.16)–(12.19), (12.26), (12.31)–(12.39);
  - PQP Exercises 12.2, 12.8, 12.9, 12.18, 12.20, 12.22, 12.26, 12.28;
  - Prop. 9.99 (p. 639), Def. 9.120 (p. 657), §7.2.2.
- Figures were checked on rendered PDF pages, e.g. the order of Prop. 9.99's Euler angles (X α, Z β, X γ, bottom to top) and the error spreading in (12.34).
- The book's own exercises are called "Exercise 12.k below" and PQP's "PQP Exercise 12.k", to avoid a clash.
- **Nielsen & Chuang (`nc2010`)** is cited at §1.4.4, §4.2, §4.3, §4.4, §4.5.2, §5.4.3 and §6.1, **by section title only**. I checked the titles against the publisher's table of contents PDF (beckassets …/9781107002173_toc_001.pdf, extracted with pypdf). I have not seen the section texts.
- **New bib entries proposed** (keys used in the HTML; until merged they render as "[? key]"):

```js
deutsch1992: { short: 'Deutsch & Jozsa 1992', authors: 'David Deutsch and Richard Jozsa',
  title: 'Rapid solution of problems by quantum computation',
  journal: 'Proceedings of the Royal Society of London. Series A: Mathematical and Physical Sciences',
  volume: '439', issue: '1907', pages: '553–558', year: 1992, doi: '10.1098/rspa.1992.0167',
  note: 'The Deutsch–Jozsa algorithm.', checked: 'Crossref (doi:10.1098/rspa.1992.0167), 2026-12-03.' },
grover1996: { short: 'Grover 1996', authors: 'Lov K. Grover',
  title: 'A fast quantum mechanical algorithm for database search',
  journal: 'Proceedings of the Twenty-Eighth Annual ACM Symposium on Theory of Computing (STOC ’96)',
  volume: '', pages: '212–219', year: 1996, doi: '10.1145/237814.237866',
  note: 'Quantum search.', checked: 'Crossref (doi:10.1145/237814.237866), 2026-12-03.' },
simon1997: { short: 'Simon 1997', authors: 'Daniel R. Simon', title: 'On the power of quantum computation',
  journal: 'SIAM Journal on Computing', volume: '26', issue: '5', pages: '1474–1483', year: 1997,
  doi: '10.1137/S0097539796298637', note: 'Simon’s problem, the first hidden-subgroup algorithm with an exponential speed-up.',
  checked: 'Crossref (doi:10.1137/S0097539796298637), 2026-12-03.' },
raussendorf2001: { short: 'Raussendorf & Briegel 2001', authors: 'Robert Raussendorf and Hans J. Briegel',
  title: 'A one-way quantum computer', journal: 'Physical Review Letters', volume: '86', issue: '22',
  pages: '5188–5191', year: 2001, doi: '10.1103/PhysRevLett.86.5188',
  note: 'Measurement-based (one-way) quantum computation.', checked: 'Crossref (doi:10.1103/PhysRevLett.86.5188), 2026-12-03.' },
hein2004: { short: 'Hein, Eisert & Briegel 2004', authors: 'M. Hein, J. Eisert and H. J. Briegel',
  title: 'Multiparty entanglement in graph states', journal: 'Physical Review A', volume: '69', issue: '6',
  pages: '062311', year: 2004, doi: '10.1103/PhysRevA.69.062311',
  note: 'Graph states.', checked: 'Crossref (doi:10.1103/PhysRevA.69.062311), 2026-12-03.' },
```

- Notes on these entries:
  - Grover's is a proceedings paper. `formatEntry` treats anything with `journal` as a journal and prints `volume`, so the integrator may want a `booktitle` style for it. With `volume: ''` it prints "…STOC ’96) , 212–219".
  - All five are cited at work level only; I have not read the papers. The "Two notations" MBQC row says that sign conventions for α differ, rather than claiming a particular convention for Raussendorf & Briegel.

## 6. Open questions

1. Ex. 4 and Ex. 2 check structure through the generated diagram's name (`"<circuit> · diagram"`). Is that acceptable until a circuit-contents check exists (Gap 3)?
2. The outline wanted MBQC proved "for every α, β". Ex. 10 checks it numerically, with symbolic phases and random values, not with a diagrammatic proof. Should a PQP Ex. 12.26-style picture proof be added once strong complementarity and Simplify exist?
3. Ex. 5–7 oracles are groups and can be expanded, which gives away f. Is that acceptable, or do you want opaque gates (Gap 4)?
4. The chapter does not build Toffoli or the multiplexor (§12.1.3). Is a ★★ exercise wanted: "Toffoli from CNOTs and T gates, checked against the Toffoli matrix"? The app can grade it today.
5. PQP's (10.xx) rule numbers, cited throughout ch. 12, refer to Chapter 10's summary of the rules. I avoided citing them, since Chapter 10 is being written by someone else.

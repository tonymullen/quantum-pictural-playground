# What chapters 6–13 wanted from the Playground

These are the capabilities the drafts of chapters 6–13 wanted and the app does not have yet. They were collected from each chapter's drafting report (December 2026). Each chapter designed around its gaps: an ungraded part, a multiple-choice question, or a proof step checked with numbers instead of a named rule. So the drafts work today, and each item below would let an exercise be checked or done the way PQP does it.

Items are grouped by area and ordered by how many chapters asked for them. "Wanted by" lists the exercises, by chapter and number.

For which app features the textbook does and doesn't use, see [feature-coverage.md](feature-coverage.md).

**Status, 11 December 2026.** Part II (the PQS chapters) built what it needed as it went, and several items below were done along the way or since; each is marked **Done** or **Partly done** where it stands. Still open: 1.1, 1.2, 1.3 (Bloch), 1.5–1.9, 1.11–1.13, 2.3, 2.5–2.9, 3.1–3.6, 3.7 (Dirac labels), 3.8–3.16, and build tooling item 1.

---

## 1. Grader checks (`js/core/ExerciseGrader.js`)

| # | Missing | Wanted by | Suggested design |
|---|---|---|---|
| 1.1 | **A check for mixes and superpositions** (Mix & Superpose Editor) | 6.4, 6.6; 7.7 (ΣEᵢ = 1); 8.7(c); 9.7(d); 10.2(e); 13.2–13.4 | Let `diagram`/`matrix` checks find documents of kind `'sum'` and evaluate them with `SumDocument.evaluate()` (its `{ tensor, kinds }` is already the doubled form `SyncController.check` reads). Add optional `mode`, `terms`, `record`, `params` fields. |
| 1.2 | **Checks on doubled diagrams and processes** (`numbersOf` returns null when `ir.doubled`) | 6.3, 6.5, 6.7; 8 (causal cq-maps, decoherence a projector); 10.7; 13.8 | `matrix` reads ρ for a doubled state and the doubled matrix for a process: `is: ['causal']`, `purity`, `rank`, `bloch: [x, y, z]`, `separable` (two qubits, PPT). |
| 1.3 | **Outcome probabilities and Bloch vector checks** (**Partly done:** an `outcomes` check reads the outcomes of measuring every qubit of a Clifford circuit's state: its support, count and marginals, PQS §5.4. Still wanted: probabilities for any state, and a Bloch-vector check.) | 7.1, 7.9, 7.10 (now checked through density-operator formulas, which work but give opaque feedback) | `{ kind: 'outcomes', doc, probs }` from the Numbers Editor's classical-outcome computation; `{ kind: 'bloch', doc, vector }`. At least, document the formula trick in the grader header (12 used it for algorithms). |
| 1.4 | **What a circuit contains** (only the column count and ⊗ order are checkable) | 6.7 (no measurement); 7.3 (the CNOT makes the mixture); 12.2, 12.4 (no ready-made CZ or H) | **Done:** the `diagram` check takes `gates: { X: 3 }` (at least that many of each gate), `only` (the gate ids allowed; leaving out `measure` forbids measuring), `maxGates`, `adjacent`, `maxControls`, `maxToffolis`, `controlledGates` and `maxT` (PQS ch. 4, 10, 11). |
| 1.5 | **Locality: who acts on which qubits** | 10.9 (one CNOT can make the Bell pair directly and pass); 13.6 (LOCC) | `circuit` field `parties: [[0, 2], [1]]`: no quantum gate across parties; classical controls may cross; optional `meet` qubits that are measured. |
| 1.6 | **Constrained witness proofs** (any concrete ≠ solves a witness goal) | 8.1(b), 8.3(c), 8.9(c), 8.10(c); 10.10(c); 11.9 (uses a `proof` check with `first` to pin D₁) | Lock D₁, and fix D₂'s pieces (`nodes`, as in the `diagram` check, or a named target). |
| 1.7 | **A formula in a particular notation** | 6.3, 6.6; 10.5 | `formula` field `notation: 'familiar' \| 'pqp'` (`evalProcess` already reports the notation). |
| 1.8 | **A goal step done by a named rule, or with given pieces** | 9.4–9.6 (insist on rewrites, not a hand-drawn step); 11.7 (`stepHas` for the lines of a contradiction) | `goal` field `stepUses: ['hopf']`, read from the recorded `ops` of the student's steps; `stepHas` over every line of a contradiction. |
| 1.9 | **Goal proofs with no middle step** (`minSteps` can't be 0) | 10.10(a) (redesigned) | Allow `minSteps: 0` when the single step names its rule. |
| 1.10 | **Equal up to a number** in `diagram` checks | 13.7 | **Done:** `upToScalar: true` (beside `upToPhase`, a global phase only), in both the `equals` and `sameAs` forms. Exercise 13.7(b) uses it; its question (b) still asks for the factor i√6/4. |
| 1.11 | **Schmidt rank across any cut** (`schmidtRank` is two-qubit only) | 13.7, 13.8 | `schmidtRank: { cut: k, rank: r }` via `schmidtCoefficients(T, k)`. |
| 1.12 | **Spectrum and majorisation** | 13.4 (worked around with diagonal states) | `{ kind: 'spectrum', doc, majorises?, majorisedBy?, entropy? }`. |
| 1.13 | **Formula checks for every basis input** (inputs must now be left open) | 8.4, 8.5 | A check option to evaluate over all basis inputs. |

## 2. Rewrites and named rules (`Rewrites.js`, `RuleBook.js`)

| # | Missing | Wanted by | Suggested design |
|---|---|---|---|
| 2.1 | **Strong complementarity (bialgebra)** (**Done:** the `bialgebra` rewrite, both ways, for any number of legs: PQP Thm 9.70, (9.74); PQS (sc).) | 9.9 and the §9.3 demo; 10 (the (10.58) step); 12.1(c), the §12.1.1 example, PQP Ex. 12.8, (12.38) | A K₂,₂ ⇄ two-spider rewrite: two phase-free Z and two X spiders, each Z joined to each X by one wire, become one X carrying the Z's outside legs joined to one Z carrying the X's; and back. RuleBook entry `bialgebra`, ref PQP (9.64), Thm 9.70; later K_{m,n} ((9.74)). (Also curriculum-outline §5 item 5.) |
| 2.2 | **Spider rewrites on white dots** (fuse, identity and copy only act on Z/X spiders) | 8.1–8.3, 8.5–8.7, 8.9, 8.10: every dot step is drawn by hand | **Done:** two joined white dots fuse over a thin or a thick wire, each leg keeping its thickness (Thm 8.34, 8.72); a dot with one thin leg in and one out is a wire (a thick one is decoherence, and is not offered); a basis state or effect copies through a dot, each copy as thick as its leg. The chapter 8 exercises still draw these steps by hand; they could now use the rewrites. |
| 2.3 | **Measuring kills a phase; bastard-spider fusion** | 9.1(c), the phases demo | Let `fuse` join a thick Z spider and a white dot; drop the phase when a leg of the result is thin (PQP (9.15)/(9.17), Thm 9.11). |
| 2.4 | **Strict proofs with spider rules** (all spider rules are `theory: 'linear'`, so strict mode excludes them) | 8 (dot proofs); 9.4–9.6; 11.6–11.8, 11.10 (fusion and complementarity also hold in relations and spek, §11.2, so the locality argument of §11.1.3 should be checkable strictly) | **Done (the software):** a strict proof accepts fusion, identity and complementarity applied to phase-free spiders or white dots, which hold in every theory with spiders (relations, spek; PQP §11.2); with phases, which add by other arithmetic in other theories, they stay linear-only. The Rule Reference marks them “every theory, for phase-free spiders”. The listed exercises have not been switched to strict proofs. |
| 2.5 | **Causality and discarding rules** | 6.5, 6.8, 6.9(b); 10.7, 10.10 | RuleBook `causal` (Φ followed by discards on all outputs becomes discards on its inputs, under the assumption), `discard-pure` (⏚ after a normalised pure state is 1, (6.15)), `undouble` (a thick piece into its thin pair, making (6.33) strict); one-click rewrites for the first two. |
| 2.6 | **Unfuse / split a phase; insert an identity spider** | 9.6, 9.10 | "Split phase" (a spider becomes two joined spiders, the phase on one) and "Insert identity spider" on a wire. |
| 2.7 | **Simplify** | 12 (PQP Ex. 12.26, (12.34)–(12.39): MBQC diagrams of dozens of nodes, so 12.9–12.10 are checked semantically) | A step button that applies fuse, identity, hh, colour change and π-copy toward graph form, recording each rewrite as a step; can be disabled per exercise. (Also curriculum-outline §9 item 2.) |
| 2.8 | **Anti-spiders (W)** | 13.8–13.10 (fusion (13.38), explosion (13.40), copying, checked numerically only) | A W-spider node of any arity with the matrix of (13.36); rules for anti-spider fusion, explosion and λ copying. |
| 2.9 | **Assumptions: controlled unitary, spider family** (only unitary, isometry, causal, non-zero today) | 8.4–8.6, 8.8 (PQP's symbolic protocol proofs (8.84)–(8.94); done with concrete circuits instead) | An assumption `controlled-unitary` checked by random substitution over such maps. |
| 2.10 | **Citing a theorem as a given** | 6.9 (Prop. 6.80) | **Done, simply:** a hypothesis can carry `by` ("from H₁, by PQP Prop. 6.80"). It is listed under **So:**, not with the suppositions, and the summary names only what is supposed. As in PQP, the cited result is trusted, not checked; checking that it applies would need results stated as rules with conditions. |

## 3. Editors

| # | Missing | Wanted by | Suggested design |
|---|---|---|---|
| 3.1 | **Typing a matrix into a box, state or effect** | 7.7, 7.9 (a general POVM, e.g. the SIC of §7.4.2); 13.8–13.10 (W, anti-spiders, λ states, now set in code) | An inspector "Matrix…" field that parses rows of complex numbers (or a Dirac expression) into `node.tensor`, with a shape check against the legs. (curriculum-outline §5 item 7.) |
| 3.2 | **An X-coloured (grey) classical spider** | 9 (PQP's doubled teleportation (9.60)–(9.62), BB84); 10.4(b), §10.2.3.3 | A basis option on the white dot (Z / X / Y), with fusion and the golden rule (9.53) by typing. Today an X measurement is Ĥ then a white dot. |
| 3.3 | **Measure and keep (non-demolition) in the Circuit Editor** (a measured wire is classical; only controls may follow) | 7.3 (the outline's H–measure–H); collapse; parity and Bell measurements; 9.7 (an eavesdropper copies with a CNOT instead) | A "Measure (keep)" gate, the dot q → (q, c), adding a classical sub-wire under the qubit. |
| 3.4 | **Hiding answers in exercises** (Generate and Numbers show the answer outright) | 7.10 (tomography); 12.5–12.7 (an oracle group can be expanded) | A per-exercise "hide" flag (no Generate, no Numbers for a named document), or a locked group / opaque custom gate holding a unitary. |
| 3.5 | **Spectrum and entropy of a mixed ρ** (Numbers shows ρ, rank and purity, not its eigenvalues) | 13.4; PQP Thms 13.25, 13.35 | In `NumbersView._process` for a state: eigenvalues of ρ/tr ρ and the von Neumann entropy; optionally majorisation partial sums for two linked states. |
| 3.6 | **The maximally mixed state as ⏚ turned over** (`flipNode(discard, 'adj')` still evaluates as an effect with 2 inputs; likely a bug) | §13.2's pictures of (13.3) (a white dot with one thick leg is used instead) | Support the adjoint of discard as the state Σ\|i⟩⟨i\|, perhaps with the 1/D for the normalised state. |
| 3.7 | **Y-basis states** (\|±i⟩ are not labels or circuit inputs) (**Partly done:** \|+i⟩, \|−i⟩ and \|T⟩ are circuit inputs, PQS ch. 6. Still wanted: Dirac labels.) | 7, 9.3 (built as Z(π/2) phase states), PQP Ex. 9.54 | Labels `+i`/`-i` in Interpret/DiracEval and circuit I/O. Pedagogically optional: PQP builds them from phases. |
| 3.8 | **A family of branches {Φᵢ}ᵢ** (only one branch at a time, or the dot form) | 7 (PQP's measurement notation) | A "Branches over i" mode like Σ over without the sum, with a probability per i; or document the dot as the standard form. |
| 3.9 | **Adaptive measurement angles** | 12.10(c) (ungraded) | A measurement-angle cell Xα with "sign from bit s". Low priority. |
| 3.10 | **Outcome bars for an all-classical state** (one measured qubit shows only ρ's diagonal) | 6.2 | Show the probability bars whenever every output is classical. |
| 3.11 | **A noise map as one piece** | 13 ((13.4) only as a mix of whole states) | A mix whose terms are processes, or a depolarize(p) gate. |
| 3.12 | **Empty steps in starter circuits** (empty steps are dropped) | 8.4 (the statement says to insert a step) | An explicit empty-step option for starters. Minor. |
| 3.13 | **LaTeX shorthands** | 6 (`\frac34` in Dirac input); 11.4, 11.5 (`\frac{\pi}{2}` as a spider phase is read as a symbol; statements say type `π/2`) | Accept `\frac34` in DiracParser, and `\frac{a\pi}{b}`, `\tfrac` in `Phase.parse`. |
| 3.14 | **Other process theories: relations and Spekkens’ toy theory** (the Playground computes only with complex matrices) | 11.8–11.10 (choice questions instead) | A process-theory switch for the evaluator: Boolean matrices (OR/AND) with relational spiders; spek’s system as two bits with six allowed supports. |
| 3.15 | **Checks are slow on spiders with many legs** (a 12-input X spider fed by states: about 7 s per check; 10 legs 0.3 s; 8 legs 17 ms) | 11.6 (designed around: three-leg scenario spiders, hints to disconnect early) | Contract spiders by their basis structure (a spider is a sum of two terms) instead of as dense tensors. |
| 3.16 | **The PQP form of a process with a classical symbolic state** (e.g. a thin state p into an encoding dot) is not written | 8 (§8.1.3, Ex 8.7 diagrams: Generate offers no formula for these) | The writer put the classical number inside the hat (doubling it); it now checks symbolic candidates and offers none rather than a wrong one. Writing the right form needs the Kraus diagram to remember which pieces were thin, and put them outside the hat: Σⱼ ⟨j\|p⟩ \|ĵ⟩. |

## 4. Build tooling

- `demo-kit.mjs` has no `forAll` option for `proof()`; ch07.mjs defines a local helper. Move it into the kit.
- **Done:** `CircuitDocument.groupSteps` uses a time-based random id, but the demo build now renames every id to a stable one, so built JSON is the same from build to build.
- **Fixed:** `circuit()` placed cells one at a time, and the editor drops empty steps after each edit, so cells after a gap slid into different steps (found by the chapter 9 draft). It now places them in one edit. No chapter relied on the old behaviour.

## 5. Corrections made to the app while integrating

These came out of building and testing chapters 6–13. Each is covered by the unit tests, which now pass (936).

- **Formula generation (Dirac editor’s Generate).** The new chapters' diagrams exposed four bugs; every generated formula in all 171 workbooks now verifies against its diagram:
  - A symbolic diagram that is 12 wires wide at some height made Generate build 4096 × 4096 matrices to check its layered formula, exhausting memory (a frozen tab in the app). The layered form is now written only up to 10 wires wide.
  - Entries such as (1 + √2)/4 were printed to four decimals, and the formula then failed to verify. Numbers (p + q√2)/d are now written exactly, and anything else with enough digits to verify.
  - A complex multiplier was printed without brackets: (1/√2 + i/√2) · H read as 1/√2 + (i/√2 · H). Multipliers that are sums are now bracketed.
  - The PQP form of a process with a classical symbolic state was wrong (gap 3.16). Symbolic process formulas are now checked by random substitution before they are offered.

- The Rule Reference and the one-click rewrites cited wrong PQP numbers for six spider rules. (8.1), (8.2), (8.4), (9.2), (9.3) and (9.4) are equations about other things: dense coding, complementarity's core equation, and unbiasedness. They now cite:
  - fusion: Thm 8.34 (8.42), with phases Thm 9.15 (9.19);
  - remove identity (spider): (8.39);
  - copy state: (8.21), Prop. 9.68 (9.73);
  - colour change: (9.125);
  - π-copy: Prop. 9.116 (9.119);
  - disconnect: (9.30).

  Each was checked against the PQP text and the chapters' citation sheets.

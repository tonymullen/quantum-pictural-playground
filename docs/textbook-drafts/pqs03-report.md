# Report: Part II, Chapter 3 — The ZX-calculus (PQS ch. 3)

Files: `frontend/textbook/pqs03.html`, `frontend/tools/textbook/pqs03.mjs`, citation sheet `SCRATCH/pqs-ch03-notes.md`.
Verified: `node tools/build-demos.mjs --only S3 --out SCRATCH/build-pqs03` passes with no warnings (12 demos, 11 exercises).
A scratch script (`SCRATCH/s3/verify.mjs`) builds every exercise, solves it the way a student would (rewrites for the goal
proofs, circuits and diagrams for the others) and grades it: every check fails on the starter and passes when solved.
`node tests/run-node.mjs`: 1349 passed, 0 failed. It also reports "stamps out of date" for every page (pqs03 included). That comes from
the shared files others changed in the tree (chapters.js, features.mjs, …); `node tools/stamp-assets.mjs` fixes it and is the integrator's job.

## 1. Summary

The chapter covers PQS §3.1–§3.4:
- ZX-diagrams: spiders, building diagrams, tensor networks, only connectivity matters, scalars and ∝, conjugate/transpose/adjoint, Hadamard, universality.
- The seven rules of Figure 3.1 under PQS's names, each shown as a Proof Editor step, with a table that maps each one to its Playground rewrite.
- The four §3.3 applications.
- §3.4.1, post-selection, through the diagram readings. Circuit-like diagrams and Algorithm 3.4.3 (§3.4.2) only summarized.
- Left out: the starred §3.6. The chapter points to Part II's Chapters 4 and 5 for extraction and does not duplicate them.

Diagram readings (⇢▤) are used in four places:
- Tour: the CNOT from spiders, read as drawn, chance ½.
- §3.3.1: the injection's outcome 0 after (sp)+(id), the input's Z spider plugged into |T⟩ through a cap. Read with Measure and correct, it stays post-selected, because two outcomes need S, not a Pauli.
- §3.3.2: the snake, all three readings. Measure and correct gives the teleportation circuit, deterministic.
- §3.3.3: PQS's simplified diagram read back as a short circuit with no post-selection.
- §3.4: the Bernstein–Vazirani oracle (3.88) read as drawn: 6 qubits, chance ¼.

Other decisions:
- All Diagram Editor panels open in `orientation: 'circuit'`, matching Ch. 2's conventions box ("Part II's workbooks open that way").
- `order: 13.3` in the module, between Part I (13) and pqs04 (14). Adjust as you like.

## 2. Exercises

| # | Title | Level | Machine-checked | Not checked | Features |
|---|---|---|---|---|---|
| 3.1 | Spiders as matrices | ★ | diagram: X(π) 2→1 (exact formula); 3 choices (PQS Ex. 3.2 map; Ex. 3.1 ranks) | — | node-x-spider, diagram-add-node, diagram-spider-legs, diagram-label, diagram-draw-wire, numbers-linked, numbers-matrix, numbers-properties, exercise-choice |
| 3.2 | Numbers from spiders | ★ | diagram = −1 and = ½, with `nodes` forbidding number pieces, boxes, states, effects (PQS Ex. 3.5 a, c) | — | node-z/x-spider, diagram-add-node, -spider-legs, -label, -draw-wire, numbers-linked, numbers-matrix |
| 3.3 | Conjugate, transpose, adjoint | ★ | matrix checks op conjugate/transpose/adjoint of ψ = (|0⟩+i|1⟩)/√2; choice (ψᵀψ = 0, ψ†ψ = 1) (PQS Ex. 3.6) | — | node-z-spider, node-scalar, diagram-conjugate/-transpose/-adjoint, numbers-*, exercise-choice |
| 3.4 | Which qubits are entangled? | ★ | 2 choices (q1, in |+⟩) | (a) the ZX simplification itself (PQS Ex. 3.17) | link-circuit-diagram, diagram-orientation, amp-list, amp-wires, amp-entangled-note, exercise-choice |
| 3.5 | An X through a CNOT | ★★ | goal proof (π-copy, fuse; the step into the goal is unfusion) | — | proof-goal, proof-check, rule-picopy, rule-fuse, diagram-rewrite-buttons, proof-rule-note |
| 3.6 | Hadamards turn a CNOT round | ★★ | goal proof ((cc), (hh)); choice | — | proof-goal, rule-colour, rule-hh, … |
| 3.7 | Two CNOTs and a swap | ★★ | goal proof: one (sc) backwards, PQS (3.59); choice on (3.60) | — | proof-goal, rule-bialgebra, rule-deform, diagram-select-move, … |
| 3.8 | Bernstein–Vazirani, by copying | ★★ | goal proof ≈ (copy |−⟩ through the X spider, fuse ×4); 2 choices | — | proof-goal, proof-relation, rule-copy, rule-fuse, … |
| 3.9 | Another Euler decomposition | ★★★ | goal proof ≈: X(π/2)Z(π/2)X(π/2) ∝ H via (cc)×3, (eu) backwards, (hh) (PQS (3.84), Ex. 3.16) | — | proof-goal, proof-relation, rule-colour, rule-hh, rule-euler, … |
| 3.10 | Magic state injection | ★★★ | circuit channel = ρ ↦ TρT† with `maxT: 1` (|T⟩ prepared in the starter); 2 choices | — | circuit-measure, circuit-classical-control, gate-s, gate-t, circuit-outputs, numbers-process, … |
| 3.11 | Teleportation, read and built | ★★★ | 2 choices on the readings (as drawn ¼; why a box f blocks Pauli corrections); circuit channel = ρ ↦ ρ for PQS's layout (CNOT q1→q0, Z then X) | — | circuit-diagram-reading, circuit-reading-taut, circuit-reading-corrected, node-cup, node-cap, circuit-measure, circuit-classical-control, … |

Design notes:
- Goal proofs: the step into the given goal needs a rule note when it isn't a pure redraw. The hints say what to write ("Only connectivity matters", "Fuse spiders, backwards").
- Exercise 3.8 was first "build the BV oracle from CNOTs". Part II Ch. 2 (being drafted at the same time) has exactly that exercise (s = 110), so I replaced mine with the ZX proof of PQS §3.3.4.
- PQS Ex. 3.8 (three CNOTs make a swap) was not used: it needs "two CNOTs cancel", which is Part II Ch. 4's Exercise 4.4. Exercise 3.7 does (3.59) instead and asks about (3.60) in a choice question.
- PQS Ex. 3.7 ("trapped π") is not used: its figure is missing from the text and would have had to be reinvented.

## 3. Features used

All ids exist in features.mjs; no `new:` ids.

Demos:
- tour: node-z/x-spider, diagram-spider-legs, diagram-orientation, numbers-linked, numbers-matrix, rules-reference, circuit-diagram-reading
- spiders: + diagram-label, diagram-doc-select, numbers-tensor
- fusion: proof-check, proof-rule-note, rule-fuse, rule-identity, rule-colour, link-circuit-diagram, rules-reference
- copy: rule-copy, rule-picopy, rule-fuse, proof-edit-step, proof-doc-select
- color: rule-colour, rule-hh, gate-h, circuit-control
- sc: rule-bialgebra, rule-hopf
- euler: rule-euler, numbers-matrix
- magic: circuit-measure, circuit-classical-control, gate-t/s/h, circuit-outputs, numbers-process, proof-edit-step, proof-relation, circuit-diagram-reading, circuit-reading-corrected, node-cap
- teleport: node-cup/cap, circuit-diagram-reading, circuit-reading-taut, circuit-reading-corrected, circuit-measure, circuit-classical-control, rule-colour, rule-fuse, rule-identity-region
- entangle: amp-list, amp-wires, amp-entangled-note, diagram-orientation, circuit-diagram-reading
- bv: circuit-inputs, amp-list, rule-fuse
- postselect: circuit-diagram-reading

Exercises: see the table above.

## 4. Gaps

1. **No unfuse rewrite.** PQS uses (sp) from right to left constantly. Where needed (demo 3.3; Exercise 3.5's step into the goal) it is drawn by hand and checked with numbers.
   - Suggestion: a rewrite "Unfuse spider" on a selected spider. Dialog: which legs and how much phase move to the new spider, defaulting to "the phase onto a new one-in-one-out spider on a chosen leg".
2. **No Boolean phase variables.** PQS writes measurement outcomes as aπ with a ∈ {0, 1}. Proof `forAll` variables only instantiate state/effect labels, and phase symbols get random real values. So the teleportation and injection proofs are shown for the outcome a = b = 1 only.
   - Suggestion: let `forAll` variables also instantiate phase labels (aπ, aπ/2, (−1)^a π/4), checking each assignment, as `instantiate` does for labels.
3. **Identity removal for a two-legged phase-free spider whose legs are both outputs (a cup) or both inputs.** PQS (id) applies by Remark 3.2.2; the Playground's rewrite needs 1 in, 1 out. Likewise fusion through a cup node is not available. Teleportation's last step therefore uses "Remove identity" on a selection (identity-region).
   - Suggestion: treat two-legged spiders orientation-free in `identity`, and allow `fuse` across a cup/cap between spiders.
4. **π-copy needs X(π) with one input and one output.** It does not fire for a two-legged X(π) whose legs are both inputs (injection, after fusing the outcome), so that step is drawn by hand.
   - Suggestion: match on leg count, not direction.
5. **Measure-and-correct only searches Pauli corrections.** It can't find the S correction of magic state injection (used in the text as a teaching point). Its note says "not a Clifford gate", which is inaccurate when the needed correction is Clifford but not Pauli.
   - Suggestion: reword the note to "no Pauli correction exists"; optionally search single-qubit Clifford corrections.
6. **Figures are always drawn time-up (book.js `canvasFor` uses ORIENTATIONS.pqp).** Part II text has to say "read from the bottom".
   - Suggestion: a `data-orientation="circuit"` attribute on `qpp-figure`.
7. **RuleBook's `copy` rule has no `pqs` tag**, so the Rule Reference search `pqs` doesn't list it.
   - Suggestion: `pqs: 'sc'` with a note (state copy is the arity-0 case of (sc), PQS §3.2.4.3; Figure 3.2 labels it (sc)).

## 5. Citations

- Every PQS number cited in pqs03.html and pqs03.mjs is on `SCRATCH/pqs-ch03-notes.md`, verified in ch03.txt and on the rendered PDF pages.
- Printed pages = PDF − 10.
- (3.8)'s label isn't in the PDF text layer; it is confirmed from the HTML text.
- No other works cited; no new bib entries.

Facts the integrator should know:
- **PQS has no rule named (c).** The brief and Ch. 2's conventions box list "(c)". PQS's Figure 3.1 has exactly (sp), (cc), (π), (sc), (id), (hh), (eu). State copy is called the "state-copy rules" and is the n = 0 / m = 0 case of (sc) (§3.2.4.3); Figure 3.2* labels it (sc). Please drop "(c)" from pqs02.html's conventions box.
- PQS Example 3.2.3's printed text labels π-copy "(sc)". This is a slip; I use (π).
- PQS (3.26)'s 1/√2 is a Z and an X spider joined by **three** wires (checked on the figure; the Playground agrees: two wires give 2).

## 6. Open questions

1. Twelve demos is more than pqs04/05 have (4 each), but PQS ch. 3 is 65 pages. Should 3.3–3.6 (one rule each) merge into one "rules" demo?
2. pqs04's §4.2 re-introduces (sc) as if new ("the rule Part I met…"). With Ch. 3 in place it could say "from Chapter 3". The integrator is already trimming Ch. 4's opening.
3. Exercise 3.4 leaves the ZX simplification ungraded (the choices are checkable from the Amplitude Viewer alone). Is a goal proof wanted? The final diagram has a GHZ spider and a lone spider, so the goal is easy to state, but the proof is long (~15 steps).
4. Order value `13.3` vs whatever Ch. 2 uses: please align.

## Revision (December 2026): new app features

The draft was revised to use the features that fill gaps 1–5 and 7. Others' edits to pqs03.html were kept (the duplicate `<body>` removed, `data-figure-orientation="circuit"`, and the adjusted captions).

- **Unfusing (gap 1).** Demo 3.3's last step is now the rewrite `unfuse-legs`. The proof starts from a copy of the circuit's diagram with Wire pieces on its open legs (`withWires`), so an open leg can be selected.
- **Exercise 3.5.** Its given and goal diagrams carry Wire pieces too. The student does π-copy, fuse, then Unfuse these legs (minSteps 3). The statement and hints explain how.
- **Outcome variables (gap 2).** Both proofs are now for every outcome, as PQS writes them, using `forAll`:
  - Teleportation, proof "Teleportation (PQS §3.3.2)": a, b. The Bell pair is a Z spider that (id) bends into a cup, and the final fusion runs along the bent wire. The only hand steps are 2bπ → 0 and 2aπ → 0, because the rewrites do not know that a is a bit.
  - Magic state injection, proof "Magic state injection (3.86)": a. (π) stays a hand step, checked for a = 0 and 1, because π-copy does not accept X(aπ). It writes PQS's π/4 − aπ/2.
- **Measure and correct (gap 5).** The injection reading is now deterministic and shows the classically controlled S. The demo checks that, and the text now makes PQS's point: the correction is Clifford but not Pauli. Exercise 3.11(b)'s option and explanation now mention one-qubit Clifford corrections (checked: with a box f the cap stays post-selected; with H it is corrected).
- **Text.**
  - The sentence saying unfusing is missing is gone. The rules table and summary name the unfuse rewrites.
  - The §3.3 intro explains outcome variables.
  - The magic and teleportation paragraphs and captions are updated. The teleportation caption keeps the orientation wording.
- **Feature ids.** `rewrite-unfuse`, `proof-outcome-phases`, `proof-for-all`, `rewrite-fuse`, `rewrite-identity-spider` added where used.
- **New app bug found (not fixed, app code):** `bendsBetween` in js/editors/DiagramEditor/Rewrites.js compares two lists of nodes with `.join()`. Both sides become "[object Object],[object Object]", so every cup or cap counts as lying between any two spiders.
  - Effect: fusing two wire-joined spiders anywhere in a diagram that has a cup also drops that cup's wires. The rewrite's own check then refuses it ("Different shapes…").
  - Fix: compare ids, e.g. `.map(n => n.id).sort().join()` on both sides.
  - Workaround here: the teleportation proof draws the Bell pair as a Z spider and only makes it a cup by (id) after Alice's fusions are done.
- **Verified.**
  - `build-demos --only S3` clean.
  - The solving script: every check fails on its starter and passes when solved.
  - `stamp-assets`: up to date.
  - `tests/run-node.mjs`: 1388 passed, 0 failed.

### Revision 2: no hand-drawn steps left

- With bendsBetween fixed, teleportation's Bell pair is a cup from the start, as PQS draws it.
- Fusion now reduces 2aπ to 0 in proofs with outcome variables, so teleportation is all rewrites: cc, sp, sp through the cup, id, sp, sp along the bent wire, id.
- Magic state injection's (π) step is the π-copy rewrite on X(aπ). It gives Z(−aπ/2+π/4), and a fusion through the resulting cap follows.
- `pqs03.mjs` calls `setProofLookup(id => DocumentStore.get(id))`, so rewrites see a proof's "for all" variables when the module is loaded outside the build too.
- Text updated:
  - the §3.3 intro now says the rewrites know a is a bit;
  - the magic paragraph notes that π-copy does both cases at once;
  - the teleportation caption describes the Bell pair as a cup.
- Feature tags: proof-edit-step dropped from the magic and teleportation demos; rule-picopy and rewrite-pi-copy added to magic.
- Verified:
  - build clean;
  - solving script: starters fail, solved states pass;
  - stamps up to date;
  - tests 1392 passed, 0 failed.

# Report: Part II, Chapter 2 — The quantum circuit model (PQS ch. 2)

Files:
- `frontend/textbook/pqs02.html`
- `frontend/tools/textbook/pqs02.mjs`
- `SCRATCH/pqs-ch02-notes.md` (citation sheet)
- this report

Verification: `node tools/build-demos.mjs --only S2 --out SCRATCH/build-pqs02` passes with no warnings (7 demos,
10 exercises). A scratch script (`SCRATCH/pqs02work/solve.mjs`) built a solved state for every exercise and ran
`gradeExercise`: every check passes when solved, and the wrong variants fail as intended (a product state, AB instead of
BA, tracing the first leg of CNOT instead of the second, a Toffoli or s = 101 in Bernstein–Vazirani). The HTML's demo
ids, exercise ids and figure names all match the build. `node tests/run-node.mjs`: 1349 passed, 0 failed. Its stamp
check reports "stamps out of date" for **every** page (index.html, all of ch03–ch13, all pqs pages, pqs02 included).
That comes from the uncommitted edits already in the tree (`textbook/js/chapters.js` and others), not from this chapter;
`node tools/stamp-assets.mjs` (the integrator's job) clears it. pqs02.html's head is a copy of pqs04.html's, title changed.

I could not look at the chapter page or the demos in a browser: starting a local web server to serve the scratch build
was refused by the permission system. The figures and the "As a tensor" claims were checked in code instead
(TensorArray.js, NumbersView.js, and `entryAt` on the actual tensors), but nobody has seen them on screen.

## 1. Summary

The chapter opens Part II without assuming Part I: a lead introducing PQS, a short marked aside for Part I readers, the
**Conventions in Part II** box (adapted from pqs04.html: time →, ∝ via Remark 2.3.1, PQS rule names from Chapter 3,
Compilation (PQS), q0 first with Qiskit order as an option, and a new line saying the book's figures are drawn time-up),
and a short tour (panels and editor menu groups, Circuit Editor, generated diagram, Numbers Editor, Amplitude Viewer, workbooks).

Then:
- §2.1.1–2.1.3 in brief (Hilbert spaces, Dirac notation, kinds of map), with a Two notations box.
- **§2.1.4 is the core.** The tensor product, the Kronecker product, then tensors as indices on wires. An insight box,
  "Two ways to count", takes apart the word *dimension*: number of legs = number of axes; each leg's dimension = its
  axis's length (2 for a qubit); the vector space's dimension = the product, 2ⁿ. It cites PQS's p. 30 remark (two
  indices of dimensions n, n′ carry the data of one of dimension nn′) as the bridge, and §2.6's "one- and
  two-dimensional array" as the other sense of the word. Then a walk through the Numbers Editor's As a tensor: summary
  line, leg chips, nested grids, hover-to-index on the diagram, Array/Flattened. It goes through four examples: a ket,
  a two-qubit state (2 × 2), a gate, and CNOT (four axes).
- §2.1.5 sums. §2.1.6 tensor networks: the interchange law as a figure (proof), (2.6) redrawn with a cup and a cap,
  only connectivity matters, swap, partial trace. §2.1.7 cups and caps: (2.9)–(2.11), the cup's array as the bent
  identity, and the yanking proof as a figure.
- §2.2 SCUM, states and global phase, the Bloch sphere, unitaries as rotations, the Born rule.
- §2.3 classical gates, Paulis, phase gates, H, controlled gates, universality, circuit notation, and a "one circuit,
  three readings" box.
- §2.4–2.5 in one section: Bernstein–Vazirani with a demo, then big O and P/NP/BPP/BQP.

Left out: the starred §2.7. I also left out §2.2.3's Schrödinger equation (a one-line mention), Simon's problem (one
sentence) and the details of §2.5.1–2.5.2. Nothing introduces ZX spiders. The tour says only that the generated diagram
draws a CNOT as two colored dots, which Chapter 3 explains.

## 2. Exercises

| # | Title | Level | Machine-checked | Not checked | Features |
|---|---|---|---|---|---|
| 2.1 | Counting legs, counting numbers | ★ | 3 choice questions (axes and numbers; tick-all: one leg of dim 8 *and* three legs of dim 2; reading an entry by hovering) | — | numbers-tensor, numbers-linked, link-hover, exercise-choice |
| 2.2 | A gate is a two-axis array | ★ | 2 choice questions (entry 0·1 of Y = −i; when Array and Flattened differ) | — | numbers-tensor, numbers-linked, link-hover, exercise-choice |
| 2.3 | Product or entangled | ★★ | `matrix` schmidtRank 2 on the circuit; choice: which 2 × 2 array is a product | — | circuit-place-gates, circuit-control, gate-h, gate-x, numbers-tensor, numbers-linked, exercise-choice |
| 2.4 | CNOT has four axes | ★★ | 3 choice questions (tick-all: which entries are 1; which legs index the outer grid; flattened row/column) | — | numbers-tensor, numbers-linked, link-hover, node-box, exercise-choice |
| 2.5 | Plugging is summing | ★★ | `diagram` equals BA with `nodes: {morphism: [A, B]}`; 2 choice questions (where the 12 numbers went; which sum is BA[1,0]) | — | diagram-draw-wire, node-box, numbers-tensor, numbers-linked, numbers-matrix, exercise-choice |
| 2.6 | Yanking a snake | ★ | `goal` proof: twisted snake = wire, one step between, both steps named (2.10) | (a) pulling taut | node-cup, node-cap, node-swap, diagram-pull-taut, proof-add-step, proof-edit-step, proof-rule-note, rule-yank, rule-crossing, proof-goal, exercise-goal-progress |
| 2.7 | Traces from cups and caps | ★★★ | `diagram` tr M = 5 and Tr₂(CNOT) = 2|0⟩⟨0|, each with `nodes` requiring the box, one cup and one cap; choice: why 2|0⟩⟨0| | — | node-cup, node-cap, node-box, diagram-add-node, diagram-draw-wire, numbers-linked, numbers-matrix, numbers-tensor, exercise-choice |
| 2.8 | A point on the Bloch sphere | ★ | `diagram` = |+i⟩ with `only: [H, S]`; 2 choice questions (where it is; Born rule) | — | circuit-place-gates, gate-h, gate-s, numbers-bloch, numbers-linked, amp-list, exercise-choice |
| 2.9 | The CZ gate | ★★ | two `diagram` checks (CZ with control on q0 and on q1, `only` H/ctrl/X, ≤ 3 gates); 2 choice questions (CZ matrix; which set is approximately universal) | — | circuit-place-gates, circuit-control, gate-h, gate-x, numbers-linked, numbers-matrix, exercise-choice |
| 2.10 | Bernstein–Vazirani | ★★★ | `diagram` = (|1100⟩ − |1101⟩)/√2 with `only` H/ctrl/X and `gates: {H: 6, ctrl: 1}` (H layers given; X alone between H's cannot fake it, since HXH = Z); 2 choice questions (classical query count; Exercise 2.15's kickback) | — | circuit-place-gates, circuit-control, gate-x, gate-h, amp-circles, amp-list, exercise-choice |

Levels: ★ ×4, ★★ ×4, ★★★ ×2.

**Design notes and choices against PQS.**
- The brief asked for several exercises built on As a tensor: 2.1, 2.2, 2.4 and 2.5 are wholly about it, and 2.3 and
  2.7 use it. Its reading tasks (an entry, the arrangement of the grids) are choice questions, because no check kind
  looks at what a student reads (see Gaps).
- Tensors with numbers are drawn as boxes or states carrying a `tensor` (AND, Y, CNOT, A, B, M, |0⟩⊗|+⟩). This keeps
  ZX out and lets the Numbers Editor's hover mark the legs, which happens only for diagrams, not circuits.
- Adapted PQS exercises: 2.5 (Ex. 2.3), 2.9 (Ex. 2.8), 2.13 (Ex. 2.9; building the circuit, plus a matrix choice) and
  2.15 (Ex. 2.10(c), as a choice). Not adapted: 2.1–2.4, 2.7, 2.8 and 2.16 (paper proofs or trigonometry, nothing the
  app adds), 2.10/2.11 (starred), 2.12 (three measurements; the Circuit Editor could do it, but it would duplicate
  2.8's Born-rule work), 2.14 (Clifford+T synthesis of the H eigenvector; that belongs with PQS ch. 11), and 2.6
  (writing (2.6) with ⊗, ∘, SWAP and Tr, which wants a symbolic-formula check; see Gaps).
- 2.7 asks for the partial trace of CNOT over its second qubit because it distinguishes legs: looping the first leg
  gives I + X and fails the check.

## 3. Features used

| Feature | Demos and exercises |
|---|---|
| `amp-circles` | pqs02-bloch, pqs02-bv, ex 2.10 |
| `amp-list` | pqs02-bloch, ex 2.8, 2.10 |
| `amp-mixed` | pqs02-bv |
| `circuit-control` | pqs02-tour, pqs02-gates, pqs02-bv, ex 2.3, 2.9, 2.10 |
| `circuit-inputs` | pqs02-tour, pqs02-gates, pqs02-bv |
| `circuit-measure` | pqs02-bv |
| `circuit-place-gates` | pqs02-tour, pqs02-bloch, pqs02-gates, pqs02-bv, ex 2.3, 2.8, 2.9, 2.10 |
| `circuit-show-diagram` | pqs02-tour |
| `diagram-add-node` | ex 2.7 |
| `diagram-delete` | pqs02-network |
| `diagram-doc-select` | pqs02-tensors, pqs02-network, pqs02-cups |
| `diagram-draw-wire` | pqs02-network, ex 2.5, 2.7 |
| `diagram-orientation` | pqs02-tour, pqs02-tensors |
| `diagram-pull-taut` | ex 2.6 |
| `exercise-choice` | ex 2.1–2.5, 2.7–2.10 |
| `exercise-goal-progress` | ex 2.6 |
| `gate-h` | pqs02-tour, pqs02-bloch, pqs02-bv, ex 2.3, 2.8, 2.9, 2.10 |
| `gate-s` | pqs02-bloch, ex 2.8 |
| `gate-t` | pqs02-bloch |
| `gate-x` | pqs02-gates, pqs02-bv, ex 2.3, 2.9, 2.10 |
| `link-circuit-diagram` | pqs02-tour |
| `link-hover` | pqs02-tensors, ex 2.1, 2.2, 2.4 |
| `node-box` | pqs02-tensors, pqs02-network, ex 2.4, 2.5, 2.7 |
| `node-cap`, `node-cup` | pqs02-network, pqs02-cups, ex 2.6, 2.7 |
| `node-hadamard`, `node-state` | pqs02-tensors |
| `node-swap` | ex 2.6 |
| `numbers-bloch` | pqs02-bloch, ex 2.8 |
| `numbers-linked` | every demo but pqs02-bv; ex 2.1–2.5, 2.7–2.9 |
| `numbers-matrix` | pqs02-tensors, pqs02-network, pqs02-gates, ex 2.5, 2.7, 2.9 |
| `numbers-state-vector-density` | pqs02-tour, pqs02-tensors |
| **`numbers-tensor`** | pqs02-tour, pqs02-tensors, pqs02-network, pqs02-cups, ex 2.1, 2.2, 2.3, 2.4, 2.5, 2.7 |
| `panel-editor-type` | pqs02-tour |
| `proof-add-step`, `proof-edit-step`, `proof-goal`, `proof-rule-note` | ex 2.6 |
| `proof-check` | pqs02-network, pqs02-cups |
| `rule-crossing` | ex 2.6 |
| `rule-deform` | pqs02-network |
| `rule-yank` | pqs02-cups, ex 2.6 |

No `new:` ids: every feature used is in features.mjs (checked by script).

## 4. Gaps

1. **Leg marks only for diagrams.** As a tensor's hover writes indices beside the legs only when the Numbers Editor is
   linked to a diagram (`NumbersView._tensor`: `diagramId` is null for a circuit). Linked to a circuit, as in the
   tour, nothing is marked. That is why the tensor exercises use diagrams with boxes. *Suggestion:* emit the same
   Highlight to the circuit, with marks at the wire ends (the inputs' pickers and the outputs' readout). The leg →
   qubit map is in the circuit IR's boundary.
2. **No check for reading a tensor.** Exercises 2.1, 2.2 and 2.4 ask the student to read entries and grid
   arrangements; only choice questions can grade that. *Suggestion:* a `tensorEntry` check, "the student hovered or
   clicked the entry with index …", would need the Numbers Editor to record a picked entry in the workbook. It is
   probably not worth it, since choice questions do the job.
3. **Figures are drawn time-up.** `book.js`'s `canvasFor` always uses `ORIENTATIONS.pqp`, so Part II's figures
   contradict its time → convention. The Conventions box now says so. *Suggestion:* a `data-orientation="circuit"`
   attribute on `qpp-figure` (and a chapter-wide default for `pqs*.html`), passed to `drawThumbnail`.
4. **Index names on wires.** PQS names wires to read off a network (2.6)–(2.7). The Diagram Editor cannot label a
   wire, so the figure of (2.6) has no a, b, x, y, z. *Suggestion:* an optional wire label (drawn mid-wire, ignored by
   evaluation), which would also let the Numbers Editor title a leg by its wire's name.
5. **PQS Exercise 2.6 (writing (2.6) with ⊗, ∘, SWAP, Tr) is not set.** The Dirac Formula Editor checks formulas
   numerically against a diagram, but its language has no Tr(−) or SWAP over symbolic boxes. *Suggestion:* accept
   `\mathrm{Tr}_{k}(…)` and `\mathrm{SWAP}` in DiracParser, then use a `formula` check.

## 5. Citations

Every PQS number cited in pqs02.html and pqs02.mjs is on the citation sheet, checked in both the text and the PDF:
Defs 2.1.1, 2.1.3, 2.1.5–2.1.8, 2.3.2, 2.3.3, 2.5.1; Example 2.1.2; Remarks 2.1.4, 2.2.2, 2.3.1; Prop. 2.2.1;
equations (2.3), (2.4), (2.5)–(2.12), (2.14), (2.17), (2.18), (2.21)–(2.23); PQS Exercises 2.4, 2.5, 2.9, 2.13, 2.15;
sections §2.1–§2.6, and the unnumbered statements on pp. 29–30 (tensors, index placement, merging indices,
contraction) and p. 36 (trace from a cup and a cap), cited by page. Printed page = PDF page − 10. Page numbers are from
`pqs.pdf` in `SCRATCH/pqsbook/src`, the text cited as Preprint Version 1.4.0.

The book's own exercises are "Exercise 2.k below" and PQS's are always "PQS Exercise 2.k", because the two
numberings overlap.

No other works are cited, and I propose no new bibliography entries. Bernstein–Vazirani, Simon and Solovay–Kitaev are
mentioned only as PQS presents them, without a citation of their own. If the integrator wants one, Bernstein &
Vazirani, "Quantum complexity theory", *SIAM J. Comput.* 26(5), 1997 is the usual reference, but I have not checked it
here.

## 6. Open questions for the author

1. **`order: 13.2`.** Chapter modules sort by `order`, with pqs04 at 14 and Part I's ch13 at 13. I used 13.2, and
   pqs03 might take 13.3. Integers would need renumbering pqs04 onward.
2. **The Part I aside** uses `box caveat`, since book.css has no `aside` style. A distinct style may be wanted.
3. **The Conventions box mentions Chapter 3's rule names** without explaining them, because Chapter 3 introduces them.
   Chapter 4's copy can then be trimmed, as the brief says.
4. **CNOT in the generated diagram.** The tour defers the CNOT's two dots to Chapter 3. If that is too abrupt for a
   reader new to all this, the tour could link the Bell circuit's Numbers Editor to the diagram instead.
5. **Coordination with Chapter 3.** This chapter uses no spiders and no named ZX rules. The yanking proof uses
   "yanking (2.10)" and "the cup is symmetric (2.10)" as notes, PQS's own equation numbers. Chapter 3 may want to point
   back to §2.1.7 and to Exercise 2.7 (traces) when it does the transpose and the trace with spiders.

## Revision (new app features: gaps 1, 4 and 5)

Others' edits to pqs02.html were kept: (c) is gone from the conventions box, figures are drawn time → (`data-figure-orientation="circuit"`), and the captions were adjusted for that. New text and captions were written for that view: first wire on top, time left to right.

- **Wire names (gap 4, `diagram-wire-label`).**
  - The (2.6) figure is built by a new `network26()`. Every wire carries PQS's index name: a, b, c, d, e on Wire pieces at the open legs, and x, y, z inside.
  - The caption and text now tie the names to (2.7): open wires are the free indices, joined wires the summed ones. §2.1.4 explains naming a wire and the chip "a (in 1)".
  - Exercise 2.5 now has A's input wire named i and B's output named k, and asks the student to name the new wire j, matching (BA)ᵢᵏ = Σⱼ aᵢʲ bⱼᵏ. It still passes when solved (scratch script).
- **Leg marks for circuits (gap 1).** The tour now says that hovering As a tensor marks the circuit's wire ends, including for selected gates. §2.1.4 notes the circuit case. The tour demo is tagged `link-hover`.
- **Partial trace in formulas (gap 5): new Exercise 2.11 "A tensor network as a formula" (★★★), adapted from PQS Exercise 2.6.**
  - **Setup.** The diagram "(2.6)" draws z as a direct feedback wire, which the Playground evaluates, next to a Dirac Formula Editor (`autoGenerate: false`).
  - **Check.** A `formula` check against the diagram, with symbolic f, g, h checked using random values.
  - **Verified with a scratch script:** `\mathrm{Tr}_{3}((I \otimes g)(\mathrm{SWAP} \otimes I)(f \otimes h)(I \otimes I \otimes \mathrm{SWAP}))` passes. The same formula without the middle SWAP fails, as do `Tr_2` in place of `Tr_1` in a longer form and plain `f \otimes h`. The longer form with a cup and a cap removed also passes.
  - **Limitation (ungraded).** The check cannot insist on Tr. A formula written with Σ|ii⟩ cups, or the Generate button's output (the editor still has the button), also passes.
  - **Text added.** §2.1.6 now mentions `Tr_k` and `SWAP` in the Dirac Formula Editor. Three hints were added, and the summary row was updated.
  - **Features:** `diagram-wire-label`, `dirac-linked`, `dirac-input`, `dirac-verify`, `dirac-partial-trace`, `node-box`.
  - **Levels are now** ★4, ★★4, ★★★3.
- **Verification.**
  - `build-demos --only S2`: clean, 18 workbooks, no warnings.
  - `stamp-assets`: up to date.
  - `tests/run-node.mjs`: 1387 passed, 0 failed, exit 0.
  - At one point the build could not load chapters because the other agent's pqs03.mjs was mid-edit (a duplicate `injection`). That had cleared by the next run.
- **Possible follow-up.** A `formula` check option such as `mustUse: ['\\mathrm{Tr}']` would make Exercise 2.11 insist on the partial trace.

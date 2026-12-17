# Brief: drafting Part II Chapters 2 and 3 (PQS ch. 2 and 3)

*Written December 2026 for the drafts of Part II's Chapters 2 and 3. It adds to `chapter-brief.md` (the Part I brief) and overrides it where they differ. `SCRATCH` is a temporary folder.*

`SCRATCH` = `/private/tmp/claude-501/-Users-tonymullen-Dropbox-Programming-QuantumPicturalPlayground/02de0bee-b44e-4270-820b-b8cbc5e1c741/scratchpad`. Paths are relative to `/Users/tonymullen/Dropbox/Programming/QuantumPicturalPlayground/frontend/` unless absolute.

## Why these chapters exist

Part II of the book follows *Picturing Quantum Software* (Kissinger and van de Wetering, **PQS**). Until now it started at Chapter 4, on the grounds that Part I (which follows PQP) covers PQS's Chapters 2 and 3. The author now wants **Part II to stand on its own**: a reader who starts at Part II, without Part I, must be able to follow it. Chapters 2 and 3 are that start.

- Never require Part I. A short aside for readers who did read it is fine ("If you read Part I, this is PQP's …"), marked as an aside, never needed to follow the text or do an exercise.
- Part II's notation is PQS's: time left to right, linear maps only, ∝ for "equal up to a non-zero number", PQS's rule names, the seven of its Figure 3.1: (sp), (cc), (π), (sc), (id), (hh), (eu). (There is no separate copy rule: state copying is a case of (sc).) Introduce each the first time it is used.
- Don't duplicate Part II's Chapter 4 onward (CNOT circuits and parity matrices, phase-free ZX, Clifford circuits, …). Chapter 3 should leave the reader ready for Chapter 4.

## Read first

1. `chapter-brief.md` in this folder: chapter shape, exercises, feature tracking, gaps, verification and the report. Everything there applies, with "PQP" read as "PQS" and these changes:
   - Your files are `textbook/pqs0N.html`, `tools/textbook/pqs0N.mjs`, `SCRATCH/pqs-ch0N-notes.md` (citation sheet) and `SCRATCH/pqs0N-report.md` (report).
   - The models are **Part II's chapters**: `textbook/pqs04.html` with `tools/textbook/pqs04.mjs`, and `textbook/pqs05.html` with `tools/textbook/pqs05.mjs`. Copy their structure, classes, kicker ("Part II · Chapter N"), `chapter-pqp` line (it cites PQS: `<a class="cite" data-key="pqs" data-loc="…">`), and module export (`number`, `prefix: 'pqs'`, `part: 2`, …). Demo ids are `pqs0N-<name>`; exercise ids `pqs0N-exKK` are assigned by the build. For tone, also read `textbook/ch05.html`.
   - The current feature list (`tools/textbook/features.mjs`) is far larger than the old brief describes. Read it: the Rule Reference gives PQS rule names (`leaf('Rule Reference', { q: 'pqs' })`), and `js/editors/DiagramEditor/Rewrites.js` now has strong complementarity (`bialgebra`, PQS (sc)) and Euler decomposition (`euler`, (eu)) among others.
2. The source text (next section).
3. Verify with `node tools/build-demos.mjs --only S2 --out SCRATCH/build-pqs02` (or `S3`).

## The source text

- PQS Preprint Version 1.4.0 (October 2026), the edition Part II already cites. Plain text per chapter: `SCRATCH/pqs-text/ch02.txt` and `SCRATCH/pqs-text/ch03.txt` (converted from the HTML edition; formulas are mostly readable, diagrams are missing).
- To see diagrams and formulas, read the PDF with the Read tool: `SCRATCH/pqsbook/src/pqs.pdf`. Chapter 2 is PDF pages 26–88, Chapter 3 PDF pages 89–153 (at most 20 pages per call). Work out the printed page numbers from the pages themselves if you cite any.
- PQS is CC BY-NC 4.0, but the citation policy is the same as for PQP: cite by section, definition, proposition, equation or exercise number; paraphrase; never quote more than a few words; redraw every figure in the Playground. Every PQS number you cite must be on your citation sheet, verified in the text.

## Style (the author's standing instructions)

- Write about two-thirds of the way from a terse style toward the author's own: second person ("you") regularly but not in every sentence, full sentences rather than chains of colons and semicolons, gentle connectives, a little more explanation per step. Somewhat tighter than `ch05.html`.
- Never add an "In this chapter, you will learn…" list of objectives. No first-person asides from the author.
- American spelling everywhere you write (color, stabilizer, optimize, normalize, …), except in titles of cited works and persisted ids. PQS itself uses British spelling; don't copy it into the book's prose.
- Show familiar notation (Dirac, matrices, circuit notation) beside the diagrams wherever it helps: the "Two notations" boxes.
- Accuracy first: check every claim against PQS and against what the software actually does.

## Chapter 2: The quantum circuit model (PQS ch. 2)

Part II's first chapter, so it also has to do what Part I's Chapter 3 does for Part I:

- **Open Part II.** A lead that introduces PQS and the book's Part II without assuming Part I.
- **The "Conventions in Part II" box** moves here from `pqs04.html` (read it there and adapt it; the integrator will trim Chapter 4's copy). Time left to right (`View ▸ Circuit (time →)`), ∝, PQS rule names, the `Compilation (PQS)` editors, bit order.
- **A short Playground tour** for readers who haven't had Part I's: the panels and editor menu, the Circuit Editor, the Diagram Editor, the Numbers Editor and how they link. Read `ch03.html`'s tour, and keep this one shorter and aimed at circuits.
- **§2.1 Preliminaries.** Complex numbers and Hilbert spaces only briefly. The core is **§2.1.4–2.1.6, tensors, sums and diagrams, tensor networks and string diagrams**. The author found PQS's counting of a tensor's inputs and outputs confusing next to a vector's dimension, and the Numbers Editor now has an **As a tensor** section for exactly this (feature `numbers-tensor`, `js/editors/NumbersView/TensorArray.js`): an array with one axis per leg, each of length 2, nested grids, a Flattened view, leg colors, and hovering an entry writes its index beside each leg in the diagram. Build the chapter's explanation and several exercises around it: a ket as one leg, a two-qubit state as a 2 × 2 array, a gate, CNOT as four axes; plugging wires together as summing over a shared index. Then §2.1.7 cups and caps.
- **§2.2** quantum states, the Bloch sphere, unitaries, the Born rule: brief, with the Numbers Editor (Bloch sphere) and the Amplitude Viewer.
- **§2.3 Gates and circuits:** classical gates, Pauli and phase gates, H, controlled unitaries, universality, circuit notation, in the Circuit Editor; each circuit read as a diagram (the linked diagram) and as a matrix.
- **§2.4–2.5** algorithms and complexity: light, at most a section and a choice question or two. Skip the starred §2.7.

## Chapter 3: The ZX-calculus (PQS ch. 3)

- **§3.1 ZX-diagrams** in PQS's conventions: spiders, symmetries, scalars (and ∝), adjoint, transpose and conjugate, Hadamards, universality.
- **§3.2 The rules** under PQS's names, each with a Proof Editor step: (sp) and (id), (π), (cc), (sc), (hh), (eu). The Rule Reference shows PQS names beside PQP's.
- **§3.3 ZX in action:** magic state injection, teleportation, detecting entanglement, Bernstein–Vazirani. Teleportation fits the Circuit Editor's **diagram readings**: the Diagram Editor's ⇢▤ button reads a diagram as a circuit "as drawn" (post-selected), "pulled taut", or "measured and corrected" (teleportation-style Pauli corrections). Read `js/core/DiagramToCircuit.js` and `js/editors/CircuitEditor/DiagramCircuitLink.js`; their feature ids are `circuit-diagram-reading`, `circuit-reading-taut` and `circuit-reading-corrected`; a named box gate in the Circuit Editor is `circuit-named-box`.
- **§3.4 Extracting circuits from ZX-diagrams:** post-selection, circuit-like diagrams. The same diagram readings show §3.4.1 directly (a cap needs post-selection; its chance is reported). Leave graph-like simplification and full extraction to Part II's Chapter 5.
- Skip the starred §3.6.

## Coordination

Two agents are drafting Chapters 2 and 3 at the same time in the same tree. Stay inside your own four files. Don't edit `textbook/js/chapters.js`, `textbook/index.html`, `bib.js`, `features.mjs`, other chapters (including `pqs04.html`), app code or `demos/`. The integrator adds both chapters to the navigation, trims Chapter 4's opening, merges bibliography entries and new feature ids. If your chapter needs something from the other one, say so in the report.

Your final message: a short summary (under 200 words) and the paths to your files.

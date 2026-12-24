# Brief: drafting a textbook chapter (shared by every chapter agent)

*Kept for revising chapters: the brief each chapter 6–13 draft was written to (December 2026). `SCRATCH` was a temporary folder; regenerate PQP's per-chapter text with `frontend/tools/pqp-split.py` (see its header) and use any folder for build output.*

You are drafting one chapter of *Learning Quantum Picturalism with the Quantum Pictural Playground*: an online tutorial textbook that follows **PQP** (Coecke & Kissinger, *Picturing Quantum Processes*, authors' PDF) chapter by chapter, and teaches the Playground app (a browser app for circuits, string diagrams, proofs and numbers) along the way. Chapters 3–5 are written and reviewed in style; you write one of chapters 6–13 **to the same standard and format**.

Paths below are relative to `/Users/tonymullen/Dropbox/Programming/Playgrounds/QuantumPicturalPlayground/frontend/` unless absolute. `SCRATCH` = `/private/tmp/claude-501/-Users-tonymullen-Dropbox-Programming-QuantumPicturalPlayground/02de0bee-b44e-4270-820b-b8cbc5e1c741/scratchpad`.

## Read first

1. `../docs/curriculum-outline.md`: §1 (goals), §2 (shape of every chapter), **your chapter's plan in §3**, §5, §6 (citation and copyright policy), §8 (decisions). The plan is a starting point, not a contract (see "Exercises").
2. The model chapters: `textbook/ch05.html` with `tools/textbook/ch05.mjs`, and `textbook/ch04.html` with `tools/textbook/ch04.mjs`. Copy their structure, tone, HTML classes and exercise-field style exactly. Skim `ch03.mjs` for the documented exercise fields.
3. `tools/demo-kit.mjs`: the helpers for building documents (`add`, `wire`, `circuit`, `proof`, `richProof`, `goalProof`, `diagram`, `leaf`, `split`, `withExercise`, …).
4. `tools/demos/software.mjs`: worked examples of the doubled picture, measurement, discarding, causality, teleportation and the GHZ state, built in code. Very useful from chapter 6 on.
5. The header comment of `js/core/ExerciseGrader.js`: every check kind and its fields. Use only these kinds.
6. The header of `tools/build-demos.mjs`, and `textbook/js/book.js` (the HTML hooks: citations, figures, demo links, exercises, hints). Figures (`<figure class="qpp-figure" data-demo=… data-diagram=…>` or `data-proof=…`) can show **diagrams and proofs only, not circuits**.
7. `textbook/js/bib.js`: the bibliography keys that exist.
8. `tools/textbook/features.mjs`: the canonical feature ids (see "Feature tracking").

## The source text

- PQP's text, one file per chapter, with page markers `=== PDF page N (printed page P) ===`: `SCRATCH/pqp-text/chNN.txt`. Use it to find and verify definitions, propositions, theorems, equations and exercises by number.
- Formulas and diagrams are garbled in the text extraction. To see a figure or formula, open the PDF pages with the Read tool: `/Users/tonymullen/Dropbox/Northeastern/Classes/Quantum I/InterestingFilesAndPapers/PQP.pdf`, `pages: "305-310"` (at most 20 pages per call). PDF page numbers are those in the markers.
- **Citation policy (strict):**
  - Cite PQP by section, definition, proposition, theorem, remark, example or equation number, with printed page numbers only where they help.
  - Paraphrase; never quote more than a few words.
  - Redraw every figure in the Playground; never copy one.
  - Every PQP number you cite must be verified in the text. Nothing from memory.
- Before writing, make a **citation sheet** at `SCRATCH/pqp-chNN-notes.md`. For each numbered result you will cite, give its number, a one-line paraphrase and its printed page. Also list the section titles and numbers. Everything the chapter cites from PQP must be on the sheet.
- Other works:
  - Cite only keys already in `bib.js`, or new entries you propose in your report (full entry plus what you checked it against).
  - Check what you can with WebSearch/WebFetch: publisher pages, arXiv abstracts, DOIs.
  - When you can't see a section's text (e.g. Nielsen & Chuang), cite by section **title** as chapters 4–5 do, or at work level, and say so in the report.
  - Never invent a location.

## What you produce (only these files; do not edit anything else in the repo)

- `textbook/chNN.html`: the chapter page.
- `tools/textbook/chNN.mjs`: its demos and exercise starters, `export default { number, title, page: 'chNN.html', demos, exercises }`. Demo ids `pqpNN-<name>`, exercise ids are assigned by the build (`pqpNN-exKK`).
- `SCRATCH/pqp-chNN-notes.md`: the citation sheet.
- `SCRATCH/chNN-report.md`: the report (below).

Do **not** modify app code (`js/`, `css/`), `bib.js`, `chapters.js`, `build-demos.mjs`, `features.mjs`, other chapters or `demos/`. The integrator (me) merges bibliography entries, navigation and anything shared. Other agents are writing the other chapters at the same time in the same tree; stay inside your own files.

## Chapter shape (curriculum outline §2; match ch05.html)

- `chapter-kicker`, `h1`, then `chapter-pqp` (which PQP sections and printed pages, and what is left out).
- A `lead` paragraph.
- **"In the Playground"** (`h2 id="playground"`): the features new in this chapter, with a `demo-link` to a tour demo.
- **Tutorial sections**, one per major PQP section (`h2 id="sec-N-k" data-nav="…"`). Each restates the idea (paraphrased and cited) and has the reader build or check it. Use `qpp-figure` figures drawn from your demos.
- **"Two notations"** boxes (`section class="two-notations"`): the picture next to Dirac or density-matrix notation, with sources.
- "Why the picture helps" insight boxes (`div class="box insight"`), where they're earned.
- **Exercises:** `h2 id="exercises"`, then one `<section class="exercise" data-exercise="pqpNN-exKK">` per exercise, holding only its hints. The statement comes from the workbook. Give 2–3 graded hints that never give the answer away.
- A **summary** table (Idea | PQP | In the Playground), then `References` with `<ol data-refs></ol>` and `<nav id="book-pager"></nav>`.

## Exercises

- About ten: ★ level 1 (3–4), ★★ level 2 (about 4), ★★★ level 3 (2–3), as in the outline.
- One starter workbook each, built in `build()`, usually `withExercise(…)` plus the panels the student needs, set up so the student can start at once (named, empty diagrams the checks refer to, given proofs, and so on).
- Fields as in ch05.mjs: `title, level, summary, statement` (MiniMarkup: Markdown-like, `$…$` for LaTeX, parts (a), (b), …), `done, checks, ungraded, build`, optional `mayFail`, plus **`features`** (below).
- **Machine checks wherever a computer can check something.** Explanation parts ("why…?", "which…?") become `kind: 'choice'` checks, written **inline in `checks`** (do not touch `questions.mjs`), with options, answer, explain, and `why` hints for wrong options. Mix up the position of the right answer.
- **No "prove it on paper".** Proofs are done in the Proof Editor:
  - `richProof` forms: equation, contradiction, cases, witness;
  - `goal` checks;
  - strict mode where the proof should use only named rules that hold in every theory.
- The outline's planned exercises are a starting point. Check each against what PQP actually says and what the app can do; redesign where needed, and say why in the report. Mark adapted PQP exercises "*Adapted from PQP Exercise x.y*".
- Feedback is graded by the build: every check must be able to run against the starter. Where a check is tricky, write a scratch script that builds the solved state and runs `gradeExercise` (see how `tests/fixtures.js` does it) to confirm it passes when right and fails when wrong.

## Feature tracking (important: the author asked for this)

- Give every demo and every exercise a `features: [...]` array of ids from `tools/textbook/features.mjs` (`FEATURES`): the features the student **actually uses or needs** for it, not everything visible in the layout.
- Tag precisely and consistently; this data drives the report of which app features PQP never exercises.
- If you use a feature that isn't in the list, add an id prefixed `new:` (e.g. `'new:numbers-eigenvectors'`) and describe it in the report.

## Software limits and gaps

- Don't change the app. If an exercise needs a capability the app lacks, design around it:
  - an ungraded part;
  - a choice question;
  - a proof step checked with numbers rather than a named rule.
- Record every such case under **Gaps** in the report: what is missing, which exercise wants it, and a concrete suggestion for implementing it. Examples: a check kind, a rewrite rule, a rule in RuleBook, an editor feature.
- Proof steps are checked semantically, with numbers (random substitution for symbols), unless the proof is strict. So a non-strict proof can use a law the Rule Reference doesn't name.

### Current features especially relevant to chapters 6–13

- **The doubled picture:**
  - thick (doubled) nodes and wires;
  - white dots (classical spiders): measurement, encoding, copying, deleting;
  - discard ⏚;
  - general "process" boxes whose legs can each be thin or thick;
  - strict typing (classical vs quantum legs).
- **The Circuit Editor:** measurement; classically controlled gates (a measured wire as a control); outputs open/0/1/+/−/discard; phase gates S, T, Z(α), X(α); QFT; bookmarks π_n (the state after n steps).
- **Sums:** Σ over basis labels inside diagrams (Diagram Editor "Σ over"); and the new **Mix & Superpose Editor** (`js/editors/SumEditor/SumDocument.js`, document kind `'sum'`).
  - Its terms are live references to circuits or diagrams with weights; mode `mix` (Σ pᵢ ρᵢ) or `superpose` (Σ cᵢ|ψᵢ⟩); optional `record` (a classical wire saying which term ran); symbolic weights with params; Compare (the same terms the other way).
  - In a generator: `import SumDocument from '../../js/editors/SumEditor/SumDocument.js'`, then `const s = DocumentStore.add(new SumDocument('name')); s.mode = 'mix'; s.addTerm(doc.id, '1/2')`.
  - Panel type: `'Mix & Superpose Editor'`, state `{ docId }`.
  - There is **no grader check kind for sums yet**; if you want one, it's a Gap. A Numbers-style check on the term circuits, or a choice question, can stand in.
- **The Numbers Editor:** matrix / color map, properties (unitary, self-adjoint, positive, projector, isometry), rank, eigenvalues, Schmidt coefficients, density matrix, purity, causality badge, the 3D Bloch ball (color by |r|, drag to turn), probabilities of classical outcomes.
- **The Amplitude Viewer:** circle notation; partial states over chosen wires, split by measured outcomes; explicit notes when entanglement means a part has no state of its own.
- **The Dirac Formula Editor:** generate and verify; familiar vs PQP forms (ρ ↦ ΣKρK† vs hatted doubled form); Σ.
- **The Proof Editor:** forms (equation, contradiction, cases, witness); strict mode; given/suppose hypotheses; premises; one-click rewrites (see `js/editors/DiagramEditor/Rewrites.js`: fuse, identity, hh, color change, π-copy, copy, hopf, bend, zero, numbers, approx); slide round cups and caps, pull taut, fold/unfold boxes; the Rule Reference (`js/core/RuleBook.js`, named rules).
  - **There is no bialgebra (strong complementarity) rewrite or named rule.** A non-strict step using it still checks numerically.
- **Workspaces** (app bar): ready-made layouts, including "Mixed states".

## Verify

From `frontend/`, run:

```
node tools/build-demos.mjs --only N --out SCRATCH/build-chNN
```

It must pass: every demo proof checks, every exercise goal is provable, and every check can run against its starter. Read its warnings; fix the unintended ones. Re-run after every change. Also make sure the HTML's demo ids, figure names (`data-diagram` / `data-proof` must name a document in that demo) and exercise ids match the generator.

## The report: `SCRATCH/chNN-report.md`

1. **Summary**: what the chapter covers and what it leaves out.
2. **Exercises**: a table of number, title, level, what is machine-checked and what is not, and its features; then the redesigns against the outline, with reasons.
3. **Features used**: each feature id with the demos and exercises that use it, plus the `new:` ids with descriptions.
4. **Gaps**: missing capabilities, each with the exercise that wants it and a suggested implementation.
5. **Citations**: confirm that every PQP number cited is on your sheet; list the other works cited, and propose new bib entries in full, with what you checked.
6. **Open questions** for the author.

Your final message: a short summary (under 200 words) and the paths to your files. The report holds the detail.

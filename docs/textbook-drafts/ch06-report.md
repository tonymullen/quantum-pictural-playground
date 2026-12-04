# Chapter 6 — Quantum processes: report

Files: `frontend/textbook/ch06.html`, `frontend/tools/textbook/ch06.mjs`, citation sheet `SCRATCH/pqp-ch06-notes.md`.
Build: `node tools/build-demos.mjs --only 6 --out SCRATCH/build-ch06` passes (6 demos, 10 exercises), no warnings.
A scratch grader (`SCRATCH/ch06probe/grade.mjs`) builds each starter, solves it the way a student would
(slide, identity-region and hypothesis rewrites applied as the editor does, with ops recorded) and grades it:
all 34 checks fail on the starters and pass when solved. It also checks some wrong attempts: thick ½ on the cup,
a measured "purification", a causality proof without the unfolded step, and teleportation with the wrong single
correction. All of them fail with useful messages.

## 1. Summary

The chapter covers PQP §6.1–6.4 (printed pp. 278–367):
- **Doubling:** the Born rule, global phases, the Bloch sphere, pure quantum maps, and what doubling does not keep (sums become mixing).
- **Discarding and causality:** discarding, impurity and the maximally mixed state, weight and causality, quantum maps and purification, unitarity from causality, Stinespring, Kraus and mixing, and no-broadcasting.
- **Relativity:** causal structure and non-signalling.
- **Quantum processes:** non-deterministic processes, ONB measurement, controlled processes, and teleportation in detail.

It has three "Two notations" boxes and one insight box.

Left out:
- §6.6 (starred).
- §6.3.3 (covariance) gets one sentence.
- Lemma 6.62, Lemma 6.97 and Exercise 6.98 are mentioned only.

## 2. Exercises

| # | Title | ★ | Machine-checked | Not checked | Features (main) |
|---|---|---|---|---|---|
| 6.1 | Global phases disappear | 1 | goal proof: thick e^{iπ/4}ψ = thick ψ; diagram: doubled (|0⟩+i|1⟩)/√2 built on a thick + (density formula); 2 choices (Bloch position, why a relative phase survives) | — | diagram-thick, node-scalar, node-z-spider, proof-goal, numbers-bloch |
| 6.2 | The Born rule from doubling | 1 | two doubled diagrams = ¾, ¼ (value forces doubling; state/effect labels fixed); choice | — | diagram-thick, node-x-spider, gate-x-phase, circuit-measure |
| 6.3 | Half a Bell state | 1 | diagram = ½·I built from a cup and a ⏚; the student's own formula verifies; 2 choices | — | node-cup, node-discard, dirac-familiar-pqp, numbers-bloch |
| 6.4 | Mixing two pure states | 1 | State B is |+⟩ (diagram check on the circuit); 2 choices (the point at p=½; superposing instead) | the mix itself (no sum check: Gap 1) | mix-editor, mix-mode-mix/superpose, mix-compare, mix-param-sliders, numbers-bloch |
| 6.5 | Causality makes unitaries | 2 | goal proof ⏚∘Û = ⏚ (U isometry, minSteps 2, `stepHas: {cap:1}` forces the unfolded picture); 2 choices | — | diagram-slide, rewrite-identity-region, proof-assumptions, numbers-process |
| 6.6 | A bit-flip channel | 2 | circuit = ρ ↦ ¾ρ + ¼XρX; the student's own formula verifies; choice (Kraus operators) | building the same channel as a mix | circuit-control, circuit-outputs, gate-x-phase, dirac-familiar-pqp |
| 6.7 | Purifying a mixed state | 2 | circuit with q1 discarded = ¾ 0̂ + ¼ 1̂ in PQP form (this rejects a measured, classical output); 2 choices | (b) product or entangled | circuit-*, mix-editor, numbers-schmidt |
| 6.8 | No signalling | 2 | two goal proofs (Φ causal, Ψ causal); choice (which assumption was used) | — | diagram-process-kind, proof-assumptions, proof-goal |
| 6.9 | No broadcasting | 3 | strict contradiction (H₁, H₂, H₃ given, premise P₁) solved; goal proof that Δ̃ with one output discarded is Σᵢ î î†; choice | — | proof-form-contradiction, proof-strict, proof-hypotheses, proof-premises, diagram-sum-over |
| 6.10 | Teleportation in detail | 3 | circuit = ρ ↦ ρ; the student's formula for "No correction" verifies; "One correction" = ½ρ + ½ZρZ; 2 choices | — | circuit-classical-control, circuit-measure, dirac-verify |

**Redesigns against the outline:**
- **Ex. 1.** PQP has no exercise on this, so it uses Prop. 6.6. Part (b) adds the relative phase and is adapted from PQP Exercise 6.7 (Bloch positions), which makes it more than one step.
- **Ex. 2.** The outline's "Numbers bars" appear only for mixed classical and quantum outputs. The text points instead to the diagonal of ρ for a measured qubit. I used a non-trivial X(π/3) so the probabilities are ¾ and ¼, not ½.
- **Ex. 3.** As planned. The check fixes the cup and the discard but accepts either way of normalising (thick 1/√2 or thin ½).
- **Ex. 4.** Uses the Mix & Superpose Editor as asked. There is no check for sums, so it has a circuit check plus two choice questions (Gap 1).
- **Ex. 5.** Assumes U is an isometry rather than unitary, which matches Thm 6.56. A one-step numeric proof would be trivial, so the proof must pass through PQP's unfolded picture (6.33) (`stepHas: { cap: 1 }`). The app checks a thin unfolded step against a thick one. Added: a non-isometry M̂ with its causality badge, and Thm 6.54.
- **Ex. 6.** The channel is built as a Stinespring circuit, using an environment qubit and (6.38). That is the only way to give a checkable "Kraus" construction, because sums of circuits cannot be graded. The two forms are covered by Generate/Verify plus a choice on the Kraus operators. Only one formula check is possible, since the grader cannot tell familiar from PQP forms (Gap 3).
- **Ex. 7.** As planned. Purity is enforced through the PQP-form check, which a classical output fails. A "no measurement" check is not possible (Gap 4).
- **Ex. 8.** Done as two goal proofs with general process boxes and causal assumptions, following PQP (6.61). The choice asks which assumption is actually needed.
- **Ex. 9.** Prop. 6.80 is not an equational step, so it is supplied as given hypothesis H₃ and labelled as such. The rest of PQP's proof of Thm 6.81 is done strictly by hypothesis rewrites. Added: part (b), adapted from PQP Exercise 6.78 as a numerically checked proof with Σ over i.
- **Ex. 10.**
  - Part (a) is as planned: the student adds the classically controlled corrections.
  - Part (b) covers §6.4.4 (noise) through a formula check.
  - Part (c) is new: with only one correction Bob gets the phase-flip channel. This makes the role of each bit concrete.
  - The outline's "proof that it is a wire" is replaced by the exact channel check ρ ↦ ρ. A proof from the big derived diagram would need no intermediate rule anyway.

## 3. Features used

Demos:
- **tour:** diagram-thick, node-state, node-hadamard, node-discard, numbers-state-vector-density, numbers-bloch, dirac-generate, dirac-familiar-pqp, circuit-measure, circuit-outputs, circuit-show-diagram, workspace-mixed-states.
- **doubling:** diagram-thick, diagram-conjugate, node-box, node-state, node-effect, proof-check, numbers-linked.
- **discarding:** diagram-thick, node-discard, node-state, node-effect, node-box, proof-check, numbers-process.
- **kraus:** mix-editor, mix-mode-mix, mix-live-terms, mix-result, mix-open-views, circuit-inputs, circuit-control, circuit-outputs, gate-z, numbers-process, dirac-familiar-pqp.
- **relativity:** diagram-thick, diagram-process-kind, node-discard.
- **processes:** diagram-thick, diagram-sum-over, node-effect, node-discard, proof-check, circuit-measure, numbers-outcomes, amp-split-outcome.

The exercises' tags are in ch06.mjs; see the table for the main ones.
- Heavily used: diagram-thick (7), exercise-choice (10), numbers-bloch (5), dirac-familiar-pqp (5), proof-goal (5), circuit-outputs (4).
- First used here: mix-* (mix-mode-superpose, mix-compare, mix-param-sliders), proof-form-contradiction with proof-premises/proof-hypotheses in an exercise, circuit-classical-control, numbers-process, numbers-purity, diagram-process-kind.

No `new:` ids were needed.

**Note:** I ran `node tools/feature-coverage.mjs` once to check the ids. It regenerated `docs/feature-coverage.md`, which is untracked, including the other in-progress chapters. Please regenerate it at integration time.

## 4. Gaps

1. **No grader check for a SumDocument** (Ex. 4, and Ex. 6's "same channel as a mix").
   - Suggestion: a check kind `{ kind: 'sum', doc, mode?, equals?, terms?, params? }`.
   - It would compare `SumDocument.evaluate()` against a Dirac formula via `evalProcess` (the same path as `diagram`), and optionally require a mode, a number of terms, or a param value.
   - `numbersOf` / `byName` could simply accept kind `'sum'`.
2. **No named rule or rewrite for causality or discarding** (Ex. 5, 8, 9b).
   - Steps like "⏚∘Φ = ⏚ (Φ causal)", "⏚ after a normalised state = 1 (6.15)" and "⏚ is the cap on the pair (unfold)" check only numerically, so these proofs cannot be strict.
   - Suggestion: RuleBook entries
     - `causal` (op): select Φ and the discards on all its outputs, and replace them with discards on its inputs. It needs the assumption.
     - `discard-pure` (op): a normalised pure doubled state into ⏚ becomes nothing.
     - `undouble` (op): expand a thick node or wire into its thin pair, using the same expansion as DiagramToIR. This would make PQP's (6.33) proof strict.
3. **The formula check cannot ask for a particular notation** (Ex. 6, 3).
   - It has only `tensor: true/false`.
   - Suggestion: `notation: 'familiar' | 'pqp'`, testing for `\mapsto` or a density-operator shape versus hats or the doubled shape. `evalProcess` already returns `notation`.
4. **The circuit check cannot require "no measurement" or a pure part** (Ex. 7).
   - Suggestion: `circuit` fields `noMeasure: true`, or `maxMeasure: n`.
5. **The matrix check refuses doubled diagrams** (`numbersOf` returns null if `ir.doubled`).
   - So purity, rank or "causal" of a doubled state or process cannot be checked directly (Ex. 3, 5, 7 would use them).
   - Suggestion: `{ kind: 'process', doc, causal?, purity?, rank?, bloch? }` using DensityMatrix / `isCausal` as the Numbers Editor does.
6. **Dirac parser.** `\frac34` (shorthand without braces) is a parse error. Statements and hints tell students to write `\frac{3}{4}`. Suggestion: accept the shorthand.
7. **Hypotheses that are theorems.** Ex. 9 has to give Prop. 6.80 as a supposed hypothesis H₃, which logically weakens the contradiction.
   - Suggestion: a "lemma" kind of given equation (a cited result, shown as such) distinct from a supposition, or a `cite` of a proof with premises.
8. **Classical-outcome bars** in the Numbers Editor appear only when a state has both quantum and classical outputs. An all-classical one (one measured qubit) shows only ρ's diagonal. A probability bar for that case would help Ex. 2.

## 5. Citations

**PQP.** Every PQP number cited in ch06.html and ch06.mjs is on `SCRATCH/pqp-ch06-notes.md`, verified in the text extraction. Pages 324–326, 339–340, 345–347 and 361–362 were also viewed as images.

**Nielsen & Chuang (`nc2010`).** Section titles verified against the Cambridge front matter PDF (assets.cambridge.org/97811070/02173/frontmatter): §1.2 Quantum bits, §1.3.7, §2.2.3 Quantum measurement, §2.2.7 Phase, §2.4 The density operator, §2.4.1 Ensembles of quantum states, §2.4.3 The reduced density operator, §2.5 The Schmidt decomposition and purifications, §8.2 Quantum operations, §8.2.2 Environments and quantum operations, §8.2.3 Operator-sum representation, §8.2.4 Axiomatic approach to quantum operations.
- Locations whose contents I take from the title (I could not read the text): §1.2 for the Bloch sphere (cited at section level), §2.2.7 for global phase, and §8.2.4 for complete positivity. Please confirm.

**Existing key:** `bennett1993`. Watrous (in the outline) is not cited, because I could not verify a location.

**Proposed new bib entries** (keys used in ch06.html; the page needs them merged into bib.js):
```js
kraus1983: { short: 'Kraus 1983', authors: 'K. Kraus', title: 'States, Effects, and Operations: Fundamental Notions of Quantum Theory',
  publisher: 'Springer (Lecture Notes in Physics 190)', year: 1983, isbn: '978-3-540-12732-1', doi: '10.1007/3-540-12732-1',
  note: 'The Kraus (operator-sum) form of quantum operations. Edited by A. Böhm, J. D. Dollard and W. H. Wootters.',
  checked: 'Crossref (doi:10.1007/3-540-12732-1: title, editors, ISBNs, 1983); Springer chapter records; series volume 190 per Springer/library records.' },
stinespring1955: { short: 'Stinespring 1955', authors: 'W. F. Stinespring', title: 'Positive functions on C*-algebras',
  journal: 'Proceedings of the American Mathematical Society', volume: '6', pages: '211–216', year: 1955, doi: '10.1090/S0002-9939-1955-0069403-4',
  note: 'Stinespring dilation.', checked: 'Crossref (doi:10.1090/S0002-9939-1955-0069403-4).' },
barnum1996: { short: 'Barnum et al. 1996', authors: 'H. Barnum, C. M. Caves, C. A. Fuchs, R. Jozsa and B. Schumacher',
  title: 'Noncommuting mixed states cannot be broadcast', journal: 'Physical Review Letters', volume: '76', pages: '2818–2821', year: 1996,
  doi: '10.1103/PhysRevLett.76.2818', note: 'The no-broadcasting theorem.', checked: 'Crossref (doi:10.1103/PhysRevLett.76.2818).' },
ghirardi1980: { short: 'Ghirardi et al. 1980', authors: 'G. C. Ghirardi, A. Rimini and T. Weber',
  title: 'A general argument against superluminal transmission through the quantum mechanical measurement process',
  journal: 'Lettere al Nuovo Cimento', volume: '27', pages: '293–298', year: 1980, doi: '10.1007/BF02817189',
  note: 'No-signalling in quantum theory (credited by PQP §6.7).', checked: 'Crossref (doi:10.1007/BF02817189).' },
```
`formatEntry` prints `publisher` for books; I put the series in the publisher string. Adjust it if you prefer a `series` field.

## 6. Open questions

1. **Ex. 9's H₃.** Is giving Prop. 6.80 as a hypothesis acceptable, or would you rather have a "cited lemma" feature (Gap 7) first?
2. **Ex. 4.** Should it wait for a sum check (Gap 1), so that the mix itself is graded?
3. **Ex. 5 rewrites.** The slide round a cap on the conjugate box Ū is an editor action, not a rewrite; `rulesFor` lists none for it. I assume the Proof Editor's slide records an op the strict checker accepts, as in Chapter 4. Please confirm in the UI that sliding works on a box flipped left-to-right.
4. **Terminology.** The text says "General process" for `process = true` boxes, following the inspector's label. OK?
5. **Cross-references.** The text refers to "Chapter 7" for superposition (PQP §7.1.2) and "Chapter 4" for no-cloning only by number and topic, as asked.

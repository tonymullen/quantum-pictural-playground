# Chapter 7 — Quantum measurement: report

Files:
- `frontend/textbook/ch07.html`
- `frontend/tools/textbook/ch07.mjs`
- `SCRATCH/pqp-ch07-notes.md` (citation sheet)
- Test scripts (not part of the book): `SCRATCH/ch07/solve.mjs` (builds a solved state for every exercise and grades it: 10/10 pass in full, 0 checks pass on each starter), `SCRATCH/ch07/wrong.mjs` (typical wrong answers fail), `SCRATCH/ch07/feat.mjs` (feature table), `SCRATCH/ch07/explore*.mjs` (probing what the app can evaluate).
- Build: `node tools/build-demos.mjs --only 7 --out SCRATCH/build-ch07` passes: 15 workbooks (5 demos, 10 exercises), no warnings. Every `data-demo`, `data-diagram`/`data-proof` and `data-exercise` in the HTML is checked against the built JSON by a script. All feature ids are valid `FEATURE_IDS`; no `new:` ids were needed.

## 1. Summary

The chapter covers PQP §7.1–7.5, printed pp. 381–436:
- ONB measurements, demolition and non-demolition (Defs 7.1, 7.6, (7.6), (7.7), Def. 7.7);
- changing the basis by a unitary (Props 7.2, 7.4, 7.5);
- the Born rule and interference ((7.10)–(7.12), Remark 7.8);
- "observing is not a process" (Thm 7.9, Lemma 7.10);
- backaction (Def. 7.12), gate teleportation (§7.2.2), collapse and decoherence ((7.16)–(7.18)), entanglement swapping (§7.2.4, Remark 7.15);
- von Neumann measurements (Def. 7.16, Prop. 7.17, (7.19)–(7.23)) and von Neumann's formalism (§7.3.2);
- POVMs (Def. 7.27, (7.26)–(7.29));
- Naimark and Ozawa dilation (Lemma 7.30, Thms 7.31, 7.33);
- tomography: Example 7.35, Prop. 7.36, SIC-POVMs (Def. 7.37), and local and process tomography (Thms 7.40, 7.41).

Left out:
- the Stern–Gerlach physics of §7.1.1, which is only summarised;
- the starred §7.6 (the measurement problem, quantum logic, real quantum theory). The failure of local tomography over the reals is mentioned in one sentence.

**Notation decision.** PQP ch. 7 writes a measurement as a family of branches {Φᵢ}ᵢ. The Playground has no "family of diagrams" object, so the chapter uses two notations:
- (i) one branch, as a doubled diagram (a thick effect labelled 0/1/+/−, or i with Σ over or a proof's *for all*);
- (ii) the whole family as one process: the white dot with a thick leg in and a thin leg out. This is PQP's own §8.3.1/(8.56) notation, which the chapter introduces early and says so. The Circuit Editor's Measure gate is (ii).

This follows the memory note on showing both notations side by side.

## 2. Exercises

| # | Title | ★ | Machine-checked | Not checked | Features (main) |
|---|---|---|---|---|---|
| 7.1 | Measuring \|+⟩ | 1 | circuit value (Z meas. of \|+⟩ = ½,½); doubled diagram P(0\|+) = ½ with given labels; X-measurement circuit (≥2 columns, value \|0⟩⟨0\|); choice on eigenstates | (b) thin version | circuit-inputs, circuit-measure, gate-h, numbers-outcomes, diagram-thick |
| 7.2 | Demolition and non-demolition | 1 | branch 0 = ρ↦\|0⟩⟨0\|ρ\|0⟩⟨0\| (thick nodes); white dot q→(q,c) formula; goal proof (7.6) for all i; choice | — | node-white-dot, diagram-leg-thin-thick, proof-for-all, proof-goal, dirac-familiar-pqp |
| 7.3 | Interference and which path | 1 | H,H circuit (cols, value); which-path circuit (cols, value, discard); decohered \|+⟩ = ½·1 (dot + state); goal proof (7.18) decoherence as a Σ; choice | — | circuit-control, circuit-outputs, node-white-dot, diagram-sum-over, proof-goal |
| 7.4 | Backaction | 2 | Bell pair Z-measured and X-measured circuits (cq values); goal proof: effect i on a thick cup = state i, for all i; 2 choices (no-signalling; envelopes, p. 402) | — | amp-split-outcome, node-cup, proof-for-all, rewrite-bend |
| 7.5 | Entanglement swapping | 2 | 4-qubit circuit leaves q0,q3 in B₀ (q1,q2 discarded); choice (which Bell state before correction); strict goal proof "three bends" (Remark 7.15) | (d) PQP Exercise 7.14 | circuit-classical-control, proof-strict, rule-yank |
| 7.6 | The parity measurement | 2 | P_even = Σᵢ\|ii⟩⟨ii\| is a projector of rank 2 (nodes labelled i); parity circuit cq value; 2 choices (what's left; Bell-basis coarse-graining, after PQP Ex. 7.20) | — | diagram-sum-over, numbers-properties, amp-split-outcome |
| 7.7 | A four-outcome POVM | 2 | P(+\|0) = ¼ from ½·doubled +, doubled 0; E₊ positive, rank 1, not a projector; choice (why not von Neumann) | (c) ΣEᵢ = 1 in the Mix & Superpose Editor | mix-editor, mix-mode-superpose, numbers-properties |
| 7.8 | Gate teleportation | 3 | circuit = ρ ↦ HρH (corrections fixed); 2 choices (H X = Z H; T needs an S correction) | — | circuit-classical-control, dirac-verify |
| 7.9 | Naimark dilation | 3 | circuit = the BB84 coin POVM (full process formula, q0 open); 2 choices (which outcome is E₊; Lemma 7.30) | (d) Ozawa, PQP Ex. 7.34 | circuit-control, numbers-outcomes, numbers-process |
| 7.10 | State tomography | 3 | Measure Z/X/Y circuits (values ½,½ / ⅞,⅛ / ⅝,⅜, all distinct so a wrong basis change fails); formula for ρ verifies against "Mystery"; choice (Prop. 7.36) | — | circuit-group, gate-s, numbers-bloch, dirac-input, dirac-saved-formulas |

Levels: ★ ×3, ★★ ×4, ★★★ ×3.

Every check runs against its starter, none passes on its starter, and all pass on a constructed solution (`solve.mjs`). Typical errors fail (`wrong.mjs`):
- a thin P(0|+);
- which-path without ⏚;
- Naimark with control and target swapped;
- S instead of S† for the Y basis.

### Redesigns against the outline (§3, Chapter 7)

- **1 (measure |+⟩).** Kept. Added a doubled-diagram Born rule and an X-basis part (Prop. 7.4), so the exercise is more than reading a bar.
- **2 (demolition vs non-demolition).** Made concrete and checkable: one branch in PQP's notation, the white-dot form, and (7.6) as a goal proof. The "say what differs" part became a choice question.
- **3 (interference).** "H–measure–H" cannot be built. A measured wire is classical in the Circuit Editor, and an H after Measure is an error; the Circuit Editor has no non-demolition measurement. Replaced by PQP's own which-path idea (7.12): the path is recorded on a second qubit by a CNOT, which is then discarded. Decoherence is built as a diagram (white dot thick→thick). Exercise 7.13 is folded in as the goal proof (7.18).
- **4 (backaction).** Two-qubit version as planned: the Z and X bases, and the branch as a proof. Added a no-signalling choice and PQP's envelope comparison.
- **5/6 reordered.** Gate teleportation moved to ★★★ (7.8). Finding the new corrections is the hard part, and moving it gives the outline's level counts. Entanglement swapping is 7.5; Remark 7.15 was added as a strict proof.
- **7 (parity).** As planned. Added P_even as a Σ diagram (projector, rank 2) and an Exercise-7.20-style question.
- **8 (four-outcome POVM).** Designed around the missing "type a matrix" feature (outline §5 item 7). The POVM is the coin-toss mixture of Z and X measurements, {½0̂, ½1̂, ½+̂, ½−̂}, which can be built from labelled states and effects and the number ½, so no typed matrix is needed. It is also PQP's own motivation for SIC-POVMs (the die, p. 428). ΣEᵢ = 1 cannot be graded (no sum check), so it is an ungraded Mix & Superpose task.
- **9 (Naimark).** Realised in the Circuit Editor: a coin qubit in |+⟩, a controlled H, and measuring both. This is exactly Lemma 7.30's isometry for 7.7's POVM. Ozawa (Exercise 7.34) is ungraded.
- **10 (tomography).** The unknown state is hidden in a collapsed circuit group "ρ ?". It is mixed, ρ = ½(1 + ¾X + ¼Y), with a deliberately unequal Bloch vector, so each basis gives different probabilities. The reconstruction is a `formula` check.

## 3. Features used

| Feature | Demos / exercises |
|---|---|
| amp-circles | tour, ex4 |
| amp-split-outcome | tour, dynamics, general, ex4, ex5, ex6 |
| amp-wires | ex6 |
| circuit-classical-control | dynamics, ex5, ex8 |
| circuit-control | onb, general, ex3, ex5, ex6, ex9 |
| circuit-group | ex10 |
| circuit-inputs | tour, ex1, ex9 |
| circuit-measure | tour, onb, dynamics, general, tomography, ex1, ex3, ex4, ex5, ex6, ex8, ex9, ex10 |
| circuit-outputs | onb, dynamics, ex3, ex5, ex8 |
| circuit-place-gates | ex1, ex3, ex4, ex5, ex6, ex8, ex10 |
| circuit-select-copy | ex5 |
| circuit-show-diagram | tour, dynamics |
| diagram-draw-wire | ex1 |
| diagram-label | ex1, ex2, ex6, ex7 |
| diagram-leg-thin-thick | tour, ex2, ex3 |
| diagram-legs | ex2 |
| diagram-sum-over | dynamics, ex3, ex6 |
| diagram-thick | tour, onb, dynamics, ex1, ex2, ex3, ex4, ex7 |
| dirac-familiar-pqp | ex2, ex8, ex9 |
| dirac-generate | ex2, ex9 |
| dirac-input | ex8, ex10 |
| dirac-saved-formulas | ex10 |
| dirac-verify | ex2, ex8, ex10 |
| exercise-choice | ex1–ex10 |
| gate-h | onb, tomography, ex1, ex3, ex4, ex5, ex8, ex9, ex10 |
| gate-s | tomography, ex10 |
| gate-t | tomography |
| gate-x | ex3, ex5, ex6, ex8 |
| gate-x-phase | general |
| gate-z | ex5, ex8 |
| mix-editor, mix-mode-superpose | ex7 |
| node-cap | dynamics |
| node-cup | dynamics, ex4 |
| node-discard | onb, ex2 |
| node-effect | onb, general, ex1, ex2, ex6, ex7 |
| node-scalar | general, ex7 |
| node-state | onb, general, ex1, ex2, ex3, ex6, ex7 |
| node-white-dot | tour, dynamics, ex2, ex3 |
| numbers-bloch | tomography, ex10 |
| numbers-eigenvalues, numbers-linked | ex7 |
| numbers-matrix | general, ex6, ex7 |
| numbers-outcomes | tour, onb, general, tomography, ex1, ex3, ex9, ex10 |
| numbers-process | ex9 |
| numbers-properties | general, ex6, ex7 |
| numbers-state-vector-density | tomography, ex3, ex5, ex10 |
| proof-add-step, proof-edit-step | ex2, ex3, ex4, ex5 |
| proof-check | onb, dynamics |
| proof-for-all | onb, dynamics, ex2, ex4 |
| proof-goal | ex2, ex3, ex4, ex5 |
| proof-insert | dynamics |
| proof-rule-note | onb, ex2, ex3, ex4, ex5 |
| proof-strict, rule-yank, rules-reference | ex5 |
| rewrite-bend | ex4 |

No `new:` ids.

## 4. Gaps

1. **Typing a matrix into a box** (outline §5 item 7).
   - Wanted by ex7 and ex9: a genuinely non-projective POVM with arbitrary elements, e.g. the SIC tetrahedron of §7.4.2 or PQP's (7.26) with chosen fᵢ.
   - Designed around: the coin POVM needs only labelled basis states and ½.
   - Suggestion: an inspector "Matrix…" field on boxes, states and effects that parses rows of complex numbers (or a Dirac expression) into `node.tensor`, with a shape check against the legs.
2. **No grader check for sums / Mix & Superpose.**
   - Wanted by ex7(c): ΣEᵢ = 1, i.e. causality of the POVM.
   - Suggestion: a `{ kind: 'sum', doc, equals?: formula, terms?: [names], mode? }` check that evaluates `SumDocument.evaluate()` and compares it with a formula or a named diagram.
3. **No non-demolition measurement in the Circuit Editor.**
   - A measured wire is classical, and any gate other than a control after Measure is an error.
   - Wanted by the outline's "H–measure–H" and by a circuit version of collapse (ex3) and of the non-demolition parity / Bell measurements.
   - Suggestion: a "Measure (keep)" gate, the dot q→(q, c). It leaves a quantum wire plus a new classical wire (a classical sub-wire drawn under the qubit), or an option on Measure.
4. **No "branches as a family" object.**
   - PQP's {Φᵢ}ᵢ notation can only be shown one branch at a time (Σ over / *for all*) or as a ch8-style dot.
   - Suggestion: a Diagram Editor "Branches over i" mode, like Σ over but without the sum, so that the Numbers Editor shows a probability per i. Or simply document the dot as the standard form.
5. **No check of probabilities or a Bloch vector directly.**
   - Ex1, ex9 and ex10 check outcome distributions through a familiar-notation density-operator formula, which works but is opaque in the feedback.
   - Suggestion: `{ kind: 'outcomes', doc, probs: { '0': 0.5, … } }` from the Numbers Editor's classical-outcome computation, and `{ kind: 'bloch', doc, vector: [x, y, z] }`.
6. **Generate gives the tomography answer away.**
   - In ex10, *Generate* (and the Numbers Editor) show ρ outright. The `formula` check ignores generated text unless the student saves it, but nothing stops them saving it.
   - Suggestion: a per-exercise "hide answers" flag on panels (no Generate for a named document; the Numbers Editor hides ρ for a document) or a "locked group" whose contents can't be expanded or evaluated alone.
7. **Circuit inputs have no Y-basis states** (|±i⟩): only open, 0, 1, +, −. This is minor: students use S·H.
8. **`circuit` check kind can't check gate types or positions**, only the column count and the ⊗ order. So the which-path exercise can't require that the CNOT is what makes the mixture.
   - Suggestion: `hasGates: { H: 2, X: 1 }` or `controlled: true` in the `circuit` check.
9. **demo-kit `proof()` has no `forAll`.** I added a small local `proofForAll` helper in ch07.mjs. The integrator might move it into demo-kit.
10. **`CircuitDocument.groupSteps` uses a time-based random id**, which makes built JSON differ from build to build. ch07.mjs overwrites it with a fixed id. demo-kit could accept an id.
11. **PDF figures could not be viewed** (no `pdftoppm` on this machine). Diagrammatic equations were read from the text extraction and its prose. Worth an eyeball by the author for (7.5)–(7.7), Remark 7.15 and (7.31).

## 5. Citations

Every PQP number cited in ch07.html and ch07.mjs is on the citation sheet and was found in ch07.txt. The cross-references to other chapters are of two kinds:
- numbers cited in ch07's own text: Prop. 6.93, Thm 6.24, Thm 6.61, §6.3.2, Exercise 6.7, §11.1, §12.3;
- numbers checked in ch08.txt: §8.1, §8.3.1/(8.56) p. 499, Def. 8.61 p. 505, §8.3.2.

Other works cited:
- **nc2010** (existing): §1.3.6, §1.3.7, §2.2.3, §2.2.5, §2.2.6, §2.4, §4.4, §8.4.2. The section titles of §2.2.3 "Quantum measurement", §2.2.5 "Projective measurements", §2.2.6 "POVM measurements", §2.4 "The density operator", §4.4 "Measurement" and §8.4.2 "Quantum process tomography" were checked on 2026-12-03 against the publisher's table of contents (beckassets.blob.core.windows.net/product/toc/8269781/9781107002173_toc_001.pdf, text extracted). They are cited at section-title level only; I did not see the text of those sections. bib.js's `checked` note could add these sections.
- **bennett1993** (existing).

Proposed new entries:

```js
gottesman1999: {
  short: 'Gottesman & Chuang 1999',
  authors: 'Daniel Gottesman and Isaac L. Chuang',
  title: 'Demonstrating the viability of universal quantum computation using teleportation and single-qubit operations',
  journal: 'Nature', volume: '402', issue: '6760', pages: '390–393', year: 1999, doi: '10.1038/46503',
  note: 'Gate teleportation: computing by teleporting through prepared states (cited in PQP §7.7).',
  checked: 'The publisher’s record (Crossref, doi:10.1038/46503).',
},
zukowski1993: {
  short: 'Żukowski et al. 1993',
  authors: 'M. Żukowski, A. Zeilinger, M. A. Horne and A. K. Ekert',
  title: '“Event-ready-detectors” Bell experiment via entanglement swapping',
  journal: 'Physical Review Letters', volume: '71', issue: '26', pages: '4287–4290', year: 1993, doi: '10.1103/PhysRevLett.71.4287',
  note: 'Entanglement swapping (cited in PQP §7.7).',
  checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.71.4287).',
},
```

Not cited, though PQP §7.7 names them: Neumark 1943 and Ozawa 1984. I could not check their records quickly.

## 6. Open questions for the author

1. Is it acceptable to use PQP ch. 8's white-dot measurement notation in ch. 7, with the forward reference? The alternative is branches only, and then the circuits' generated diagrams (which contain dots) would go unexplained.
2. Exercise 7.7 uses the coin-toss POVM rather than a "proper" four-outcome POVM such as the SIC, to avoid typed matrices. Once Gap 1 is filled, should 7.7/7.9 switch to the SIC tetrahedron (§7.4.2)?
3. Tomography (7.10) hides the state in a collapsed group, which the student can expand. Is an honour-system "don't open it" acceptable, or should that wait for Gap 6?
4. Exercise numbering: "this chapter's Exercise 7.7" collides in name with PQP's numbering (PQP has Def. 7.7, but no Exercise 7.7). The book could prefix its own exercises (e.g. "Ex. 7.7 in this book") consistently across chapters.
5. Chapter 6 (written in parallel) should define the doubled cup / Bell state normalisation (½ × doubled cup) that ch. 7's backaction and swapping figures assume.

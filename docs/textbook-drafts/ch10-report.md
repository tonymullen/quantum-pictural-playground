# Chapter 10 report — Quantum theory: the full picture

Files:
- `frontend/textbook/ch10.html`
- `frontend/tools/textbook/ch10.mjs`
- `SCRATCH/pqp-ch10-notes.md` (citation sheet)
- this report

Verification: `node tools/build-demos.mjs --only 10 --out SCRATCH/build-ch10` passes with no warnings: 4 demos and 10 exercises. All demo proofs check, every goal can be proved, and every check runs against its starter.
- `SCRATCH/ch10/grade.mjs` builds the solved state of every exercise and grades it. Every exercise starts at 0/n and its solved state scores n/n.
- Wrong solutions fail. Ex 4: an X measurement with a thick (quantum) output fails part (b). Ex 6: the unfixed proof fails.
- The no-broadcasting contradiction in Ex 8 is solved strictly by replaying the student's moves (Use H₂ ←, then H₃ →) with `applyEquation`.
- Every HTML `data-demo` / `data-diagram` / `data-proof` / `data-exercise` was checked against the built JSON.
- Every feature id was checked against `FEATURE_IDS`. There are no `new:` ids.

## 1. Summary

PQP ch. 10 is a recap with **no numbered definitions, propositions or exercises**, only equations (10.1)–(10.87) and "See also" pointers. The chapter follows its structure:
- **§10.1 the diagrams**, by layer: circuit, string, doubled, spider and ZX. Each layer has a Playground figure.
- **§10.2 the processes**:
  - quantum theory as cq-maps (10.30) and causality (10.31);
  - non-signalling;
  - decompositions and no-broadcasting (10.32)–(10.37);
  - the catalogue of classical, quantum and cq examples.
- **§10.3 the laws**: complementarity, strong complementarity and the ZX-calculus.
- **§10.4 history**, as a short paragraph.

The centrepiece is the **master dictionary**. It has pure, mixed, classical, cq and ZX rows, each giving the picture, the familiar Dirac or density-matrix form, and a source. The **In the Playground** section introduces no new features. It is a tour of using everything together: one diagram per layer, the Bell state as a circuit, as a superposition (Mix & Superpose Editor) and as ρ (Numbers Editor), and the Workspaces menu.

Left out:
- the details of §10.4 and its full reference list;
- the Y-rule presentation of the ZX-calculus (mentioned only);
- the GHZ / strong-complementarity consequences (10.61)–(10.64) (mentioned only);
- grey (X) bastard spiders. The Playground has only the white classical spider, so an X measurement is drawn as Ĥ followed by a white dot (see Gaps).

Demos:
- `pqp10-tour`: the five layers, the Bell circuit, and the Bell state as a sum;
- `pqp10-diagrams`: yanking, (10.12), fusion, phases adding, and (10.28);
- `pqp10-processes`: non-signalling with Φ causal; measuring is causal; half a Bell pair is ½I; the maximally mixed state as a mix (Bloch ball); the teleportation circuit;
- `pqp10-laws`: complementarity, κ-copy, CNOT twice, π-commute (≈), colour change, strong complementarity (numeric), and an X error spreading through a CNOT.

## 2. Exercises

| # | Title | ★ | Machine-checked | Not checked | Features (main) |
|---|---|---|---|---|---|
| 10.1 | Five kinds of diagram | 1 | 6 choice questions (classify A–E; why A is not a circuit) | — | diagram-doc-select, exercise-choice |
| 10.2 | One state, five ways | 1 | circuit = Bell (diagram); a formula (formula); ZX-only diagram = Bell (diagram + nodes: no cups/states/boxes); doubled = \|B₀⟩⟨B₀\| (diagram); mix vs superpose (choice) | the weights typed in the Mix & Superpose Editor | circuit-*, node-z/x-spider, diagram-thick, dirac-*, mix-*, numbers-purity |
| 10.3 | Which law is it? | 1 | 5 choice questions (one per given proof); 5 `proof` checks with `notes: true` | — | proof-rule-note, rules-reference, rules-use-for-step |
| 10.4 | From formulas to pictures | 2 | 4 diagram checks against ρ ↦ … formulas; (b) is checked against the PQP hatted form, so the output must be *classical*; one choice (one-time pad = discard and prepare ½I) | — | node-white-dot, diagram-leg-thin-thick, node-discard, dirac-familiar-pqp |
| 10.5 | From pictures to formulas | 2 | 3 formula checks (P: discard and prepare \|+⟩; Q: half a Bell pair; R: a measure-and-control circuit); one choice (why measuring and decohering have the same familiar formula) | which notation the student used | dirac-*, circuit-measure, circuit-classical-control |
| 10.6 | Find the mistake | 2 | goal (a four-step ZX proof whose D₃ fuses X(π) into the green spider; the student fixes D₃); one choice | — | proof-goal, proof-edit-step, rule-fuse, rule-picopy |
| 10.7 | Which processes are causal? | 2 | tick-all choice (A–E, using the Numbers Editor's causal badge); goal proof (measure then encode is causal); one choice | — | numbers-process, proof-goal |
| 10.8 | No-broadcasting | 2 | strict contradiction goal (H₁, H₂ = (10.36), H₃ = (10.37), premise "the wire is not discard-then-prepare"); 2 choice questions (where purity is used; which teleportation step stops Aleks keeping a copy) | — | proof-form-contradiction, proof-strict, proof-hypotheses, proof-premises, rule-hyp |
| 10.9 | Design a protocol: entanglement swapping | 3 | the circuit's qubits 0 and 3 = the Bell ρ (diagram check on the circuit, with q1 and q2 discarded); one choice (before correction the pair is ¼I) | the locality rules (see Gaps); (c) the diagram and its explanation | circuit-measure, circuit-classical-control, numbers-* |
| 10.10 | Why no one can signal | 3 | goal (ρ with Aleks's causal Φ, then Ψ, discarded = ρ with ⏚); two diagram checks (Bob's half = ½I when Aleks measures / applies Ĥ, with nodes); a witness goal (post-selection signals); one choice (what the picture shows that matrices don't) | — | proof-assumptions, proof-form-witness, numbers-* |

Levels: 3 × ★, 5 × ★★, 2 × ★★★.

### Redesigns against the outline (§3, Chapter 10)

1. **Classify given diagrams**: made concrete as five starter diagrams (A–E, in shuffled layers), each with a choice question asking for "the first layer in PQP's order that has everything it uses", plus a "why not a circuit" question. The layers overlap (ZX ⊂ spider ⊂ …), so "first layer in order" makes each answer unique.
2. **Express one process five ways**: the Bell state as a circuit, a Dirac formula, a ZX diagram, a doubled diagram and a Mix & Superpose sum. Four are graded; the sum has no check kind (Gap), so its lesson (coherences) became a choice question.
3. **Match the laws to the demos**: matching proofs in other workbooks cannot be checked, so the five one-step proofs are in the starter itself. A choice question per proof is backed by a `notes` check that the student names the rule.
4. **Dirac → diagram** uses channels (decoherence, X measurement, measure and prepare, one-time pad) instead of a whole teleportation formula, which is unwieldy in familiar notation. The one-time pad has a "find the simpler diagram" twist.
5. **Diagram → Dirac**: three formula checks, one of them a circuit with classical control.
6. **Find the error**: a goal proof whose ends are locked. Its two middle steps are given, D₃ wrong (a colour-mismatched fusion), so the checker shows two red arrows. The student fixes the diagram, not the claim. The build needs `mayFail` for it.
7. **Causality checks**: a tick-all question driven by the Numbers Editor's causal badge (a `matrix` check cannot read doubled diagrams: Gap), plus one goal proof.
8. **"Find the no-broadcasting step inside a protocol"** became PQP's own no-broadcasting proof, done as a strict contradiction, with the "inside a protocol" part as a teleportation question. PQP §10.2.2 gives the proof in exactly this form, and it is machine-checkable.
9. **"Design a protocol for a stated task"** became entanglement swapping: a concrete task with a checkable output (the Bell ρ on qubits 0 and 3). The locality constraint is in the statement but not checked (Gap).
10. **"Explain one result"** became non-signalling (PQP §10.2.1). The explanation is a choice question backed by three graded pieces: the general proof, two numeric instances, and a counterexample without causality.
    - The proof has Φ then Ψ, because a goal proof needs at least one diagram between its ends (`minSteps` cannot be 0). A one-rule claim would have forced a redundant redraw step.

## 3. Features used

| Feature | Used in |
|---|---|
| `amp-*` | — (not used: removed from 10.9, where it was not needed) |
| `circuit-classical-control` | processes, ex05, ex09 |
| `circuit-control` | tour, ex02, ex09 |
| `circuit-inputs` | ex02 |
| `circuit-measure` | processes, ex05, ex09 |
| `circuit-outputs` | processes, ex05, ex09 |
| `circuit-place-gates` | tour, ex02, ex09 |
| `diagram-add-node` | ex02, ex04 |
| `diagram-doc-select` | tour, ex01, ex04, ex07 |
| `diagram-draw-wire` | ex02, ex04 |
| `diagram-label` | ex06 |
| `diagram-leg-thin-thick` | diagrams, processes, ex04 |
| `diagram-process-kind` | processes, ex08, ex10 |
| `diagram-thick` | tour, diagrams, ex02, ex04, ex10 |
| `dirac-familiar-pqp` | ex04, ex05 |
| `dirac-generate` | ex05 |
| `dirac-input`, `dirac-linked`, `dirac-verify` | ex02, ex04, ex05 |
| `exercise-choice`, `exercise-submit` | all exercises |
| `exercise-goal-progress` | ex06, ex07, ex08, ex10 |
| `exercise-statement` | ex01 |
| `gate-h`, `gate-x`, `gate-z` | ex09 |
| `link-circuit-diagram` | tour |
| `mix-compare`, `mix-editor`, `mix-mode-mix` | tour, processes, ex02 |
| `mix-mode-superpose` | tour, ex02 |
| `mix-result` | tour |
| `node-box` | tour |
| `node-cap` | tour, diagrams |
| `node-cup` | tour, diagrams, ex02, ex10 |
| `node-discard` | tour, diagrams, processes, ex04, ex07, ex08, ex10 |
| `node-effect` | ex10 |
| `node-hadamard` | laws, ex04, ex10 |
| `node-scalar` | ex02, ex04 |
| `node-state` | diagrams, ex04, ex10 |
| `node-white-dot` | diagrams, processes, ex04, ex07, ex10 |
| `node-x-spider` | tour, laws, ex02, ex06 |
| `node-z-spider` | tour, diagrams, laws, ex02, ex06 |
| `numbers-bloch` | processes |
| `numbers-linked` | tour, processes, ex02, ex07, ex09, ex10 |
| `numbers-process` | processes, ex04, ex07 |
| `numbers-purity` | tour, processes, ex02, ex09 |
| `numbers-state-vector-density` | tour, processes, ex02, ex09, ex10 |
| `proof-add-step` | ex07, ex08, ex10 |
| `proof-assumptions` | processes, ex10 |
| `proof-check` | diagrams, processes, laws, ex03, ex06, ex07 |
| `proof-doc-select` | diagrams, ex03 |
| `proof-edit-step` | ex06 |
| `proof-form-contradiction`, `proof-hypotheses`, `proof-premises`, `proof-strict`, `rule-hyp` | ex08 |
| `proof-form-witness` | ex10 |
| `proof-goal` | ex06, ex07, ex08, ex10 |
| `proof-relation` | laws, ex10 |
| `proof-rule-note` | ex03, ex07, ex08, ex10 |
| `proof-step-strip` | diagrams, ex06 |
| `rewrite-colour-change`, `rule-colour`, `rewrite-hopf`, `rule-hopf` | laws |
| `rewrite-fuse` | laws, ex06, ex07 |
| `rewrite-pi-copy`, `rule-picopy` | laws, ex06 |
| `rule-fuse` | diagrams, laws, ex06 |
| `rule-yank` | diagrams |
| `rules-reference` | laws, ex03 |
| `rules-use-for-step` | ex03 |
| `workspace-menu`, `workspace-mixed-states` | tour |

There are no `new:` ids. The other workspaces (circuits, circuit-analysis, diagrams, proofs) are described in the text but no exercise needs them, so they are not tagged.

## 4. Gaps

1. **No check kind for sums** (the Mix & Superpose Editor). Wanted by: 10.2(e), and the tour and processes demos.
   - Suggest `{ kind: 'sum', doc, mode?, equals, record? }`: evaluate `SumDocument.evaluate()` and compare it with a formula, as `diagram` does with `SyncController`.
2. **The `matrix` check refuses doubled diagrams** (`numbersOf` returns null when `ir.doubled`), so causality and purity cannot be graded directly. Wanted by: 10.7, which uses a tick-all choice instead.
   - Suggest that `matrix` accept a process: `is: ['causal']`, `purity`, `rank` on the doubled matrix (the Numbers Editor already computes them).
3. **A formula check cannot ask for one notation.** Wanted by: 10.5, which would like one answer in PQP hatted form.
   - Suggest `notation: 'pqp' | 'familiar'` on the `formula` check: familiar = a `map` AST or a density operator; PQP = contains `\widehat` or a doubled sum.
4. **No locality check on circuits.** Wanted by: 10.9. A student could entangle qubits 0 and 3 directly with one CNOT and pass.
   - Suggest `{ kind: 'circuit', doc, parties: [[0,1],[2,3]], meet: [1,2] }`: no quantum gate spans two parties, except gates on the `meet` qubits followed by their measurement; classical controls may cross.
5. **A witness goal accepts any witness.** Wanted by: 10.10(c), where 0 ≠ 1 would pass.
   - Suggest letting a `goal` check fix the witness's pieces, e.g. `nodes` for D₁ / D₂ as in the `diagram` check, or `stepHas` applying to the whole witness when it has only two steps.
6. **`goal.minSteps` cannot be 0** (`|| 1` in `_chainStatus`). Wanted by: 10.10(a). One-rule claims need a redundant middle diagram, so the exercise was redesigned with two causal processes.
   - Suggest allowing `minSteps: 0` for a goal whose single step names its rule.
7. **No grey (X-basis) classical spider.** PQP draws X measurement, encoding and the bastard spiders of (10.18)–(10.20) in both colours. In the Playground only the white (Z) dot exists, so an X measurement is Ĥ then a white dot. Wanted by: 10.4(b), and the §10.2.3.3 text.
   - Suggest a "basis" option on white dots (Z / X / Y), or a grey dot node type.
8. **No strong-complementarity (bialgebra) rewrite or named rule** (already known). The demo's (10.58) step is non-strict and checked with numbers. A strict ZX version of 10.6 or a GHZ exercise would need it.
9. **No "causality" rewrite**: "⏚ after a process assumed causal = ⏚" is checked only numerically, under the assumption. The rule notes in 10.7 and 10.10 are free text.
   - Suggest a named `causal` rule in `RuleBook` with a one-click rewrite when the selection is an assumed-causal box followed by discards.

## 5. Citations

**PQP.** Every PQP number cited in `ch10.html` and `ch10.mjs` is on the sheet:
- §10.1–10.4 and their subsections;
- equations (10.1)–(10.87) as listed;
- the page references pp. 684, 685, 689, 693, 694, 696, 697, 698, 699–702, 705–706, 709;
- §2.2.1, from p. 684.

Earlier sections are referred to only by chapter number and topic (Chapters 3–9), never by their exercises. The "See also" sections are listed on the sheet with their titles, checked in ch06/ch08/ch09.txt. They are not cited in the HTML except §9.4 (CNOT in ZX) in 10.6. The Bell state $B_0$ is cited as PQP p. 701 (Bell basis); its name $B_0$ comes from Chapter 5 (5.50). Nothing is quoted beyond a few words.

**Nielsen & Chuang** (`nc2010`): §1.3.3, §1.3.5, §1.3.6, §1.3.7, §2.1.2, §2.1.6, §2.1.7, §2.2.3, §2.2.5, §2.4.1, §2.4.2, §2.4.3, §4.2, §4.3, §8.2.3, §8.3.1, §8.3.4, §8.3.6.
- All are checked **at section-title level** against the publisher's contents PDF (beckassets 9781107002173_toc_001.pdf, fetched 2026-12-03); the section texts were not read.
- §2.2.5 is "Projective measurements" (§2.2.6 is POVMs).
- `nc2010.checked` in bib.js may need these sections added.

**Other existing keys:** `dirac1939`, `bennett1993`.

**Proposed new bib entries**, each checked against Crossref on 2026-12-03:
```js
coecke2011: { short: 'Coecke & Duncan 2011', authors: 'Bob Coecke and Ross Duncan',
  title: 'Interacting quantum observables: categorical algebra and diagrammatics',
  journal: 'New Journal of Physics', volume: '13', issue: '4', pages: '043016', year: 2011, doi: '10.1088/1367-2630/13/4/043016',
  note: 'The ZX-calculus: phases and (strong) complementarity with spiders.', checked: 'Crossref, doi:10.1088/1367-2630/13/4/043016.' },
selinger2007: { short: 'Selinger 2007', authors: 'Peter Selinger',
  title: 'Dagger compact closed categories and completely positive maps',
  journal: 'Electronic Notes in Theoretical Computer Science', volume: '170', pages: '139–163', year: 2007, doi: '10.1016/j.entcs.2006.12.018',
  note: 'Doubling (the CPM construction) and impure processes.', checked: 'Crossref, doi:10.1016/j.entcs.2006.12.018.' },
abramsky2004: { short: 'Abramsky & Coecke 2004', authors: 'Samson Abramsky and Bob Coecke',
  title: 'A categorical semantics of quantum protocols',
  journal: 'Proceedings of the 19th Annual IEEE Symposium on Logic in Computer Science (LICS 2004)', volume: '', pages: '415–425', year: 2004, doi: '10.1109/LICS.2004.1319636',
  note: 'The categorical axiomatics behind the pictures.', checked: 'Crossref, doi:10.1109/LICS.2004.1319636.' },
```
- `abramsky2004` is a proceedings paper. `formatEntry` prints `journal volume(issue), pages`, so with an empty volume it would print a stray space. The integrator may prefer a `publisher`-style entry.
- Candidates checked but **not cited**, available if wanted:
  - `zukowski1993` (Żukowski, Zeilinger, Horne & Ekert, "Event-ready-detectors" Bell experiment via entanglement swapping, PRL 71(26), 4287–4290, 1993, doi:10.1103/PhysRevLett.71.4287), for 10.9;
  - `barnum1996` (Barnum, Caves, Fuchs, Jozsa & Schumacher, Noncommuting mixed states cannot be broadcast, PRL 76(15), 2818–2821, 1996, doi:10.1103/PhysRevLett.76.2818), for no-broadcasting.

Until the three cited keys are merged, `book.js` renders them as `[? key]`.

## 6. Open questions

1. **Bib entries:** should the history paragraph cite the three proposed papers, or only PQP (§10.4 already gives them)? If only PQP, drop the three `cite` tags.
2. **10.9 locality:** acceptable unchecked for now, or should it wait for a locality check (Gap 4)?
3. **"Bastard spiders":** PQP's term is used once, in quotation-free paraphrase. Should the book prefer a neutral name ("mixed-leg spiders")?
4. **Spider numbers:** the Playground's spiders are unnormalised, so complementarity has ½ rather than PQP's 1/D and κ-copy has 1/√2. This is noted in a figure caption and in the dictionary. Should the Playground offer PQP's normalisation as an option?
5. **Chapter 6–9 cross-references:** the text says "Chapter 6 did it in detail" (non-signalling) and names Chapters 7–8 for white dots. Please confirm these match the chapters as written.

# Quantum Pictural Playground

A browser-based teaching tool for quantum pictorial diagrams and Dirac
notation, following Coecke & Kissinger's
[*Picturing Quantum Processes*](https://www.cambridge.org/core/books/picturing-quantum-processes/1119568B3101F3A685BE832FEEC53E52).
Features a **drag-and-drop diagram editor** and a **Dirac formula editor**
with **bidirectional synchronization**: diagrams generate Dirac expressions,
and student-written expressions are verified against diagrams.

![The Getting started workbook: a Bell-state circuit, its PQP diagram, a checked proof that it equals a cup, and its Dirac notation](docs/images/getting-started.png)

The default layout shows a **Circuit Editor** and a **Diagram Editor** side by side above a **Dirac editor**.
The interface uses a **Blender-style split-panel layout** where every panel
can be split, merged, resized, and assigned an arbitrary editor type.

A live demo (front end only, no login) can be found
[here](https://www.ccs.neu.edu/home/tmullen/qpp/)

---

## Features

### The textbook
- **Learning Quantum Picturalism** (`frontend/textbook/`, linked from the app bar as 📖 Textbook): a tutorial course following PQP chapter by chapter, Chapters 3–13, written for the Playground. The plan it was built from is `docs/curriculum-outline.md`; what the later chapters still want from the app is `docs/textbook-gaps.md`
- **Chapters written**: 3 (Processes as diagrams) to 13 (Quantum resources), each with demos, exercise starters with Submit checks, and hints.
- **Part II** (a pilot) follows Kissinger and van de Wetering's *Picturing Quantum Software* with the compilation editors, numbering its chapters as PQS does, and stands on its own (a reader can start there without Part I): **Chapter 2, The quantum circuit model** (7 demos, 10 exercises) — its own Playground tour, Part II's conventions, and tensors as arrays with one axis per leg, worked in the Numbers Editor's As a tensor view — **Chapter 3, The ZX-calculus** (12, 11) — spiders and the seven rules under PQS's names, ZX in action (teleportation, magic state injection, Bernstein–Vazirani) and circuits read from diagrams with post-selection — **Chapter 4, CNOT circuits and parity matrices** (4 demos, 6 exercises), **Chapter 5, Clifford circuits and diagrams** (4, 8), **Chapter 6, Stabilizer theory** (7, 10), **Chapter 7, Universal circuits** (4, 8), **Chapter 9, Measurement-based quantum computation** (5, 7) and **Chapter 10, Controlled gates and classical oracles** (5, 6) — H-boxes and their rules, CCZ and the Toffoli as H-box diagrams, phase functions as ANDs, the graphical Fourier transform, classical oracles and borrowed bits — and **Chapter 11, Clifford+T** (6, 5) — exact synthesis over 𝔻[ω], approximating any one-qubit gate with H and T (every word up to a T-count searched, and a section of the textbook's own on the Solovay–Kitaev theorem), spider nests, Reed–Muller decoding for fewer T gates, and catalysis (`textbook/pqsNN.html`, `tools/textbook/pqsNN.mjs`; workbooks `pqsNN-…`, under Textbook ▸ Part II in the Demos). A circuit check can insist on its gates: `only` (e.g. CNOTs alone), `maxGates`, `adjacent` (neighboring wires only), `maxControls`, `maxToffolis`, `controlledGates` (which gates a control may act on) and `maxT` (T and T† gates); with `sameAs` in place of `equals` it compares with another document of the workbook (without `doc`, any circuit of it will do), optionally up to a global phase, or, with `within: ε`, any one-qubit gate at most ε away (min over phases of the operator-norm distance). PQS citations were checked against both its online edition and its October 2024 PDF, whose numbering differs, and every exercise was checked against what PQS actually states
- **Cheatsheets** (`textbook/cheatsheets.html`, after the last chapter): the counterpart of PQS Chapter 8, every rule and normal form the Playground knows in printable tables (what it says, where PQP or PQS states it, and whether it holds in every theory), written from the app's own rule list so they always match what it does
- **Figures are live**: drawn from the demo workbooks by the app's own drawing code, with time going up in Part I and from left to right in Part II, as PQS draws it (`data-figure-orientation`). **Exercise statements** come from their starter workbooks, so the book and the app always agree; the book adds graded hints (no solutions)
- **Two notations** boxes connect the pictures to Dirac notation (and later density matrices) term by term, each correspondence cited; every citation was checked against its source (`textbook/js/bib.js`, `textbook/references.html`)
- **Exercise starters**: one workbook per exercise (Demos ▸ Textbook ▸ Part I · Picturing Quantum Processes ▸ Chapter N ▸ Exercises), with an **Exercise Area** showing the task. A proof can be an exercise **goal**: its given first and last steps are locked, and it is solved when every step checks, the chain proves the goal's relation (= is not met by ≈), there are enough steps in between, and each step names its rule (a step that only redraws the one before — the same pieces, the same way up — needs none). An exercise asked two ways gets a goal proof for each, and a goal can ask for the method too: one of the student's own steps must contain given pieces (4.3 (a) has to go through the snake)
- **Submit and auto-grading**: each exercise lists what a computer can check (`checks` in `tools/textbook/chNN.mjs`). **Submit** in the Exercise Area runs them on the work as it is (`js/core/ExerciseGrader.js`) and shows ✓ or ✗ for each, with what is still missing (never the answer). The checks:
  - a diagram is exactly a given Dirac formula, optionally built from given states and effects;
  - one of the student's own formulas is exactly a diagram, optionally with or without ⊗;
  - a proof checks (or fails), claims =, still starts from the given diagram, ends with a given one, or names its rules;
  - a goal proof is solved;
  - a circuit has a new column;
  - a proof of the student's own, using only symbols or a concrete piece, checks;
  - a **measurement pattern** in a Pattern Editor has (or has no) gflow, is measured in at most so many rounds, has at most so many vertices, and implements a given circuit up to a global phase (PQS ch. 9);
  - a Clifford circuit's **measurement outcomes**, measuring every qubit, are exactly given bit strings, or so many, or have given marginals (PQS §5.4.2);
  - a **multiple-choice question** is answered right. The questions are asked in the Exercise Area, one radio group each, or tick boxes for "tick all that apply". The answers are kept with the work, are graded by Submit, and show ✓ with an explanation, or ✗ with a hint (change the answer and Submit again). The textbook's explanation parts ("why…?", "which…?") are asked this way: 37 questions across 24 exercises, kept in `tools/textbook/questions.mjs`. Teachers can add questions to their own exercises in the authoring form.

  What is still not checked is listed as such (`ungraded`)

  ![Exercise 4.3 done both ways: the proof done PQP's way (through a snake) and the one-click slide are both solved, and Submit shows all checks passing](docs/images/exercise-submit.png)

- **Your work and progress** (signed in): an exercise keeps its own work. Your first change to a starter saves a copy to My Workbooks, "3.8 … (my work)", and later changes save to it a moment after you make them. Opening the exercise again opens your copy, whether from the Demos, the book's starter link or a reload. **Start over** puts the starter back. The Exercise Area also shows what the server has recorded: "✓ Solved Nov 22", or your last submission and the checks it still lacked, and the hints you opened (`core/js/lib/MyProgress.js`). Signed out, it suggests logging in to keep both
- **Activity**: opening a hint or a starter, solving an exercise and each Submit (with its score) are recorded as events (`core/js/lib/Activity.js`). With a backend, they are sent to it in batches (`core/js/lib/ProgressSync.js`; kept and retried if a send fails) and kept as the student's **progress** on their user record: each exercise opened, hints seen, submissions and best score, and when it was solved (see `backend/README.md`)

### Starting, signing in, and classes
- **Landing**: the app opens on a new, empty workbook, under a welcome splash (after Blender's) that fades on the first mouse move, key or click. Pointers to the demos, the textbook and logging in are on the splash. A `?demo=<id>` or `?open=<file>` link opens that workbook instead, with no splash. `?nosplash` also skips it.
- **Accounts** (app bar, when the server is running): **Create account** with an email address, a password (at least 8 characters) and your name, then **Log in**. While you are signed in, My Workbooks and your exercise progress are kept on the server. Your name's menu has **Change password…** and **Log out**. The app sends no email: a forgotten password is reset with a link from the administrator (`core/js/lib/Account.js`, `core/js/ui/AccountDialog.js`)
- **🛡 Admin** (the administrator only: an account with `admin: true`, set in the database by hand; see `backend/README.md`): every account, class and teacher-made exercise in one panel. Make an account a teacher or a student, put people in classes, take them out or move them, and make a password-reset link for anyone. Hide an exercise from students or show it, withdraw or restore it, and move or copy it to another class. **Invite a teacher** by email: you get a link to send them, and the account they create with it is a teacher's (`core/js/editors/AdminPanel/`)
- **👥 Classes** (a panel, `core/js/editors/ClassesPanel/`):
  - Teachers create classes, and the creator becomes the class's instructor. A teacher is an account with the instructor role, granted by the administrator (🛡 Admin, or an invitation to teach), or with `npm run teacher -- <email>` in `backend/`. Other accounts can only join classes.
  - The instructor chooses how students join: **with the class code** (students enter it under *Join a class*; *New code* replaces it), or **only by the instructor, by email**. Adding by email works in either mode.
  - An address that hasn't logged in yet is invited, and joins the class at its first login.
  - Instructors see the roster, invitations, and a students × exercises table: ✓ solved, ◐ submitted, · opened, with hints and scores on hover. They can remove students and withdraw invitations.
  - **A student's page**: click a student's name. It shows every textbook exercise, chapter by chapter: status, when it was solved, submissions and best score, what the last submission still lacked, hints opened, and when they were last active.
  - **Open their work**: opens the student's saved copy of an exercise, read-only ("a student's work, read-only" in the app bar). Changes aren't saved to it, Submit checks it without recording anything, and **← Back to the class** returns to their page. Only exercise copies can be opened; a student's other workbooks stay private.
  - Students see the class, its assignments and its instructors, and can leave.
  - **Assignments**: teachers write exercises of their own and assign them to a class (below). Students open them from the class; their work saves itself and their submissions are recorded, as for the textbook's exercises. Instructors see them in the progress table (A1, A2, …) and on each student's page, and can **Preview** or **Withdraw** each one.
- **Writing an exercise** (teachers; `js/editors/ExercisePanel/ExerciseAuthor.js`, `js/core/ExerciseAuthoring.js`): in any workbook's Exercise Area, **✎ Make this workbook an exercise**, or **✎ Make my own version** of a textbook exercise. The Exercise Area becomes a form:
  - title, level, the task (with a live preview), "you're done when", and the parts the computer doesn't check;
  - **checks**, from a menu: a diagram is a given value (**Capture from the diagram** takes it from your own answer, optionally with the pieces it must be built from), a proof gets from its first step to its last (a goal; optionally *the way asked*: one of their steps has at least so many of a piece), a proof checks, a Dirac formula is written, a matrix's properties, a circuit's gates, a new proof of the student's own. Renaming a document renames it in the checks;
  - **the starter**: save the workbook as it is now as what students get, then solve it yourself in the same workbook;
  - **Try them** runs every check on your answer (each should pass) and on the starter (each should fail);
  - **Assign** to one of your classes, and **Update** it there later. **Preview as a student** shows the Exercise Area as students will see it.

### Workbooks
- **A workbook** is what you save: its circuits, diagrams and proofs, the links between them, and the panel layout (with each panel's state)
- **Workbook Browser** — **Demos** (shipped with the app, read-only; in folders: *Textbook ▸ Part I or II ▸ Chapter ▸ Demos / Exercises* and *Software tour*) and **My Workbooks** in one tree; open, save, save a copy, rename, delete
- **Demos** open with their own layout; edit freely, then **Save a copy** to keep your changes
- **🔗 Share** — a link to the open workbook. The whole workbook is inside the link (compressed, in the part after `#`), so it needs no account or server and never passes through one; whoever opens it gets their own unsaved copy
- **My Workbooks** are saved on the server (MongoDB, `backend/`) when it is running, and in this browser otherwise. Saves from a stale tab are refused rather than overwriting newer work

### Circuit Editor
- **Quirk-style circuits** — drag gates onto wires; controls, anti-controls, swaps, phase gates; an **identity I** placeholder that does nothing (it holds a place on a wire, or keeps a step that would otherwise be empty, and every view reads straight past it). The palette's markers, the bookmark **π** and the slice **▯**, come after the gates
- **Wraps to the panel** — a long circuit fills the panel's width and carries on below, scrolling up and down: each band repeats the qubit labels, with a dashed "continued ↓" rule between bands and arrowheads where the wires leave one band and come back in the next (exports can draw it on one line, or wrapped at a number of steps per row — Quantikz as one row per `quantikz`, stacked and scaled together)
- **Live PQP diagram** — each circuit keeps a generated ZX-style diagram (CNOT = spiders joined by a horizontal leg). It is view-only — select, hover, frame and move its pieces, but change it through the circuit; to work on it as a diagram, copy it (A, ⌘C) into another diagram, or **Insert diagram…** in a proof
- **Dirac** — written step by step, e.g. `CNOT (H ⊗ I)|00⟩`, and verified like any diagram; or, with **Write as: Amplitudes**, as the output state on the basis states, e.g. `1/√2 (|00⟩ + |11⟩)`, with each outcome's chance (exact for Clifford+T: phases as e^{iπk/d}, parts like (2+√2)/4)
- **QFT and QFT†** — on any number of qubits: resizable gates made of H, controlled-phase and swap gates (a group you can expand)
- **Groups** — collapse a run of steps (a Grover diffusion, an oracle) into one labeled box to save space; expand it to edit it; put a control beside it to make it a controlled operation
- **Copy and paste** gates (⌘C / ⌘X / ⌘V), within a circuit or into another
- **Select gates, see their matrix** — click a gate, Shift-click more, or drag a box over several: the Numbers Editor shows the matrix of just those gates, on the qubits they touch
- **Named boxes** — **U** on the palette is a one-qubit gate known only by its name, like PQP's box f: name it in the inspector (U, f, ψ …), and U†, Uᵀ and U* are the same box turned. It has no matrix, so the circuit is checked with random values for it, as a diagram's box is; its diagram draws it as PQP's box
- **Circuits from diagrams** — **⇢▤** in the Diagram Editor reads the diagram as a circuit and opens it in a Circuit Editor, read again whenever the diagram changes (**Copy to edit** makes one to keep). Time runs up the drawing, and you choose how to read it: **As drawn** (a cup is a Bell pair made from |00⟩ with H and a CNOT; a cap is CNOT and H, post-selected on ⟨00|; spiders copy and merge with CNOTs onto fresh qubits; boxes are named boxes), **Pulled taut** (the wires straightened first, so a snake is a plain wire and a box round a bend is fᵀ), or **Measure and correct** (each cap a Bell measurement whose outcome is undone by gates controlled by it: Pauli gates where they will do, otherwise a one-qubit Clifford gate such as magic state injection's S, every outcome checked; a snake becomes teleportation). A line above the circuit says how it equals the diagram (diagram = 2 × circuit for a snake drawn as it is) and how likely its post-selections are (1/4, whatever the input). Hovering a step shows the pieces of the diagram it comes from, and the other way round. Diagrams of thin wires with one-wire boxes are read; the doubled picture, Σ sums and boxes on several wires are not yet
- **Rotations of any angle** — **Ry(θ)** rotates about the Y axis by an angle set in the inspector: a multiple of π, a number of radians, or a symbol. It is real, so controlled it brings no phase: onto an environment in |0⟩ that is discarded, it gives a channel of chosen strength, such as amplitude damping with γ = sin²(θ/2)
- **Readout** — past each output picker, the chance of measuring 1 on that wire, as a bar and a percentage; hover for P(0) and P(1), the qubit's Bloch vector, and whether it is a pure state of its own or entangled (or measured). It reads the state the circuit makes from its inputs, so it needs every input set (an open input makes the circuit a map: then a dash). The **Readout** switch in the doc bar turns it off
- **Registers** — click a qubit label, shift-click another, and **▭ Register** puts a labeled box round those wires. A register is read out as one number: the probability of each of its values, as a histogram (in the circuit's ⊗ order: top wire first, or last in Qiskit's). Click its name to rename it; 🗑 removes the register, not the wires
- **Slices** — drag **▯** from the palette onto a step (or press **▯ Slice** with gates selected) to highlight a layer of gates; drag its tab to move it and its ◂ ▸ grips to cover more steps. Click it and the Numbers Editor shows each step as a matrix on every wire (an idle wire is the identity) and, for several steps, their product written out, Sₙ · … · S₁ = M, as for the Diagram Editor's layers
- **Measurement** — the meter measures a qubit; from then on its wire is classical (a double line), and only controls may sit on it, making their step classically controlled. Outputs can be discarded (⏚). A measuring circuit is a quantum process, so its PQP diagram is **doubled**: thick quantum wires, thin classical ones, white dots for measurements and classical controls — enough for teleportation, which the checker confirms is exactly a wire

![The GHZ circuit, its generated PQP diagram, and the Dirac expression, verified as equivalent](docs/images/ghz.png)

![A QFT gate on three qubits applied to |101⟩: the Amplitude Viewer shows eight equal circles whose phases turn by 5/8 of a turn from one to the next, and the Numbers Editor writes the amplitudes exactly](docs/images/qft.png)
<p align="center"><em>QFT of |101⟩: one resizable gate, and in circle notation every amplitude the same size, the phase turning 5/8 of a turn each time</em></p>

### Proof Editor
- **Diagrammatic proofs** — D₁ ≈ D₂ = D₃ …, each step a copy of a diagram (never a live link)
- **＋ Step** duplicates the selected step (the usual way to make the next one); **Insert diagram…** copies in any diagram or a circuit's diagram
- **Every step checked** against the previous one, live: `=` exactly, `≈` up to a nonzero scalar
- **Symbolic diagrams** (boxes f, states ψ, phases α, α+β, 2α−π/2 …) checked by random substitution — a pass is overwhelming evidence, a fail is a definite counterexample
- **Assumptions** — "for causal Φ", "U unitary", "V an isometry": the checker samples values satisfying them (causality is linear, so a random causal map is a random point of exactly that set)
- **Sums** Σᵢ over a basis, drawn as in PQP
- **One-click rewrites** — select spiders (or Hadamards) and the inspector offers the rules that apply: **spider fusion** (also of two spiders joined through a cup or cap), **unfuse**, fusion read backwards as PQS uses it (**Unfuse the phase**: a spider's phase onto a one-legged spider of its own; **Unfuse these legs**: select a spider and some of its neighbors, and the legs to them move onto a new phase-free spider, an identity spider when there is one), **remove identity** (a phase-free two-legged spider, a cup or a cap when both its legs point the same way — or **any selection that equals plain wires on its legs**, checked under the proof's assumptions: select V and V† with *V unitary* and one click cancels them, noted *remove identity (V unitary)*), **remove identity box** (a Wire node joined to other boxes, PQP (3.4)), **H·H**, **color change** (and back), **π-copy** (the X(π) may sit on a bent wire), **strong complementarity**, both ways (a phase-free Z and X spider joined by one wire become a complete bipartite graph, and a complete bipartite graph becomes two spiders joined by one wire, PQP Thm 9.70; three CNOTs = SWAP is then a proof of one-click steps), **Euler decomposition of H** (H = Z(π/2) X(π/2) Z(π/2), and back, PQP (9.120)), **copy a basis state** (an X-basis spider state through a Z spider, or a computational basis state or effect, 0, 1 or a summed index i, through a Z spider), **complementarity**; and in the doubled picture **fuse ⏚ into a spider** (⏚ on a leg of a quantum spider or a white dot leaves a white dot without that leg, PQP (8.70), Thm 8.72: a CNOT onto |0⟩, then ⏚, is decoherence) and **⏚ as a sum over a basis** (⏚ = Σᵢ doubled ⟨i|, (6.37), and back), enough to rewrite a Stinespring dilation into its Kraus form. For graph-like diagrams (PQS ch. 5, 7) a **Graph-like ▾** menu in the same row, shown only when one applies, has **remove by local complementation** (an internal ±π/2 spider, Lemma 5.2.9), **remove by pivoting** (two joined internal 0/π spiders, Lemma 5.2.11), **fuse phase gadgets** (gf) and **walk a phase gadget through a CNOT** (PQS (7.14)–(7.16)). In a proof the result becomes the next step, noted with the rule. Each is checked before it is kept; scalars are exact (added as a scalar node, so the step is `=`) when the diagram is numeric, and `≈` when symbols make the scalar unknown
- **Rewrite by copy and paste** — ＋ Step, select the region to rewrite, Cmd+V the replacement (from any diagram or step): wires reconnect in order, and the step is checked
- **Forms of proof** — besides a chain of equations, a proof can be:
  - **by contradiction**: suppose an equation (H₁), and reach one that cannot hold, a *premise* such as "the plain wire is not an effect followed by a state" (its symbols stand for any boxes), or two different numbers;
  - **by cases**: one line for each value of a basis variable (**＋ Line… → Split into cases**), each proving the claim with the variable put to that value; or **for all i, j, …**, every step checked for every value at once (a spider phase written with one, aπ, aπ/2, aπ + α, is a measurement outcome a ∈ {0, 1}, as PQS writes them; rewrites in such a proof are checked for every outcome, fusion adds 2aπ up to 0, and π-copy moves X(aπ) through a spider with a numeric phase c, leaving c − 2c·aπ);
  - **a witness**: concrete diagrams that show a claim, such as a counterexample `D₁ ≠ D₂` worked out exactly, or an orthonormal set that is not a basis
- **Hypotheses and lines** — a proof's hypotheses H₁, H₂ … (given, or supposed with **＋ Suppose…**) are rules: select one side in a step and **Use →** (or **←**) replaces it by the other, checked by the rewrite itself, not with numbers (so a false supposition does no harm). A proof can have several **lines** L₁, L₂ …: a chain each, or one that **follows** from another line (by **no zero-divisors**, or **the adjoint of both sides**) or from **another proof, renamed** (U → V†); a proved line is a rule for later lines, and the claim is proved when any line ends in its two diagrams
- **Strict proofs** — a claim about every process theory, not just linear maps: each step must be a rule that holds in every theory, applied with the Playground, and is checked **picture for picture** (only connectivity matters: snakes, crossings and redrawing are the same picture; a slide, a bend, an unfold, a rewrite or a hypothesis is replayed on the step before and compared). Rules that hold only for linear maps (H·H = 1, spider rules, working out numbers) are refused, and so is a step drawn by hand that is not the same picture
- **What each step did** — the tools record what they did to a step (a rewrite, a slide, a bend, pull taut, folding, unfolding, using a hypothesis), saved with the proof, so a strict proof can be replayed after it is opened again
- **Kinds of proof** (Demos ▸ Software tour) — one finished proof of each kind: strict, by contradiction, with lines and a hypothesis, another proof renamed, by cases, for every value, and a witness
- **Approximating any gate with H and T** (Demos ▸ Software tour) — Ry(π/3) in the Approximation View: the Bloch ball filling in with words of H and T, the best word at each T-count, and Solovay–Kitaev level by level
- **Rule Reference** — every named rule (35: wiring, bends and turning over, boxes and assumptions, numbers, hypotheses and lines, spiders, linear maps), with what it says, where PQP states it (and its name in *Picturing Quantum Software*, such as PQS (sp), where it has one), how to apply it, and whether it holds in every theory; searchable, with *only rules for strict proofs*. The 📖 beside each step opens it, and **Use for Dₖ** names the rule on that step; the rule box also completes rule names as you type
- **The adjoint of a diagram** — a folded box can be turned over with **†**: it then stands for the adjoint of what is folded into it, and unfolding it puts back its contents reflected top to bottom, each piece turned over (PQP (4.28)) — so "g† ∘ g is self-adjoint" is a one-step proof from the picture

![Kinds of proof: a strict proof by contradiction that the cup is not separable — suppose H₁: cup = ψ₁ ⊗ ψ₂, put a snake in a wire, use H₁, bend ψ₁ round the cap, and reach the premise P₁ that cannot hold — beside the Rule Reference](docs/images/proofs.png)
<p align="center"><em>A proof by contradiction, strict: every step a rule of every process theory, checked picture for picture; the Rule Reference beside it</em></p>

<table><tr>
<td><img src="docs/images/necklace.png" alt="The necklace proof: three boxes slid round the bends of a snake and yanked straight, every step checked"></td>
<td><img src="docs/images/causal-compose.png" alt="Composing causal processes: with Φ and Ψ assumed causal, discarding Ψ∘Φ equals discarding the input"></td>
</tr><tr>
<td align="center"><em>Sliding boxes round bends (Prop. 4.30)</em></td>
<td align="center"><em>Causal processes compose (thick wires, ⏚, assumptions)</em></td>
</tr></table>

### Diagram Editor
- **PQP shapes** — boxes with a slanted side and states/effects with a clipped corner, so f, fᵀ, f† and f̄ are drawn (and computed) distinctly: one symbol, transformed
- **Sliding** — a box slides round a cup or cap (touching it, or along plain Wire pieces, which stay put) and comes out as its transpose, as a single undoable rewrite; afterwards the diagram is tidied: the box clear of the bend and of what comes next on its leg (making room if needed) and the legs far enough apart for it; the box is shown running along its leg, round the curve of the bend and out along the other leg, turning with the wire so that it arrives half turned, as its transpose is drawn
- **Bending a state or effect** (PQP Def. 4.23) — a state whose wire goes into a cap bends round it: the cap goes and the state becomes its transpose, an effect (rotated 180°), on the cap's other leg; an effect fed by a cup becomes a state the same way. It is the rewrite **Bend round a cap / cup (transpose)**, checked equal, and named on its own in a proof step; it plays the same way, the state turning as it goes round the cap
- **Pulling taut** (PQP §4: wires are string, only connectivity matters) — snakes vanish, crossings go, and the boxes riding a wire slide along it into a column; any that went round a bend come out transposed. An animated preview shows the string tightening and the boxes turning as they go round, with a scrubber, then **Apply**. Every result is checked equal to the original first. **Pull just a stretch taut**: select two pieces and press **T**, and only the string between them is pulled (the rest stays as it is). **Insert snake** (**Y**, or ∿): a selected wire gets a cap and a cup — the yanking equation (4.8) read backwards
- **Folding** — select some nodes and press **B**: they become one named box that means exactly what is folded into it (so folding and unfolding are steps a proof can take); **U** unfolds it
- **Pauli box (PQS)** — the last piece under Components: a folded box for a Pauli string (*Picturing Quantum Software* §6.2, Def. 6.2.3, unrolled as (6.8)), with the outcome as its first output, so plugging ⟨k| into the outcome gives the projector ½(I + (−1)ᵏP) exactly. Rename it (XZ, IYY, …) and it becomes that string's box, keeping the wires on the legs it still has; **U** unfolds it into PQS's diagram
- **H-box (PQS)** — in the palette under Components (not the toolbar): the H-box of *Picturing Quantum Software* (10.8), every entry 1/√2 except the all-ones one, e^{iα}/√2. With no label its phase is π (10.10), so a two-legged one is the Hadamard (10.11). Its rules are in an **H-box ▾** menu of the rewrite row, shown only when one applies: **fuse H-boxes** through a Hadamard (10.24), **one-legged H-box ↔ Z spider** (10.20), **H-box ↔ Hadamard** (10.11), the **ZH bialgebra** (10.29), **two wires from a Z spider are one** and **Z(π) on an H-box** (10.34), **absorb |1⟩** (10.25), **|0⟩ breaks it up** (10.30), and the **graphical Fourier transform** into phase gadgets (Theorem 10.2.2). Like every rewrite, each is checked before it is kept, and the number it introduces is added
- **Phases on the rim** — a Z or X spider with a numeric phase carries a thin colored arc just outside its rim, from the right round to the phase (anticlockwise; a negative phase clockwise), like the complex plane, in the Amplitude Viewer's colors; phase 0 and symbolic phases (α) have none. Select a spider and drag the bead at the arc's end round it to set the phase: it snaps to π/4, or to π/24 with Shift, and the whole turn is one undo step. The **◔** view option hides the arcs (in exports too)
- **∘/⊗ structure, layer by layer** — the **∘⊗** view option outlines how the diagram reads as a formula: layers composed in sequence (∘, bottom to top) and the pieces of each layer side by side (⊗). A wire passing through a layer without touching anything in it is part of that layer as an identity, drawn as a band marked **1**, so each layer's legs line up with the next and the layers multiply. Click a layer to select it, shift-click another (or drag a box round their numbers, which is easy with a finger) to select the layers between too: the **Numbers Editor** shows each layer's matrix and their product, written out (`js/editors/DiagramEditor/Layers.js`)
- **The doubled picture** (PQP ch. 6–8) — thick quantum wires and thin classical ones; doubled generators, general processes, white dots (copy, delete, measure, encode, decoherence) and discard ⏚; strict PQP typing (thin wires in a doubled diagram are classical, so a thin phase spider there is flagged in red); fully checkable in proofs
- **10 generator types** from ZX-calculus / categorical quantum mechanics:
  Z Spider, X Spider, Hadamard, Morphism box, Cup (η), Cap (ε), Swap (σ),
  State (ψ), Effect, Scalar
- **Bottom-to-top flow** (PQP convention): inputs from below, outputs above.
  "↑ time" indicator in the canvas corner.
- **No tool modes** — drag port handles to wire, drag nodes to move, 🗑 deletes the selection. Pan (Alt+drag), Zoom (scroll), **F** frames the selection (or the whole diagram). **Drop into a wire**: drag a loose box (nothing wired to it yet) over a wire and the wire lights up; release and the box is spliced into it, in line, with room made if the wire was short (hold **Alt** to just move it). **A** selects every piece, or nothing when every piece already is. **M** merges a selected Wire piece joined at both ends into its wire (the *Remove identity box (3.4)* rewrite; selecting a wire next to it works too).
- **Names**: ✎ beside a diagram, circuit or proof menu renames it in place; Enter keeps the new name and Escape the old one. **＋ New** opens the same box, with a name suggested. Names are unique within a kind, so a duplicate is refused. A circuit's diagram is named after the circuit and follows its renames. In an exercise, the documents its checks refer to keep their names: their ✎ is disabled and its tooltip says why (`js/ui/InlineRename.js`)
- **Inspector** — edit the selected node's label/phase and its number of input/output legs. States and effects can have several legs too: PQP draws a state of several systems as one wide triangle (Def. 4.2). A basis label then has one symbol per leg, so `01` is |01⟩. Labels may be typed in LaTeX, previewed as you type and stored as Unicode (`js/core/LatexSymbols.js`): `\psi` → ψ, `\pi/2` → π/2, `1/\sqrt{2}` or `\frac{1}{\sqrt{2}}` → 1/√2, `f_1` → f₁, `U^\dagger` → U†
- **Spider legs** — wires between two spiders are legs (direction-free, by flexsymmetry): drawn straight between the dots, added on demand, and removed together with the wire
- **Phase/label editing** — double-click any node
- **Palette sidebar**, **multiple diagrams**, **undo/redo** (Cmd/Ctrl+Z)
- **Boundary markers** — numbered "in/out" labels on open ports

![The snake, layer by layer: in the Diagram Editor's ∘/⊗ view, layer 1 is the cup beside the identity on the input wire, and layer 2 is the cap beside the identity on the output wire, both selected; the Numbers Editor writes out L₂ · L₁ = M, a 2 × 8 matrix times an 8 × 2 one, and M is the 2 × 2 identity](docs/images/layers-snake.png)
<p align="center"><em>The yanking equation in numbers: select both layers of a snake and the Numbers Editor multiplies them out. Each layer is tensored with an identity (the band marked 1) on the wire passing through it, and the product is the identity</em></p>

<table><tr>
<td><img src="docs/images/pull-taut.png" alt="Pull taut, frame by frame: a zigzag string with five boxes unfolds into a straight column, the boxes that go round a bend turning over"></td>
</tr><tr>
<td align="center"><em>Pull taut: the string unfolds and the boxes ride it; the ones that go round a bend come out transposed</em></td>
</tr><tr>
<td align="center"><img src="docs/images/slide.png" alt="Sliding a box round a cup, frame by frame: f runs down its leg, round the bend and up the other leg, turning over"></td>
</tr><tr>
<td align="center"><em>Slide (S): f goes round the cup and comes out as fᵀ</em></td>
</tr><tr>
<td align="center"><img src="docs/images/bend.png" alt="Bending a state round a cap, frame by frame: ψ runs up its wire, round the cap, turning as it goes, and comes out as the effect ψᵀ"></td>
</tr><tr>
<td align="center"><em>Bend round a cap (S): the state ψ turns with the wire and comes out as the effect ψᵀ (Def. 4.23)</em></td>
</tr></table>

### Dirac Formula Editor
- **Formula first, compact**: one header row (what it's linked to, ⊗ order, whether the two agree, Verify, Generate, ＋ Save), then the **rendered formula**, then the LaTeX (two lines, growing as you type) with a slim strip of snippet buttons under it, then the saved formulas. The formula stays in sight even in a short panel at the bottom of the window
- LaTeX textarea with **live KaTeX rendering** and snippet buttons
- **Linked to diagrams** — dropdown selector for which diagram to sync with
- **Generate** — diagram → Dirac expression (per-component, with recognition). A symbolic component is written as a short product (g f |ψ⟩) when that is right, and otherwise in layers, one ⊗ layer per box, with SWAPs where wires cross and cups and caps as Σᵢ|ii⟩ and Σᵢ⟨ii|. Each form is checked against the diagram before it is offered
- **Verify** — student expression vs diagram: ✓ Equivalent / ✗ Not equivalent. Symbols (f, ψ, π, α) are checked by random substitution, the same on both sides, as in the proof checker. A formula may use `\mathrm{SWAP}` and the partial trace `\mathrm{Tr}_{k}(…)` (output wire k fed back into input wire k, wires counted in ⊗ order; `_{2,3}` for several), so a tensor network with a feedback loop, PQS (2.6), can be written with ⊗, composition, SWAP and Tr
- **Never overwrites student work** — generated forms shown as suggestions
- **Quantum processes in two notations, side by side** — a doubled diagram (or a circuit that measures) is written both the familiar way, `ρ ↦ Σ K ρ K†` (or, for a state, its density operator), and in PQP's doubled notation, `Σᵢ |i⟩ ⊗ ⟨i|̂` with `\widehat{f}` = f̄ ⊗ f wire by wire. **Write in** chooses which goes in the editor; either is verified. A classical (thin) wire is a diagonal `|i⟩⟨i|` in the familiar form and a single index in PQP's. Every generated expression is checked against the diagram before it is shown; teleportation comes out as `ρ ↦ ρ` and `\widehat{I}`
- **Sums over a basis** — `\sum_{i,j} …` (kets and bras labeled i, j take 0 and 1), for diagrams with a Σ and in processes

### Numbers
- **A Numbers Editor** (any panel's editor menu) shows what a circuit, diagram — or the gates selected in a circuit, its shown bookmark π_n, the nodes selected in a diagram, or with a wire selected what is on that wire (everything that flows into it) — is in numbers: its matrix written out, exactly where it can be (H = 1/√2 · [[1, 1], [1, −1]]), or switched to a color map (brightness = size, color = phase; hover a cell for its value); a state as its **state vector or its density matrix** ρ = |ψ⟩⟨ψ| (a **State as** switch picks which; a mixed state has only ρ, unless ρ is pure — rank 1 — when its state vector is offered too), whether it is unitary or causal; a quantum process's doubled matrix (its superoperator, PQP's f̂ = f̄ ⊗ f) and its **Choi matrix** Λ = Σᵢⱼ |i⟩⟨j| ⊗ Φ(|i⟩⟨j|), with whether it is completely positive (Λ ≥ 0) and its Choi rank (the fewest Kraus operators); a state's **density matrix** in the doubled picture (and the probabilities of its classical outcomes), a **Bloch sphere** for one qubit (pure on the surface, mixed inside), and for a state of several qubits (up to 8) **Each qubit on its own**: a Bloch ball per qubit with its reduced state, the others traced out, so a qubit entangled with the rest sits inside its ball (a Bell pair's two at the center); the balls turn together, and every Bloch vector is colored by its length, red 0 → green 1, with that scale beside it
- **As a tensor** (PQS ch. 2) — the Numbers Editor also shows the same numbers as the array they are: one **axis per leg**, each of length 2, so a ket (0 in, 1 out) is an array with one axis and 2 entries, and CNOT (2 in, 2 out) one with four axes and 2⁴ = 16. The array is drawn as nested grids, each block marked with its index on that axis; **Flattened** lays the same numbers out as the vector or matrix, the output legs' digits making the row and the input legs' the column. Every leg has a color, used for its axis, its digits and its chip; hovering the array rings the legs in the diagram in those colors, and hovering an entry writes its index (0 or 1) beside each leg. Linked to a circuit (or its selected gates), the legs are its open wire ends, outlined in their colors with the index beside each. A leg whose wire has a name is called by it: select a wire in the Diagram Editor to name it (an index, as PQS writes a, i, x on a tensor network; drawn beside it and not part of the maths) (`js/editors/NumbersView/TensorArray.js`)

- **Layers and their product** — with a layer of the Diagram Editor's ∘/⊗ view selected, the Numbers Editor shows that layer's matrix, identities included; with adjacent layers selected, it writes out the multiplication, Lₙ · … · L₁ = M, each layer's matrix beside the next (the first layer on the right, as it acts first), followed by everything it says about M

- **A mix or superposition as a picture** — the Diagram Editor's menu also lists the Mix & Superpose documents (under *Mixes & superpositions*). Choosing one shows it as PQP writes it, read-only: each term's diagram with its weight, joined by + (or −). In a mixture, Σ pᵢ D̂ᵢ, every term is doubled: a pure term is drawn with its generators thick (f̄ ⊗ f), and one already in the doubled picture as it is. In a superposition, Σ cᵢ Dᵢ, the diagrams are added as they are. With *Record which term ran*, each term carries its classical label (⊗ 0, ⊗ 1, …). It follows its terms as they are edited
- **An Amplitude Viewer** (its own editor) shows a state's amplitudes, switched between **Circles**, **List** and **Q-sphere**. Circles is circle notation as in *Programming Quantum Computers*: a circle per basis state, filled area = probability, the line in it = phase (to the right for 0, anticlockwise) and its color the phase, as in the color map. The circles always form a full rectangle — 2ᵃ wide and 2ᵇ high — the one that best fits the panel, re-chosen as you resize it (8 in a wide panel are 8 × 1, in a tall one 2 × 4; 16 in a square one 4 × 4). List is a row per basis state — the Born-rule probabilities of measuring every qubit — the amplitude written out exactly (1/√2, i/2, …), a probability bar colored by its phase, the probability and the phase (past 32 states the zero amplitudes are left out). Q-sphere is Qiskit's picture: a dot per basis state on a sphere you turn by dragging, |0…0⟩ at the north pole, |1…1⟩ at the south and the states with w ones on the circle between at polar angle π·w/n (as in Qiskit). Longitude is the Playground's own: each qubit has a direction around the sphere and a state faces the qubits that are 1 in it, so |100⟩, |010⟩, |001⟩ face q0, q1, q2, a state faces away from its complement, and states one bit flip apart are close together; a dot's area is its probability and its color its phase, as in the circles, and hovering a dot gives its amplitude (up to 7 qubits; one sphere per outcome with Split by outcome, all turning together). The key sits on its own line under the bar, and in Q-sphere and List a small color wheel in the corner shows the phase colors on the complex unit circle (1 red, i green, −1 cyan, −i violet). The phase colors are the same everywhere: red 0, green π/2, cyan π, violet 3π/2 (`js/core/PhaseColour.js`). A mixed state (after a measurement or a discard) has no phases, so it shows only the probabilities, in gray in every notation
- **Part of a state, and measured branches** — in the Amplitude Viewer, the **Wires** chips pick which wires to show (shift-click: just that one). A part that is a state of its own is shown with its amplitudes (phases relative: a part has no global phase). A part entangled with the wires left out has no amplitudes of its own: it is drawn in gray, the probabilities of measuring just it, under an **Entangled with q1: …** note naming the fewest wires it is entangled with. With measured wires, **Split by outcome** (on by default) shows one panel per outcome, headed with its probability: each outcome leaves the other wires in a state of their own, with amplitudes again. Unsplit, the panel says it is mixed because of the measurement. Export stacks the panels under their headings
- **Bookmarks π_n** — drag the **π** from the Circuit Editor's palette between two steps to mark the state there (π_n: after n steps; π₀ is the inputs). Click its tab to show that state in the Amplitude Viewer and the Numbers Editor, click again for the output; drag the tab to move it, off the circuit to remove it. A bookmark stays after the step it follows as steps are inserted or removed, and is saved with the circuit

![A GHZ circuit with a bookmark π₁ after its Hadamard: the Numbers Editor shows π₁'s state vector 1/√2 · (1, 0, 0, 0, 1, 0, 0, 0), and the Amplitude Viewer shows it as a row of eight circles, |000⟩ and |100⟩ half filled](docs/images/circle-bookmark.png)

![The Amplitude Viewer on a measured circuit: split by the outcome of the measured q0, each outcome (probability 50%) leaves q1, q2 in a state of their own, with phases; below, q0 alone is grayed out under a note that it is entangled with q1](docs/images/amplitudes.png)
<p align="center"><em>Split by outcome: each result of measuring q0 leaves q1, q2 a state with amplitudes again. Below, q0 alone: entangled with q1, so only probabilities, and the viewer says so</em></p>

### Scratchpad
- **A notepad and a calculator** for the mathematics of quantum computing (any panel's editor menu). Lines of typed LaTeX, rendered as you leave them, and plain notes, with ink on top. The two modes don't mix: with **⌨ Type** a stylus clicks and selects like a mouse, and with **✎ Pen** a stylus, mouse or finger writes (a resting palm is ignored while a stylus is in use). Ink is kept as notes
- **Calculate** (⌘↵ / Ctrl+Enter) the selected part of a line, or all of it: an expression is written out below (`H|0\rangle = \frac{1}{\sqrt{2}}|0\rangle + …`); an equation gets ✓, ✗, or ≈ when it holds only up to a factor (XZ = ZX is off by −1), checked at random values for any symbols such as θ; a definition `A := …` names a value for the lines below, as in a notebook
- **Quantum conventions**: gates by name (H, X, Y, Z, S, T, CNOT, CZ, SWAP), kets, bras and brakets, ⊗, matrices (`pmatrix`), adjoints, transposes, inverses, powers, determinants and traces, commutators [A, B] and anticommutators {A, B}, and exponentials of matrices (e^{−iθX/2}). **Operations ▾** lists what can be done with a value: eigenvalues, the Bloch vector of a qubit state, probabilities, normalizing, …
- **Undo and redo** every change (⌘Z / ⇧⌘Z): typing, lines, results and ink. The page is saved with the workbook (`js/editors/Scratchpad/Scratchpad.js`, `js/core/ScratchMath.js`)

### Compilation editors (from *Picturing Quantum Software*)
The editor menu groups the editor types: **Make** (Circuit, Diagram, Proof, Mix & Superpose, Scratchpad), **See** (Dirac, Numbers, Amplitudes, Rule Reference), **Compilation (PQS)** (Optimizer, Boolean View, Stabilizer View, Pattern Editor, Code Editor) and **Workbook**. The **⚙ Compilation** workspace opens a circuit with the Optimizer beside it and its Boolean and stabilizer readings below.

### Boolean View
- **A Boolean View** (any panel's editor menu) reads a circuit — or the gates selected in it — that acts classically on basis states, as *Picturing Quantum Software* does: X gates with any controls (NOT, CNOT, Toffoli), swaps, and diagonal phase gates (Z, S, T, Z(θ), with any controls), so that U|x⟩ = e^(iφ(x)) |f(x)⟩. It shows the **parity matrix** A over 𝔽₂, with f(x) = A x ⊕ b written out (PQS §4.1); the **phase polynomial** φ(x) as a sum of parities of the inputs, a controlled phase expanded with x·y = ½(x + y − x⊕y) (PQS §7.1); the same φ(x) **as ANDs**, a sum of products of the inputs, each a multiply-controlled phase (the pseudo-Boolean Fourier transform, PQS §10.1.3), also when f is not affine; a **classical oracle** |x, y⟩ ↦ |x, y ⊕ f(x)⟩ recognized, with f written as an XOR of ANDs (PQS Def. 10.3.2); and the **truth table** with each phase, Toffolis included (PQS §10.3). **Synthesize as CNOTs** builds a new circuit with the same parity matrix by Gaussian elimination (PQS §4.1.3). When every input is |0⟩ or |+⟩ and the gates are CNOTs, a section **As a subspace** reads the state as PQS §4.3 does: a basis of the subspace S of 𝔽₂ⁿ it sums over (Thm 4.3.2), its elements, S⊥ with its parity checks (the X-Z normal form), and **Draw the Z-X normal form**, which opens the normal form as a new diagram (Def. 4.3.1). When every phase is a multiple of π/4, a section **π/4 gadgets and spider nests** reads the phase polynomial as PQS §11.2–11.3 does: the T-count as written, whether the gadgets are 3-even (a Clifford: a spider nest) or strongly 3-even (the identity), the indicator polynomial and its degree (at most n − 4 for a spider nest), and Reed–Muller decoding up to 6 qubits, with a button that builds the circuit with the fewest π/4 gadgets — the decoded gadgets, the diagonal Clifford that makes up the difference, and the parity matrix.

### Stabilizer View
- **A Stabilizer View** (any panel's editor menu) reads a Clifford circuit — H, S, S†, Paulis, CNOT, CZ, CY and swaps, with anti-controls — with a stabilizer tableau, as *Picturing Quantum Software* does (ch. 6). With every input fixed (|0⟩, |1⟩, |+⟩, |−⟩, |±i⟩; a |T⟩ input is named as not a stabilizer state) it shows the **stabilizers** of the state the circuit makes, as the tableau gives them and row-reduced (GHZ: +XXX, +ZZI, +IZZ), and **what measuring every qubit gives**: the parities A x = b read off the Z-only stabilizers, each outcome's probability and each qubit's marginal (strong simulation), and **Sample outcomes**, 10, 100 or 1000 shots drawn as PQS Prop. 5.4.10 does, counts beside the exact values (weak simulation, PQS §5.4.2); otherwise the circuit's **tableau**, where it sends each X_q and Z_q (U X_q U†, U Z_q U†), and a box to **push a Pauli string through** it. A folded section, **As bit strings**, writes Paulis as PQS's (z | x), Z bits first, and the circuit as its **symplectic matrix** Ŝ(U) over 𝔽₂, checked to be symplectic (PQS §6.4.3–6.4.4). A unitary of up to four qubits that is not Clifford is checked for **level 3 of the Clifford hierarchy** — whether it sends every Pauli to a Clifford (PQS Def. 6.5.1): T, CS and the Toffoli are, Z(π/8) is not

### Pattern Editor
- **A Pattern Editor** (any panel's editor menu) draws measurement patterns, as *Picturing Quantum Software* does (ch. 9): an open graph whose non-output vertices are measured, each in the XY, XZ or YZ plane (PQS §9.5). Double-click for a vertex, drag one to move it, drag from a selected vertex's handle to another to join them (or unjoin them), 🗑 to delete; the inspector sets a vertex's role (input, output, measured), angle and plane (a vertex outside the XY plane has its plane's name under it). It shows whether the pattern is **deterministic** — a **gflow**, found by Gaussian elimination over 𝔽₂, with the rounds it measures in and each vertex's correction set (PQS §9.2), or a **3-plane gflow** (PQS Def. 9.5.2) once a vertex is in another plane — and makes it a **ZX-diagram** (the graph state, each measured vertex with its effect, as in PQS (9.6) and (9.31)) or, with a gflow, a **circuit** (extracted as the Optimizer does, PQS §9.4; an XZ or YZ vertex is read as a phase gadget, PQS (9.33), and pivoted away during extraction, after Backens et al. 2021). Its Examples menu has a line, a CZ, and a 3 × 5 **cluster state** with a carved version (PQS §9.1.1). The pattern is saved with the workbook, in the panel, and an exercise can grade it (its gflow, rounds, size, and the map it implements).

### Optimizer
- **An Optimizer** (any panel's editor menu) simplifies a circuit as a ZX-diagram and extracts a new one, as *Picturing Quantum Software* does (§3.4, ch. 5). It reads the circuit's gates (a Toffoli as Clifford+T with seven T gates, a controlled phase as CNOTs and phases), makes them a graph-like diagram (Z spiders joined by Hadamard edges), simplifies it — spider fusion, and at the Clifford level identity removal, local complementation and pivoting — and extracts a circuit: phases on the frontier as Z(α) gates, Hadamard edges as CZs, Gaussian elimination over 𝔽₂ as CNOTs, and swaps for what is left; H·CZ·H is written as a CNOT. It shows the counts before and after (gates, two-qubit gates, T gates, non-Clifford phases, H), what the simplification did, and that the new circuit is the same map (up to a global phase, which it drops). **Open as a new circuit** adds it to the workbook. For a one-qubit Clifford+T circuit, a section **Exact synthesis** runs PQS's Algorithm 5 (§11.1.1) exactly, in the ring 𝔻[ω]: the matrix as (1/δᵏ)·(a matrix over ℤ[ω]), each H·Tˡ that lowers the least denominator exponent, the circuit that comes out with its T-count, and **Open the synthesized circuit**
- **An Approximation View** (any panel's editor menu, under Compilation (PQS)) takes a one-qubit circuit's gate as a target for H and T gates, Clifford+T or not (Z(π/7), Ry(π/3)), with the error ε = min over phases of ‖U − e^{iφ}V‖. **Words of H and T** lists every Clifford+T gate up to a T-count once each, as a word of the Matsumoto–Amano normal form Tᵃ(HT | SHT)* C, and draws them on a Bloch sphere you can turn: where each sends |0⟩, or each as a turn, a point of the Bloch ball (axis × angle/π). A slider sets the T-count (up to 10, about 74 000 words) and the ball fills in; the target and the nearest word are circled. A table gives the best word at every T-count up to 16, found by trying all of them (about 5 million). A chart plots ε against the T-count on log scales: the best words, Solovay–Kitaev's levels, and the 3 log₂(1/ε) of optimal synthesis. **Solovay–Kitaev** runs Dawson and Nielsen's algorithm from a base of every word with T-count at most 6, 8 or 10, for up to four levels, with ε, the turns θ of Δ and φ of v and w, the gates and the T-count of each level. Pick a level and its balanced group commutator Δ = v w v† w† is drawn as a walk through the Bloch ball of turns, four legs of length φ that nearly close up. Any word, and any level up to 2 500 gates, opens as a new circuit (`js/core/ApproxSynthesis.js`)

### Colors
- **🎨 Colors** in the app bar switches every Z spider, X spider and Hadamard, in diagrams, circuits, the textbook's figures and exports, between PQS's green and red and a **color-blind-safe** blue and vermillion (Okabe and Ito's palette, which stays distinguishable with red–green color blindness). The choice is kept in the browser, so the textbook follows the app (`js/core/Palette.js`)

![The Getting started workbook in the color-blind-safe palette: Z spiders blue, X spiders vermillion, Hadamards yellow, in the circuit, the diagram and the proof](docs/images/palette-cvd.png)

### Export
- **⤓ Export** in the Diagram Editor, the proof editor (the whole proof, steps side by side), the Circuit Editor, the Amplitude Viewer (circles or list) and on every matrix and vector in the Numbers Editor opens an **Export Options** editor beside it
- **Images** — PNG, JPEG or PDF at a width in pixels (the height follows), on white (dark lines — for papers), transparent (PNG) or dark (as on screen)
- **LaTeX** — **TikZ** for any of them (the picture itself, drawn by the same code that draws the screen), **Quantikz** for circuits (collapsed groups as one gate, measurements turning wires classical), **amsmath** `pmatrix` for matrices and vectors written out; sized to the **full or half width** of an ACM two-column page (`\textwidth` / `\columnwidth`), optionally as a **standalone** document that compiles on its own; **Copy** puts it on the clipboard
- **Circuits** are exported as the Circuit Editor shows them: **As on screen** (wrapped where the editor wrapped it when Export was clicked, the default), on **one line**, or in **rows of** so many steps. Their **registers** and **slices** go too (Quantikz: `\gategroup` boxes, split where a row breaks), and, as an option, the **readout**: the chance of 1 past each wire and each register's values (Quantikz: right-hand labels, a register's spanning its wires)
- **Save…** asks where to save the file (Chrome, Edge); other browsers save to their downloads folder

### Linking the views
- **Hover a term** of a generated Dirac expression and the diagram nodes (and circuit step) it comes from light up; hover a node or a gate and its term lights up

![Exercise 4.9's teleportation diagram and its Dirac formula: hovering U† in (Σᵢ⟨ii| ⊗ I)(I ⊗ U† ⊗ Uᵀ)(|ψ⟩ ⊗ Σᵢ|ii⟩) lights up that box in the diagram](docs/images/dirac-hover.png)
<p align="center"><em>A formula written in layers read off the picture — no SWAPs where no wires cross — and each piece its own hover target</em></p>
- **∘⊗** in the Diagram Editor's bar shows how the diagram reads as a formula: layers composed in sequence (∘, bottom to top) and pieces side by side (⊗)

### Diagram → Dirac Translation
- **Component decomposition** — disconnected pieces translated independently
- **Named-object recognition** — CNOT, CZ, SWAP, H, X, Y, Z, S, T, Bell
  states/effects, computational basis (up to scalar)
- **Pedagogical classification** (Categories A–G)
- **Scalar folding** — canceling scalars simplified away
- **Tensor contraction** — pairwise tensor-network contraction (greedy order); wire order follows port positions, left to right

### Verification
- Shape-aware; phase vs scalar distinction; pedagogical hints on disagreement

### Layout Engine
- Split / merge / resize panels; switch editor type per-panel

---

## Getting Started

No build step required — pure vanilla ES modules + one CDN dependency (KaTeX).
The frontend and backend are independent: deploy them separately.

**Two parts live in their own repositories**, as git submodules. They're private for now, so cloning them
needs access:

- `frontend/core/` is the playground itself, with no quantum code in it:
  [tonymullen/playground-core](https://github.com/tonymullen/playground-core), described in `frontend/core/README.md`.
- `backend/` is the server: [tonymullen/playground-server](https://github.com/tonymullen/playground-server).

Clone with them, and update them, like this:

```
git clone --recurse-submodules https://github.com/tonymullen/quantum-pictural-playground.git
git submodule update --init --recursive        # in a clone made without them
```

**To change the core or the server**, work inside its directory: it's a clone of its own repository.

1. Commit and push there.
2. Commit the new pointer here (`git add frontend/core`). Each app then moves to the new version when it's ready.

When deploying the frontend, include `frontend/core/`.

**Frontend** (`frontend/`): static files. Copy the folder's contents to any
web directory (e.g. a subfolder of `public_html`) and serve them with any HTTP
server; every path in the app is relative. For local work, serve `frontend/`
with your own server, e.g. `cd frontend && python3 -m http.server 8000`, and
open **http://localhost:8000**. It must be served over HTTP (not `file://`).

**Before deploying, run `node frontend/tools/stamp-assets.mjs`** (and commit the result). It stamps each
stylesheet and the entry script in `index.html` with a hash of its contents (`css/main.css?v=3f9c2a1b`), so a
server, proxy or CDN that caches by URL can't keep serving an old stylesheet after a deploy — clearing the
browser's cache doesn't clear theirs. The JavaScript modules that `app.js` imports are not stamped, so serve
`.html`, `.js` and `.css` with `Cache-Control: no-cache` (the browser checks back, and gets `304 Not Modified`
when nothing changed), or keep cache lifetimes short. On Apache (`public_html`), for example, in `.htaccess`:

```apache
<FilesMatch "\.(html|js|css|json)$">
  Header set Cache-Control "no-cache"
</FilesMatch>
```

Set where the backend is in **`frontend/.env`** (`API_BASE`; copy `frontend/.env.example`), then run
`node frontend/tools/configure.mjs` to write it into `frontend/config.js` (the app is static files, so it can't
read `.env` itself). With no backend, My Workbooks is kept in the visitor's browser; on `localhost` the app
tries `http://localhost:8080/api` by default.

**Backend** (`backend/`, optional): a JSON API only (Express + MongoDB), called
by the frontend across origins. See [backend/README.md](backend/README.md).

```bash
cd backend
npm install
cp .env.example .env    # the MongoDB connection string, where the app is, allowed origins, …
npm start               # API on http://localhost:8080/api
```

Its settings, including **`MONGODB_URI`** (a local server, or a cloud cluster such as MongoDB Atlas), are in
`backend/.env`, which git ignores; on a cloud host, set the same variables in its own settings instead.

Tests: open `tests/test-fixtures.html` from the served frontend; the backend's
with `cd backend && npm test`.

---

## Architecture

```
frontend/                 # the app: static files, no build step
  core/                   #   the playground itself, with no quantum in it: app bar, panels, workbooks,
                          #   accounts and classes, exercises, export (core/README.md: how an app plugs in)
  index.html, css/, js/   #   the Quantum Pictural Playground on top of it (js/ below; js/QppSetup.js and
                          #   js/app.js describe it to the core)
  textbook/               #   the textbook: static pages (index, ch03, references), css/, js/
  demos/                  #   Demo workbooks (JSON, generated): index.json, textbook/chNN/, software/
  tests/                  #   browser unit tests (tests/test-fixtures.html)
  tools/                  #   build-demos.mjs, demo-kit.mjs; textbook/chNN.mjs (a chapter's demos and
                          #   exercise starters); demos/software.mjs (the Software tour)
  config.js               #   deployment setting: where the backend's API is
backend/                  # Express + MongoDB JSON API (users, workbooks); deployed separately
docs/                     # design notes and README images
```

```
core/js/                              # the playground (core/README.md)
├── App.js, Shell.js                  # What the app says it is (configure); the app bar, layout, first workbook
├── workbooks/                        # Workbook format and document kinds, stores (Demos, My Workbooks), session, share links
├── layout/                           # Panels: LayoutManager, EditorArea, SplitHandle
├── editors/                          # DocumentStore, EditorRegistry; Workbook Browser, Exercise Area, Classes, Admin, Export Options
├── exercises/                        # The grader (choice; the app's checks registered) and drafts
├── export/                           # ExportHub, Themes, TikzContext (anything that draws itself becomes TikZ), Pdf, Save
├── lib/                              # Account, ApiBase, Activity, ProgressSync, MyProgress, Highlight, MiniMarkup
└── ui/                               # Splash, AccountDialog, ShareDialog, Toast, TapTips, ScrollKeeper, ConfirmClick

js/
├── app.js, QppSetup.js               # The Quantum Pictural Playground described to the core: editors, menu, workspaces,
│                                     # splash, bar buttons; its document kinds, workbook format, names (Node-safe)
├── export/Sources.js                 # Diagrams, proofs, circuits (+ Quantikz), circles, amplitude lists, matrices (+ pmatrix)
├── core/                             # Sync engine (pure computation, no DOM)
│   ├── FlowDirection.js              # Single source of truth for diagram convention
│   ├── Complex.js                    # Complex arithmetic as [re,im] pairs
│   ├── Tensor.js                     # Dense complex matrices: mul, kron, trace, etc.
│   ├── Phase.js                      # Rational π-multiple phases
│   ├── IR.js                         # Internal representation: typed open graph
│   ├── DiagramToIR.js                # Diagram → IR adapter + well-formedness checks
│   ├── DiagramToCircuit.js           # Read a diagram as a circuit: as drawn, pulled taut, measured and corrected
│   ├── ContractIR.js                 # Tensor network contraction
│   ├── Interpret.js                  # Generator → tensor (spiders, cups, caps, etc.)
│   ├── KnownGates.js                 # Recognition library (CNOT, H, Bell, etc.)
│   ├── Classify.js                   # Pedagogical classifier (Categories A–G)
│   ├── DiagramToDirac.js             # Diagram → Dirac LaTeX (component decomposition)
│   ├── DiracParser.js                # LaTeX → AST (recursive descent)
│   ├── DiracEval.js                  # AST → Tensor
│   ├── CircuitGates.js               # Gate library, column operators, reference simulator
│   ├── CircuitToIR.js                # Circuit → ZX-style IR (exact, scalars included)
│   ├── CircuitToDirac.js             # Circuit → Dirac, column by column
│   ├── ProofCheck.js                 # Step checks (= / ≈), random substitution for symbols
│   ├── ProcessDirac.js               # Diagrams as numbers (pure and doubled), for the Numbers Editor
│   ├── LinAlg.js                     # Rank, eigenvalues, singular values, Schmidt coefficients, matrix kinds
│   ├── DensityMatrix.js              # A doubled state as ρ, and its state vector when ρ is pure
│   ├── NiceNumbers.js                # Exact forms (1/√2, i/2) and common factors, for matrices written out
│   ├── ExerciseGrader.js             # An exercise's checks, run on the work (Submit)
│   ├── ExerciseAuthoring.js          # Instructors' own exercises: drafts, checks, starters, assigning
│   ├── Verify.js                     # Tensor comparison with pedagogical hints
│   ├── SyncController.js             # Sync state machine (stale/equivalent/etc.)
│   └── Config.js                     # Thresholds and settings
├── editors/
│   ├── EditorRegistry.js             # Pluggable editor type registry
│   ├── DocumentStore.js              # Registry of all documents (diagrams + circuits)
│   ├── DiagramEditor/                # Canvas-based diagram editor
│   │   ├── DiagramEditor.js          # Toolbar + doc selector + canvas + palette
│   │   ├── DiagramCanvas.js          # Interactive canvas + boundary markers
│   │   ├── DiagramNode.js            # 10 generator types + rendering
│   │   ├── DiagramWire.js            # Bézier wires + hit-testing
│   │   ├── DiagramToolbar.js         # Tool & node-add buttons
│   │   ├── DiagramDocument.js        # Shared data model + undo/redo + observer; slide, drop into a wire
│   │   ├── PullTaut.js               # Pull taut (a selection or all), Insert snake, string paths
│   │   ├── Rewrites.js               # One-click rewrites (fusion, color change, identity box, …)
│   │   ├── Fold.js                   # Fold nodes into a box that means them; unfold it again
│   │   ├── Ink.js                    # The neutral colors diagrams draw in (light on screen, dark on a white export)
│   │   └── Fragment.js               # Copy/paste regions, plugging legs, what flows into a wire
│   ├── WorkbookBrowser/
│   │   └── WorkbookBrowser.js        # Demos + My Workbooks tree, details, open/save
│   ├── EquationEditor/
│   │   ├── EquationEditor.js         # Proof strip + embedded diagram editor
│   │   └── ProofDocument.js          # Steps (owned diagram copies), relations, checks
│   ├── CircuitEditor/
│   │   ├── CircuitEditor.js          # Drag-and-drop circuit editor (no tool modes)
│   │   ├── CircuitDocument.js        # Circuit model (Quirk-style columns) + undo/redo
│   │   ├── IRToDiagram.js            # Lay out a circuit's IR as a PQP diagram
│   │   ├── CircuitDiagramLink.js     # Keep a generated diagram in sync with a circuit
│   │   └── DiagramCircuitLink.js     # Keep a circuit that reads a diagram in step with it
│   ├── StabiliserView/
│   │   └── StabiliserView.js         # A Clifford circuit's tableau, or a stabilizer state's generators (PQS)
│   ├── PatternEditor/
│   │   └── PatternEditor.js          # Measurement patterns: gflow, as a diagram, as a circuit (PQS)
│   ├── Optimiser/
│   │   └── Optimiser.js              # Simplify a circuit as a ZX-diagram, extract a new one; counts (PQS)
│   ├── BooleanView/
│   │   └── BooleanView.js            # A classical circuit: parity matrix, phase polynomial, truth table (PQS)
│   ├── NumbersView/
│   │   └── NumbersView.js            # Matrices (written out or color map), state vector and ρ, probabilities, Bloch
│   ├── AmplitudeViewer/
│   │   └── AmplitudeViewer.js        # Amplitudes as circles (the rectangle that best fits the panel) or a list
│   ├── Subject.js                    # What the state views show: selected gates, a bookmark π_n, a wire, the whole
│   ├── ExportEditor/
│   │   └── ExportEditor.js           # Export Options: format, size, background, LaTeX kind and width, Save…
│   ├── ExercisePanel/
│   │   ├── ExercisePanel.js          # The Exercise Area: the task, progress, Submit
│   │   └── ExerciseAuthor.js         # The authoring form (teachers)
│   ├── ClassesPanel/
│   │   └── ClassesPanel.js           # Classes, rosters, progress, assignments
│   └── DiracEditor/
│       └── DiracEditor.js            # Header row (link, status, Verify/Generate/Save), formula, LaTeX + snippets
└── layout/                           # Blender-style split-panel engine
    ├── LayoutManager.js, EditorArea.js, SplitHandle.js
```

### Key Design Patterns

- **Sync hub** — both editors translate into/out of a shared IR (typed open
  graph). They never translate directly into each other.
- **Observer pattern** — `DiagramDocument` fires change events; multiple
  canvases viewing the same document stay in sync automatically.
- **Component decomposition** — disconnected diagram pieces are translated
  independently and combined with ⊗.
- **Pluggable editors** — `EditorRegistry` decouples layout from editor types.
  New editors implement `typeName`, `constructor(el)`, `onResize()`, `destroy()`.

---

## Circuits

`CircuitDocument` models a Quirk-style circuit: qubits × time steps, where a
step's controls (•, ∘) condition every gate in that step and two × cells
swap. Qubit 0 is the leftmost tensor factor (leftmost wire in the diagram).
Inputs can be open or |0⟩, |1⟩, |+⟩, |−⟩, |±i⟩ (Y's eigenstates) or the magic state |T⟩ = (|0⟩ + e^{iπ/4}|1⟩)/√2 (PQS §3.3.1); outputs open or post-selected.

- **→ diagram** (ZX style): phase gates become spiders, CNOT/CZ become spiders
  joined by legs, SWAP is a wire crossing, other controlled gates are boxes
  with their exact matrix. Scalars are collected into one scalar node, so the
  diagram equals the circuit exactly.
- **→ Dirac**: one factor per step, latest on the left, e.g.
  `\operatorname{CNOT}(H \otimes I)|00\rangle`; controlled gates in projector form.
- The Dirac editor can link to a circuit and verify against it.

### Circuit Editor

| Action | How |
|---|---|
| Add a gate | Drag it from the palette onto a wire — onto a step, or into the gap between steps to insert a new step (an occupied cell is replaced) |
| Controlled gates | Put • (control) or ∘ (anti-control) in the same step: they condition every gate in that step |
| Swap | Two × in one step |
| Measure | Drag the meter onto a wire. After it the wire is classical (double line): a gate dropped there is refused, but • / ∘ on it classically controls the other gates of its step. A classical wire ends open (read the bit), 0 / 1 (post-select), or ⏚ (delete) |
| Move / remove | Drag a placed gate; drag it off the circuit to remove it |
| Select / delete | Click a gate or a qubit label (q0, q1, …), then 🗑 or **Delete**. **Shift/⌘-click** adds or removes a gate, **dragging a box** over empty space selects the gates in it, **⌘A** selects every gate |
| QFT / QFT† | Drag **QFT** or **QFT†** from the palette onto a wire: it covers that qubit and the ones below it, as a collapsed group of H, controlled-phase Z(π/2ᵈ) and swap gates (double-click to see them). Drag the grip on its bottom edge, or **− / +** in the inspector, to make it any number of qubits (up to 8; + adds a wire if needed); a control beside it makes a controlled QFT, and stays when it is resized. It is the QFT in the circuit's ⊗ order (rebuilt if that changes) |
| Group steps | Select gates (e.g. drag a box over a Grover diffusion) and press **G** (or **▭ Group**): every step from the first to the last becomes one labeled gate, drawn collapsed as a single narrow box. Click it to select it (the Numbers Editor shows its matrix); double-click, **⊞** or **Enter** expands it to edit its gates (a bracket under the wires marks it; **⊟** collapses it); edit its **Label** in the inspector; **Shift+G** ungroups. A group covers only its own qubits: drop a **•** or **∘** beside it, on another qubit, to make it a **controlled operation** (the control goes on every one of its steps, so every gate in it is controlled; drawn as one dot linked to the box; drag the dot off to remove it), or drop another gate beside it to run alongside. **Drag** the box into a gap between steps to move it along the circuit, or up / down to other free qubits (drag an expanded group by its bracket); **⌘C / ⌘V** copies it as a group (the copy is labeled with a ′). Only the drawing changes: the circuit, its diagram and its Dirac formula mean the same |
| Copy / cut / paste | **⌘C** / **⌘X** the selected gates (a control or swap brings the rest of its step), **⌘V** to paste them as new steps — after the selection, from its top qubit; with nothing selected, at the end on the qubits they came from. Works across circuits; a paste that would hang off the bottom moves up, and a circuit with too few qubits grows |
| Bookmark a state | Drag **π** from the palette between two steps: π_n is the state after n steps. Click its tab to show it in the Amplitude Viewer and the Numbers Editor (again: the output); drag the tab to move it, off the circuit to remove it |
| Matrix of some gates | Select them with a Numbers Editor open: it shows the matrix of just those gates, on just the qubits they touch (a control or swap brings the rest of its step) |
| Phase of Z(θ), X(θ) | Select the gate, type in the inspector's **Phase** field (π/8, −π/2, α, …; LaTeX such as `\pi/8` works too) |
| Angle of Ry(θ) | Select the gate, type in the inspector's **Angle** field: π/3, 0.927 (radians), or a symbol such as θ |
| Inputs / outputs | Pickers at each end of a wire: open, \|0⟩, \|1⟩, \|+⟩, \|−⟩, and for inputs also \|±i⟩ and the magic state \|T⟩ (outputs: post-selected effects, or ⏚ discard) |
| Qubits | **＋ Qubit**; select a qubit label + 🗑 to remove |
| View | Circuit (time →) or Algebraic (time ←) |
| Show the diagram | **◇ Diagram** — opens the circuit's PQP diagram in the Diagram Editor and links the Dirac editor |
| Undo / Redo | **Cmd+Z** / **Cmd+Shift+Z** |


---

### Proof Editor

| Action | How |
|---|---|
| Next step | **＋ Step** — copies the selected step after it; then edit the copy below the strip. Or select pieces and pick a **rewrite** in the inspector: it makes the next step, with the rule noted (on a copy you have not changed yet, it uses that copy rather than adding another) |
| Given steps (exercises) | The first and last steps stay as given: you can select pieces in them and rewrite from there (the next step is made for you), but not move or edit them |
| Bring in a diagram | **Insert diagram…** — diagrams, circuits (their PQP diagram), steps of other proofs; **↻ Update from source** re-copies it |
| Relation | The **= / ≈** menu between two steps |
| Rule used | The **rule…** note under the relation (typing completes rule names); **📖** opens the Rule Reference, where **Use for Dₖ** names it. In a strict proof the step is checked by what the tools did, whatever the note says |
| Form of proof, strict | The menu at the left of the **Assume:** bar (Equation, Contradiction, Cases, Witness) and **Strict**; in an exercise they are set for you |
| Use a hypothesis | Select the pieces that are one side of H₁ in a step, then **Use →** (or **←**) on H₁ in the **Given:** / **Suppose:** bar: the next step is made, checked by the rewrite. **＋ Line from it** starts a new line from H₁'s left side |
| Suppose something, or say what cannot hold | **＋ Suppose…** (hypotheses) and **＋ Cannot hold…** (premises, for a contradiction to end in): **Blank** gives an equation with two empty sides, opened for drawing; or pick its left side, then its right side, from your diagrams. **Click either side's thumbnail** to edit it in the editor below (click a step to go back); name a premise and say why it cannot hold in place; **✕** removes one. A premise's symbols stand for any box, state or effect. Those an exercise gives are read-only. A step that used a hypothesis notices if it is edited afterwards ("H₁ has changed since this step used it") |
| Lines | **＋ Line…**: a new line, a line that follows from another (no zero-divisors; the adjoint of both sides), another proof renamed (`U → V†, V → U†`), or **Split into cases**. Click a line's tab to open it |
| For every value | **for all** `i, j`: states and effects labeled with them, and spider phases such as `aπ`, are checked for every basis value (0, 1) |
| A counterexample | In a **Witness** proof, the relation **≠** between two concrete diagrams |
| Why a step fails | Hover the ✗; the summary bar names the first failing step |
| Select / delete a step | Click it (← → to move); 🗑 or **Delete**; **Cmd+Z** in the strip undoes |
| Reorder steps | **Drag** a step left or right (a marker shows where it will go), or **Alt+← / →** to move the selected one; **Cmd+Z** undoes. In an exercise the given first and last steps stay put |
| Assume something about a symbol | The **Assume:** bar above the steps — pick a symbol and **unitary**, **isometry** (normalized, for a state) or **causal**; every check then uses random values satisfying it |
| A sum over a basis (Σᵢ) | In the step's diagram, **Σ over:** `i` — states and effects labeled `i` range over the basis (labels `0`, `1`, `+`, `−` are the basis vectors themselves) |

Symbols are matched by label and shape: the same `f` on both sides of a step is the same map, and a flipped box (fᵀ, f†, f̄ — drawn rotated or reflected) is that same random map, transformed.

### Diagram Editor

| Action | How |
|---|---|
| Wire | Drag from a port handle to another port (no tool modes) |
| Move / select | Drag a piece; click or drag a box round pieces; **A** selects all (again: none) |
| Fold into a box | Select nodes and press **B** (or **▭ Fold**): they become one box (F1, F2, … — rename it in the inspector) wired as they were, drawn with a dashed inner outline. It **means what is folded into it** — numbers, Dirac, verification and proof checking all see through it, so a proof step that folds or unfolds checks as =. Its legs come from what is inside, so they cannot be changed; **U** (or **⊞ Unfold**) puts the nodes back. Turned over with **†**, it stands for the adjoint of what is inside, and unfolding it puts back its contents reflected top to bottom (PQP (4.28)). Folded boxes can be folded again, copied, and are saved with the diagram |
| Frame the selection | **F** — scales and centers the view on the selected pieces (and the ends of selected wires); with nothing selected, on the whole diagram |
| Drop a box into a wire | Drag a loose box over a wire until it lights up, and release (**Alt** to just move it) |
| Slide round a cup or cap | Select the box, **S** (or its ↷ handle, or **Slide** in the inspector) |
| Bend a state round a cap (or an effect round a cup) | Select it, **S** (or its ↷ handle, or the rewrite in the inspector) |
| Pull taut | **T** (all of it, or select two pieces for the stretch between them); scrub, then **Enter** / **Esc** |
| Insert a snake | Select a wire, **Y** |
| Merge a Wire piece into its wire | Select it (or a wire next to it), **M** |
| Delete | 🗑, **Delete** or **Backspace** |
| Copy / cut / paste / duplicate | **Cmd+C** / **Cmd+X** / **Cmd+V** (onto a selection: replace it) / **Cmd+D** |
| Undo / redo | **Cmd+Z** / **Shift+Cmd+Z** |
| What is on a wire | Select it with a Numbers Editor open: it shows everything that flows into that wire |

---

### Workbooks

| Action | How |
|---|---|
| Browse | **▤ Workbooks** in the app bar (shows the browser in the focused panel; **✕ Close** brings that panel back) |
| Open | Double-click a workbook (or select it and **Open** / **Enter**). Opening replaces all panels; you are asked first if there are unsaved changes |
| Save | **Cmd+S** / **Save** — saves a workbook from My Workbooks in place |
| Keep changes to a demo | **Save a copy…** — saves it to My Workbooks and continues there |
| Rename / delete | **Rename…** (the open workbook); select a workbook in My Workbooks and **🗑 Delete** |
| Share | **🔗 Share** in the app bar → **Copy link**. Opening the link opens the workbook as an unsaved copy (**Save a copy…** keeps it); the link is then taken out of the address bar. Very long links (big workbooks) may be cut short by some chat apps |

The app bar shows the open workbook, where it is from, and **●** when it has unsaved changes. Closing the tab with unsaved changes asks first.

**Demos:** *Getting started: the Bell state* (the same state as a circuit, its PQP diagram, a proof that it is a cup, and in Dirac notation), *Spider rules*, *Snake equations*, *Sliding round bends* (PQP Prop. 4.30 and the necklace), *Measurement and discarding* (the doubled picture), *Causality* (assumptions and Σᵢ: composing causal maps, measuring is causal), *GHZ state*, *Quantum teleportation* (measurement and classical control; the proof that it is a wire), *Stinespring dilation* (a channel as an ancilla, a unitary and ⏚: bit flip and dephasing, the bit flip also as a mixture of doubled unitaries, ½ Î + ½ X̂, its Kraus form verified against the dilation), *Pulling wires taut* (snakes, a box through a snake, the necklace in one pull, crossings that undo, and a tangle to pull yourself), *Kinds of proof* (one finished proof of each kind the Proof Editor checks).

**Opening a workbook from a link:** `index.html?demo=spider-rules` opens a demo directly; `index.html?open=path/to/workbook.json` opens a workbook file served with the app (for example `tests/fixtures/classic-workbook.json`, a workbook in an older format, for checking by hand that it still opens).

---

## Reading conventions

Two independent settings:

| Setting | Where | Options | Changes the maths? |
|---|---|---|---|
| **View** — which way time flows | each Diagram Editor panel | PQP (↑), Top-down (↓), Circuit (→), Algebraic (←, as in Wood, Biamonte & Cory: reads like the formula) | No — drawing only |
| **⊗ order** — which wire is the first tensor factor | each document (diagram or circuit) | Top wire first (Nielsen & Chuang, PQP) · Top wire last (Qiskit, Quirk); a Diagram Editor in a PQP view says *Left wire*. New circuits and diagrams start top (left) wire first, as in PQP | Yes — Dirac output and verification follow it |

Documents are stored in the PQP frame; a view is a rotation/reflection of
it, so changing the view can never change a diagram's meaning. The first wire
is the leftmost in the PQP views and the topmost in the Circuit and Algebraic views (and in the Circuit Editor);
the menus name it by where it is in the current view.
A diagram generated from a circuit takes the circuit's ⊗ order. The Dirac
editor shows the order of the document it is linked to.

---

## Diagram Convention

Diagrams follow the **PQP (bottom-to-top)** convention:

| Element | Role | Ports |
|---|---|---|
| Cup (∪) | State \|Φ⁺⟩ | 2 outputs (top) |
| Cap (∩) | Effect ⟨Φ⁺\| | 2 inputs (bottom) |
| State (▽) | State preparation | 1 output (top) |
| Effect (△) | Measurement/effect | 1 input (bottom) |
| Z/X Spider | Observable spider | Outputs top, inputs bottom |
| Box (H, f) | Process | Output top, input bottom |
| Swap | Wire crossing | Outputs top, inputs bottom |

The flow direction is controlled by `js/core/FlowDirection.js` and consulted
by port positioning, drawing, interpretation, and boundary ordering.

---

## Documentation

| Document | Path |
|---|---|
| Compute-location decision | `docs/decision-compute.md` |
| Demo workbooks | `frontend/demos/` — regenerate with `node frontend/tools/build-demos.mjs` (every demo proof must check; every exercise goal must be true) |
| Textbook plan | `docs/curriculum-outline.md` (the plan the book was built from) |
| What the textbook still wants from the app | `docs/textbook-gaps.md` |
| Which app features the textbook uses | `docs/feature-coverage.md` (generated: `node frontend/tools/feature-coverage.mjs`) |
| Tentative to-do list | `docs/todo.md` |

---

## Tests

Open `tests/test-fixtures.html` from the served frontend in a browser.
Tests cover: component decomposition, cup/cap tensors, CNOT recognition,
scalar folding, round-trip (generate → parse → eval → verify), shape
mismatch rejection, and direction correctness; proofs, rewrites, pulling
taut, sliding, inserting snakes and dropping boxes into wires; the textbook's
exercises and their grading; instructors' exercises; and the Numbers Editor's
exact forms and what flows into a wire.

---

## Dependencies

| Dependency | Source | Purpose |
|---|---|---|
| [KaTeX](https://katex.org/) 0.16.9 | CDN | LaTeX rendering |

Everything else is **vanilla JavaScript ES modules** — no bundler, no
framework, no transpilation. ~2,000 lines of core sync engine (`js/core/`).

---

## Browser Support

Modern Chromium (Chrome, Edge, Arc) and Firefox.
Requires ES module support (`<script type="module">`).

---

## License

MIT

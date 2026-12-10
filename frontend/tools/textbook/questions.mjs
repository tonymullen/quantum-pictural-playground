/**
 * The multiple-choice questions of the Chapter 3–5 exercises, by exercise id.
 *
 * Each exercise's explanation parts ("why…?", "which…?") are asked as
 * questions in its Exercise Area (check kind 'choice', ExerciseGrader.js)
 * instead of being left unchecked. tools/build-demos.mjs applies this to the
 * exercises of tools/textbook/chNN.mjs:
 *   edits     — [from, to] replacements in the statement (pointing at the question)
 *   done      — [from, to] in the “You're done when” text
 *   drop      — the `ungraded` entries the questions replace
 *   questions — the checks added (answer: the right option's index; the
 *               options are in a shuffled order so the right one is not always first)
 * The build fails if an edit or a dropped entry no longer matches the chapter's text.
 */
export const QUESTIONS = {
 "pqp03-ex01": {
  "edits": [
   [
    "Compare the order of the symbols in the formula with the order of the boxes in the picture.",
    "Compare the order of the symbols in the formula with the order of the boxes in the picture, and answer the question below."
   ]
  ],
  "done": [
   "and you can say why the formula reads right to left while the diagram reads bottom to top.",
   "and you have answered the question."
  ],
  "drop": [
   "why the formula reads right to left"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "Why the formula reads right to left",
    "question": "The diagram reads bottom to top, ψ then f then π, but the formula is $\\langle \\pi | f | \\psi \\rangle$. Why is it written right to left?",
    "options": [
     "PQP's diagrams are read top to bottom, so π really does come first.",
     "Bras like $\\langle \\pi |$ must always come first in a formula, whatever the diagram says.",
     "Formulas are written like function composition: what happens first goes on the right, so $f|\\psi\\rangle$ is f applied to ψ, and π comes last, on the left.",
     "It is only a convention of the Playground: $\\langle \\psi | f | \\pi \\rangle$ would mean the same thing."
    ],
    "answer": 2,
    "explain": "In $g \\circ f$ (and in $g f |\\psi\\rangle$) the rightmost thing is applied first. The diagram puts first things lowest, the formula puts them rightmost: the same order, written two ways.",
    "why": [
     "In PQP time flows upwards: the state at the bottom happens first.",
     "A bra comes first here because the effect happens last, not because of a rule about bras.",
     null,
     "The order matters: in general $\\langle \\psi | f | \\pi \\rangle$ is a different number (and f would be used the wrong way round)."
    ]
   }
  ]
 },
 "pqp03-ex02": {
  "edits": [
   [
    "Then Generate each one in the Dirac Formula Editor (it follows the diagram chosen in its menu).",
    "Then Generate each one in the Dirac Formula Editor (it follows the diagram chosen in its menu), and answer the question below."
   ]
  ],
  "drop": [
   "what the ∘⊗ view shows"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "What the ∘⊗ view shows",
    "question": "What does the **∘⊗** view show for the two diagrams?",
    "options": [
     "f ⊗ g is one layer with f and g side by side; g ∘ f is two layers, f below and g above, joined by ∘.",
     "Both are two layers: ⊗ and ∘ only differ in how the formula is written.",
     "f ⊗ g is two layers (f, then g); g ∘ f is one layer.",
     "Both are one layer: a layer holds everything in a diagram."
    ],
    "answer": 0,
    "explain": "⊗ is “at the same time, on separate wires”: one layer. ∘ is “one after the other”: a new layer on top (PQP §3.1.2)."
   }
  ]
 },
 "pqp03-ex03": {
  "edits": [
   [
    "Read each number in the Dirac Formula Editor (Generate) and in the Numbers Editor.",
    "Read each number in the Dirac Formula Editor (Generate) and in the Numbers Editor, then answer the question below."
   ]
  ],
  "done": [
   "and you can say which one PQP would call *impossible* (§3.4.2) and why.",
   "and you have answered the question."
  ],
  "drop": [
   "which number is impossible, and why"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "Which number is impossible, and why",
    "question": "Which of the three numbers does PQP call *impossible* (§3.4.2), and why?",
    "options": [
     "$\\langle 0|0\\rangle$: a state tested against itself tells you nothing.",
     "$\\langle 1|0\\rangle$: 1 and 0 are different labels, so the state and effect cannot be wired together.",
     "$\\langle 1|0\\rangle$: it is 0, so the state 0 never passes the test “is it 1?” — that outcome cannot happen.",
     "$\\langle +|0\\rangle$: it is $1/\\sqrt2$, which is neither 0 nor 1, so it is not a possible answer."
    ],
    "answer": 2,
    "explain": "A number is a process from nothing to nothing; 0 is the impossible one (PQP §3.4.2): an effect that never happens on that state. ⟨+|0⟩ = 1/√2 is perfectly possible.",
    "why": [
     "⟨0|0⟩ = 1: the test always passes, which is certainly possible.",
     "Any effect can be wired to any state of the same type; the question is what number you get.",
     null,
     "1/√2 is a possible (non-zero) number; PQP's impossible process is the zero one."
    ]
   }
  ]
 },
 "pqp03-ex04": {
  "edits": [
   [
    "One proof checks and the other does not. Look closely at where each wire goes, and explain the difference in the second step's **rule…** box.",
    "One proof checks and the other does not. Look closely at where each wire goes, write a note in the second step's **rule…** box, and answer the question below."
   ]
  ],
  "done": [
   "and your note says what distinguishes them (compare PQP equations (3.5) and (3.6)).",
   "and you have answered the question (compare PQP equations (3.5) and (3.6))."
  ],
  "drop": [
   "what your note says distinguishes the two"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "What distinguishes the two",
    "question": "Why does A = A moved check, while B = B crossed does not?",
    "options": [
     "Wires may not cross in PQP's diagrams, so B crossed is not a valid diagram.",
     "Moving boxes about keeps what is wired to what, so A moved is the same diagram; in B crossed two wires are swapped, so the outputs come out in the other order — a different diagram.",
     "A moved only moves boxes up and down; moving sideways, as in B crossed, is not allowed.",
     "The checker cannot handle crossings yet."
    ],
    "answer": 1,
    "explain": "Only connectivity matters (PQP §3.1.1, equation (3.5)): deform the picture all you like, as long as every wire still joins the same two ends in the same order. Swapping which output is which (3.6) changes the process.",
    "why": [
     "Crossings are allowed: a crossing is the swap process. It just changes which output is which.",
     null,
     "Sideways moves are fine too, as long as the wires still join the same things.",
     "The checker does handle the crossing — and it finds a real difference."
    ]
   }
  ]
 },
 "pqp03-ex05": {
  "edits": [
   [
    "- (a) Read the checker's message (hover the ✗). Change the step's relation from = to ≈. What does ≈ claim (PQP Def. 3.39)?",
    "- (a) Read the checker's message (hover the ✗). Change the step's relation from = to ≈. What does ≈ claim (PQP Def. 3.39)? Answer the question below."
   ]
  ],
  "drop": [
   "(a) what ≈ claims"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(a) What ≈ claims",
    "question": "What does f ≈ g claim (PQP Def. 3.39)?",
    "options": [
     "There are non-zero numbers λ and μ with λ·f = μ·g: f and g are equal up to a non-zero number.",
     "f = g plus some number.",
     "f and g are equal for most values of their symbols.",
     "f and g have the same wires in and out."
    ],
    "answer": 0,
    "explain": "≈ forgets numbers: 2·f ≈ f, since 1·(2·f) = 2·f. The numbers must be non-zero (part (c) is why).",
    "why": [
     null,
     "Numbers multiply processes in PQP; they are never added to them here.",
     "≈ is not about probability: it is an exact equation up to a number.",
     "Having the same shape is needed for = or ≈, but it is not what ≈ says."
    ]
   }
  ]
 },
 "pqp03-ex06": {
  "edits": [
   [
    "- (c) PQP Theorem 3.22 says a diagram is a circuit exactly when it has no directed cycles. Describe a diagram that is not a circuit.",
    "- (c) PQP Theorem 3.22 says a diagram is a circuit exactly when it has no directed cycles. Which diagram is not a circuit? Answer below."
   ],
   [
    "Press **Verify** on your formula. Does it still check? Explain why it might (write out the state after the CNOT and swap its two wires).",
    "Press **Verify** on your formula. Does it still check? Answer the question below on why it might (write out the state after the CNOT and swap its two wires)."
   ]
  ],
  "drop": [
   "(c) a diagram that is not a circuit",
   "(d) why your formula may still check in the other order"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) A diagram that is not a circuit",
    "question": "Which of these diagrams is **not** a circuit (PQP Thm 3.22)?",
    "options": [
     "A state wired straight into an effect, with nothing else.",
     "Two boxes side by side, each on its own wire.",
     "A box whose output is wired back round into its own input.",
     "A box with one input and three outputs."
    ],
    "answer": 2,
    "explain": "Feeding an output back into an input makes a directed cycle: following the wires forwards you come back where you started, so there is no order in time to do things in. The others are all circuits.",
    "why": [
     "A state then an effect is a circuit: a number.",
     "Side by side is ⊗: a circuit with two parallel parts.",
     null,
     "Any number of inputs and outputs is fine."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(d) Why your formula may still check in the other order",
    "question": "The circuit is H then CNOT on |00⟩. Why can your formula still verify after switching to *Top wire last*?",
    "options": [
     "The state it makes, $\\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$, is unchanged when its two wires are swapped, so reading the wires in the other order gives the same state.",
     "Verify ignores the ⊗ order.",
     "CNOT is the same whichever wire is its control.",
     "The ⊗ order only changes how the circuit is drawn, never what it means."
    ],
    "answer": 0,
    "explain": "Swapping the two factors of |00⟩ + |11⟩ gives |00⟩ + |11⟩ again: a symmetric state cannot tell the orders apart. A circuit whose state is not symmetric (try an X on one wire) can.",
    "why": [
     null,
     "Verify does use the order: that is what part (d) asks you to show.",
     "CNOT is not symmetric: swapping control and target gives a different gate.",
     "It changes which wire is the first ⊗ factor, so many formulas stop checking."
    ]
   }
  ]
 },
 "pqp03-ex10": {
  "edits": [
   [
    "A box with a symbol for a label, like f, stands for *any* such map, and the checker tries random ones. Explain both results.",
    "A box with a symbol for a label, like f, stands for *any* such map, and the checker tries random ones. Why does each give its result? Answer below."
   ],
   [
    "Which kind is each claim? Is either a diagram equation?",
    "Which kind is each claim? Is either a diagram equation? Answer below."
   ]
  ],
  "done": [
   "You have answered (a) and (b) in the proofs' rule notes or on paper, and your two proofs from (c) show ✓.",
   "You have answered (a) and (b), and your two proofs from (c) show ✓."
  ],
  "drop": [
   "(a) your explanation of both results",
   "(b) which kind each claim is"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(a) Why one checks and the other does not",
    "question": "Why does **H twice is nothing** check, while **f twice is nothing?** does not?",
    "options": [
     "f ∘ f = 1 is true, but the random numbers are not precise enough to show it.",
     "Two boxes in a row can never be a plain wire.",
     "f is only a symbol, so the checker cannot evaluate it at all.",
     "H is one particular map, and H ∘ H = 1 holds for it; f stands for any map, and the checker found one with f ∘ f ≠ 1."
    ],
    "answer": 3,
    "explain": "A symbolic box is a claim about every map; one counterexample refutes it. A concrete box is one map, and H happens to be its own inverse.",
    "why": [
     "A fail comes with an actual counterexample: it is not a rounding problem.",
     "H H is a plain wire: two boxes can be, for particular maps.",
     "The checker evaluates f by trying random maps for it — that is how it found the counterexample.",
     null
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(b) Which kind each claim is",
    "question": "Which kind of equation (PQP §3.1.4) is each claim?",
    "options": [
     "Neither is an equation, because neither side has a state.",
     "Both are diagram equations, since both are drawn as diagrams.",
     "H ∘ H = 1 is a diagram equation, because it checks; f ∘ f = 1 is a process equation.",
     "H ∘ H = 1 is a process equation, true for the particular map H; f ∘ f = 1 is not a diagram equation, since no deformation removes two boxes — and it is false for most f."
    ],
    "answer": 3,
    "explain": "Diagram equations hold in every theory, just by deforming the picture; neither claim is one. H H = 1 holds in linear maps for this H: a process equation.",
    "why": [
     "Equations between processes need no states.",
     "Every equation here is drawn with diagrams; the kind depends on why it is true.",
     "Checking in linear maps shows a process equation; a diagram equation needs only a deformation.",
     null
    ]
   }
  ]
 },
 "pqp04-ex01": {
  "edits": [
   [
    "**Enter** keeps the result, **Esc** cancels. The snake is a plain wire.",
    "**Enter** keeps the result, **Esc** cancels. The snake is a plain wire. What does that show? Answer below."
   ]
  ],
  "drop": [
   "(a) what pulling taut shows"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(a) What pulling taut shows",
    "question": "What does pulling the snake taut show?",
    "options": [
     "A proof of (4.8) from simpler rules.",
     "The yanking equation (4.8): a cap and a cup composed into an S-bend equal a plain wire — only how the wire connects matters.",
     "That the snake is a different process from the wire, with the same number of wires.",
     "That the snake equals a cup."
    ],
    "answer": 1,
    "explain": "In PQP the yanking equations are what a cup and a cap must satisfy, not something proved from smaller rules. Pulling taut is their picture: a wire is string.",
    "why": [
     "(4.8) is not proved: it is one of the equations that define cups and caps (Theorem 4.8 says why).",
     null,
     "Pulling taut keeps the process: the result is equal to the snake.",
     "A cup has two outputs and no input; the snake has one of each."
    ]
   }
  ]
 },
 "pqp04-ex02": {
  "edits": [
   [
    "- (c) Which equation of §4.1.3 makes (b) true? *Compare PQP Exercise 4.9, the other direction.*",
    "- (c) Which equation of §4.1.3 makes (b) true? Answer below. *Compare PQP Exercise 4.9, the other direction.*"
   ]
  ],
  "drop": [
   "(c) which equation makes it true"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) Which equation makes it true",
    "question": "Which equation makes *bend and unbend* (b) true?",
    "options": [
     "The definition of the transpose (Def. 4.23).",
     "A cup absorbs a crossing (4.9).",
     "A yanking equation (4.8): the cup and the cap make a snake on f's input wire, which is a plain wire.",
     "Sliding a box round a bend (Prop. 4.30)."
    ],
    "answer": 2,
    "explain": "Bending f's input down with a cup and back up with a cap puts a snake on the wire; yanking it straight gives f back. That is process–state duality (Theorem 4.8).",
    "why": [
     "Nothing gets transposed here: f stays the way up it was.",
     "There is no crossing in (b).",
     null,
     "f does not move round a bend: only its input wire is bent and unbent."
    ]
   }
  ]
 },
 "pqp04-ex04": {
  "edits": [
   [
    "- (b) Look at each one in the Numbers Editor (choose it in its menu). Which matrix operation is each?",
    "- (b) Look at each one in the Numbers Editor (choose it in its menu). Which matrix operation is each? Answer below."
   ],
   [
    "What do you get if you press **†** and then **ᵀ** on the same box?",
    "What do you get if you press **†** and then **ᵀ** on the same box? Answer below."
   ]
  ],
  "drop": [
   "(b) which matrix operation each is",
   "(c) † then ᵀ"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(b) Which matrix operation each is",
    "question": "Which matrix operation is each way of turning M over?",
    "options": [
     "ᵀ: the transpose; †: the complex conjugate; ‾: the conjugate transpose.",
     "ᵀ: the transpose; †: the inverse; ‾: the complex conjugate.",
     "ᵀ: the conjugate transpose; †: the transpose; ‾: the complex conjugate.",
     "ᵀ (rotated): the transpose; † (top to bottom): the conjugate transpose; ‾ (left to right): the complex conjugate of every entry."
    ],
    "answer": 3,
    "explain": "Rows and columns swap when inputs and outputs swap (ᵀ and †); † also conjugates, and ‾ conjugates without swapping."
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(c) † then ᵀ",
    "question": "What do you get by pressing **†** and then **ᵀ** on the same box?",
    "options": [
     "M̄, the conjugate: reflecting top to bottom and then rotating is the same as reflecting left to right, and (M†)ᵀ = M̄.",
     "M itself: the two undo each other.",
     "M†: ᵀ does nothing after †.",
     "Mᵀ: † does nothing before ᵀ."
    ],
    "answer": 0,
    "explain": "Def. 4.42 defines M̄ = (M†)ᵀ, and the pictures agree: the two turns compose to the third.",
    "why": [
     null,
     "† and ᵀ are different turns; only doing the same one twice undoes it.",
     "ᵀ swaps rows and columns back, so the result differs from M† (unless M is symmetric).",
     "† conjugates the entries, and ᵀ does not undo that."
    ]
   }
  ]
 },
 "pqp04-ex05": {
  "edits": [
   [
    "- Why can’t the trace tell g∘f and f∘g apart, even though g∘f ≠ f∘g in general?",
    "- Why can’t the trace tell g∘f and f∘g apart, even though g∘f ≠ f∘g in general? Answer below."
   ]
  ],
  "drop": [
   "why the trace cannot tell them apart"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "Why the trace cannot tell them apart",
    "question": "Why can't the trace tell g∘f and f∘g apart?",
    "options": [
     "In the loop, g can slide round the cap and the cup to the other side of f, like a bead on a necklace: the two loops are deformations of one diagram.",
     "Because the trace only looks at diagonal entries, and f and g are diagonal.",
     "Because the trace forgets the order of every box in any diagram.",
     "Because g ∘ f = f ∘ g for all linear maps."
    ],
    "answer": 0,
    "explain": "Closing the wire into a loop leaves no first and last: going round, f is followed by g and g by f. Open the loop, and the order is back.",
    "why": [
     null,
     "f and g are any maps, not diagonal ones.",
     "It forgets only the cyclic order round the loop; tr(f∘g∘h) and tr(g∘f∘h) can still differ.",
     "Composition is not commutative: g∘f ≠ f∘g in general."
    ]
   }
  ]
 },
 "pqp04-ex06": {
  "edits": [
   [
    "Which reading makes the result look like time travel, and what does PQP say stops a cap being used to send information back in time?",
    "Which reading makes the result look like time travel, and what does PQP say stops a cap being used to send information back in time? Answer below."
   ]
  ],
  "done": [
   "and you can answer (b).",
   "and you have answered (b)."
  ],
  "drop": [
   "(b) the two readings, and what stops time travel"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(b) Which reading looks like time travel",
    "question": "Which reading of the left-hand side makes the result look like time travel?",
    "options": [
     "Both: the diagram is a time machine either way.",
     "The operational one: a cup makes two systems and a cap ends them, which is time travel.",
     "The logical one: following the wire, it runs down through the backwards part, so f and g seem to happen going back in time.",
     "Neither: both readings agree that nothing goes backwards."
    ],
    "answer": 2,
    "explain": "Read operationally (bottom to top) nothing unusual happens: systems are made and ended. Following the wire, part of it runs backwards in time."
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(b) What stops time travel",
    "question": "What stops a cap being used to send information back in time?",
    "options": [
     "A cap cannot be made to happen with certainty: in quantum theory it happens only with some probability, so it cannot be relied on to carry anything.",
     "Cups and caps exist only in diagrams, not as real processes.",
     "The snake is a plain wire, so nothing is carried at all.",
     "The transposes fᵀ and gᵀ undo the time reversal."
    ],
    "answer": 0,
    "explain": "PQP §4.4.3: a cap is something we can only hope for (like post-selection), so no message can be guaranteed to arrive in the past. Teleportation (§4.4.4) needs a phone call for the same reason.",
    "why": [
     null,
     "Cups are real: the Bell state is one, up to a number.",
     "The snake carries the state along the wire: that is exactly the worry.",
     "The transposes are what the wire's direction makes of f and g; they do not stop anything."
    ]
   }
  ]
 },
 "pqp04-ex07": {
  "edits": [
   [
    "- (d) Is g itself positive? Can you tell from its matrix entries?",
    "- (d) Is g itself positive? Can you tell from its matrix entries? Answer below."
   ]
  ],
  "drop": [
   "(d) whether g is positive"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(d) Whether g is positive",
    "question": "Is g itself positive?",
    "options": [
     "Yes, because g† ∘ g is positive.",
     "No: g is not even self-adjoint (its entries do not mirror across the diagonal, and it has i on the diagonal), and every positive process is self-adjoint (Prop. 4.61).",
     "You can never tell anything about positivity from the entries.",
     "Yes: none of its entries is negative."
    ],
    "answer": 1,
    "explain": "Self-adjointness can be read off the entries (M equals its conjugate transpose), and failing it rules positivity out. What the entries cannot decide, for a self-adjoint matrix, is whether it is positive — that takes the eigenvalues (Exercise 5.9).",
    "why": [
     "g† ∘ g is positive for every g, positive or not.",
     null,
     "Here you can: g fails to be self-adjoint, which you can see in its entries.",
     "Positivity is not about the signs of the entries."
    ]
   }
  ]
 },
 "pqp04-ex09": {
  "edits": [
   [
    "- (b) PQP calls one way of avoiding the fix *post-selection*. What is it, and why does PQP call it wasteful?",
    "- (b) PQP calls one way of avoiding the fix *post-selection*. What is it, and why does PQP call it wasteful? Answer below."
   ]
  ],
  "drop": [
   "(b) post-selection"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(b) Post-selection",
    "question": "What is post-selection here, and why does PQP call it wasteful?",
    "options": [
     "Bob measures ψ and phones the result back to Aleks: wasteful because it needs two phone calls.",
     "Aleks makes a copy of ψ first, in case it goes wrong: wasteful because copying needs another system.",
     "Keeping only the runs where Aleks gets the plain cap (no error) and throwing the rest away: that happens only some of the time, and ψ is lost in every other run.",
     "Bob applies every possible fix one after another: wasteful because it takes several steps."
    ],
    "answer": 2,
    "explain": "With a qubit, Aleks's measurement has four outcomes and only one is the plain cap: post-selecting on it succeeds a quarter of the time. The phone call and Bob's fix make every run succeed.",
    "why": [
     "Bob does not measure ψ: then it would no longer be ψ.",
     "No process copies an unknown quantum state (no-cloning).",
     null,
     "Applying the wrong fixes would change ψ."
    ]
   }
  ]
 },
 "pqp04-ex10": {
  "edits": [
   [
    "- (d) “The cup’s matrix has rank 2”: which matrix? (Its four amplitudes as a column have rank 1.)",
    "- (d) “The cup’s matrix has rank 2”: which matrix? (Its four amplitudes as a column have rank 1.) Answer below."
   ]
  ],
  "drop": [
   "(d) which matrix has rank 2"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(d) Which matrix has rank 2",
    "question": "“The cup's matrix has rank 2”: which matrix?",
    "options": [
     "Its density matrix, the 4 × 4 matrix |cup⟩⟨cup|.",
     "Its four amplitudes as a 2 × 2 matrix, the first wire's value for the row and the second's for the column: the matrix of the process you get by bending one leg down — the identity.",
     "The cap's 1 × 4 row.",
     "Its four amplitudes as a 4 × 1 column."
    ],
    "answer": 1,
    "explain": "A two-wire state is separable exactly when that 2 × 2 matrix has rank 1 (the Schmidt rank, in the Numbers Editor's Entanglement). For the cup it is the identity, rank 2.",
    "why": [
     "|cup⟩⟨cup| is rank 1: one vector times its adjoint.",
     null,
     "A non-zero row has rank 1, like the column.",
     "Any non-zero column has rank 1."
    ]
   }
  ]
 },
 "pqp05-ex01": {
  "edits": [
   [
    "- (c) Now find both numbers in M’s matrix in the Numbers Editor. Which way round would you have got them if you had put the state on top?",
    "- (c) Now find both numbers in M’s matrix in the Numbers Editor. Which way round are they? Answer the question below."
   ]
  ],
  "drop": [
   "(c) which way round"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) Where the entry is",
    "question": "$M^1_0$ is the number with the state 0 below M and the effect 1 above. Where is it in M's matrix?",
    "options": [
     "Row 0, column 1.",
     "Row 1, column 0 (the second row, first column): the effect, at the output, picks the row; the state, at the input, picks the column.",
     "On the diagonal.",
     "Row 1, column 1."
    ],
    "answer": 1,
    "explain": "PQP Def. 5.16: $f^j_i$ is row j (from the output, the effect) and column i (from the input, the state), counting from 0.",
    "why": [
     "That is the other way round: the effect above picks the row.",
     null,
     "Row and column differ (1 and 0), so it is off the diagonal.",
     "The state below is 0, so the column is 0."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(c) Which way round",
    "question": "Swap the labels: the state 1 below M and the effect 0 above. Which entry do you get?",
    "options": [
     "$M^1_0$ again: the labels do not matter, only the box.",
     "The transpose of M.",
     "$M^1_1$.",
     "$M^0_1$: row 0, column 1."
    ],
    "answer": 3,
    "explain": "Exchanging which basis vector is in and which is out exchanges the row and the column.",
    "why": [
     "The labels pick the entry; different labels, different entry (unless M is symmetric).",
     "You get one number, an entry, not a matrix.",
     "The effect is 0, so the row is 0.",
     null
    ]
   }
  ]
 },
 "pqp05-ex03": {
  "edits": [
   [
    "- (b) In the Numbers Editor, find M’s entries as the blocks of M ⊗ N’s matrix. Are M ⊗ N and N ⊗ M the same matrix?",
    "- (b) In the Numbers Editor, find M’s entries as the blocks of M ⊗ N’s matrix. Are M ⊗ N and N ⊗ M the same matrix? Answer the question below."
   ],
   [
    "What is the matrix of $|0\\rangle \\otimes \\langle 1|$? *Adapted from PQP Exercise 5.54.*",
    "What is the matrix of $|0\\rangle \\otimes \\langle 1|$? Answer the question below. *Adapted from PQP Exercise 5.54.*"
   ]
  ],
  "drop": [
   "(b) the blocks",
   "(c) a state beside an effect"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(b) The blocks",
    "question": "Where are M's entries in the 4 × 4 matrix of M ⊗ N?",
    "options": [
     "M is the top-left block and N the bottom-right one; the rest is 0.",
     "M's entries are on the diagonal.",
     "Each entry $M_{ij}$ multiplies a whole 2 × 2 copy of N: the four blocks are $M_{00}N$, $M_{01}N$, $M_{10}N$, $M_{11}N$.",
     "The blocks are $N_{00}M$, $N_{01}M$, $N_{10}M$, $N_{11}M$."
    ],
    "answer": 2,
    "explain": "That is the Kronecker product, equation (5.32): the left-hand box picks the block, the right-hand box fills it.",
    "why": [
     "That would be the direct sum, M ⊕ N, not ⊗.",
     "Only the products of diagonal entries are on the diagonal.",
     null,
     "That is N ⊗ M: the left-hand box picks the block."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(b) M ⊗ N and N ⊗ M",
    "question": "Are M ⊗ N and N ⊗ M the same matrix?",
    "options": [
     "Not in general: they have the same entries, rearranged — swapping the two wires on both sides turns one into the other.",
     "Only their traces differ.",
     "No, and they have different entries too.",
     "Yes, always: ⊗ is commutative."
    ],
    "answer": 0,
    "explain": "N ⊗ M = σ ∘ (M ⊗ N) ∘ σ with σ the swap: a permutation of rows and columns, so the same entries in other places.",
    "why": [
     null,
     "Their traces are equal: tr(M)·tr(N) both times.",
     "Every entry is a product $M_{ij}N_{kl}$ in both; only the positions change.",
     "The diagrams differ by swapping the wires, and so do the matrices."
    ]
   },
   {
    "kind": "choice",
    "id": "q3",
    "label": "(c) A state beside an effect",
    "question": "What is the matrix of $|0\\rangle \\otimes \\langle 1|$, a process with one input and one output?",
    "options": [
     "$\\begin{pmatrix}1&0\\\\0&0\\end{pmatrix}$.",
     "$\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$: it is $|0\\rangle\\langle 1|$, which takes |1⟩ to |0⟩ and |0⟩ to 0.",
     "The column (0, 1, 0, 0).",
     "$\\begin{pmatrix}0&0\\\\1&0\\end{pmatrix}$."
    ],
    "answer": 1,
    "explain": "Side by side, a state and an effect are the outer product $|0\\rangle\\langle 1|$: row 0 from the state, column 1 from the effect.",
    "why": [
     "That is $|0\\rangle\\langle 0|$.",
     null,
     "It has an input, so it is a 2 × 2 matrix, not a column.",
     "That is $|1\\rangle\\langle 0|$: the row comes from the state, 0."
    ]
   }
  ]
 },
 "pqp05-ex04": {
  "edits": [
   [
    "- (c) PQP §5.1.7 also shows that the partial trace of a two-wire process adds up diagonal *blocks*. Which ones, for $\\mathrm{tr}_A$?",
    "- (c) PQP §5.1.7 also shows that the partial trace of a two-wire process adds up diagonal *blocks*. Which ones, for $\\mathrm{tr}_A$? Answer the question below."
   ]
  ],
  "drop": [
   "(c) the partial trace"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) The partial trace",
    "question": "For f from A ⊗ B to A ⊗ B (A the first wire), what is $\\mathrm{tr}_A(f)$ in terms of f's 4 × 4 matrix?",
    "options": [
     "The sum of its whole diagonal, a number.",
     "The sum of its two diagonal 2 × 2 blocks, top-left plus bottom-right: a 2 × 2 matrix, the process left on B.",
     "The sum of its two off-diagonal blocks.",
     "The trace of each 2 × 2 block, giving a 2 × 2 matrix of traces."
    ],
    "answer": 1,
    "explain": "$\\mathrm{tr}_A f = \\sum_i (\\langle i| \\otimes 1) f (|i\\rangle \\otimes 1)$, and $(\\langle i| \\otimes 1) f (|i\\rangle \\otimes 1)$ is the i-th diagonal block, since A's index picks the block.",
    "why": [
     "That is the full trace, of both wires.",
     null,
     "The off-diagonal blocks pair different values of A; the loop matches A's input to its output.",
     "That is $\\mathrm{tr}_B$: tracing the second wire takes the trace inside each block."
    ]
   }
  ]
 },
 "pqp05-ex05": {
  "edits": [
   [
    "Bend one of its legs back up with a cap. Which process do you get, and what is its matrix?",
    "Bend one of its legs back up with a cap. Which process do you get, and what is its matrix? Answer the question below."
   ],
   [
    "Answer it using what you found in (a) and (b). *Adapted from PQP Exercise 5.58.*",
    "Answer it in the question below, using what you found in (a) and (b). *Adapted from PQP Exercise 5.58.*"
   ]
  ],
  "drop": [
   "(a) the cup bent back",
   "(c) the relation to the identity"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(a) The cup bent back",
    "question": "Bend one of the cup's legs back up with a cap. Which process do you get?",
    "options": [
     "The cap, the row (1 0 0 1).",
     "The plain wire, the identity: $\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}$.",
     "The swap.",
     "The number 2."
    ],
    "answer": 1,
    "explain": "That is a snake: yanking (4.8) makes it a plain wire.",
    "why": [
     "One of the cup's legs is still open at the top: you have one input and one output.",
     null,
     "There are only one input and one output: a swap needs two of each.",
     "2 is the circle, a cup closed by a cap with no open wire."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(c) Cups, caps and the identity",
    "question": "How are the cup's and the cap's matrices related to the identity matrix?",
    "options": [
     "They are its entries laid out in a line: the cup is the column (1, 0, 0, 1) and the cap the row (1 0 0 1), the identity's four entries read row by row.",
     "The cap times the cup is the identity.",
     "The cup is √2 times the identity.",
     "The cap is the inverse of the cup."
    ],
    "answer": 0,
    "explain": "Process–state duality: bending the identity's input down with a cup turns its 2 × 2 matrix into a column of four amplitudes — the cup — just as M became “M as a state” in (b).",
    "why": [
     null,
     "The cap after the cup is the circle, the number 2.",
     "The cup has four amplitudes and no input: it is not a 2 × 2 matrix at all.",
     "A cup has no input, so it has no inverse to speak of."
    ]
   }
  ]
 },
 "pqp05-ex06": {
  "edits": [
   [
    "Why would proving (b) from “H is unitary” then go round in a circle?",
    "Why would proving (b) from “H is unitary” then go round in a circle? Answer the question below."
   ]
  ],
  "drop": [
   "(c) the circularity"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) The circularity",
    "question": "PQP defines H as the map taking the X basis to the Z basis. Why would proving ⟨+|−⟩ = 0 from “H is unitary” go round in a circle?",
    "options": [
     "Showing that H, so defined, is unitary uses that |+⟩ and |−⟩ are orthonormal — the very thing (b) is meant to show.",
     "Because unitarity is only defined for the Z basis.",
     "It wouldn't: unitary maps keep inner products, so it is a sound proof.",
     "Because H is its own inverse, so H H appears on both sides."
    ],
    "answer": 0,
    "explain": "A map taking one basis to another is unitary when both bases are orthonormal. With H defined that way, “H is unitary” already assumes the X basis is orthonormal. Computing with H's matrix, as you did, avoids the circle.",
    "why": [
     null,
     "Unitarity (U†U = 1 = UU†) is not about any basis.",
     "Unitaries do keep inner products — but here knowing H is unitary needs what you want to prove.",
     "H being its own inverse is true, but it is not where the circle is."
    ]
   }
  ]
 },
 "pqp05-ex07": {
  "edits": [
   [
    "- (c) B₀ is the cup times a number. Which number?",
    "- (c) B₀ is the cup times a number. Which number? Answer the question below."
   ]
  ],
  "drop": [
   "(c) B₀ and the cup"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) B₀ and the cup",
    "question": "B₀ is the cup times a number. Which number?",
    "options": [
     "$\\sqrt2$",
     "1",
     "$1/\\sqrt2$",
     "$1/2$"
    ],
    "answer": 2,
    "explain": "The cup is |00⟩ + |11⟩, unnormalised (length √2); B₀ = (|00⟩ + |11⟩)/√2 is the cup normalised.",
    "why": [
     "That makes the cup longer, not normalised: B₀ has length 1.",
     "PQP's cup is unnormalised, so it is not B₀ itself.",
     null,
     "The cup has length √2, so it takes 1/√2, not 1/2."
    ]
   }
  ]
 },
 "pqp05-ex08": {
  "edits": [
   [
    "If the third wire starts at |0⟩, what does it end up holding? Check in the Numbers Editor that the gate is unitary.",
    "If the third wire starts at |0⟩, what does it end up holding? Answer the question below, and check in the Numbers Editor that the gate is unitary."
   ],
   [
    "- (c) Why can’t a gate with fewer outputs than inputs be unitary?",
    "- (c) Why can’t a gate with fewer outputs than inputs be unitary? Answer the question below."
   ]
  ],
  "drop": [
   "(b) what the third wire holds",
   "(c) fewer outputs than inputs"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(b) What the third wire holds",
    "question": "With inputs |x⟩, |y⟩ and |0⟩, what does the Toffoli gate's third wire end up holding?",
    "options": [
     "|x AND y⟩: it flips the 0 exactly when both controls are 1.",
     "|x XOR y⟩.",
     "|x OR y⟩.",
     "|0⟩: the third wire is unchanged."
    ],
    "answer": 0,
    "explain": "So Toffoli computes AND without throwing its inputs away: keeping x and y makes it reversible, and so unitary.",
    "why": [
     null,
     "XOR is what CNOT gives; Toffoli needs both controls.",
     "OR would flip it when either control is 1.",
     "It is unchanged only when not both controls are 1."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(c) Fewer outputs than inputs",
    "question": "Why can't a gate with fewer outputs than inputs be unitary?",
    "options": [
     "A unitary must have the same labels on its inputs and outputs.",
     "A unitary has an inverse, so it cannot send two different inputs to the same output; but a map into fewer dimensions must send some non-zero state to 0, so it cannot be undone.",
     "Its adjoint would have more outputs than inputs, which is not allowed.",
     "It can be unitary, if it is normalised."
    ],
    "answer": 1,
    "explain": "Counting dimensions: n inputs span 2ⁿ, fewer outputs span less, so some non-zero vector maps to 0 (rank–nullity). U†U = 1 forbids that: a unitary keeps every state's length.",
    "why": [
     "Labels do not matter; dimensions do.",
     null,
     "Adjoints with more outputs than inputs are fine: an isometry's adjoint is one.",
     "Normalising rescales; it cannot add the dimensions that are missing."
    ]
   }
  ]
 },
 "pqp05-ex09": {
  "edits": [
   [
    "- (c) Which eigenvalue gives it away? For the other two, write them as g† ∘ g for some g (you can describe g by its matrix).",
    "- (c) Which eigenvalue gives it away, and how would you find g for the other two? Answer the question below."
   ],
   [
    "- (d) PQP Proposition 5.74 says that f† ∘ f is separable exactly when f is. Why is that a sign that † behaves like a norm?",
    "- (d) PQP Proposition 5.74 says that f† ∘ f is separable exactly when f is. Why is that a sign that † behaves like a norm? Answer the question below."
   ]
  ],
  "drop": [
   "(c) the eigenvalue, and g",
   "(d) Prop. 5.74"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) What gives it away",
    "question": "What gives away the self-adjoint box that is not positive?",
    "options": [
     "It has a negative entry on its diagonal.",
     "It is not self-adjoint after all.",
     "It has a negative eigenvalue.",
     "Its off-diagonal entries are complex."
    ],
    "answer": 2,
    "explain": "For a self-adjoint map, positive means every eigenvalue is ≥ 0 (spectral theorem, Thm 5.71, with Prop. 5.44). The diagonal can be non-negative and an eigenvalue still negative.",
    "why": [
     "All three have non-negative diagonals: that is why the entries cannot decide.",
     "All three are self-adjoint.",
     null,
     "Complex off-diagonal entries are fine in a self-adjoint matrix, as long as they mirror as conjugates."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(c) Finding g",
    "question": "For a positive P, which g has g† ∘ g = P?",
    "options": [
     "g = P/2.",
     "g = P.",
     "$g = \\sqrt{P} = \\sum_i \\sqrt{\\lambda_i}\\,|e_i\\rangle\\langle e_i|$, from P's eigenvalues $\\lambda_i \\ge 0$ and eigenvectors $e_i$.",
     "g = P†."
    ],
    "answer": 2,
    "explain": "√P is self-adjoint, so g†g = √P √P = P. It exists exactly because every λᵢ ≥ 0: that is what positive means.",
    "why": [
     "(P/2)†(P/2) = P²/4.",
     "P† ∘ P = P² — equal to P only for a projector.",
     null,
     "P is self-adjoint, so P† = P, and P†P = P² again."
    ]
   },
   {
    "kind": "choice",
    "id": "q3",
    "label": "(d) † like a norm",
    "question": "Prop. 5.74: f† ∘ f is separable exactly when f is. Why is that a sign that † behaves like a norm?",
    "options": [
     "Because † makes every process separable.",
     "Because f† ∘ f is always the identity.",
     "Like $\\bar z z = |z|^2$, which is 0 only when z is: f† ∘ f keeps enough of f to tell whether it is separable, so pairing f with its adjoint loses nothing important.",
     "Because f† ∘ f is always a number."
    ],
    "answer": 2,
    "explain": "A norm detects what it measures: |z|² = 0 only for z = 0. Here f† ∘ f detects separability, as |z|² detects z = 0.",
    "why": [
     "† keeps separability as it is: a separable f has a separable f†, and only those.",
     "Only for an isometry.",
     null,
     "f† ∘ f is a process from f's input to itself, a number only when f is a state."
    ]
   }
  ]
 },
 "pqp05-ex10": {
  "edits": [
   [
    "- (c) A failed check proves that the equation is not a law. Why is a passed check only evidence? What does Theorem 5.104 add, and why does it matter that the random numbers are complex (PQP Thm 5.105 is about relations)?",
    "- (c) A failed check proves that the equation is not a law. Why is a passed check only evidence? What does Theorem 5.104 add, and why does it matter that the random numbers are complex? Answer the question below."
   ]
  ],
  "done": [
   "and you can answer (c).",
   "and you have answered (c)."
  ],
  "drop": [
   "(c) evidence, completeness and complex numbers"
  ],
  "questions": [
   {
    "kind": "choice",
    "id": "q1",
    "label": "(c) Why a pass is only evidence",
    "question": "Why is a passed check only evidence, while a failed one is a proof?",
    "options": [
     "A fail shows one interpretation where the two sides differ — a counterexample. A pass tried only a few random interpretations; the sides could still differ in one not tried (although for random complex numbers that is very unlikely).",
     "Because the checker rounds numbers, so a pass might be a rounding error.",
     "It isn't: a pass is a proof too.",
     "Because a pass might come from a bug in the checker."
    ],
    "answer": 0,
    "explain": "Random testing can refute a law with one example but cannot try every map. What makes a few random tries so convincing is completeness (the next question).",
    "why": [
     null,
     "Rounding is not the issue: the tolerance is far below any real difference.",
     "A pass checks a few maps; a law must hold for all of them.",
     "Bugs aside, a pass is still only evidence, by its logic."
    ]
   },
   {
    "kind": "choice",
    "id": "q2",
    "label": "(c) What Theorem 5.104 adds",
    "question": "What does Theorem 5.104 add?",
    "options": [
     "Two string diagrams are equal as diagrams exactly when they agree in every interpretation in linear maps: so testing interpretations is testing the diagram equation itself, not just one theory.",
     "That three random interpretations are always enough.",
     "That every process equation is a diagram equation.",
     "That linear maps are the only process theory."
    ],
    "answer": 0,
    "explain": "Completeness (Selinger): if a diagram equation fails, some interpretation in linear maps shows it — and a random one almost surely does.",
    "why": [
     null,
     "The theorem is about all interpretations; how many random ones suffice is a matter of probability.",
     "H H = 1 is a process equation that is not a diagram equation.",
     "PQP studies many process theories: relations, for one."
    ]
   },
   {
    "kind": "choice",
    "id": "q3",
    "label": "(c) Why complex numbers",
    "question": "Why does it matter that the random numbers are complex?",
    "options": [
     "With real numbers, conjugating does nothing, so f̄ = f and fᵀ = f† for every f: the checker could not tell apart diagrams that differ only in which way a box is turned over.",
     "Real matrices cannot be unitary.",
     "It doesn't matter: real numbers would do just as well.",
     "Complex numbers are more random than real ones."
    ],
    "answer": 0,
    "explain": "Completeness needs interpretations that tell ᵀ, † and ‾ apart; real linear maps cannot.",
    "why": [
     null,
     "Real orthogonal matrices are unitary.",
     "With real numbers, f† and fᵀ are the same matrix, so some false equations would pass.",
     "Randomness is about how the numbers are picked, not what kind they are."
    ]
   }
  ]
 }
};

/** Apply QUESTIONS to one exercise (the object build-demos writes into its workbook). */
export function withQuestions(exercise) {
  const q = QUESTIONS[exercise.id];
  if (!q) return exercise;
  const swap = (text, [from, to], what) => {
    if (!text.includes(from)) throw new Error(`questions.mjs: ${exercise.id}'s ${what} no longer contains: ${from}`);
    return text.replace(from, to);
  };
  let statement = exercise.statement;
  for (const e of q.edits) statement = swap(statement, e, 'statement');
  const done = q.done ? swap(exercise.done, q.done, 'done text') : exercise.done;
  const ungraded = (exercise.ungraded || []).slice();
  for (const d of q.drop) {
    const k = ungraded.indexOf(d);
    if (k < 0) throw new Error(`questions.mjs: ${exercise.id} has no ungraded entry “${d}”`);
    ungraded.splice(k, 1);
  }
  return { ...exercise, statement, done, checks: [...(exercise.checks || []), ...q.questions], ungraded };
}

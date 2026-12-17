# Citation sheet: PQS Chapter 3, The ZX-Calculus

Source: *Picturing Quantum Software*, Kissinger and van de Wetering, Preprint Version 1.4.0 (October 2026).
Checked in the plain text `SCRATCH/pqs-text/ch03.txt` (from the HTML edition) and in the PDF
`SCRATCH/pqsbook/src/pqs.pdf`, Chapter 3 = PDF pages 89–153 = printed pages 79–143 (printed = PDF − 10).
Printed pages below are where the number is stated, found by extracting each PDF page's text and
looking at the rendered page; the book page cites no printed pages except where noted.

## Sections

| § | Title | printed page |
|---|---|---|
| 3 | The ZX-Calculus (chapter start; Figure-free intro, teleportation teaser) | 79 |
| 3.1 | ZX-diagrams | 81 |
| 3.1.1 | Spiders | 81 |
| 3.1.2 | Defining ZX-diagrams (3.1.2.1 “circuits” made of spiders, p. 86; 3.1.2.2 tensor networks, p. 89) | 86 |
| 3.1.3 | Symmetries | 92 |
| 3.1.4 | Scalars | 95 |
| 3.1.5 | Adjoints, transpose and conjugate | 96 |
| 3.1.6 | Hadamards | 98 |
| 3.1.7 | Universality | 98 |
| 3.2 | The rules of the ZX-calculus | 101 |
| 3.2.1 | Spider fusion and identity removal | 102 |
| 3.2.2 | The copy rule and π-commutation | 104 |
| 3.2.3 | Colour changing | 108 |
| 3.2.4 | Strong complementarity (3.2.4.1 Bialgebras, CNOTs and SWAPs p. 111; 3.2.4.2 Complementarity p. 112; 3.2.4.3 General strong complementarity p. 114; 3.2.4.4 Strong complementarity as spider pushing p. 116) | 110 |
| 3.2.5 | Euler decomposition | 118 |
| 3.3 | ZX in action | 120 |
| 3.3.1 | Magic state injection | 120 |
| 3.3.2 | Teleportation | 121 |
| 3.3.3 | Detecting entanglement | 122 |
| 3.3.4 | The Bernstein-Vazirani algorithm | 123 |
| 3.4 | Extracting circuits from ZX-diagrams | 125 |
| 3.4.1 | ZX-diagrams to circuits with post-selection | 126 |
| 3.4.2 | Circuit-like diagrams and optimisation | 127 |
| 3.5 | Summary: What to remember | 130 |
| 3.6* | Advanced Material (3.6.1 formal rewriting and soundness; 3.6.2 dealing with scalars, Figure 3.2) — not covered | 133 |
| 3.7 | References and further reading | 140 |

## Numbered results cited

| Number | Paraphrase | printed page |
|---|---|---|
| Figure 3.1 | The seven standard rules: (sp), (cc), (π), (sc), (id), (hh), (eu), named in the list after it | 102 |
| Prop. 3.1.1 | A ZX-diagram is specified by an undirected multigraph, ordered input and output lists, spider types and phases | 95 |
| Remark 3.1.2 | Why Z and X and not Y: the Z and X bases are self-conjugate, the Y basis is not | 97 |
| Prop. 3.1.3 | Any n-qubit unitary can be written as a ZX-diagram | 99 |
| Prop. 3.1.4 | Any (unnormalized) n-qubit state can be written as a ZX-diagram | 99 |
| Thm 3.1.5 | Universality: every linear map (ℂ²)^⊗n → (ℂ²)^⊗m is a ZX-diagram | 100 |
| Example 3.2.1 | The GHZ circuit simplified with (sp), (id) (and (cc)) to one Z spider, (3.40) | 104 |
| Remark 3.2.2 | Orientation of wires in the rules is irrelevant (compose with cups and caps); holds for all Figure 3.1 rules | 107 |
| Example 3.2.3 | Pushing Paulis through a circuit with (sp), (π), (cc), (id): X ⊗ Z through a circuit ends as Y ⊗ I | 107 |
| Remark 3.2.4 | Equality on a basis needs equal scalars for every basis vector, not just ∝ (id vs S example) | 117 |
| Prop. 3.2.5 | An equation stays provable with every phase negated (conjugate) | 119 |
| Problem 3.4.1 | Circuit extraction: from a unitary ZX-diagram, a circuit of polynomial size | 125 |
| Def. 3.4.2 | Circuit-like diagram: decomposes into CZ, H, RZ by (cc) and unfusing (sp) | 127 |
| Algorithm 3.4.3 | Circuit optimization staying within circuit-like diagrams: (sp), (id), (hh), (3.89), then extract | 128 |
| Prop. 3.4.4 | Left-to-right (sp), (id), (hh), (3.89) preserve being circuit-like | 128 |
| Exercise 3.1 | Rank of a Z spider is 2 for m, n > 0; other ranks when m or n is 0 | 82 |
| Exercise 3.2 | Classical map of the X spider with 2 inputs, 1 output, phase π | 85 |
| Exercise 3.5 | Scalar diagrams for −1, e^{iθ}, 1/2, cos θ, any z | 96 |
| Exercise 3.6 | A state's transpose and adjoint; composing gives 0 and 1 | 98 |
| Exercise 3.8 | Prove (3.60) using (sc) forwards | 114 |
| Exercise 3.16 | Prove the equations (3.84) from (3.81) | 119 |
| Exercise 3.17 | Write a given circuit as a ZX-diagram and find which qubits are entangled | 123 |

## Equations cited

| Eq. | Content | printed page |
|---|---|---|
| (3.1) | Z spider as ket-bra sum, m inputs, n outputs | 82 |
| (3.2) | Z spider with one input and output = Z phase gate | 82 |
| (3.3) | One-output Z spiders with phase 0, π: |+⟩, |−⟩ up to a number | 83 |
| (3.4) | X spider in the X basis | 83 |
| (3.5) | X spider 1→1 = X phase gate | 83 |
| (3.6) | Z basis states from X spiders (0, π), up to a number | 84 |
| (3.8) | Phase-free X spider, 2 inputs 1 output, is the XOR (matrix) | 84–85 (the label is in a display the PDF text does not extract; stated in the HTML text right after (3.7) and before Exercise 3.2) |
| (3.10) | CNOT as a Z spider then an X spider | 87 |
| (3.11) | Its matrix is √2 times... (½ × the product = 1/√2 CNOT); "up to a scalar factor of √2" | 88 |
| (3.14) | The ZX CNOT matches circuit notation | 88 |
| (3.15) | Identity wire as a phase-free one-in one-out spider | 89 |
| (3.16) | Swap from three CNOTs (spiders) | 89 |
| (3.17) | Cup and cap from spiders | 89 |
| (3.23) | Only connectivity matters: deformed diagrams, same matrix | 94 |
| (3.26) | Scalars: Z no legs = 2, Z(π) = 0, Z(α) = 1 + e^{iα}; Z–X one wire = √2, X(π)–Z(α) = √2e^{iα}; Z–X three wires = 1/√2 (checked on the figure: three wires) | 95 |
| (3.29) | Hadamard is self-transpose | 98 |
| (3.33) | First derived equation (Z 1→2 then X 2→1 ∝ …) | 101 |
| (3.34) | Spider fusion (sp) | 103 |
| (3.36) | X|0⟩ = |1⟩ by fusion | 103 |
| (3.38) | Identity removal (id) | 103 |
| (3.40) | GHZ simplification (Example 3.2.1) | 104 |
| (3.41) | π-copy, one-input Z spider | 105 |
| (3.44) | π-commutation, general case and color-flipped | 106 |
| (3.48) | State copy with Boolean a: |a⟩ copies through phase-free Z spider | 106 |
| (3.50) | (hh) and (cc): Hadamard self-inverse; Hadamards on every leg change color | 108 |
| (3.53) | Spider surrounded by Hadamards changes color | 110 |
| (3.54) | CZ from H, CNOT, H: symmetric diagram | 110 |
| (3.55) | XOR then COPY = COPY each then XORs (Booleans) | 111 |
| (3.56) | Bialgebra / strong complementarity for 2+2 legs | 111 |
| (3.59) | Two CNOTs (opposite directions) ∝ CNOT then SWAP, one step of (3.56) | 112 |
| (3.60) | Three CNOTs make a swap | 112 |
| (3.61) | Two CNOTs cancel | 112 |
| (3.64) | Complementarity (Hopf rule) | 113 |
| (3.65) | Mutually unbiased bases | 113 |
| (3.67) | n parallel wires between opposite-color spiders reduce to n mod 2 | 114 |
| (3.69) | General strong complementarity, any arities | 114 |
| (3.71) | (sc) with π phases | 115 |
| (3.72) | (sc) with an arbitrary phase gives a phase gadget | 115 |
| (3.73) | Common mistake: (sc) backwards ignoring extra legs | 115 |
| (3.81) | Euler decomposition of H (eu), with global phase e^{−iπ/4} … "correct global phase" | 118 |
| (3.83) | Two ways to write |i⟩ (Exercise 3.15) | 119 |
| (3.84) | Family of Euler decompositions of H (colors swapped, signs flipped) | 119 |
| (3.85) | Magic state injection circuit | 120 |
| (3.86) | Its ZX proof with Boolean a: (sp), (π), (sp), (sp) | 120 |
| (3.87) | The “somewhat randomly chosen” 4-qubit circuit; state ½(1,0,0,0,i,0,0,0,0,0,0,1,0,0,0,i)ᵀ | 122 |
| (3.88) | Bernstein–Vazirani oracle: Z spiders where sᵢ = 1 joined to one X spider on the last qubit | 124 |
| (3.89) | All-Z derived rule (two Hadamard edges between Z spiders cancel), used in Algorithm 3.4.3 | 128 |

## Facts checked against the text (not numbered)

- PQS has no rule named (c): the state-copy rules (§3.2.2, (3.46)–(3.48)) are named "state-copy rules" and are
  the arity-0 case of strong complementarity (§3.2.4.3, "When n = 0 or m = 0 this is just the state-copy rule");
  in Figure 3.2 (§3.6.2*) the state-copy appears under the label (sc). Example 3.2.3's printed text labels π-copy as
  "(sc)" (PDF p. 117) — evidently a slip; the book says (π) for π-copy.
- Magic state |T⟩ := |0⟩ + e^{iπ/4}|1⟩ (unnormalized), §3.3.1.
- Teleportation in §3.3.2: Bell pair |00⟩ + |11⟩; Alice's qubit is the CNOT's target, her Bell half the control and gets H;
  Bob applies Z^b then X^a (figure p. 121, checked on the rendered page).
- Bernstein–Vazirani: §3.3.4 restates the problem (f(x) = s·x) and proves it via (3.88) and π-copy of |−⟩'s π.
- §3.4.1: generators (Z spiders of ≤ 3 legs, H, phase) read as circuit fragments with ancillas |0⟩, |+⟩ and post-selection ⟨0|, ⟨+|; probability exponentially small in the number of post-selections.
- §3.6 is starred ("Advanced Material*"): not covered.
- PQS uses ∝ for "equal up to a non-zero scalar" (§3.1.4, referring to Remark 2.3.1).

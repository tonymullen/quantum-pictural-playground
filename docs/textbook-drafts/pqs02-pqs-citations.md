# Citation sheet: PQS Chapter 2, "The Quantum Circuit Model" (for Part II, Chapter 2)

Source: *Picturing Quantum Software*, Preprint Version 1.4.0. Plain text `SCRATCH/pqs-text/ch02.txt` (HTML edition);
diagrams and page numbers from `SCRATCH/pqsbook/src/pqs.pdf`, PDF pages 26–88. **Printed page = PDF page − 10**
(PDF p. 26 is printed p. 16, the chapter's first page). Every number below was found in both the text and the PDF.

## Sections (printed page where it starts)

| § | Title | p. |
|---|---|---|
| Ch. 2 | The Quantum Circuit Model | 16 |
| 2.1 | Preliminaries | 17 |
| 2.1.1 | Some things you should know about complex numbers | 18 |
| 2.1.2 | Hilbert spaces | 20 |
| 2.1.3 | Types of linear maps | 24 |
| 2.1.4 | Tensors and the tensor product | 26 |
| 2.1.5 | Sums and diagrams | 31 |
| 2.1.6 | Tensor networks and string diagrams | 32 |
| 2.1.7 | Cups and caps | 35 |
| 2.2 | A bluffer's intro to quantum theory | 37 |
| 2.2.1 | Quantum states | 38 |
| 2.2.2 | Qubits and the Bloch sphere | 40 |
| 2.2.3 | Unitary evolution | 45 |
| 2.2.4 | Measurements and the Born rule | 46 |
| 2.3 | Gates and circuits | 51 |
| 2.3.1 | Classical computation with quantum gates | 52 |
| 2.3.2 | Pauli and phase gates | 53 |
| 2.3.3 | Hadamard gates | 55 |
| 2.3.4 | Controlled unitaries | 57 |
| 2.3.5 | (Approximate) universality | 57 |
| 2.3.6 | Quantum circuit notation | 59 |
| 2.4 | A dash of quantum algorithms | 60 |
| 2.5 | A dash of complexity theory | 64 |
| 2.5.1 | Asymptotic growth | 64 |
| 2.5.2 | Classical complexity classes | 66 |
| 2.5.3 | BQP | 68 |
| 2.6 | Summary: What to remember | 69 |
| 2.7* | Advanced Material (not covered) | 71 |
| 2.8 | References and further reading | 75 |

## Numbered items cited

| Number | Paraphrase | p. |
|---|---|---|
| SCUM postulates (intro to ch. 2 and §2.2) | states are vectors in a Hilbert space; compound systems are tensor products; unitaries evolve; measurement by the Born rule | 17, 37 |
| Def. 2.1.1 | inner product: linear in the second argument, conjugate-symmetric, positive-definite | 20 |
| Example 2.1.2 | ℂⁿ as column vectors; indices count from 0, written as super/subscripts | 20 |
| (2.3) | ⟨ψ|φ⟩ = Σ conj(ψᵢ) φᵢ | 21 |
| Def. 2.1.3 | orthonormal basis: ⟨hᵢ|hⱼ⟩ = δᵢⱼ | 21 |
| Remark 2.1.4 | "diagram order" f;g notation, not used in PQS | 24 |
| Def. 2.1.5 | isometry: U†U = I | 25 |
| Def. 2.1.6 | normal, unitary, self-adjoint, positive, projector | 25 |
| Exercise 2.4 | the kinds of normal map are told apart by their eigenvalues | 26 |
| Def. 2.1.7 | tensor product of Hilbert spaces via the product basis {|i⟩⊗|j⟩}; dimension mn | 26 |
| (2.4) | (ψ⁰, ψ¹) ⊗ (φ⁰, φ¹) = (ψ⁰φ⁰, ψ⁰φ¹, ψ¹φ⁰, ψ¹φ¹); basis states counted in base 2 | 28 |
| Def. 2.1.8 | Kronecker product of matrices, entries all products aᵢᵏ bⱼˡ (block form) | 28 |
| (unnumbered, p. 29) | tensors: "generalized matrices" with m input and n output indices, input dimensions D₀…D_{m−1}, output dimensions D′₀…D′_{n−1} | 29 |
| (unnumbered, p. 29–30) | kets = tensors with 0 inputs, 1 output; bras 1 input, 0 outputs; numbers 0 and 0 | 29–30 |
| (unnumbered, p. 30) | two indices of dimensions n and n′ carry the same data as one index of dimension nn′ | 30 |
| (unnumbered, p. 30) | tensor product = stacking boxes; composition = contracting (summing over) the shared index, (BA)ᵢᵏ = Σⱼ aᵢʲ bⱼᵏ | 30 |
| Exercise 2.5 | not every state of ℂ² ⊗ ℂ² is a product state: find one that isn't | 31 |
| "Sums distribute over string diagrams" | §2.1.5 principle | 31 |
| (2.5) | yanking equation for the (unnormalized) Bell state |Φ⟩ = Σᵢ|ii⟩ and ⟨Φ| | 32 |
| interchange law | BA ⊗ DC = (B ⊗ D)(A ⊗ C), trivial as diagrams | 32–33 |
| (2.6), (2.7) | a string diagram of f, g, h and the tensor network Φ^{de}_{abc} = Σ_{xyz} f^{xd}_{ab} g^{ez}_{xy} h^{y}_{cz} | 34 |
| "Only connectivity matters!" | §2.1.6 slogan | 34 |
| (2.8) | the matrix of SWAP on two qubits | 35 |
| partial trace (unnumbered, p. 35) | Tr_X(f)ᵢʲ = Σ_k f_{ik}^{jk}; drawn as a feedback loop | 35 |
| Exercise 2.6 | write (2.6) with ⊗, ∘, SWAP and Tr | 35 |
| (2.9) | cup := |Φ⟩, cap := ⟨Φ| | 36 |
| (2.10) | yanking (snake = wire) and the cup is symmetric (swap ∘ cup = cup) | 36 |
| (2.11) | the qubit cup is (1,0,0,1)ᵀ and the cap (1 0 0 1); in indices both are δ, "bent identities" | 36 |
| trace via cup and cap (unnumbered, p. 36) | a trace is a cup, an identity wire and a cap | 36 |
| Prop. 2.2.1 | the normalized states in a 1-dim subspace are e^{iα}|ψ⟩ | 38 |
| Remark 2.2.2 | pure vs mixed states; PQS mostly needs pure | 40 |
| Exercise 2.9 | |±⟩ and |±i⟩ lie on the X and Y axes of the Bloch sphere | 42 |
| (2.12) | a qubit unitary is ∝ |φ₀⟩⟨φ₀| + e^{iα}|φ₁⟩⟨φ₁|: a rotation | 44 |
| (2.14) | Born rule Prob(i|ψ) = ⟨ψ|Mᵢ|ψ⟩ | 46 |
| (2.17) | the Pauli matrices X, Y, Z | 54 |
| (2.18) | X(α), Y(α), Z(α) phase gates | 54 |
| Remark 2.3.1 | ∝ means equal up to a non-zero scalar | 55 |
| (2.21) | H|x⟩ = (1/√2) Σ_y (−1)^{xy} |y⟩ | 56 |
| (2.22) | H^{⊗n}|x⟩ = 2^{−n/2} Σ_y (−1)^{x·y} |y⟩ | 56 |
| Exercise 2.13 | CZ from a CNOT between two Hadamards on the target; find its matrix | 57 |
| Def. 2.3.2 | U′ ε-approximates U if ‖U|ψ⟩ − U′|ψ⟩‖ ≤ ε for every normalized |ψ⟩ | 57 |
| Def. 2.3.3 | approximately universal gate set | 58 |
| Clifford+T, Clifford (unnumbered) | {CNOT, H, T} and {CNOT, H, S} | 58 |
| (2.23) | the Bernstein–Vazirani circuit (n qubits |0⟩, one |−⟩, H's, U_f, H's, measure) | 62 |
| Exercise 2.15 | U_f(I ⊗ |−⟩) = V_f ⊗ |−⟩, V_f|x⟩ = (−1)^{f(x)}|x⟩ | 62 |
| Def. 2.5.1 | f is O(n^k) | 65 |
| §2.5.3 | BQP; P ⊆ BPP ⊆ BQP; NP vs BQP unknown | 68 |
| §2.6 items 11–14 | a tensor as a multi-dimensional array; contraction; tensor networks; only connectivity matters | 69 |

## Notes for the explanation of "counting"

- PQS (p. 29) gives a tensor m inputs and n outputs, each with its own dimension Dᵢ. A ket in H is "zero inputs and
  one output" whose one index runs over dim(H) values.
- So a two-qubit state can be read two ways: one output index of dimension 4 (a vector in ℂ⁴, PQS's (2.4)), or two
  output indices of dimension 2 each (a 2 × 2 array). PQS's sentence on p. 30 (two indices of dimensions n and n′ hold
  the same data as one of dimension nn′) is the bridge; the Numbers Editor's Array / Flattened switch is that bridge.
- PQS §2.6 item 11 calls a vector and a matrix "one- and two-dimensional arrays": there "dimension" means the number of
  axes (legs), not the length of an axis. That double use of "dimension" is the source of the author's confusion.

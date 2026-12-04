# PQP Chapter 12 — citation sheet

Source: SCRATCH/pqp-text/ch12.txt (PDF pages 759–821, printed 741–803), with figures checked on the
rendered PDF pages (Ghostscript, SCRATCH/ch12pages/). Printed page numbers below. PQP draws Z spiders white
and X spiders grey; the Playground draws them green and red.

## Sections

| § | Title | Printed page |
|---|---|---|
| 12 | Quantum computation | 741 |
| 12.1 | The circuit model | 742 |
| 12.1.1 | Quantum computing as ZX-diagrams | 743 |
| 12.1.2 | Building quantum gates as ZX-diagrams | 747 |
| 12.1.3 | Circuit universality | 753 |
| 12.1.3.1 | Constructing Toffoli | 754 |
| 12.1.3.2 | Constructing controlled unitaries | 757 |
| 12.1.3.3 | Putting the pieces together... | 759 |
| 12.2 | Quantum Algorithms | 760 |
| 12.2.1 | A quantum oracle's (false?) magic | 761 |
| 12.2.2 | The Deutsch-Jozsa algorithm | 765 |
| 12.2.3 | Quantum search | 771 |
| 12.2.4 | The hidden subgroup problem | 775 |
| 12.3 | Measurement-based quantum computation | 783 |
| 12.3.1 | Graph states and cluster states | 785 |
| 12.3.2 | Measuring graph states | 786 |
| 12.3.3 | Feed-forward | 788 |
| 12.3.4 | ...with classical wires | 791 |
| 12.3.5 | Universality | 795 |
| 12.4 | Summary: what to remember | 800 |
| 12.5 | Historical notes and references | 802 |

## Numbered items cited

| Item | Paraphrase | Page |
|---|---|---|
| §12.1 (three steps) | a circuit-model computation prepares qubits, applies gates, measures some outputs | 742–743 |
| §12.1.1 | phase gates and CNOT are built from spiders ("gate pieces"); a whole computation is one ZX-diagram | 743–744 |
| (12.1), (12.2) | the worked simplification of a big circuit: after strong complementarity, the left half separates | 746 |
| Exercise 12.2 | prove (12.2) by strong complementarity | 746 |
| Def. 12.3 | CZ gate: Z spider, H, Z spider | 747 |
| (derivation before Def. 12.3) | CNOT with H on the target's both sides, by colour change, gives CZ | 747 |
| Prop. 12.4 / (12.4), (12.5) | the α-box: on Z-basis 0 it gives X-phase 0, on π it gives α (phases α/2 add or cancel) | 749 |
| Remark 12.5 | the bottom phase in the α-box is there to make it self-transposed | 749 |
| Prop. 12.6 / (12.6) | the CZ(α) gate built from the α-box is unitary | 750 |
| Prop. 12.7 / (12.8) | the π-box equals H | 751 |
| Exercise 12.8 / (12.9) | CZ(α) from two CNOTs and phase gates α/2, α/2, −α/2 (hint: a 4-cycle) | 751 |
| CX(α) (after Ex. 12.8) | H on the target's both sides of CZ(α) gives CX(α); CNOT is CX(π) | 751–752 |
| (12.10) | a controlled-U from controlled phases, via the Euler decomposition (Prop. 9.99) | 752 |
| (12.11) | the multiplexor: U₀ or U₁ according to the control | 753 |
| Exercise 12.9 / (12.12) | the multiplexor's matrix is block-diagonal U₀ ⊕ U₁ | 753 |
| §12.1.3 three steps | Toffoli from CNOT and phases; controlled-U; induction on qubits | 754 |
| Toffoli construction | CNOT = H·CZ(π)·H, CZ(π) from CNOTs and π/2 phases; control each phase | 755–756 |
| Exercise 12.10 | another Toffoli via an AND map | 756–757 |
| Exercise 12.11 | n-qubit multiplexed unitary | 758 |
| Prop. 12.12 / (12.14) | cosine–sine decomposition | 759 |
| Thm 12.14 | every n-qubit unitary from CNOT and phase gates | 760 |
| §12.2 (disclaimers) | quantum algorithms cover a limited range of problems; diagrammatic analysis is young | 760–761 |
| §12.2.1 | f : {0,1}ⁿ → {0,1} as a linear map is unitary only if f is a bijection | 761–762 |
| Prop. 12.15 / (12.15) | the oracle U_f (copy, f̂, XOR) is unitary for every f iff the two spiders are complementary | 762 |
| oracle reading | copy input, feed one copy to f, XOR f(i) into the second input; with 0 in, gives i, f(i) | 764 |
| oracle on the Z-spider state | gives the whole function as one state: Σᵢ |i⟩|f(i)⟩ | 764–765 |
| measuring that state | yields one random pair i, f(i) only | 765 |
| §12.2.2 promise problems | DJ asks constant vs. balanced, a promise problem | 766 |
| (12.16) | constant f ⇒ the X-measurement of the first output gives 0…0 | 767 |
| Remark 12.16 | the measured system is the "extra stuff", not f's output | 767 |
| (12.17) | the X-π effect after f is zero exactly when f is balanced | 769 |
| DJ algorithm box | Z-state in, X-π state on the second input, X-measure the first output; 0…0 iff constant | 769–770 |
| classical cost | 2^{n−1}+1 queries classically, 1 quantum | 770 |
| Remark 12.17 | efficiency needs an efficient oracle | 770 |
| (12.18) | the X-π effect deletes 0 and gives −1 on 1 | 771 |
| (12.19) | with the X-π state on the second input, the oracle marks each i with f(i)=1 by a sign | 772 |
| d (diffusion) | d := λ·(Z state)(Z effect) − 1 | 773 |
| N₀ − N₁ | the "balance" number of f | 773 |
| Exercise 12.18 | d unitary needs λ = 2/N (λ real, N = 2ⁿ) | 774 |
| one in four | both conditions on λ give N₁/N = 1/4 | 774 |
| search algorithm box | oracle then d, measure: always a marked string if exactly 1 in 4 are marked | 774–775 |
| Grover | iterate U = d̂ f̂; about √N iterations for one marked element | 775 |
| §12.2.4 / (12.22)–(12.25) | strongly complementary pairs encode commutative groups G, H, G/H; inclusion i and quotient q | 776–778 |
| (12.26) | the promise: f = f′ ∘ q with f′ injective | 778 |
| Lemma 12.19 / (12.29) | the adjoint of q composed with i | 779 |
| (12.31) | outcomes κ_g always satisfy: restricted to H, κ_g acts as deleting (g in the annihilator H^⊥) | 781 |
| Exercise 12.20 | (H^⊥)^⊥ = H | 781 |
| HSP algorithm box | oracle on Z state, measure the first system; collect generators of H^⊥; compute H classically | 782 |
| period finding | H = multiples of r ⇒ f has period r; factoring from aˣ mod D | 782–783 |
| Remark 12.21 | Z is infinite; use Z_q with q large | 783 |
| Exercise 12.22 | one-bit DJ is an HSP instance; for N > 1 DJ is not | 783 |
| §12.3 one-way model | MBQC: prepare a graph state, single-qubit measurements with feed-forward, classical post-processing | 783–784 |
| §12.3 refers to | gate teleportation §7.2.2, backaction §7.2.1, graph states §9.4.5 | 783–784 |
| (12.32) | effects α, β, γ on a chain of three give an arbitrary single-qubit unitary (Z α, X β, Z γ) | 784 |
| MBQC advantage | after the graph state, only single-qubit operations | 785 |
| §12.3.1 | quantum graph states are doubled graph states; prepared by |+⟩s and a CZ per edge; order of CZs irrelevant (spiders fuse) | 785 |
| Def. 12.23 | a 2D cluster state is a graph state on an m×n grid | 786 |
| §12.3.2 Xα-measurement | a Z-phase α followed by an X-measurement; outcome 0 gives the effect α, outcome 1 gives α+π | 786 |
| Bloch sphere | an Xα-measurement is an ONB on the equator | 786–787 |
| outcome 1 as error | treated as an error to be corrected later | 787 |
| Z-measurement | cuts a qubit out; outcome 1 puts π on the neighbours | 787–788 |
| (12.33) | carving shapes in a cluster state | 788 |
| §12.3.3 | MBQC as a many-qubit generalisation of gate teleportation; corrections make it deterministic | 788 |
| Z-measurement correction | apply a Z-phase π to all neighbours | 789 |
| (12.34) | an α+π error on qubit 1 equals X-π on qubit 2 and Z-π on qubit 3 | 790 |
| (12.35) | correcting those gives the α phase gate deterministically | 790 |
| adapting later angles | later measurements absorb corrections by changing their angle (γ+π, −β) | 791 |
| Exercise 12.24 | correcting an Xα error in a cluster state; the general rule | 791 |
| Exercise 12.25 | measurement orders that allow feed-forward | 791 |
| §12.3.4 | classical wires: Z- and X-corrections as cq-maps controlled by a bit, kept copied | 791–792 |
| (12.36)–(12.39) | moving corrections past H, through spiders, copying, cancelling | 792–793 |
| outcome uniform | the remaining measurement outcome is uniformly distributed | 794 |
| Exercise 12.26 | prove a pattern gives α on the bottom qubit deterministically | 794 |
| §12.3.5 | arbitrary single-qubit unitaries and CZs; carving (original proof) vs. the brickwork state | 795 |
| brickwork, 0 angles | a brick with all angles 0 does nothing | 797 |
| brick → CZ(α) | a choice of ±α/2 angles gives a controlled phase; α = π a CNOT | 798 |
| Exercise 12.27 | interleaved single-qubit gates and CNOTs make any circuit | 799 |
| Exercise 12.28 | errors on row k fixed on rows k+1, k+2 | 799 |
| Thm 12.29 | MBQC with brickwork states and Xα-measurements is universal | 799 |
| §12.5 | DJ: Deutsch & Jozsa 1992; search: Grover 1996; one-way model: Raussendorf & Briegel 2001; graph states: Hein et al. 2004; HSP with Simon: Jozsa 1997; brickwork: Broadbent et al. 2009 | 802 |

## Other chapters cited (checked in ch07.txt / ch09.txt)

| Item | Paraphrase | Page |
|---|---|---|
| §7.2.1 | Measurement-induced dynamics I: backaction | (ch. 7) |
| §7.2.2 | Example: gate teleportation | 403 |
| Prop. 9.50 | complementarity ⇔ the CNOT-like map is unitary | 594 |
| Prop. 9.99 | Euler decomposition: Û = X(γ) ∘ Z(β) ∘ X(α) (bottom to top: X α, Z β, X γ) | 639 |
| Def. 9.120 | graph state: phase-free Z spiders, one output each, edges as single H gates | 657 |
| §9.4.5 | ZX for the god(esse)s: completeness (where graph states are introduced) | 657 |
| Thm 9.128 | ZX complete for Clifford maps (up to a number) | 665 |
| Thm 9.131 | with extra rules, complete for single-qubit Clifford+T | 666 |

## Nielsen & Chuang sections (checked against the publisher's table of contents only)

§1.4.4 The Deutsch–Jozsa algorithm; §4.2 Single qubit operations; §4.3 Controlled operations; §4.4 Measurement;
§4.5.2 Single qubit and CNOT gates are universal; §5.4.3 The hidden subgroup problem; §6.1 The quantum search
algorithm. Section text not seen: cited by section title only.

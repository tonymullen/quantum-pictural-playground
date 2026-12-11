# PQP Chapter 13 — citation sheet

Source: SCRATCH/pqp-text/ch13.txt (PDF pages 822–879, printed 804–861), with figures checked on the
rendered PDF pages (gs → SCRATCH/pqp13png/). Printed page numbers below.

## Sections

| § | Title | printed p. |
|---|---|---|
| Ch. 13 | Quantum resources | 804 |
| 13.1 | Resource theories | 806 |
| 13.1.1 | Free processes | 806 |
| 13.1.2 | Comparing resources | 808 |
| 13.1.3 | Measuring resources | 812 |
| 13.2 | Purity theory | 814 |
| 13.2.1 | Comparing purity | 814 |
| 13.2.2 | Measuring (im)purity | 824 |
| 13.3 | Entanglement theory | 826 (heading at foot of 825) |
| 13.3.1 | LOCC entanglement | 826 |
| 13.3.2 | SLOCC entanglement | 840 |
| 13.3.3 | Exploding spiders | 846 |
| 13.3.4 | Back to basics: arithmetic | 851 |
| 13.4 | Summary: what to remember | 855 |
| 13.5 | Historical notes and references | 860 |

## Numbered results and equations cited

| Number | Paraphrase | p. |
|---|---|---|
| Def. 13.1 | A resource theory is a process theory whose types are called resources and processes conversions | 806 |
| (13.1) | a conversion Φ takes ρ to ρ′ | 807 |
| (13.2) | discarding and preparing a Bell state: would make any state into a Bell state | 807 |
| Remark 13.2 | non-free processes are not closed: CNOT is not free, but CNOT twice is the identity | 807–808 |
| Def. 13.3 | P-states/F: types are P's states, processes are the free processes converting one into another | 808 |
| Def. 13.4 | A ≽ B iff some process converts A to B; equivalent A ≃ B if both ways | 808 |
| Thm 13.5 | (R, ≽, ⊗, I) is a preordered monoid | 809 |
| Remark 13.6 | preordered monoid = process theory with at most one process of each type | 810 |
| Def. 13.7 | conversion rate r(A ≽ B) = sup N/M with A^⊗M ≽ B^⊗N | 810 |
| Remark* 13.8 | rates can be irrational (strings into circles, 1/π) — starred, not covered | 811 |
| (catalysts, quantity-like, non-interacting) | defined in the text after Remark 13.8 | 811–812 |
| Ex. 13.9 | quantity-like + non-interacting ⇒ catalysis-free | 812 |
| §13.1.3 | real numbers are totally ordered; measures can miss incomparability | 812 |
| Ex. 13.10 | max is associative and compatible with ≥ | 813 |
| Def. 13.11 | additive (into R+) and supremal (into Rmax) measures; M(A) < M(B) rules out A ≽ B, converse fails | 813 |
| (13.3) | unitality: Φ sends the maximally mixed state to the maximally mixed state (dimensions D, D′) | 815 |
| Def. 13.12 | unital quantum maps; purity := causal quantum states / unital quantum maps | 815 |
| Prop. 13.13 | Φ unital iff Φ and (D′/D)Φ† both causal | 815 |
| Cor. 13.14 | a pure quantum map is unital iff it is unitary | 815 |
| (p. 815) | maximally mixed state is the unique unital (free) state, because discarding is the unique causal effect | 815 |
| (13.4) | the noise map ρ ↦ (1−p)ρ + p·1/D, free | 816 |
| Remark 13.15 | the noise map is the depolarizing channel | 816 |
| (pp. 816–817) | on the Bloch ball: noise shrinks toward the center, unitaries rotate, so ρ ≽ ρ′ iff ρ′ no further from center (qubits) | 816–817 |
| Def. 13.16, (13.5) | majorisation: partial sums of the decreasingly sorted entries | 817 |
| (p. 818) | (½,½,0) and (¾,⅛,⅛) incomparable; point distributions equivalent | 818 |
| Ex. 13.17 | the probability triangle | 818 |
| Def. 13.18, (13.6) | doubly stochastic maps (classical maps sending uniform to uniform) | 819 |
| Prop. 13.19 | p majorises q iff a doubly stochastic f sends p to q | 819 |
| Ex. 13.20 | Hanoi moves; 2×2 doubly stochastic matrices are [[1−x, x],[x, 1−x]] | 820 |
| Prop. 13.21 | majorisation with ⊗ is a preordered monoid | 820 |
| Thm 13.22 | encode∘f∘measure unital iff f doubly stochastic (and back) | 821 |
| Remark 13.23 | terminology (doubly stochastic = "unital classical") | 821 |
| Lemma 13.24 | unital conversion of states iff doubly stochastic conversion of their spectra | 822 |
| Thm 13.25 | ρ ≽ ρ′ in purity iff spec(ρ) majorises spec(ρ′) | 824 |
| (13.12) | ρ = Σ pᵢ |i⟩⟨i| over an ONB | 824 |
| §13.2.2 | von Neumann entropy S(ρ) = −Σ pᵢ log_D pᵢ, 0 for pure, 1 for maximally mixed (D = 2) | 824 |
| Remark 13.26 | Shannon entropy; von Neumann = Shannon of the spectrum | 824 |
| (13.13) | S(ρ₁ ⊗ ρ₂) = S(ρ₁) + S(ρ₂) | 825 |
| (p. 825) | subadditivity, equality iff separated; S is a measure of impurity: ρ ≽ ρ′ ⇒ S(ρ) ≤ S(ρ′) | 825 |
| Remark 13.27 | mixedness and information | 825 |
| (13.14) | local processes Φ₁ ⊗ Φ₂ (one might think these are the free ones) | 826 |
| (13.15) | one-way classical communication, either direction | 827 |
| Def. 13.28 | locc₂; LOCC entanglement₂ := pure quantum states₂ / locc₂ | 829 |
| Lemma 13.29 | local unitaries swap the two halves of any pure bipartite state | 829 |
| Prop. 13.30 | the two one-way forms are interchangeable (from Lo & Popescu) | 831 |
| (13.19) | every (deterministic) LOCC protocol in one-way form Aleks → Bob | 833 |
| Ex. 13.31 | Aleks's map can be taken pure | 833 |
| Lemma 13.33 | the two reduced states of a pure bipartite state are related by a (controlled) unitary | 834 |
| Lemma 13.34 | any mixture of unitaries is unital | 835 |
| Thm 13.35 | ψ ≽ ψ′ in LOCC ⇒ spec(reduced ψ′) majorises spec(reduced ψ) (from Nielsen 1999) | 836 |
| Ex.* 13.36 | the converse of Thm 13.35 | 839 |
| Example 13.37 | the Bell state's reduced state is maximally mixed, so it is LOCC-maximal | 839–840 |
| Def. 13.38 | slocc₂ (non-causal cq-maps); SLOCC entanglement₂ | 840 |
| Thm 13.39 | SLOCC conversion iff Φ₁ ⊗ Φ₂ (no classical communication needed) | 841 |
| Ex. 13.40 | pure local maps f̂₁ ⊗ f̂₂ suffice | 842 |
| Def. 13.41 | rank of a pure map / bipartite state: number of non-zero entries of p in its SVD | 842–843 |
| Remark 13.42 | the sideways SVD is the Schmidt decomposition; rank = Schmidt rank | 843 |
| Ex. 13.43 | maximum rank = non-degenerate; cup has max rank; rank 1 = separable; SLOCC order = rank order | 843 |
| (pp. 843–844) | two-qubit SLOCC classes: non-separable ≽ separable | 843–844 |
| Thm 13.44 | three-qubit SLOCC classes: GHZ and W at the top, incomparable; three biseparable; separable | 844–845 |
| Ex. 13.45 | the triangle of gray spiders with white π/3 phases ≈ |011⟩+|101⟩+|110⟩ | 845 |
| (p. 845) | discarding one system of GHZ disentangles the rest; for W it does not | 845 |
| Remark 13.46 | from 4 qubits, infinitely many SLOCC classes | 845 |
| Prop. 13.47 | the 3-leg state of any qubit spider is SLOCC-equivalent to GHZ | 846 |
| (13.36) | the anti-spider: sum over bitstrings with exactly one 0, inputs negated | 847 |
| (13.37) | leg-swapping equations | 847 |
| (13.38) | fusion along one wire | 847 |
| (13.39) | anti-spiders give cups and caps | 847 |
| (13.40) | two wires: they explode (≈ disconnected stubs); stubs ≈ |1⟩ and ⟨0| | 848 |
| Def. 13.48 | anti-spiders: (13.37), (13.38), (13.40) | 848 |
| Ex. 13.49 | (13.36) is a family of anti-spiders | 848 |
| (13.41) | a spider loop is a wire; an anti-spider loop ∘-separates | 848 |
| Prop. 13.50 | (13.37)+(13.38)+loop separates (13.42) ⇒ anti-spiders | 848 |
| (13.43) | loop ≈ stub state over stub effect | 849 |
| Ex.* 13.51, (13.44) | no double loops: the three-wire loop is 0 (D > 1) | 849 |
| Thm 13.52 | the 3-leg state of any qubit anti-spider family is SLOCC-equivalent to W | 850 |
| Thm 13.53 | any fusing (leg-swapping, fusion) family on C² is isomorphic to spiders or anti-spiders | 851–852 |
| (p. 853) | on generalized phase states (1, λ): spiders multiply, anti-spiders add | 853 |
| (p. 854) | generalized phase gates; copy law = times distributes over plus; with π, universal for matrices(Z); a complete calculus exists | 854 |
| §13.5 | Thm 13.25 from Alberti & Uhlmann (1982); Thm 13.35 from Nielsen (1999); Prop. 13.30 from Lo & Popescu (2001); SLOCC classification Dür, Vidal & Cirac (2000); W in ZX from Coecke & Edwards (2010); anti-spiders Coecke & Kissinger (2010); mixture of unitaries unital generalizes one direction of Birkhoff's theorem | 860–861 |

## Other works (checked)

- Nielsen 1999, PRL 83(2) 436–439, doi:10.1103/PhysRevLett.83.436 — Crossref.
- Dür, Vidal & Cirac 2000, PRA 62(6) 062314, doi:10.1103/PhysRevA.62.062314 — Crossref.
- Coecke & Kissinger 2010, ICALP 2010 Part II, LNCS 6199, 297–308, doi:10.1007/978-3-642-14162-1_25 — Springer page, arXiv:1002.2540.
- Nielsen & Chuang 2010 section titles from the publisher's front matter (CUP PDF, fetched 2026-12-03):
  §2.4 The density operator; §2.4.3 The reduced density operator; §2.5 The Schmidt decomposition and purifications;
  §8.3.4 Depolarizing channel; §11.3 Von Neumann entropy; §12.5 Entanglement as a physical resource;
  §12.5.1 Transforming bi-partite pure state entanglement. (Text not seen: cited by section title only.)

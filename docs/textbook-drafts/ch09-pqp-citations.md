# PQP Chapter 9 — citation sheet

Source: SCRATCH/pqp-text/ch09.txt (PDF pages 578–700, printed 560–682), with the figures checked on the
rendered PDF pages (Ghostscript, SCRATCH/ch09pages/). Printed page numbers.

PQP's colours: white dot = Z (computational) basis, grey dot = X basis. The Playground: green Z spider,
red X spider (kept as they are; said in the chapter). PQP works mostly with doubled (thick) spiders in
§9.1–9.3 and undoubled ones in §9.4 (Remark 9.97); the Playground's spider rewrites act on single (thin)
wires.

## Sections

| § | Title | printed p. |
|---|---|---|
| 9 | Picturing phases and complementarity | 560 |
| 9.1 | Decorated spiders | 562 |
| 9.1.1 | Unbiasedness and phase states | 562 |
| 9.1.2 | Phase spiders | 568 |
| 9.1.3 | Phase spider fusion | 570 |
| 9.1.4 | The phase group | 573 |
| 9.1.5 | Phase gates | 576 |
| 9.2 | Multicoloured spiders | 581 |
| 9.2.1 | Complementary spiders | 581 |
| 9.2.2 | Complementarity and unbiasedness | 587 |
| 9.2.3 | The CNOT-gate from complementarity | 593 |
| 9.2.4 | ‘Colours’ of classical data | 596 |
| 9.2.5 | Complementary measurements | 598 |
| 9.2.6 | Quantum key distribution | 602 |
| 9.2.7 | Teleportation with complementary measurements | 605 |
| 9.3 | Strong complementarity | 611 |
| 9.3.1 | The missing rules | 612 |
| 9.3.2 | Monogamy of strong complementarity | 615 |
| 9.3.3 | Faces of strong complementarity | 616 |
| 9.3.4 | The classical subgroup | 621 |
| 9.3.5 | Parity maps from spiders | 629 |
| 9.3.6 | Classifying strong complementarity | 633 |
| 9.4 | ZX-calculus | 636 |
| 9.4.1 | ZX-diagrams are universal | 637 |
| 9.4.2 | ZX-calculus for Clifford diagrams | 641 |
| 9.4.3 | ZX for dodos: just diagrams, nothing else | 646 |
| 9.4.4 | ZX for pros: build your own calculus | 652 |
| 9.4.5 | ZX for the god(esse)s: completeness | 657 |
| 9.4.6 | Where we stand with full ZX-calculus | 665 |
| 9.5 | Summary: what to remember | 668 |
| 9.6 | Advanced material* (9.6.1 Hopf algebras, 9.6.2 normal forms) | 674 |
| 9.7 | Historical notes and references | 681 |

## Numbered items cited

| Item | Paraphrase | p. |
|---|---|---|
| (9.1), (9.2) | same-colour spiders fuse; complementary spiders joined by two legs lose them (in pairs); (9.2) is the core of it, up to a number | 561 |
| Def. 9.1, (9.3), (9.4) | a normalised pure state is unbiased for a basis if measuring it gives the uniform distribution 1/D | 562 |
| Exercise 9.2 | unbiased iff each Born-rule probability is 1/D | 563 |
| (9.5) | an unbiased state's amplitudes are e^{iα_j}/√D | 564 |
| Def. 9.4, (9.6) | phase state: the unnormalised unbiased state (measuring gives the white dot itself) | 564 |
| (9.9) | the phase is destroyed by measurement: phase := data destroyed by the quantum–classical passage | 565 |
| (9.11), (9.12), (9.13) | qubit phase state (1, e^{iα}); phase states lie on the Bloch sphere's equator | 566 |
| Example 9.7 | the X-basis states are Z phase states with phases 0 and π (up to 1/√2) | 567 |
| Def. 9.9, (9.14) | phase spider: a spider with a phase state plugged into one leg | 568 |
| Prop. 9.10 | transpose of a phase spider is a phase spider with the same phase | 568 |
| Thm 9.11, (9.15) | if any leg of a phase spider is measured, its phase vanishes | 569 |
| Cor. 9.12, (9.16) | decoherence erases phases | 569 |
| Thm 9.15, (9.19) | phase spiders fuse, phases add | 571 |
| Cor. 9.16, (9.20) | a connected diagram of phase spiders is one phase spider with the sum of the phases | 571–572 |
| Cor. 9.17 | it depends only on the numbers of inputs and outputs and the total phase | 572 |
| Def. 9.18 | commutative group | 573 |
| Thm 9.20 | phase states form a commutative group (the phase group) | 574 |
| (9.21) | inverse law from doubling (9.10) | 575 |
| — (p. 575) | for qubits the phase group is the circle group U(1) | 575 |
| Def. 9.22, (9.22) | phase gate: a phase spider with one input, one output | 576 |
| Prop. 9.23 | phase gates are unitary (fuse with the conjugate phase) | 576 |
| Example 9.24 | phase gates give circuits with no classical counterpart | 576–577 |
| Cor. 9.25 | phase gates form a commutative group | 577 |
| — (p. 578–579) | a phase gate β sends phase state α to α+β: a rotation about the Z axis; matrix diag(1, e^{iα}) | 578–579 |
| Example 9.26 | GHZ state with phase gates on its three legs depends only on α+β+γ | 580 |
| Def. 9.27, (9.23), (9.24) | complementary: encode in one colour, measure in the other = delete, then uniform noise (1/D) | 581 |
| (9.25) | (encode in white) THEN (measure in grey) = no data flow | 582 |
| Prop. 9.30 | equivalent forms of complementarity (incl. it suffices that the composite separates) | 582–583 |
| Prop. 9.31, 9.32, 9.33, (9.27)–(9.29) | complementarity for bastard, classical and quantum spiders | 584–585 |
| (9.30)–(9.33) | the same up to a number: the "spider detachment" rules | 585–586 |
| Prop. 9.35 | the dropped number is fixed (1/D) | 586 |
| Def. 9.38, (9.37) | mutually unbiased ONBs | 587 |
| Remark 9.39 | undoubled: |⟨i|j⟩| = 1/√D | 588 |
| Thm 9.40 | complementary iff the bases are mutually unbiased | 588 |
| Cor. 9.41 | equivalent forms: each basis state of one colour is a phase state of the other | 588–589 |
| Example 9.42 | Z and X bases are mutually unbiased, hence complementary | 589 |
| Example 9.44 | Z, X, Y pairwise mutually unbiased; maximal sets; D = 6 open | 590 |
| (9.44)–(9.48) | the six basis states as phase states (Y basis = Z phases ±π/2) | 591–592 |
| Example 9.45 | the adjoint of X-copy is XOR (times 1/√2), by phase fusion | 592 |
| (9.49) | the CNOT as a sum of basis terms | 593 |
| Lemma 9.46, (9.50) | how the white–grey wire is drawn doesn't matter (horizontal line) | 593 |
| Exercise 9.47 | complete the proof of Lemma 9.46 | 594 |
| Lemma 9.48 | the white–grey map is self-adjoint | 594 |
| Exercise 9.49 | with Z and X it is CNOT up to √2 | 594 |
| Prop. 9.50, (9.51), (9.52) | complementary iff √D × the white–grey map is unitary | 594–595 |
| Remark 9.53 | one could use one basis for outcomes plus unitaries instead | 598 |
| §9.2.5, (9.55), (9.56) | Stern–Gerlach Z then X then Z: uniform; incompatibility | 599–600 |
| Exercise 9.54 | Y-measurement then Z then Y | 601 |
| §9.2.6 | BB84 with complementary spiders; Dave the eavesdropper | 602–604 |
| Exercise* 9.55 | probability Bob gets Aleks' bit when Dave eavesdrops | 604 |
| Remark 9.56 | detection works for arbitrary attacks (harder) | 604 |
| — (p. 605) | bending the wire gives (simplified) E91 | 605 |
| (9.57) | the Bell measurement as two classical wires | 606 |
| (9.58) | CNOT the other way, then Z/X measurements: a non-separable ONB measurement | 607 |
| (9.59) | Bob's correction: controlled by spiders | 608 |
| Exercise 9.58 | (9.59) is causal and a controlled unitary | 608 |
| (9.60) | teleportation built from spiders | 608 |
| (9.61), (9.62) | the facts used in the correctness proof | 608 |
| Exercise 9.59 | with Z/X: (9.58) is the Bell-basis measurement; Bell maps | 609 |
| Example 9.60 | state transfer: a Z 0-phase state, a CNOT, one measurement, one correction | 610–611 |
| — (p. 611–612) | after fusion and (9.32), 4-cycles are stuck | 611–612 |
| (9.64), (9.65), (9.66) | the missing rules (bialgebra; copying) up to a number | 613 |
| Thm 9.62 | (9.64) and (9.65) imply complementarity | 614 |
| Def. 9.63, (9.67), (9.68) | strongly complementary | 614 |
| Thm 9.65 | at most two spiders pairwise strongly complementary | 615 |
| Prop. 9.66, (9.69), (9.70) | strong complementarity in CNOT form | 616 |
| (9.71), (9.72) | doubled; three CNOTs make a swap | 617 |
| Exercise 9.67 | (9.69)/(9.71) equivalent to (9.72) given complementarity | 617 |
| Prop. 9.68, (9.73) | n-ary copying | 617 |
| Def. 9.69 | complete bipartite diagram | 617 |
| Thm 9.70, (9.74) | strong complementarity iff complete bipartite = two spiders joined by one wire | 618 |
| Remark* 9.71 | bialgebra | 619–620 |
| Cor. 9.72, (9.78) | measuring a strongly complementary spider's outputs | 620 |
| Example 9.73 | GHZ measured in the other colour keeps the phases | 621 |
| Thm 9.76 | strongly complementary iff basis states form a subgroup of the other phase group (classical subgroup) | 623 |
| Example 9.75, (9.81) | Z/X: phase group U(1), classical subgroup Z2 = {0, π} | 622 |
| Cor. 9.78, (9.84) | κ-copy rule | 624 |
| Example 9.79, (9.85) | qubits: π copies; CNOT on basis states | 625 |
| Prop. 9.80, (9.88) | κ-map-copy rule | 625 |
| Example 9.81 | a NOT gate pushed past a CNOT; NOTs pushed to one end | 626 |
| Prop. 9.82, (9.89), (9.90) | κ–κ′ commute (Weyl relations up to a phase) | 626–627 |
| Remark* 9.85 | canonical commutation relations | 628 |
| Prop. 9.86, (9.92) | κ-eliminate | 628 |
| Example 9.89, (9.94) | π flips the other colour's phase | 629 |
| Prop. 9.90, 9.91 | X spiders are function maps / classical maps for Z | 630 |
| (9.95) | matrix entries via the classical subgroup | 631 |
| Lemma 9.92 | a classical-subgroup phase number is non-zero iff it is the unit | 631 |
| (9.96), (9.97), (9.98) | even-parity state, parity map, odd-parity state | 632 |
| Example 9.94 | three-system parity | 633 |
| §9.3.6, (9.99) | strongly complementary pairs classified by finite commutative groups | 633–634 |
| Example 9.95 | D = 2: only Z/X; D = 36: four pairs | 634 |
| Remark 9.97 | §9.4 works with single (undoubled) wires | 637 |
| Def. 9.98, (9.100), (9.101) | ZX-diagram; the matrices of Z and X phase spiders | 637–638 |
| Prop. 9.99 | Euler decomposition of a qubit unitary: Z, X, Z phase gates | 639 |
| Prop. 9.100 | any n-qubit state is a ZX-diagram up to a number (proof deferred to §12.1.3) | 639 |
| Prop. 9.101 | any complex number as a ZX-diagram | 640 |
| Thm 9.102 | any linear map on qubits is a ZX-diagram (universality) | 641 |
| Def. 9.103 | Clifford diagram: phases multiples of π/2 | 642 |
| Def. 9.104 | Clifford maps | 642 |
| (9.102), (9.103) | the Y basis two ways; the Y-rule | 642–644 |
| Def. 9.107 | ZX-calculus for Clifford diagrams: 4 rules (two fusions, strong complementarity (9.74), Y-rule) | 644–645 |
| (9.104)–(9.106) | strong complementarity and complementarity as special cases | 645 |
| (9.107) | rules for non-zero numbers | 646 |
| Prop. 9.110, (9.111) | π-commute | 648 |
| Theorem 9.112 | ZX is colour-symmetric | 649 |
| Prop. 9.114, (9.118) | π/2-supplementarity | 651 |
| Prop. 9.116, (9.119) | π-copy, derived in ZX | 652 |
| (9.120) | the colour changer: Z(π/2) X(π/2) Z(π/2) | 653 |
| (9.121) | it passes through copy spiders and changes their colour | 654 |
| Prop. 9.117, 9.118 | it swaps the X and Z basis states; it is self-inverse | 654–655 |
| — (p. 655) | it differs from H only by a global phase | 655 |
| Thm 9.119, (9.125) | ZX-calculus with the colour-change rule | 655–657 |
| Def. 9.120 | graph state | 657 |
| Prop. 9.122 | every Clifford state → graph state + local Cliffords (graph form) | 659 |
| Def. 9.123 | local complementation | 659 |
| Prop. 9.124, (9.126) | local complementation = local Clifford unitaries | 660–661 |
| Prop. 9.125 | graph forms equal iff related by local complementation | 661 |
| Thm 9.128 | ZX complete for Clifford maps | 665 |
| Def. 9.129 | Clifford+T | 665 |
| Thm 9.130 | Clifford+T approximately universal | 665 |
| (9.132), (9.133) | colour change and π-commute for all α | 666 |
| Thm 9.131 | with those, complete for single-qubit Clifford+T | 666 |
| Exercise* 9.132, p. 667 | complete rules for Clifford+T: since solved (Jeandel et al. 2017; Ng & Wang 2017) | 667 |
| §9.7 | ZX from Coecke & Duncan (2008, 2011); Clifford completeness Backens (2014a); BB84 Bennett & Brassard (1984); E91 Ekert (1991); Example 9.60 Perdrix (2005) | 681–682 |

## Earlier-chapter items cited

| Item | | |
|---|---|---|
| §5.3.4–5.3.5, Prop. 5.88, Def. 5.91 | COPY/XOR as spiders, H (already on Chapter 5's sheet) | |
| Prop. 8.33, (8.38) | used by PQP; not cited by number in this chapter | |

## Nielsen & Chuang 2010 (publisher's front matter, fetched 2026-12-03)

§1.3.7 Example: quantum teleportation (p. 26); §2.1.3 The Pauli matrices (65); §4.2 Single qubit operations
(174); §4.3 Controlled operations (177); §10.5.2 Unitary gates and the stabilizer formalism (459);
§10.5.4 The Gottesman–Knill theorem (464); §12.6.3 Quantum key distribution (586).

## Notes on RuleBook references (app)

RuleBook/Rewrites cite colour change as "PQP (9.2)", π-copy as "(9.4)", disconnect as "(9.3)". In PQP
(9.2) is the complementarity equation, (9.3)/(9.4) the definition of unbiasedness. The right numbers:
colour change (9.125) (Thm 9.119; (9.132) for all α); π-copy (9.119) (Prop. 9.116; (9.85) Example 9.79);
disconnect (9.30)/(9.32) (complementarity up to a number). Reported as a gap.

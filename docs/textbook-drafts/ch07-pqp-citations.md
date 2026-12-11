# PQP Chapter 7 — citation sheet

Source: SCRATCH/pqp-text/ch07.txt (PDF pages 399–465, printed 381–447). Every item below was found in that
text by number; page = printed page. The PDF's figures could not be rendered in this session (no pdftoppm),
so diagrammatic equations were read from the text extraction and from their surrounding prose.

## Sections

| § | Title | printed p. |
|---|---|---|
| 7.1 | ONB measurements | 383 |
| 7.1.1 | A dodo's intro to measurement devices (Stern–Gerlach) | 383 |
| 7.1.2 | Demolition ONB measurements | 386 |
| 7.1.3 | Non-demolition ONB measurements | 392 |
| 7.1.4 | Superposition and interference | 394 |
| 7.1.5 | ...the next-best-thing to observation | 396 |
| 7.2 | Measurement dynamics and quantum protocols | 399 |
| 7.2.1 | Measurement-induced dynamics I: backaction | 399 |
| 7.2.2 | Example: gate teleportation | 403 |
| 7.2.3 | Measurement-induced dynamics II: collapse | 404 |
| 7.2.4 | Example: entanglement swapping | 406 |
| 7.3 | More general species of measurement | 408 |
| 7.3.1 | von Neumann measurements | 409 |
| 7.3.2 | von Neumann's quantum formalism | 415 |
| 7.3.3 | POVM measurements | 419 |
| 7.3.4 | Naimark and Ozawa dilation | 422 |
| 7.4 | Tomography | 424 |
| 7.4.1 | State tomography | 424 |
| 7.4.2 | Informationally complete measurements | 427 |
| 7.4.3 | Local tomography = process tomography | 430 |
| 7.5 | Summary: what to remember | 433 |
| 7.6 | Advanced material* (7.6.1 measurement problem, 7.6.2 quantum logic, 7.6.3 failure of local tomography) | 437 |
| 7.7 | Historical notes and references | 445 |

## Numbered results and equations cited

| Number | Paraphrase | p. |
|---|---|---|
| (chapter intro) | three families called measurements: ONB, von Neumann, POVM, each demolition or non-demolition, each more general than the last | 382 |
| (7.1), (7.2) | an ONB; its doubled effects form a quantum process (by Prop. 6.93) | 386 |
| Def. 7.1 | demolition ONB measurement: the process made of the doubled ONB effects; the indices are the outcomes | 386 |
| Prop. 7.2 | qubit unitaries Û are exactly the rotations of the Bloch sphere (proof sketched) | 388 |
| Remark* 7.3 | Wigner's theorem (unitary or anti-unitary) | 390 |
| Prop. 7.4, (7.3), (7.4) | every ONB measurement is a fixed one preceded by a unitary Û | 390 |
| Prop. 7.5 | rotating the state by Û or the measurement by Û gives the same probabilities (Heisenberg vs Schrödinger picture, p. 392) | 391 |
| (7.5), Def. 7.6 | non-demolition ONB measurement: branches are doubled effect i followed by doubled state i; the left state is the outcome state | 392 |
| (7.6) | discarding the output of a non-demolition measurement gives the demolition one | 392 |
| (7.7) | each branch sends a state to the outcome state i (ignoring numbers) — collapse | 393 |
| Def. 7.7 | eigenstates of an ONB measurement = the doubled ONB states; any other state is a superposition state | 393 |
| §7.1.4 | Born rule P(i|ρ) = ρ then doubled effect i; zero iff orthogonal; the phases do not show in one ONB measurement | 394–395 |
| (7.8)–(7.12) | the APS / two-slit example: superposition (7.10) gives fringes (7.11); detecting the slit gives the mixture (7.12), and the fringes disappear | 395–396 |
| Remark 7.8 | this is the double-slit experiment | 396 |
| Thm 7.9 | 'observing' is not a quantum process | 397 |
| (7.13), Lemma 7.10 | no process has, for each pure state, a branch that fires with certainty exactly on that state; proof with the Z and X bases | 397–398 |
| Exercise* 7.11 | two states are perfectly distinguishable iff orthogonal | 398 |
| (7.14), (7.15) | Section 6.4.2's realization of any map by an ONB measurement; teleportation by a demolition Bell measurement | 399 |
| Def. 7.12 | backaction: the instant transition caused by a demolition measurement on part of a composite system | 401 |
| §7.2.1 | Bell state, Aleks measures one half, Bob's state becomes the effect Aleks saw; comparison with Bayesian updating of two envelopes (p. 402) | 401–402 |
| §7.2.2 | gate teleportation: encode Φ as a bipartite state by process–state duality; the error B̂ᵢ is stuck behind Φ and can be corrected if Φ∘B̂ᵢ = β̂ᵢ∘Φ for unitaries β̂ᵢ; basis of MBQC (§12.3) | 403–404 |
| §7.2.3 | non-demolition measurements have backaction and collapse ("forward-action") | 404 |
| (7.16) | a non-demolition Bell measurement entangles two unentangled systems | 405 |
| (7.17), (7.18) | forgetting the outcome: classically nothing changes; quantumly the branches sum to decoherence, which is not the wire | 405 |
| Exercise 7.13 | show decoherence is not the identity by writing both as sums of ONB states | 406 |
| §7.2.4 | entanglement swapping: two Bell pairs, non-demolition Bell measurement on 1b, 2a, corrections; 1a becomes entangled with 2b ("entangling without touching"); quantum repeater | 406–408 |
| Exercise 7.14 | n short pieces of entanglement → one long piece, few corrections | 408 |
| Remark 7.15 | teleportation captures the snake equation (two bends); entanglement swapping the equation with three bends | 408 |
| §7.3.1 | an ONB measurement on one of two systems is not an ONB measurement, but repeating it changes nothing | 409 |
| von Neumann's collapse postulate | repeating a non-demolition measurement gives the same outcome and no further change | 410 |
| Def. 7.16, (7.19) | von Neumann measurement: branches P̂ᵢ with P̂ⱼ∘P̂ᵢ = δ P̂ᵢ | 410–411 |
| Prop. 7.17, (7.20) | the branches are projectors; causality gives Σ PᵢPᵢ = 1 (resolution of the identity) | 411–412 |
| (7.22), (7.23) | coarse graining an ONB by a partition gives a von Neumann measurement, Pᵢ = Σ_{j∈Iᵢ} |j⟩⟨j| | 412–413 |
| Exercise 7.18 | every partition gives a von Neumann measurement and (spectral theorem) every one arises so | 413 |
| (p. 413–414) | a coarse-grained measurement learns less and damages less: a state in the span of a block is kept intact | 413–414 |
| Prop. 7.19 | demolition von Neumann measurements have branches πᵢ = Σ_{j∈Iᵢ} doubled effect j (impure) | 414 |
| Exercise 7.20 | the same von Neumann measurement coarse-grains different ONBs (e.g. 1, 2 vs +, −) | 414–415 |
| §7.3.2 | von Neumann's postulates (systems, evolution, measurements as self-adjoint maps) | 415 |
| (7.24) | f = Σ rᵢPᵢ, recovered by the spectral theorem | 416 |
| Example 7.21 | Pauli maps σX, σY, σZ represent X-, Y-, Z-basis measurements (Y basis from Exercise 6.7) | 416 |
| (7.25) | Born rule ⟨ψ|Pᵢ|ψ⟩ and collapse by a projector | 417 |
| Remark 7.22 | mixed-state Born rule tr(Pᵢρ̃) | 417 |
| Exercise 7.23 | composing two von Neumann measurements gives one iff they commute | 418 |
| Thm 7.24 | von Neumann's formulation is not closed under forming diagrams | 418–419 |
| Remark 7.25 | expectation value E_f(ψ̂) = Σ rᵢ P(i|ψ̂) | 419 |
| Def. 7.27 | demolition POVM measurement: any quantum process into the trivial system (jointly causal effects) | 419 |
| (7.26) | each POVM effect is ⊗-positive: Eᵢ = fᵢ†fᵢ | 420 |
| (7.27) | 'measure': the Eᵢ add up to the identity, which is causality | 420 |
| Remark 7.28, (7.28), (7.29) | Born rule P(i|ρ) = tr(Eᵢρ̃) with Eᵢ := fᵢ†fᵢ | 420–421 |
| (p. 421) | non-demolition POVM = pure quantum process (via purification); many give the same probabilities but act differently | 421 |
| Remark 7.29 | the fᵢ can be chosen with the same output type (Exercise 6.98) | 421 |
| (7.30) | Stinespring: every causal map is an isometry with an output discarded (Thm 6.61) | 422 |
| Lemma 7.30 | U := Σᵢ |i⟩ ⊗ fᵢ is an isometry, by causality (7.27) | 422 |
| Thm 7.31, (7.31), (7.32) | Naimark dilation: a non-demolition POVM is an isometry followed by an ONB measurement on one output; a demolition one discards the other output | 422–423 |
| Remark 7.32 | summing the branches gives back Stinespring; the one thing to remember | 423 |
| Thm 7.33, (7.33) | Ozawa dilation: every quantum process is an isometry with one output discarded and an ONB measurement on another | 424 |
| Exercise 7.34 | prove Thm 7.33 | 424 |
| (p. 424) | POVMs arise from measuring part of a bigger system, from noise, and do things von Neumann measurements cannot | 424 |
| §7.4.1 | one ONB measurement, however often repeated, cannot fix ρ (a doubled ONB is not an ONB); a larger set of states (Thm 6.24) can | 425 |
| (7.34) | the probabilities ρ then φ̂ᵢ, for all i, fix ρ | 426 |
| Example 7.35 | for qubits, four effects (0, 1, and two equator states) fix any state, so X, Y, Z measurements suffice | 426 |
| Prop. 7.36 | qubit tomography by ONB measurements needs at least three ONBs (geometric proof on the Bloch sphere) | 426–427 |
| §7.4.2, (7.35)–(7.37), Def. 7.37 | SIC-POVM: D² equally overlapping effects scaled by 1/D; a tetrahedron for qubits; informationally complete; die-rolling mixture of three ONB measurements as motivation (p. 428) | 427–429 |
| Exercise* 7.38 | SIC-POVM probabilities fix ρ | 429 |
| §7.4.3, Thm 7.40 | local tomography: product bases; quantum theory obeys it | 430 |
| Thm 7.41 | for theories with string diagrams, local tomography iff process tomography (process–state duality) | 431 |
| §7.6.3, Thm 7.45 | real quantum theory fails local tomography (starred; mentioned only) | 443 |
| §7.7 | Naimark (Neumark 1943); Ozawa (1984); entanglement swapping Żukowski et al. (1993); teleportation-based computing Gottesman and Chuang (1999); Wigner (1931) | 445 |

## From other chapters (only as referred to in ch. 7's own text, or checked in ch08.txt)

| Number | Paraphrase | p. |
|---|---|---|
| Prop. 6.93 | doubled ONB effects form a quantum process (cited on p. 386) | — |
| Exercise 6.7 | defines the Y basis (cited in Example 7.21, Example 7.35) | — |
| Thm 6.61 | Stinespring dilation (cited p. 422) | — |
| Thm 6.24 | a (non-orthonormal) basis of doubled states (cited p. 425) | — |
| §8.1 | classical systems as (thin) wires | 452–453 |
| §8.3.1, (8.56) | measuring and encoding as white spiders with one thick and one thin leg | 499 |
| Def. 8.61 | decoherence = measure then encode | 505 |

## Other works

- Nielsen & Chuang 2010 (key nc2010): §1.3.7 Example: quantum teleportation; §2.2.3 Quantum measurement; §2.2.5 Projective measurements;
  §2.2.6 POVM measurements; §2.4.1 Ensembles of quantum states; §4.4 Measurement; §8.4.2 Quantum process tomography.
  Section titles checked against the publisher's table of contents PDF (beckassets …/9781107002173_toc_001.pdf), 2026-12-03.
  Equations 2.103/2.104 are the projective-measurement Born rule and post-measurement state (seen in a search snippet; not cited by number).
- Gottesman & Chuang 1999 (proposed key gottesman1999): Nature 402, 390–393, doi:10.1038/46503 (Crossref).
- Żukowski, Zeilinger, Horne & Ekert 1993 (proposed key zukowski1993): PRL 71(26), 4287–4290, doi:10.1103/PhysRevLett.71.4287 (Crossref).
- Bennett et al. 1993 (existing key bennett1993): teleportation.

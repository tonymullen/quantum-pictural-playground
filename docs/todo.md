# Tentative to-do list

Ideas we've agreed are worth doing at some point but haven't scheduled. Nothing here is committed to.
Software the textbook chapters need is planned separately, in [curriculum-outline.md](curriculum-outline.md) §5–9.

## Accessibility

- **Colour accessibility options.** Today Z spiders are green, X spiders red and Hadamards yellow. A red–green
  colour-vision deficiency makes Z and X hard to tell apart. Possible options:
  - an alternative palette chosen to be safe for colour-blind viewers;
  - telling spiders apart by more than colour, such as a fill pattern or a Z/X letter;
  - a high-contrast theme.

  The textbook's figures should follow whatever the app does. *Picturing Quantum Software* has a black-and-white
  edition, `pqs-bw.pdf`, for the same reason.

## Possible extensions from *Picturing Quantum Software*

*Picturing Quantum Software* (PQS) is Kissinger and van de Wetering's ZX-calculus book: github.com/zxcalc/book,
v1.3.0, CC BY-NC 4.0. We checked it on 2026-11-20 and it conflicts with nothing in PQP.

The textbook will not cover PQS. Its features are candidates for the Playground only if one turns out to be a good
extension. Possible ones:
- ZX simplification, such as graph-like diagrams, local complementation and pivoting (PQS ch. 5);
- circuit extraction from ZX-diagrams (PQS §3.4, ch. 4);
- phase gadgets;
- H-boxes.

Rule labels in PQS's style, (sp), (cc), (π), (sc), were considered and set aside for now.

### Circuit extraction: an "Optimise circuit" demo

Discussed 2026-11-27. Turn a ZX-diagram back into a circuit. Build the simplifier and the extraction together, as a
demo that optimises a circuit:

1. Circuit → its diagram.
2. Simplify: spider fusion, identity removal, local complementation, pivoting.
3. Extract → a **new** circuit.

Show the old and new circuits side by side, compare their gate counts (T-count especially), and verify they are equal
with the checker and the Numbers Editor.

**Steps:**
1. Make the diagram graph-like: Z spiders only, Hadamard edges, one spider per boundary.
2. Find a gflow, using GF(2) linear algebra.
3. Extract from the outputs back to the inputs. Phases on the frontier become Z(θ) gates. H-edges between frontier
   spiders become CZs. Gaussian elimination over GF(2) on the edges from the frontier to the next spiders gives CNOTs.
   Leftover permutations become swaps.

**Limits:**
- The circuit that comes back is a different circuit, with the same meaning.
- Global phases and scalars are dropped.
- These are refused, with a reason: non-unitary diagrams, doubled diagrams, and diagrams without gflow.
  Extracting from an arbitrary diagram is #P-hard (de Beaudrap, Kissinger and van de Wetering 2022).

**References:**
- Duncan, Kissinger, Perdrix and van de Wetering, *Graph-theoretic simplification of quantum circuits with the
  ZX-calculus* (2020).
- Backens et al., *There and back again: a circuit extraction tale* (2021).
- PQS §3.4 and ch. 4.
- PyZX, the reference implementation.

**Size:** about 1,000–1,500 lines plus tests.

A smaller, separate option was also discussed and left alone: letting a few edits made in a circuit's view-only
diagram flow back to the circuit. These are a phase spider's phase, swapping a single-gate spider between Z and X, and
an input or output state. Nothing else in the diagram maps back to the circuit unambiguously.

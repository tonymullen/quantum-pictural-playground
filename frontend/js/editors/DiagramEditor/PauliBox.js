/**
 * PauliBox — PQS's Pauli boxes (Picturing Quantum Software §6.2), as folded boxes.
 *
 * A Pauli box for a Pauli string P = P₁ ⊗ … ⊗ Pₙ (each I, X, Y or Z) has n
 * inputs and n + 1 outputs: first the outcome, then the n qubits. Plugging the
 * effect ⟨k| into the outcome gives the Pauli projector Π_P^(k) = ½(I + (−1)^k P)
 * (PQS Proposition 6.2.4). What is folded into it is PQS Definition 6.2.3, as
 * unrolled in (6.8):
 *   - on each qubit with Pᵢ ≠ I, a Z spider between Uᵢ† and Uᵢ, where Uᵢ is H for X,
 *     X(−π/2) for Y and nothing for Z (so the basic boxes are those of PQS (6.6));
 *   - an X spider joining those Z spiders to the outcome;
 *   - a qubit with Pᵢ = I is a plain wire, not joined to the outcome (PQS (6.11));
 *   - the number √2^(m−1), m the number of Pᵢ ≠ I: PQS's √2^(n−1) times the 1/√2 of
 *     each basic I box (whose X state fuses into the outcome spider).
 * It is an ordinary folded box (Fold.js): every check sees through it, U
 * unfolds it, and its definition remembers the string (definition.pauli), so
 * renaming the box to another string rebuilds it (DiagramCanvas.setLabel).
 *
 *   isPauliString(s)            → is s a string of I, X, Y, Z (1 to MAX_QUBITS letters)
 *   pauliFragment(s)            → the box as a one-node fragment, to paste
 *   addPauliBox(doc, s, x, y)   → the box, added to doc at (x, y)
 *   rebuildPauliBox(doc, box, s) → the box made into s's, in place (wires on legs it keeps stay)
 */
import DiagramDocument from './DiagramDocument.js';
import DiagramNode, { NODE_TYPES } from './DiagramNode.js';
import DiagramWire from './DiagramWire.js';
import { copyFragment, pasteFragment } from './Fragment.js';
import { foldRegion } from './Fold.js';

export const MAX_QUBITS = 8;
export const isPauliString = s => typeof s === 'string' && s.length >= 1 && s.length <= MAX_QUBITS && /^[IXYZ]+$/.test(s);
/** Is this node a Pauli box? */
export const isPauliBox = n => !!(n && n.definition && n.definition.pauli);

/** √2^e as a label: 1/√2, √2, 2, 2√2, 4, … (e ≥ −1); '' for 1. */
function sqrt2Power(e) {
  if (e === 0) return '';
  if (e === -1) return '1/√2';
  const whole = 2 ** Math.floor(e / 2);
  return e % 2 ? (whole === 1 ? '√2' : `${whole}√2`) : String(whole);
}

/** The nodes of PQS Definition 6.2.3 for s, in a scratch diagram, folded into one box. */
function buildBox(s) {
  const d = new DiagramDocument('pauli');
  const add = (type, x, y, i, o, label = '') => { const n = new DiagramNode(type, x, y); n.inputs = i; n.outputs = o; n.label = label; d.nodes.set(n.id, n); return n; };
  const wire = (a, ap, b, bp) => d.wires.push(new DiagramWire(a.id, ap, b.id, bp));
  const legs = [...s].filter(p => p !== 'I').length;
  // the outcome's X spider sits up and to the left, below the Uᵢ after the Z spiders, so its wires pass clear of every box
  const hub = add(NODE_TYPES.X_SPIDER, -10, -95, legs, 1);
  let k = 0;
  [...s].forEach((p, q) => {
    const x = 70 + 60 * q;
    if (p === 'I') { add(NODE_TYPES.IDENTITY, x, 0, 1, 1); return; }
    const z = add(NODE_TYPES.Z_SPIDER, x, 0, 1, 2);
    wire(z, 0, hub, k++);                                   // the left leg goes to the outcome
    if (p === 'Z') return;
    const [before, after] = p === 'X'
      ? [add(NODE_TYPES.HADAMARD, x, 60, 1, 1), add(NODE_TYPES.HADAMARD, x, -160, 1, 1)]
      : [add(NODE_TYPES.X_SPIDER, x, 60, 1, 1, 'π/2'), add(NODE_TYPES.X_SPIDER, x, -160, 1, 1, '-π/2')];   // U = X(−π/2), U† = X(π/2)
    wire(before, 0, z, 0); wire(z, 1, after, 0);
  });
  const num = sqrt2Power(legs - 1);
  if (num) add(NODE_TYPES.SCALAR, -40, 40, 0, 0, num);
  const box = foldRegion(d, [...d.nodes.keys()], s);
  box.definition.pauli = s;
  return { d, box };
}

/** The Pauli box for s as a fragment (one node), ready to paste. */
export function pauliFragment(s) {
  if (!isPauliString(s)) throw new Error(`“${s}” is not a Pauli string: use the letters I, X, Y and Z`);
  const { d, box } = buildBox(s);
  return copyFragment(d, [box.id]);
}

/** Add the Pauli box for s to doc at (x, y). The caller records the undo step. */
export function addPauliBox(doc, s, x = 0, y = 0) {
  const frag = pauliFragment(s);
  const [node] = pasteFragment(doc, { ...frag, nodes: frag.nodes.map(n => ({ ...n, x: 0, y: 0 })) }, x, y);
  return node;
}

/**
 * Make `box` the Pauli box for s, in place: its definition and its legs change,
 * and the wires on legs it still has stay (input i and output i + 1 are qubit i,
 * output 0 the outcome). The caller records the undo step.
 */
export function rebuildPauliBox(doc, box, s) {
  if (!isPauliString(s)) throw new Error(`“${s}” is not a Pauli string: use the letters I, X, Y and Z`);
  const { box: fresh } = buildBox(s);
  box.definition = fresh.definition;
  box.label = s;
  box.inputs = fresh.inputs; box.outputs = fresh.outputs;
  doc.wires = doc.wires.filter(w => !((w.toNodeId === box.id && w.toPort >= box.inputs) || (w.fromNodeId === box.id && w.fromPort >= box.outputs)));
  return box;
}

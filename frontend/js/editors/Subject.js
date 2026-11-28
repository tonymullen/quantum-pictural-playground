/**
 * Subject — what a view of numbers or states shows of a document:
 *   · a circuit: the gates selected in it (their matrix, on the qubits they
 *     touch), else its shown bookmark π_n (the state after n steps), else
 *     the whole circuit
 *   · a diagram: the nodes selected in it (a fragment), else — with only
 *     wires selected — what is on those wires (their past), else the whole
 * Shared by the Numbers Editor and the Amplitude Viewer.
 */
import DiagramDocument from './DiagramEditor/DiagramDocument.js';
import { copyFragment, pasteFragment, pastOf } from './DiagramEditor/Fragment.js';
import { subCircuit } from './CircuitEditor/CircuitDocument.js';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** "π₃" */
export const bookmarkName = at => 'π' + String(at).split('').map(d => SUB[+d]).join('');

/**
 * @param {object} doc a CircuitDocument or DiagramDocument
 * @param {{ nodeIds?: string[], wireIds?: string[], cells?: {t:number,q:number}[] }|null} selection
 * @param {{ gates?: boolean }} opts gates: false ignores a circuit's selected gates (a view of states)
 * @returns {{ ir, what: string, wires?: object, gates?: object, bookmark?: number }|{ none: string }}
 */
export function subjectOf(doc, selection, { gates = true } = {}) {
  const fragmentIR = ids => {
    const d = new DiagramDocument('selection');
    d.tensorOrder = doc.tensorOrder;
    pasteFragment(d, copyFragment(doc, ids), 0, 0);
    return d.toIR();
  };
  if (doc.kind === 'diagram' && selection) {
    const ids = (selection.nodeIds || []).filter(id => doc.nodes.has(id));
    if (ids.length) return { ir: fragmentIR(ids), what: `Selection: ${ids.length} node${ids.length === 1 ? '' : 's'}` };
    const wireIds = (selection.wireIds || []).filter(id => doc.wires.some(w => w.id === id));
    if (wireIds.length) {
      const past = pastOf(doc, wireIds);
      if (!past) return { none: 'No diagram components selected' };
      const n = wireIds.length;
      return { ir: fragmentIR(past.ids), what: `On the selected wire${n === 1 ? '' : 's'}`, wires: { ...past, count: n } };
    }
  }
  if (doc.kind === 'circuit') {
    const cells = gates && selection ? (selection.cells || []).filter(c => doc.cell(c.t, c.q)) : [];
    if (cells.length) {
      const sub = subCircuit(doc, cells);
      const q = sub.qubits.length === 1 ? `qubit ${sub.qubits[0]}` : `qubits ${sub.qubits.join(', ')}`;
      const st = sub.steps.length === 1 ? `step ${sub.steps[0] + 1}` : `steps ${sub.steps.map(t => t + 1).join(', ')}`;
      return { ir: sub.circuit.toIR(), what: `Selection: ${cells.length} gate${cells.length === 1 ? '' : 's'} · ${st}`, gates: { ...sub, label: q } };
    }
    const b = doc.shownBookmark;
    if (b !== null && b !== undefined) {
      return { ir: doc.stateAt(b).toIR(), bookmark: b,
        what: `At ${bookmarkName(b)}: ${b === 0 ? 'the inputs' : `after step${b === 1 ? '' : 's'} ${b === 1 ? '1' : `1–${b}`}`}` };
    }
  }
  return { ir: doc.toIR(), what: '' };
}

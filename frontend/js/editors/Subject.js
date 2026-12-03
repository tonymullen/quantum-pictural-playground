/**
 * Subject — what a view of numbers or states shows of a document:
 *   · a circuit: the gates selected in it (their matrix, on the qubits they
 *     touch), else its shown bookmark π_n (the state after n steps), else
 *     the whole circuit
 *   · a diagram: the nodes selected in it (a fragment), else — with only
 *     wires selected — what is on those wires (their past), else the whole
 *   · a mix or superposition (SumDocument): added up — a stand-in IR that carries
 *     the tensor (ir.evaluated), its wire kinds, and why it can't be added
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
  if (doc.kind === 'sum') return sumSubject(doc);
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

/**
 * A sum as the views read a diagram: { ir: { isValid, diagnostics, doubled,
 * boundaryKinds, evaluated }, what, wireNames }. The record's classical
 * bits are named "term".
 */
function sumSubject(doc) {
  const ev = doc.evaluate();
  const ok = !!ev.tensor;
  const kinds = ev.kinds || null;
  const ir = {
    isValid: ok,
    diagnostics: ok ? [] : [{ severity: 'error', message: ev.reason }],
    doubled: !!kinds, boundaryKinds: kinds,
    evaluated: { tensor: ev.tensor, symbolic: false, reason: ev.reason },
  };
  const n = doc.terms.length;
  const what = !n ? (doc.mode === 'mix' ? 'An empty mix' : 'An empty superposition') : doc.mode === 'mix' ? `A mix of ${n}` : `A superposition of ${n}`;
  let wireNames = null;
  if (ok) {
    const first = ev.check.terms[0];
    const nOut = kinds ? kinds.out.length : Math.round(Math.log2(ev.tensor.rows));
    const rec = doc.record ? doc._recordBits() : 0, own = nOut - rec;
    const little = first.order === 'little-endian';
    const base = Array.from({ length: own }, (_, k) => (first.doc.kind === 'circuit' ? `q${little ? own - 1 - k : k}` : `out${k}`));
    wireNames = [...base, ...Array.from({ length: rec }, (_, k) => (rec === 1 ? 'term' : `term${k}`))];
  }
  return { ir, what, wireNames, sum: true };
}

/** Why a view has nothing to show for a mix or superposition: empty, or not well formed yet. */
export function sumNote(subj) {
  if (/^An empty/.test(subj.what)) return `${subj.what}: nothing to show yet — add terms in the Mix & Superpose Editor`;
  return `${subj.what.replace(/ of \d+$/, '')} that can’t be worked out yet: ${subj.ir.diagnostics[0].message}`;
}

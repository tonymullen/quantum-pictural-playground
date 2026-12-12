/**
 * Subject — what a view of numbers or states shows of a document:
 *   · a circuit: the gates selected in it (their matrix, on the qubits they
 *     touch), else its shown bookmark π_n (the state after n steps), else
 *     the whole circuit
 *   · a diagram: a layer selected in its ∘/⊗ view (with the wires passing
 *     through it as identities), or adjacent layers (their product), else the nodes selected in it (a fragment), else — with only
 *     wires selected — what is on those wires (their past), else the whole
 *   · a mix or superposition (SumDocument): added up — a stand-in IR that carries
 *     the tensor (ir.evaluated), its wire kinds, and why it can't be added
 * Shared by the Numbers Editor and the Amplitude Viewer.
 */
import DiagramDocument from './DiagramEditor/DiagramDocument.js';
import { copyFragment, pasteFragment, pastOf } from './DiagramEditor/Fragment.js';
import { subCircuit } from './CircuitEditor/CircuitDocument.js';
import { layerIR } from './DiagramEditor/Layers.js';
import { evaluateDiagram } from '../core/ProcessDirac.js';
import Tensor from '../core/Tensor.js';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** "π₃" */
export const bookmarkName = at => 'π' + String(at).split('').map(d => SUB[+d]).join('');

/**
 * @param {object} doc a CircuitDocument or DiagramDocument
 * @param {{ nodeIds?: string[], wireIds?: string[], cells?: {t:number,q:number}[], layers?: [number, number]|null }|null} selection
 * @param {{ gates?: boolean }} opts gates: false ignores a circuit's selected gates (a view of states)
 * @returns {{ ir, what: string, wires?: object, gates?: object, layer?: object, bookmark?: number }|{ none: string }}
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
    if (Array.isArray(selection.layers)) return layersSubject(doc, selection.layers);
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
 * Layers from..to of a diagram's ∘/⊗ view (Layers.js): one layer as an open
 * diagram of its own, or adjacent layers as their product, the later layer
 * on the left. A stand-in IR carries the product (ir.evaluated), and
 * subject.layers.parts each layer's own tensor, first layer first.
 */
function layersSubject(doc, [from, to]) {
  if (to < from) [from, to] = [to, from];
  const got = [];
  for (let k = from; k <= to; k++) {
    const g = layerIR(doc, k);
    if (!g) return { none: 'Those layers are no longer there: select a layer again' };
    got.push({ index: k, ...g });
  }
  const count = got[0].count, ids = got.reduce((s, g) => s + g.layer.through.length, 0);
  const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  if (got.length === 1) {
    const g = got[0], n = g.layer.pieces.length;
    const what = `Layer ${from + 1} of ${count}: ${pl(n, 'piece', 'pieces')}` + (ids ? ` ⊗ ${pl(ids, 'identity', 'identities')}` : '');
    return { ir: g.ir, what, layer: { index: from, count, identities: ids } };
  }
  const what = `Layers ${from + 1}–${to + 1} of ${count}: their product`;
  const layer = { index: from, to, count, identities: ids, parts: [] };
  const bad = got.find(g => !g.ir.isValid);
  if (bad) return { ir: bad.ir, what, layer };
  for (const g of got) {
    const ev = evaluateDiagram(g.ir);
    if (!ev.tensor) return { ir: { isValid: true, diagnostics: [], evaluated: { tensor: null, symbolic: ev.symbolic, reason: ev.reason } }, what, layer };
    layer.parts.push({ index: g.index, tensor: ev.tensor, kinds: g.ir.doubled && g.ir.boundaryKinds ? g.ir.boundaryKinds : null,
      identities: g.layer.through.length });
  }
  let T = layer.parts[0].tensor;
  for (const p of layer.parts.slice(1)) {
    if (p.tensor.cols !== T.rows) {
      return { ir: { isValid: true, diagnostics: [], evaluated: { tensor: null, symbolic: false,
        reason: `Layer ${p.index + 1}’s inputs don’t match layer ${p.index}’s outputs, so they don’t multiply` } }, what, layer };
    }
    T = Tensor.mul(p.tensor, T);
  }
  const first = layer.parts[0].kinds, last = layer.parts[layer.parts.length - 1].kinds;
  const kinds = first && last ? { in: first.in, out: last.out } : null;
  return { ir: { isValid: true, diagnostics: [], doubled: !!kinds, boundaryKinds: kinds, evaluated: { tensor: T, symbolic: false } }, what, layer };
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

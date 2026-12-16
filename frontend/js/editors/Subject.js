/**
 * Subject — what a view of numbers or states shows of a document:
 *   · a circuit: a slice selected in it (its steps on every wire, and their product),
 *     else the gates selected in it (their matrix, on the qubits they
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
 * @param {{ nodeIds?: string[], wireIds?: string[], cells?: {t:number,q:number}[], layers?: [number, number]|null, steps?: [number, number]|null }|null} selection
 * @param {{ gates?: boolean }} opts gates: false ignores a circuit's selected gates (a view of states)
 * @returns {{ ir, what: string, wires?: object, gates?: object, layer?: object, bookmark?: number }|{ none: string }}
 */
export function subjectOf(doc, selection, { gates = true } = {}) {
  const fragmentIR = ids => {
    const d = new DiagramDocument('selection');
    d.tensorOrder = doc.tensorOrder;
    const frag = copyFragment(doc, ids);
    const added = pasteFragment(d, frag, 0, 0);
    const ir = d.toIR();
    // the copy's nodes have fresh ids: point the graph back at the diagram's own (hover-linking)
    const original = new Map(added.map((n, i) => [n.id, frag.nodes[i].id]));
    for (const n of ir.nodes.values()) if (n.provenance && original.has(n.provenance.elementId)) n.provenance = { ...n.provenance, elementId: original.get(n.provenance.elementId) };
    return ir;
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
  if (doc.kind === 'circuit' && gates && selection && Array.isArray(selection.steps)) return stepsSubject(doc, selection.steps);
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
    got.push({ index: k, ir: g.ir, identities: g.layer.through.length, pieces: g.layer.pieces.length, count: g.count });
  }
  const count = got[0].count;
  const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const what = got.length === 1
    ? `Layer ${from + 1} of ${count}: ${pl(got[0].pieces, 'piece', 'pieces')}` + (got[0].identities ? ` ⊗ ${pl(got[0].identities, 'identity', 'identities')}` : '')
    : `Layers ${from + 1}–${to + 1} of ${count}: their product`;
  return productSubject(got, what, { kind: 'layers', index: from, to: got.length > 1 ? to : undefined, count });
}

/**
 * Steps start…end of a circuit (a slice): each step as a matrix on every wire — a wire with no
 * gate in that step is the identity there — and, for several, their product.
 */
function stepsSubject(doc, [start, end]) {
  if (end < start) [start, end] = [end, start];
  if (start < 0 || end >= doc.columns.length) return { none: 'Those steps are no longer there: select the slice again' };
  const got = [];
  for (let t = start; t <= end; t++) {
    const idle = doc.columns[t].filter(c => !c).length;
    got.push({ index: t, ir: doc.stepsCircuit(t, t).toIR(), identities: idle, name: `S${subscript(t + 1)}`, caption: `step ${t + 1}` });
  }
  const what = start === end ? `Step ${start + 1}, on every wire` : `Steps ${start + 1}–${end + 1}: their product`;
  return productSubject(got, what, { kind: 'steps', index: start, to: start === end ? undefined : end, count: doc.columns.length, nQubits: doc.nQubits });
}

const subscript = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[+d]).join('');

/**
 * One part as it is, or adjacent parts (first first) multiplied, the later on the left. A stand-in
 * IR carries the product (ir.evaluated), and subject.layer.parts each part's own tensor.
 */
function productSubject(got, what, meta) {
  const identities = got.reduce((s, g) => s + g.identities, 0);
  const layer = { ...meta, identities };
  if (got.length === 1) return { ir: got[0].ir, what, layer };
  layer.parts = [];
  const bad = got.find(g => !g.ir.isValid);
  if (bad) return { ir: bad.ir, what, layer };
  for (const g of got) {
    const ev = evaluateDiagram(g.ir);
    if (!ev.tensor) return { ir: { isValid: true, diagnostics: [], evaluated: { tensor: null, symbolic: ev.symbolic, reason: ev.reason } }, what, layer };
    layer.parts.push({ index: g.index, tensor: ev.tensor, kinds: g.ir.doubled && g.ir.boundaryKinds ? g.ir.boundaryKinds : null,
      identities: g.identities, name: g.name, caption: g.caption });
  }
  let T = layer.parts[0].tensor;
  for (let i = 1; i < layer.parts.length; i++) {
    const p = layer.parts[i];
    if (p.tensor.cols !== T.rows) {
      return { ir: { isValid: true, diagnostics: [], evaluated: { tensor: null, symbolic: false,
        reason: `${got[i].caption || `Layer ${p.index + 1}`}’s inputs don’t match the outputs of the one before, so they don’t multiply` } }, what, layer };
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

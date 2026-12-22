/**
 * Workbook — the saved unit: a bundle of related documents (circuits,
 * diagrams, proofs) plus the panel layout that shows them.
 *
 * Format (plain JSON, the same for Demos and My Workbooks):
 *   {
 *     format: 'qpp-workbook', version: 1,
 *     name, description, savedAt,
 *     summary: { circuits, diagrams, proofs, sums },          // for listings
 *     documents: [
 *       { kind: 'circuit', id, data: CircuitDocument.toJSON() },
 *       { kind: 'diagram', id, data: DiagramDocument.toJSON() },   // incl. generated diagrams & proof steps
 *       { kind: 'proof',   id, data: ProofDocument.toJSON() },
 *       { kind: 'sum',     id, data: SumDocument.toJSON() },     // terms name circuits/diagrams by id
 *     ],
 *     layout: <layout spec>,     // LayoutManager.serialize(): splits + { editorType, state }
 *     exercise?: {               // a textbook exercise's starter (and any copy saved from it)
 *       id, chapter, number,     //   e.g. 'pqp03-ex04', 3, '3.4'
 *       title, level,            //   level 1–3: ★ warm-up, ★★ practice, ★★★ challenge
 *       statement, done,         //   the task and how you know you're done (MiniMarkup text)
 *       book,                    //   where it is in the textbook, e.g. 'textbook/ch03.html#ex-3-4'
 *     }
 *   }
 *
 * Ids inside a workbook are only labels: opening a workbook creates fresh
 * documents and remaps every reference (generated diagrams → their circuit,
 * proof steps → their proof, step sources, a sum's terms, and panel states such as the
 * document a panel shows).
 */
import DocumentStore from '../editors/DocumentStore.js';
import DiagramDocument from '../../../js/editors/DiagramEditor/DiagramDocument.js';
import CircuitDocument from '../../../js/editors/CircuitEditor/CircuitDocument.js';
import ProofDocument from '../../../js/editors/EquationEditor/ProofDocument.js';
import SumDocument from '../../../js/editors/SumEditor/SumDocument.js';
import { derivedDiagram } from '../../../js/editors/CircuitEditor/CircuitDiagramLink.js';
import { follow as followDiagram } from '../../../js/editors/CircuitEditor/DiagramCircuitLink.js';

export const FORMAT = 'qpp-workbook';
export const VERSION = 1;

/** Counts shown in listings: "1 circuit · 2 diagrams · 1 proof". */
export function summarize(docs) {
  return {
    circuits: docs.filter(d => d.kind === 'circuit').length,
    // the diagrams a user thinks of as theirs: not generated, not proof steps
    diagrams: docs.filter(d => d.kind === 'diagram' && !d.data.derivedFrom && !d.data.ownerProof).length,
    proofs: docs.filter(d => d.kind === 'proof').length,
    sums: docs.filter(d => d.kind === 'sum').length,
  };
}

export function summaryText(s) {
  if (!s) return '';
  const part = (n, one) => (n ? `${n} ${one}${n === 1 ? '' : 's'}` : null);
  return [part(s.circuits, 'circuit'), part(s.diagrams, 'diagram'), part(s.proofs, 'proof'), s.sums ? `${s.sums} ${s.sums === 1 ? 'mix/superposition' : 'mixes/superpositions'}` : null]
    .filter(Boolean).join(' · ') || 'empty';
}

/**
 * Capture every document in the DocumentStore, plus a layout spec.
 * @returns {object} workbook JSON
 */
export function captureWorkbook({ name, description = '', exercise = null }, layout) {
  const docs = [];
  for (const d of DocumentStore.list('circuit')) docs.push({ kind: 'circuit', id: d.id, data: d.toJSON() });
  for (const d of DocumentStore.list('diagram')) docs.push({ kind: 'diagram', id: d.id, data: d.toJSON() });
  for (const d of DocumentStore.list('proof')) docs.push({ kind: 'proof', id: d.id, data: d.toJSON() });
  for (const d of DocumentStore.list('sum')) docs.push({ kind: 'sum', id: d.id, data: d.toJSON() });
  const wb = {
    format: FORMAT, version: VERSION, name, description,
    savedAt: new Date().toISOString(),
    summary: summarize(docs),
    documents: docs,
    layout: JSON.parse(JSON.stringify(layout || null)),
  };
  if (exercise) wb.exercise = JSON.parse(JSON.stringify(exercise));
  return wb;
}

/**
 * Replace the DocumentStore's contents with a workbook's documents.
 * @returns {{ layout: object|null, idMap: Map<string,string> }} the layout
 *          spec with its document references remapped
 */
export function openWorkbookDocuments(wb) {
  if (!wb || wb.format !== FORMAT) throw new Error('Not a workbook');
  if (wb.version > VERSION) throw new Error(`This workbook needs a newer version of the app (format ${wb.version})`);
  DocumentStore.clear();
  const idMap = new Map();
  const map = id => (id && idMap.has(id) ? idMap.get(id) : id);
  const byKind = k => wb.documents.filter(d => d.kind === k);

  // 1. Circuits (ids first, so generated diagrams can refer to them)
  const circuits = [];
  for (const d of byKind('circuit')) {
    const c = CircuitDocument.fromJSON(d.data);
    idMap.set(d.id, c.id);
    circuits.push(c);
    DocumentStore.add(c);
  }
  // 2. Diagrams (ownerProof is set when the proofs are rebuilt)
  const diagramBySavedId = new Map();
  for (const d of byKind('diagram')) {
    const doc = DiagramDocument.fromJSON({ ...d.data, derivedFrom: map(d.data.derivedFrom), ownerProof: null });
    idMap.set(d.id, doc.id);
    diagramBySavedId.set(d.id, doc);
    DocumentStore.add(doc);
  }
  // 3. Proofs (they adopt their step diagrams)
  for (const d of byKind('proof')) {
    const p = ProofDocument.fromJSON(d.data, diagramBySavedId, map);
    idMap.set(d.id, p.id);
    DocumentStore.add(p);
  }
  // 4. Sums (their terms name circuits and diagrams, already remapped)
  for (const d of byKind('sum')) {
    const s = SumDocument.fromJSON(d.data, map);
    idMap.set(d.id, s.id);
    DocumentStore.add(s);
  }
  // 5. Generated diagrams follow their circuits again, and readings of diagrams their diagrams
  for (const c of circuits) {
    if (c.fromDiagram) { c.fromDiagram = map(c.fromDiagram); followDiagram(c); }
    derivedDiagram(c);
  }

  return { layout: _remapLayout(wb.layout, map), idMap };
}

/** Remap document ids in panel states (any state key ending in "Id"). */
function _remapLayout(spec, map) {
  if (!spec) return null;
  if (spec.type === 'split') return { ...spec, children: spec.children.map(c => _remapLayout(c, map)) };
  const state = spec.state ? { ...spec.state } : null;
  if (state) for (const k of Object.keys(state)) if (/Id$/.test(k)) state[k] = map(state[k]);
  return { ...spec, state };
}

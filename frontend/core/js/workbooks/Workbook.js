/**
 * Workbook — the saved unit: a bundle of related documents plus the panel layout that shows them.
 *
 * Format (plain JSON, the same for Demos and My Workbooks):
 *   {
 *     format: App.workbookFormat, version: 1,
 *     name, description, savedAt,
 *     summary: { [summaryKey]: count },              // for listings, one count per document kind (DocumentKinds.js)
 *     documents: [ { kind, id, data: doc.toJSON() }, … ],
 *     layout: <layout spec>,     // LayoutManager.serialize(): splits + { editorType, state }
 *     exercise?: {               // a textbook exercise's starter (and any copy saved from it)
 *       id, chapter, number,     //   e.g. 'pqp03-ex04', 3, '3.4'
 *       title, level,            //   level 1–3: ★ warm-up, ★★ practice, ★★★ challenge
 *       statement, done,         //   the task and how you know you're done (MiniMarkup text)
 *       book,                    //   where it is in the textbook, e.g. 'textbook/ch03.html#ex-3-4'
 *     }
 *   }
 *
 * Ids inside a workbook are only labels: opening a workbook creates fresh documents and remaps every reference
 * (each kind's restore() and afterOpen() remap what its documents name, and this remaps the panels' states:
 * any state key ending in "Id").
 */
import DocumentStore from '../editors/DocumentStore.js';
import App from '../App.js';
import { kinds } from './DocumentKinds.js';

export const VERSION = 1;
/** The format saved workbooks carry (the app's: App.workbookFormat). */
export const format = () => App.workbookFormat;

/** Counts shown in listings, by kind: { circuits: 1, diagrams: 2, … }. */
export function summarize(docs) {
  const out = {};
  for (const k of kinds()) out[k.summaryKey] = k.count(docs.filter(d => d.kind === k.kind));
  return out;
}

/** "1 circuit · 2 diagrams · 1 proof" (a summary saved by an older version may hold keys no kind has now). */
export function summaryText(s) {
  if (!s) return '';
  return kinds().map(k => (s[k.summaryKey] ? k.noun(s[k.summaryKey]) : null)).filter(Boolean).join(' · ') || 'empty';
}

/**
 * Capture every document in the DocumentStore, plus a layout spec.
 * @returns {object} workbook JSON
 */
export function captureWorkbook({ name, description = '', exercise = null }, layout) {
  const docs = [];
  for (const k of kinds()) for (const d of DocumentStore.list(k.kind)) docs.push({ kind: k.kind, id: d.id, data: d.toJSON() });
  const wb = {
    format: format(), version: VERSION, name, description,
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
  if (!wb || wb.format !== format()) throw new Error('Not a workbook');
  if (wb.version > VERSION) throw new Error(`This workbook needs a newer version of the app (format ${wb.version})`);
  DocumentStore.clear();
  const idMap = new Map(), saved = new Map();
  const ctx = { map: id => (id && idMap.has(id) ? idMap.get(id) : id), saved };
  const opened = new Map();
  for (const k of kinds()) {
    const docs = [];
    for (const d of wb.documents.filter(x => x.kind === k.kind)) {
      const doc = k.restore(d.data, ctx);
      idMap.set(d.id, doc.id);
      saved.set(d.id, doc);
      DocumentStore.add(doc);
      docs.push(doc);
    }
    opened.set(k.kind, docs);
  }
  for (const k of kinds()) if (k.afterOpen) k.afterOpen(opened.get(k.kind), ctx);
  return { layout: _remapLayout(wb.layout, ctx.map), idMap };
}

/** Remap document ids in panel states (any state key ending in "Id"). */
function _remapLayout(spec, map) {
  if (!spec) return null;
  if (spec.type === 'split') return { ...spec, children: spec.children.map(c => _remapLayout(c, map)) };
  const state = spec.state ? { ...spec.state } : null;
  if (state) for (const k of Object.keys(state)) if (/Id$/.test(k)) state[k] = map(state[k]);
  return { ...spec, state };
}

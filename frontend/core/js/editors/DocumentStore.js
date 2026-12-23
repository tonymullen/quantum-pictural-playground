/**
 * DocumentStore — Singleton registry of the open workbook's documents.
 *
 * Every document has { id, kind, name }, its kind one the app registered (DocumentKinds.js), and may have
 * onChange/offChange (edits), dispose() (when it is removed) and goalStatus() (an exercise's goal).
 */
import { kindOf } from '../workbooks/DocumentKinds.js';
import App from '../App.js';

/** @type {Map<string, object>} */
const _docs = new Map();

/** @type {Set<Function>} */
const _storeListeners = new Set();
/** Listeners for "any document's contents changed" (unsaved-changes tracking). */
const _anyListeners = new Set();
const _onAnyDocChange = () => { for (const fn of _anyListeners) fn(); };

const DocumentStore = {
  /** All documents, optionally only one kind. */
  list(kind = null) {
    const all = Array.from(_docs.values());
    return kind ? all.filter(d => d.kind === kind) : all;
  },

  /** Get a document by id. */
  get(id) { return _docs.get(id); },

  /** Register an existing document; returns it. */
  add(doc) {
    _docs.set(doc.id, doc);
    if (doc.onChange) doc.onChange(_onAnyDocChange);
    _notifyStore();
    return doc;
  },

  /** Create and register a new document of a kind (its registered create(name): DocumentKinds.js). */
  create(kind, name) {
    const k = kindOf(kind);
    if (!k || !k.create) throw new Error(`Documents of kind ${kind} cannot be created by name`);
    return DocumentStore.add(k.create(name));
  },

  /**
   * How a document is labeled in menus. A diagram generated from a circuit
   * says so: "Bell — PQP diagram (generated)".
   */
  displayName(doc) {
    const n = App.displayName ? App.displayName(doc, DocumentStore) : null;   // the app's (a generated diagram says so)
    return n || doc.name;
  },

  /** Delete a document by id. */
  remove(id) {
    const doc = _docs.get(id);
    if (doc && doc.offChange) doc.offChange(_onAnyDocChange);
    _docs.delete(id);
    if (doc && doc.dispose) doc.dispose();          // e.g. a sum stops following its terms
    _notifyStore();
  },

  /** Remove every document (opening a workbook replaces the whole session). */
  clear() {
    const all = [..._docs.values()];
    for (const doc of all) if (doc.offChange) doc.offChange(_onAnyDocChange);
    _docs.clear();
    for (const doc of all) if (doc.dispose) doc.dispose();
    _notifyStore();
  },

  /** Called when any document's contents change (not when the list changes). */
  onAnyChange(fn) { _anyListeners.add(fn); },
  offAnyChange(fn) { _anyListeners.delete(fn); },

  /** Register a callback fired when the list of documents changes (add/remove/rename). */
  onListChange(fn) { _storeListeners.add(fn); },
  offListChange(fn) { _storeListeners.delete(fn); },
  notifyListChange() { _notifyStore(); },
};

function _notifyStore() {
  for (const fn of _storeListeners) fn();
}

export default DocumentStore;

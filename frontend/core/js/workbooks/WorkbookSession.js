/**
 * WorkbookSession — the workbook that is open right now.
 *
 *   current = { name, description, origin: 'demo'|'assignment'|'mine'|'new'|'view', storeId, exercise, viewing?, preview? }
 *             ('view': a student's work opened by their instructor, read-only;
 *              viewing = { student, savedAt })
 *             ('assignment': an exercise an instructor assigned to a class, from the
 *              server; preview: true when its instructor looks at it as students will)
 *             (exercise: the exercise this workbook is a starter for — a textbook
 *              one, a class's assignment, or an author's draft (exercise.draft) — or null)
 *             (blank: a new, empty workbook nobody has touched yet)
 *   dirty   — true once anything changes after opening or saving
 *
 * Opening a workbook replaces every document and every panel. Demos are
 * read-only: changes to an opened demo are kept only by "Save a copy to My
 * Workbooks". A workbook from My Workbooks can be saved in place.
 *
 * Exercises, while someone is signed in, keep the student's work by
 * themselves: the first change to an exercise starter saves a copy to My
 * Workbooks ("3.8 … (my work)"), later changes are saved to it a moment
 * after they are made, and opening the exercise again (from the Demos, the
 * textbook, or a reload) opens that copy. startOver() puts the starter back.
 * Assignments do the same. An author's draft (no id yet) does not save
 * itself: it is a workbook like any other until it is assigned.
 */
import DocumentStore from '../editors/DocumentStore.js';
import CircuitDocument from '../../../js/editors/CircuitEditor/CircuitDocument.js';
import Activity from '../lib/Activity.js';
import { captureWorkbook, openWorkbookDocuments } from './Workbook.js';
import { DemoStore, LocalWorkbookStore, RemoteWorkbookStore, AssignmentStore } from './WorkbookStores.js';
import { renameInChecks } from '../../../js/core/ExerciseAuthoring.js';

const Session = {
  /** Where workbooks come from: Demos (read-only) and My Workbooks. */
  stores: { demo: new DemoStore(), mine: new LocalWorkbookStore(), assignment: new AssignmentStore(null) },
  /** The signed-in user (Account.user), or null.  */
  user: null,
  current: { name: 'Untitled workbook', description: '', origin: 'new', storeId: null, exercise: null },
  dirty: false,
  _layout: null,
  _loading: false,
  _listeners: new Set(),

  /** Connect to the app's layout manager (call once at startup). */
  attach(layout) {
    this._layout = layout;
    layout.onChange = () => this.markDirty();
    DocumentStore.onAnyChange(() => { this._followRenames(); this.markDirty(); });
    DocumentStore.onListChange(() => { this._followRenames(); this.markDirty(); });
  },

  /**
   * A draft's checks name documents; when the author renames one, its checks
   * follow. (Exercises that are not drafts keep their names: the editors
   * refuse to rename what a check names.)
   */
  _followRenames() {
    const names = new Map(DocumentStore.list().map(d => [d.id, d.name]));
    const before = this._names;
    this._names = names;
    const ex = this.current.exercise;
    if (this._loading || !before || !ex || !ex.draft) return;
    let checks = ex.checks;
    for (const [id, name] of names) {
      const was = before.get(id);
      if (was !== undefined && was !== name) checks = renameInChecks(checks, was, name);
    }
    if (checks !== ex.checks) this.current = { ...this.current, exercise: { ...ex, checks } };
  },

  /** Change the open workbook's exercise (authoring a draft); null makes it a plain workbook again. */
  setExercise(exercise) {
    this.current = { ...this.current, exercise };
    this.dirty = true;
    this._notify();
  },

  /**
   * The student's answer to one of the exercise's multiple-choice questions
   * (an option's index, an array of them, or null to clear it). Answers are
   * kept with the exercise, so they are saved with the work (and Start over
   * clears them: the starter has none).
   */
  setAnswer(id, value) {
    const ex = this.current.exercise;
    if (!ex || this.current.origin === 'view') return;
    const answers = { ...(ex.answers || {}) };
    if (value === null || value === undefined || (Array.isArray(value) && !value.length)) delete answers[id];
    else answers[id] = Array.isArray(value) ? [...value].sort((a, b) => a - b) : value;
    this.current = { ...this.current, exercise: { ...ex, answers } };
    this.markDirty();
    this._notify();
  },

  /**
   * My Workbooks follows the account (call once at startup): on the server
   * while someone is signed in, otherwise in this browser. A workbook opened
   * from the other place can no longer be saved in place, so it becomes
   * unsaved ("Save a copy…" keeps it).
   */
  followAccount(account) {
    const sync = () => {
      const user = account.user;
      const same = user ? (this.user && this.user.id === user.id) : !this.user;
      this.user = user;
      if (same && this._followed) return;
      this._followed = true;
      this.stores.mine = user ? new RemoteWorkbookStore({ baseUrl: account.baseUrl, user }) : new LocalWorkbookStore();
      this.stores.assignment = new AssignmentStore(user ? account : null);
      if (this.current.origin === 'mine') this.current = { ...this.current, origin: 'new', storeId: null };
      this._notify();
    };
    account.onChange(sync);
    sync();
  },

  onChange(fn) { this._listeners.add(fn); },
  offChange(fn) { this._listeners.delete(fn); },
  _notify() { for (const fn of this._listeners) fn(this); },

  /** Every change, not only the first (onChange hears only when `dirty` turns on). */
  onEdit(fn) { (this._editListeners ||= new Set()).add(fn); },

  markDirty() {
    if (this._loading) return;
    for (const fn of this._editListeners || []) fn(this);
    this._scheduleAutosave();
    if (this.dirty) return;
    this.dirty = true;
    this._notify();
  },

  /* ---- Exercises keep their work (signed in) ---- */

  AUTOSAVE_MS: 1200,
  /** 'idle' | 'pending' | 'saving' | 'saved' | 'error', and when / why — shown in the Exercise Area. */
  autosave: { state: 'idle', at: null, error: null },

  /** Does the open workbook save itself? (An exercise, with someone signed in.) */
  get autosaves() {
    const ex = this.current.exercise;
    return !!(this.user && ex && ex.id && !ex.draft && this.current.origin !== 'view' && !this.current.preview);
  },

  _scheduleAutosave() {
    if (!this.autosaves) return;
    clearTimeout(this._autosaveTimer);
    this._autosaveTimer = setTimeout(() => this._autosave(), this.AUTOSAVE_MS);
    if (this.autosave.state !== 'saving') this._setAutosave('pending');
  },

  _setAutosave(state, extra = {}) { this.autosave = { ...this.autosave, state, ...extra }; this._notify(); },

  async _autosave() {
    if (!this.autosaves || !this.dirty) return;
    if (this._autosaving) { this._scheduleAutosave(); return; }
    this._autosaving = true;
    this._setAutosave('saving');
    try {
      if (this.current.origin === 'mine') await this.save();
      else await this.saveCopy(`${this.current.name.replace(/ \(my work\)$/, '')} (my work)`);
      this._setAutosave('saved', { at: new Date(), error: null });
    } catch (e) {
      this._setAutosave('error', { error: e.message });
    } finally { this._autosaving = false; }
  },

  /** The student's saved work on an exercise (newest), from My Workbooks, or null. */
  async findExerciseWork(exerciseId) {
    if (!this.user || !exerciseId) return null;
    try {
      const rows = await this.stores.mine.list();
      return rows.find(r => r.exerciseId === exerciseId) || null;
    } catch { return null; }
  },

  /** Put the exercise's starter back (keeping the student's copy, which the starter now replaces). */
  async startOver() {
    const ex = this.current.exercise;
    if (!ex) return;
    const wb = await this.starterOf(ex);
    const keep = { origin: this.current.origin, storeId: this.current.storeId, name: this.current.name };
    this.openJSON(wb, { origin: keep.origin, storeId: keep.storeId });
    this.current = { ...this.current, name: keep.name };
    if (keep.origin === 'mine') { this.dirty = true; await this._autosave(); }
  },

  /** The starter of an exercise: a textbook one from the Demos, an assignment from the server. */
  starterOf(ex) {
    const m = /^a-([0-9a-f]{24})$/.exec(ex.id || '');
    return m ? this.stores.assignment.load(m[1]) : this.stores.demo.load(ex.id);
  },

  /** The open workbook as JSON (documents + layout). */
  capture(name = this.current.name) {
    return captureWorkbook({ name, description: this.current.description, exercise: this.current.exercise }, this._layout.serialize());
  },

  /**
   * Open a workbook from a store ('demo' or 'mine'). An exercise starter
   * opens the student's own work on it instead, if they have some (signed
   * in); { fresh: true } opens the starter itself.
   */
  async open(origin, id, { fresh = false, preview = false } = {}) {
    clearTimeout(this._autosaveTimer);
    const wb = await this.stores[origin].load(id);
    if ((origin === 'demo' || origin === 'assignment') && wb.exercise && wb.exercise.id && !fresh && !preview) {
      const mine = await this.findExerciseWork(wb.exercise.id);
      if (mine) { await this.open('mine', mine.id); return; }
    }
    this.openJSON(wb, { origin, storeId: id, preview });
  },

  /** A student's work, for their instructor to read (it can be saved as a copy, never in place). */
  viewStudentWork(wb, { student, savedAt }) {
    clearTimeout(this._autosaveTimer);
    this.openJSON(wb, { origin: 'view', viewing: { student, savedAt } });
    this.current = { ...this.current, name: `${student} — ${wb.name}` };
    this._notify();
  },

  /** Open workbook JSON: replaces all documents and panels. */
  openJSON(wb, { origin, storeId = null, viewing = null, preview = false }) {
    this._loading = true;
    try {
      const { layout } = openWorkbookDocuments(wb);
      this._layout.loadLayout(layout || this._layout.constructor.defaultSpec());
      this.current = { name: wb.name, description: wb.description || '', origin, storeId, exercise: wb.exercise || null,
        ...(viewing ? { viewing } : {}), ...(preview ? { preview: true } : {}) };
      this._names = new Map(DocumentStore.list().map(d => [d.id, d.name]));
      this.autosave = { state: origin === 'mine' && this.autosaves ? 'saved' : 'idle', at: null, error: null };
      // (an instructor looking at a student's work, or previewing an assignment, is not working on it)
      if (wb.exercise && wb.exercise.id && origin !== 'view' && !preview) Activity.log('exercise-opened', { exercise: wb.exercise.id, origin });
    } finally {
      this._loading = false;
      this.dirty = false;
      this._notify();
    }
  },

  /** Start an empty workbook with the default panels (each creates an empty document). */
  /**
   * A new workbook in the default layout. The landing page's shows the
   * circuit's own diagram beside it; empty: true (Start a new, empty
   * workbook) starts as bare as it can: one qubit, and a blank diagram of its
   * own, not linked to the circuit.
   */
  newWorkbook(name = 'Untitled workbook', { empty = false } = {}) {
    clearTimeout(this._autosaveTimer);
    this._loading = true;
    try {
      DocumentStore.clear();
      const spec = this._layout.constructor.defaultSpec();
      if (empty) {
        const circuit = DocumentStore.add(CircuitDocument.fresh('Circuit 1', 1));
        const diagram = DocumentStore.createDiagram('Diagram 1');
        const visit = n => {
          if (n.type === 'split') return n.children.forEach(visit);
          if (n.editorType === 'Circuit Editor') n.state = { ...(n.state || {}), docId: circuit.id };
          if (n.editorType === 'Diagram Editor') n.state = { ...(n.state || {}), docId: diagram.id };
        };
        visit(spec);
      }
      this._layout.loadLayout(spec);
      this.current = { name, description: '', origin: 'new', storeId: null, exercise: null, blank: true, empty };
      this._names = new Map(DocumentStore.list().map(d => [d.id, d.name]));
    } finally {
      this._loading = false;
      this.dirty = false;
      this._notify();
    }
  },

  /** Can "Save" overwrite the open workbook? (Only one from My Workbooks.) */
  get canSave() { return this.current.origin === 'mine'; },

  async save() {
    if (!this.canSave) throw new Error('Use “Save a copy to My Workbooks”');
    await this.stores.mine.save(this.capture(), this.current.storeId);
    this.dirty = false;
    this._notify();
  },

  /** Save the open workbook as a new entry in My Workbooks, and continue in it. */
  async saveCopy(name) {
    const id = await this.stores.mine.save(this.capture(name));
    this.current = { ...this.current, name, origin: 'mine', storeId: id };
    this.dirty = false;
    this._notify();
    return id;
  },

  rename(name) {
    if (!name || name === this.current.name) return;
    this.current = { ...this.current, name };
    this.dirty = true;
    this._notify();
  },
};

export default Session;

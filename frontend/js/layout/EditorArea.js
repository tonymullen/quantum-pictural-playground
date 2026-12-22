/**
 * EditorArea — A single panel that hosts an editor instance.
 * Has a header with editor-type selector and split/close actions.
 */
import EditorRegistry from '../editors/EditorRegistry.js';
import { keepScroll } from '../ui/ScrollKeeper.js';

let _areaIdCounter = 0;

/** The editor menu's groups (an editor type not listed here goes under Other). */
const EDITOR_GROUPS = [
  ['Make', ['Circuit Editor', 'Diagram Editor', 'Proof Editor', 'Mix & Superpose Editor', 'Scratchpad']],
  ['See', ['Dirac Formula Editor', 'Numbers Editor', 'Amplitude Viewer', 'Rule Reference']],
  ['Compilation (PQS)', ['Optimizer', 'Approximation View', 'Boolean View', 'Stabilizer View', 'Pattern Editor', 'Code Editor']],
  ['Workbook', ['Exercise Area', 'Export Options', 'Workbook Browser', 'Classes']],
];

export default class EditorArea {
  /** A panel smaller than this folds its tools away by itself (until someone unfolds it). */
  static AUTO_FOLD = { width: 330, height: 250 };

  /**
   * @param {string} editorType  — initial editor type name
   * @param {object} layoutManager — reference to LayoutManager
   */
  /**
   * @param {string} editorType
   * @param {object} layoutManager
   * @param {object|null} [state] — saved panel state for the editor (workbooks)
   */
  constructor(editorType, layoutManager, state = null) {
    this.id = `area-${_areaIdCounter++}`;
    this._initialState = state;
    this.layoutManager = layoutManager;
    this.editorType = EditorRegistry.canonical(editorType);
    this.editorInstance = null;

    // Build DOM
    this.el = document.createElement('div');
    this.el.className = 'editor-area';
    this.el.dataset.areaId = this.id;

    // Header
    this.headerEl = document.createElement('div');
    this.headerEl.className = 'editor-area-header';

    // Editor type dropdown
    this.selectEl = document.createElement('select');
    this.selectEl.className = 'editor-type-select';
    this._populateSelect();
    this.selectEl.value = editorType;
    this.selectEl.addEventListener('change', () => this._onTypeChange());
    this.headerEl.appendChild(this.selectEl);

    // Title
    this.titleEl = document.createElement('span');
    this.titleEl.className = 'editor-area-title';
    this.headerEl.appendChild(this.titleEl);

    // Action buttons
    this.actionsEl = document.createElement('div');
    this.actionsEl.className = 'editor-area-actions';

    // Fold the editor's tools (palettes, option rows, parameters) away, for the room
    // they take on a small screen: only for editors that have some (static foldsTools)
    this.foldBtn = this._makeBtn('▴', 'Hide this editor’s tools');
    this.foldBtn.className = 'area-fold-btn';
    this.foldBtn.addEventListener('click', () => this.setFolded(!this.isFolded));
    this.actionsEl.appendChild(this.foldBtn);
    // true / false: someone chose; null: folded only while the panel is small (AUTO_FOLD)
    this.folded = null;
    this._small = false;

    // Split horizontal
    const splitHBtn = this._makeBtn('⬌', 'Split Horizontal');
    splitHBtn.addEventListener('click', () => this.layoutManager.splitArea(this.id, 'horizontal'));
    this.actionsEl.appendChild(splitHBtn);

    // Split vertical
    const splitVBtn = this._makeBtn('⬍', 'Split Vertical');
    splitVBtn.addEventListener('click', () => this.layoutManager.splitArea(this.id, 'vertical'));
    this.actionsEl.appendChild(splitVBtn);

    // Close: a visiting editor (Workbooks, Classes) gives the panel back to the
    // editor it covered; otherwise the panel itself closes
    const closeBtn = this._makeBtn('✕', 'Close Panel');
    closeBtn.addEventListener('click', () => { if (!this.closeTransient()) this.layoutManager.closeArea(this.id); });
    this.actionsEl.appendChild(closeBtn);
    this.closeBtn = closeBtn;

    this.headerEl.appendChild(this.actionsEl);
    this.el.appendChild(this.headerEl);

    // Corner grips (as in Blender): drag inward to split, onto a neighbor to merge
    for (const corner of ['top-right', 'bottom-left']) {
      const g = document.createElement('div');
      g.className = `split-grip ${corner}`;
      g.title = 'Drag into this panel to split it; drag onto a neighboring panel to merge into it';
      g.addEventListener('pointerdown', (e) => this._onGripDrag(e));
      this.el.appendChild(g);
    }

    // Body
    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'editor-area-body';
    this.el.appendChild(this.bodyEl);
    this._stopKeepScroll = keepScroll(this.bodyEl);   // a redraw keeps where the editor was scrolled to

    // Focus handling
    this.el.addEventListener('pointerdown', () => this.layoutManager.setFocus(this.id));

    this._watchSize();

    // Create editor
    this._mountEditor();
  }

  /**
   * Fold (or unfold) the editor's tools: the panel keeps its document
   * selector and its content. Saved with the layout ({ folded: true }).
   */
  setFolded(on, { quiet = false } = {}) {
    on = on === null || on === undefined ? null : !!on;
    if (on === this.folded) return;
    this.folded = on;
    this._renderFold();
    if (!quiet) this.layoutManager._changed();
  }

  /** Folded now: as chosen, or (nobody chose) because the panel is small. */
  get isFolded() { return this.folded === null ? this._small : this.folded; }

  _renderFold() {
    const cls = EditorRegistry.get(this.editorType);
    const can = !!(cls && cls.foldsTools);
    const on = can && this.isFolded;
    this.foldBtn.hidden = !can;
    const was = this.el.classList.contains('tools-folded');
    this.el.classList.toggle('tools-folded', on);
    this.foldBtn.textContent = on ? '▾' : '▴';
    this.foldBtn.title = !on ? 'Hide this editor’s tools (more room for the work)'
      : this.folded === null ? 'Tools folded away: this panel is small. Show them'
      : 'Show this editor’s tools';
    this.foldBtn.classList.toggle('on', on);
    if (was !== on) window.dispatchEvent(new Event('resize'));   // canvases fit the room they now have
  }

  /** A small panel folds its tools by itself, unless someone chose otherwise for it. */
  _watchSize() {
    if (typeof ResizeObserver !== 'function') return;
    this._ro = new ResizeObserver(() => {
      const r = this.el.getBoundingClientRect();
      if (!r.width || !r.height) return;       // not laid out (yet)
      const small = r.width < EditorArea.AUTO_FOLD.width || r.height < EditorArea.AUTO_FOLD.height;
      if (small === this._small) return;
      this._small = small;
      if (this.folded === null) this._renderFold();
    });
    this._ro.observe(this.el);
  }

  _makeBtn(text, title) {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.title = title;
    return btn;
  }

  _populateSelect() {
    this.selectEl.innerHTML = '';
    // grouped, so the compilation editors (from Picturing Quantum Software) keep out of the way
    // an editor with `static get hiddenFromMenu() { return true; }` (the Admin panel) is listed only while it is shown
    const all = EditorRegistry.list().filter(n => n === this.editorType || !(EditorRegistry.get(n) || {}).hiddenFromMenu), used = new Set();
    for (const [label, names] of EDITOR_GROUPS) {
      const here = names.filter(n => all.includes(n));
      if (!here.length) continue;
      const g = document.createElement('optgroup'); g.label = label;
      for (const name of here) { g.appendChild(this._option(name)); used.add(name); }
      this.selectEl.appendChild(g);
    }
    const rest = all.filter(n => !used.has(n));
    if (rest.length) {
      const g = document.createElement('optgroup'); g.label = 'Other';
      for (const name of rest) g.appendChild(this._option(name));
      this.selectEl.appendChild(g);
    }
  }

  _option(name) {
    const opt = document.createElement('option');
    opt.value = name; opt.textContent = name;
    return opt;
  }

  _onTypeChange() {
    const newType = this.selectEl.value;
    if (newType === this.editorType) return;
    this.setEditorType(newType);
  }

  /** Editor types that only visit a panel (the Workbook Browser, Classes). */
  _isTransient(type) {
    const cls = EditorRegistry.get(type);
    return !!(cls && cls.transient);
  }

  /**
   * Switch this panel to another editor type. A transient editor (the
   * Workbook Browser, Classes) only visits: the panel remembers the editor it covered,
   * saves that one in workbooks, and showing or closing the visitor is not
   * an edit.
   */
  setEditorType(type, state = null) {
    if (type === this.editorType) return;
    const visiting = this._isTransient(type) || this._isTransient(this.editorType);
    if (this._isTransient(type) && !this._isTransient(this.editorType)) {
      this._underlying = { editorType: this.editorType, state: this.getState() };
    } else if (!this._isTransient(type)) {
      this._underlying = null;
    }
    this._destroyEditor();
    this.editorType = type;
    this._populateSelect();             // an editor kept out of the menu is listed while it is shown
    this.selectEl.value = type;
    this._initialState = state;
    this._mountEditor();
    if (this.closeBtn) this.closeBtn.title = this._isTransient(type) && this._underlying
      ? `Close (back to the ${this._underlying.editorType})` : 'Close Panel';
    if (!visiting) this.layoutManager._changed();
  }

  /** Put back the editor a visiting editor covered. Returns false if there is none. */
  closeTransient() {
    if (!this._isTransient(this.editorType) || !this._underlying) return false;
    const { editorType, state } = this._underlying;
    this.setEditorType(editorType, state);
    return true;
  }

  /** What this panel should be saved as in a workbook. */
  specForSave() {
    const fold = this.folded === null ? {} : { folded: this.folded };
    if (this._isTransient(this.editorType) && this._underlying) return { ...this._underlying, ...fold };
    return { editorType: this.editorType, state: this.getState(), ...fold };
  }

  /** The editor's state, for saving in a workbook. */
  getState() {
    const ed = this.editorInstance;
    try { return ed && typeof ed.getState === 'function' ? ed.getState() : null; }
    catch { return null; }
  }

  _mountEditor() {
    if (this.foldBtn) this._renderFold();
    this.bodyEl.innerHTML = '';
    try {
      this.editorInstance = EditorRegistry.create(this.editorType, this.bodyEl,
        { state: this._initialState || undefined });
      this._initialState = null;
    } catch (err) {
      this.bodyEl.textContent = `Error: ${err.message}`;
    }
  }

  _destroyEditor() {
    if (this.editorInstance && typeof this.editorInstance.destroy === 'function') {
      this.editorInstance.destroy();
    }
    this.editorInstance = null;
  }

  /**
   * Corner-grip drag. Inside this panel: a split, previewed as a line at the
   * pointer (the drag's main direction picks the orientation). Over a
   * neighbor that shares a whole edge: merge — this panel takes its place.
   * Escape cancels.
   */
  _onGripDrag(e) {
    if (e && e.isPrimary === false) return;   // a second finger: not a drag of its own
    e.preventDefault();
    e.stopPropagation();
    const lm = this.layoutManager;
    const startX = e.clientX, startY = e.clientY;
    const ov = document.createElement('div');
    ov.className = 'area-drag-overlay';
    ov.hidden = true;
    document.body.appendChild(ov);
    document.body.classList.add('area-dragging');
    let action = null;

    const show = (r, cls, html = '') => {
      ov.hidden = false;
      ov.className = `area-drag-overlay ${cls}`;
      Object.assign(ov.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      ov.innerHTML = html;
    };
    const areaAt = (x, y) => {
      ov.hidden = true;
      const el = document.elementFromPoint(x, y);
      const a = el && el.closest('.editor-area');
      return a ? lm.areas.get(a.dataset.areaId) : null;
    };
    const arrows = { left: '←', right: '→', up: '↑', down: '↓' };

    const onMove = (ev) => {
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      action = null;
      if (Math.hypot(dx, dy) < 12) { ov.hidden = true; return; }
      const over = areaAt(ev.clientX, ev.clientY);
      if (!over) { ov.hidden = true; return; }
      if (over === this) {
        const r = this.el.getBoundingClientRect();
        // a mostly sideways drag splits left | right (as in Blender)
        const sideBySide = Math.abs(dx) >= Math.abs(dy);
        const ratio = sideBySide ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height;
        if (ratio < 0.1 || ratio > 0.9) { ov.hidden = true; return; }
        action = { kind: 'split', direction: sideBySide ? 'horizontal' : 'vertical', ratio };
        show(sideBySide ? { left: ev.clientX - 1, top: r.top, width: 2, height: r.height }
                        : { left: r.left, top: ev.clientY - 1, width: r.width, height: 2 }, 'split-line');
        return;
      }
      const dir = lm.mergeDirection(this.id, over.id);
      const r = over.el.getBoundingClientRect();
      if (!dir) {
        show(r, 'merge-no', `<span>Can’t merge — the panels’ edges don’t line up</span>`);
        return;
      }
      action = { kind: 'merge', target: over.id };
      show(r, 'merge-yes', `<span class="arrow">${arrows[dir]}</span><span>Merge: ${this.editorType} replaces ${over.editorType}</span>`);
    };
    const finish = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp); document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('keydown', onKey, true);
      document.body.classList.remove('area-dragging');
      ov.remove();
    };
    const onUp = () => {
      finish();
      if (!action) return;
      if (action.kind === 'split') lm.splitArea(this.id, action.direction, action.ratio);
      else lm.mergeAreas(this.id, action.target);
    };
    const onKey = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); action = null; finish(); } };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onUp);
    document.addEventListener('keydown', onKey, true);
  }

  setFocused(focused) {
    this.el.classList.toggle('focused', focused);
  }

  onResize() {
    if (this.editorInstance && typeof this.editorInstance.onResize === 'function') {
      this.editorInstance.onResize();
    }
    // the layout rebuilds itself (a divider moved, the window resized), taking every panel out of the
    // page and putting it back: that resets their scroll positions, so put them back
    if (this._stopKeepScroll) this._stopKeepScroll.reattached();
  }

  destroy() {
    if (this._ro) this._ro.disconnect();
    if (this._stopKeepScroll) this._stopKeepScroll();
    this._destroyEditor();
    this.el.remove();
  }
}

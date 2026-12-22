/**
 * DiracEditor — LaTeX-based Dirac notation formula editor.
 * Features a snippet toolbar, LaTeX textarea, live KaTeX preview,
 * saved formula list, and sync with diagram documents.
 *
 * Laid out compactly, so the formula stays in sight in a short panel: one
 * header row (what it is linked to, whether the two agree, Verify, Generate,
 * Save), then the formula itself, then the LaTeX to edit with the snippet
 * buttons in a slim strip under it, then the saved formulas.
 *
 * Quantum processes (doubled diagrams, circuits that measure) have two
 * notations, and both are shown side by side: the familiar one (ρ ↦ Σ K ρ K†,
 * or a density operator) and PQP's doubled one (Σ K̂). "Write in" picks which
 * goes in the editor; either is checked against the diagram.
 *
 * A circuit can be written step by step (C_k ⋯ C_1 |00⟩) or, when every input
 * is set, as its output state's amplitudes on the basis states ("Write as").
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { fillDocSelect } from '../../../core/js/ui/DocPicker.js';
import SyncController from '../../core/SyncController.js';
import Highlight from '../../../core/js/lib/Highlight.js';
import { tensorOrderLabels } from '../../core/FlowDirection.js';
import { circuitAmplitudes } from '../../core/CircuitToDirac.js';

export default class DiracEditor {
  static get typeName() { return 'Dirac Formula Editor'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.container = containerEl;
    // Saved formulas, each for one diagram or circuit: { docId, text }. (Older workbooks saved bare
    // strings; they belong to the document the editor was linked to.)
    this.formulas = (Array.isArray(st.formulas) ? st.formulas : [])
      .map(f => (typeof f === 'string' ? { docId: st.docId || null, text: f } : f))
      .filter(f => f && typeof f.text === 'string');
    this.notation = st.notation === 'pqp' ? 'pqp' : 'familiar';            // for quantum processes
    this.form = st.form === 'amplitudes' ? 'amplitudes' : 'steps';         // for circuits
    // Fill in the generated expression when a document is linked? Off in exercises where the
    // student writes the formula: the editor then starts empty, and Generate is there if they want it.
    this.autoGenerate = st.autoGenerate !== false;
    this.syncController = null;
    this.linkedDocId = null;
    this.el = document.createElement('div');
    this.el.className = 'dirac-editor';
    this.container.appendChild(this.el);

    this._buildDocSelector();      // the header row…
    this._buildSyncBar();          // …continued: status, Verify, Generate, Save
    this._buildBody();             // the formula, then the LaTeX and the snippets, then the saved formulas
    this._renderList();
    if (st.docId && DocumentStore.get(st.docId)) {
      // A saved expression is restored as it was; otherwise generate one
      this._linkToDoc(st.docId, st.text ? { text: st.text, authored: !!st.authored } : null);
      this._refreshDocSelect();
    } else {
      this._linkToFirstDoc();
    }
    this._render();

    // A circuit editor asked to be linked: the first Dirac editor takes it
    this._onShowCircuit = e => {
      if (e.detail.diracHandled) return;
      e.detail.diracHandled = true;
      this._linkToDoc(e.detail.circuitId);
      this._refreshDocSelect();
    };
    window.addEventListener('qpp:show-circuit', this._onShowCircuit);

    // Hover-linking: a term of the generated expression ↔ the diagram nodes / circuit steps it comes from
    this.renderEl.addEventListener('mouseover', e => this._hoverTerm(e.target.closest && e.target.closest('[data-qpp]')));
    this.renderEl.addEventListener('mouseleave', () => this._hoverTerm(null));
    this._offHighlight = Highlight.on(h => this._onHighlight(h));
  }

  /** The pointer is over term k of the generated expression (or nothing). */
  _hoverTerm(el) {
    const k = el ? Number(el.dataset.qpp) : -1;
    if (k === this._hoverK) return;
    this._hoverK = k;
    this._markTerms(k >= 0 ? [k] : []);
    const doc = this.syncController && this.syncController.doc;
    const link = k >= 0 && this._gen && this._gen.links && this._gen.links[k];
    if (!doc || !link) { Highlight.clear('dirac'); return; }
    Highlight.emit({ docId: doc.id, circuitId: doc.kind === 'circuit' ? doc.id : null, ...link }, 'dirac');
  }

  /** Another view highlights something: light up the terms that come from it. */
  _onHighlight(h) {
    if (h.source === 'dirac') return;
    const doc = this.syncController && this.syncController.doc;
    if (h.clear || !doc || !this._gen || !this._gen.links) { this._markTerms([]); return; }
    const mine = doc.kind === 'circuit' ? h.circuitId === doc.id : h.docId === doc.id;
    if (!mine) { this._markTerms([]); return; }
    const hit = this._gen.links.map((l, k) => {
      const nodes = l.nodeIds && h.nodeIds && l.nodeIds.some(id => h.nodeIds.includes(id));
      const cols = l.columns && h.columns && l.columns.some(c => h.columns.includes(c));
      return nodes || cols ? k : -1;
    }).filter(k => k >= 0);
    this._markTerms(hit);
  }

  _markTerms(ks) {
    for (const el of this.renderEl.querySelectorAll('[data-qpp]')) el.classList.toggle('qpp-hl', ks.includes(Number(el.dataset.qpp)));
  }

  /* ---- Document selector ---- */

  _buildDocSelector() {
    this.docBarEl = document.createElement('div');
    this.docBarEl.className = 'dirac-head';

    const label = document.createElement('span');
    label.textContent = 'Linked to:';
    label.className = 'dirac-dim';
    this.docBarEl.appendChild(label);

    this.docSelectEl = document.createElement('select');
    this.docSelectEl.className = 'editor-type-select';
    this.docSelectEl.style.maxWidth = '160px';
    this.docSelectEl.addEventListener('change', () => this._onDocSelectChange());
    this.docBarEl.appendChild(this.docSelectEl);

    this.orderNoteEl = document.createElement('span');
    this.orderNoteEl.className = 'dirac-order-note';
    this.docBarEl.appendChild(this.orderNoteEl);

    // Quantum processes: which notation to write in (both are shown for comparison)
    this.notationWrapEl = document.createElement('span');
    this.notationWrapEl.className = 'dirac-notation';
    this.notationWrapEl.hidden = true;
    const nl = document.createElement('span'); nl.textContent = 'Write in';
    nl.className = 'dirac-dim';
    this.notationSelectEl = document.createElement('select');
    this.notationSelectEl.className = 'editor-type-select';
    this.notationSelectEl.title = 'A quantum process can be written the familiar way (ρ ↦ Σ K ρ K†, or a density operator) or in PQP’s doubled notation (Σ K̂, with K̂ = K̄ ⊗ K)';
    for (const [v, t] of [['familiar', 'Familiar (ρ ↦ …)'], ['pqp', 'PQP (doubled)']]) {
      const o = document.createElement('option'); o.value = v; o.textContent = t; this.notationSelectEl.appendChild(o);
    }
    this.notationSelectEl.value = this.notation;
    this.notationSelectEl.addEventListener('change', () => {
      this.notation = this.notationSelectEl.value;
      // Switch the editor's text only if it is still the generated one
      if (this.syncController && !this.syncController.diracAuthored) this._generateInto();
    });
    this.notationWrapEl.append(nl, this.notationSelectEl);
    this.docBarEl.appendChild(this.notationWrapEl);

    // Circuits: step by step, or the output state as amplitudes of basis states
    this.formWrapEl = document.createElement('span');
    this.formWrapEl.className = 'dirac-notation';
    this.formWrapEl.hidden = true;
    const fl = document.createElement('span'); fl.textContent = 'Write as';
    fl.className = 'dirac-dim';
    this.formSelectEl = document.createElement('select');
    this.formSelectEl.className = 'editor-type-select';
    this.formSelectEl.title = 'Steps: the gates applied to the inputs, latest on the left. Amplitudes: the state the circuit ends in, as a sum of basis states (|00⟩, |01⟩, …), with each outcome’s chance';
    for (const [v, t] of [['steps', 'Steps'], ['amplitudes', 'Amplitudes']]) {
      const o = document.createElement('option'); o.value = v; o.textContent = t; this.formSelectEl.appendChild(o);
    }
    this.formSelectEl.value = this.form;
    this.formSelectEl.addEventListener('change', () => {
      this.form = this.formSelectEl.value;
      if (this.syncController && !this.syncController.diracAuthored) this._generateInto();
      else this._onGenerate();   // the student's own text stays; the new form is offered under it
    });
    this.formWrapEl.append(fl, this.formSelectEl);
    this.docBarEl.appendChild(this.formWrapEl);

    this.el.appendChild(this.docBarEl);

    this._onStoreChange = () => this._refreshDocSelect();
    DocumentStore.onListChange(this._onStoreChange);
  }

  _refreshDocSelect() {
    const prev = this.docSelectEl.value;
    fillDocSelect(this.docSelectEl, this.linkedDocId || prev, { sums: false });
  }

  _onDocSelectChange() {
    const id = this.docSelectEl.value;
    this._linkToDoc(id || null);
  }

  _linkToFirstDoc() {
    const docs = DocumentStore.list();
    if (docs.length > 0) this._linkToDoc(docs[0].id);
    this._refreshDocSelect();
  }

  /**
   * Link to a document and show its generated Dirac expression right away.
   * A student-authored expression for the previous document is kept in the
   * saved-formula list rather than discarded. Re-linking the same document
   * does nothing (so it never replaces work on the current document).
   */
  /** Panel state for workbooks: what is linked, the expression, saved formulas. */
  getState() {
    return { docId: this.linkedDocId, text: this.textarea.value, notation: this.notation,
      ...(this.form === 'amplitudes' ? { form: 'amplitudes' } : {}),
      authored: !!(this.syncController && this.syncController.diracAuthored), formulas: this.formulas.map(f => ({ ...f })),
      ...(this.autoGenerate ? {} : { autoGenerate: false }) };
  }

  /**
   * @param {string|null} docId
   * @param {{text: string, authored: boolean}|null} [restore] — a saved expression
   *   to show instead of generating one
   */
  _linkToDoc(docId, restore = null) {
    if (docId && docId === this.linkedDocId && this.syncController) return;
    const prev = this.textarea ? this.textarea.value.trim() : '';
    const wasAuthored = !!(this.syncController && this.syncController.diracAuthored);
    const prevDocId = this.linkedDocId;
    this.linkedDocId = docId;
    if (this.syncController) { this.syncController.destroy(); this.syncController = null; }
    const doc = docId ? DocumentStore.get(docId) : null;
    if (doc) {
      this.syncController = new SyncController(doc);
      this.syncController.onStateChange(() => { this._updateSyncBar(); this._renderListSoon(); });
      // a formula the student wrote for the previous document is kept, saved under that document
      if (wasAuthored && prev && prevDocId) this._addFormula(prevDocId, prev);
      this._renderList();
      this._updateSyncBar();
      if (restore) this._restoreInto(restore);
      else if (this.autoGenerate) this._generateInto();   // its verify refreshes the bar
      else this._startEmpty();
      return;
    }
    this._updateSyncBar();
  }

  /** Show a saved expression (from a workbook) and verify it now. */
  _restoreInto({ text, authored }) {
    const sc = this.syncController;
    this.textarea.value = text;
    this._render();
    if (text) { sc.onDiracChanged(text.trim(), false); sc.diracAuthored = authored; sc.verifyNow(); }
  }

  /** An empty editor for the linked document (nothing generated): the bar asks for an expression. */
  _startEmpty() {
    const sc = this.syncController;
    this.textarea.value = '';
    this._gen = null;
    this._showInfoPanel('');
    this._showComparison(null);
    sc.diracAuthored = false; sc.diracGenerated = false;
    this._render();
    sc.verifyNow();
  }

  /** Put the linked document's generated expression in the textarea and verify it now. */
  /**
   * The linked document's expression: for a circuit "as amplitudes", its output
   * state (falling back to the steps, with the reason, when it has none).
   */
  _generate() {
    const doc = this.syncController.doc;
    if (doc.kind !== 'circuit' || this.form !== 'amplitudes') return this.syncController.generateDirac();
    const amp = circuitAmplitudes(doc);
    if (amp.latex) return amp;
    const steps = this.syncController.generateDirac();
    return { ...steps, note: `Written as steps: ${amp.info.replace(/^./, c => c.toLowerCase())}` };
  }

  _generateInto() {
    const sc = this.syncController;
    const result = this._generate();
    const latex = this._chosen(result);
    this._gen = result;
    this._showInfoPanel(this._chosenInfo(result));
    this._showComparison(result);
    this.textarea.value = latex || '';
    sc.diracAuthored = false;
    sc.diracGenerated = !!latex;
    if (this._genPreviewEl) this._genPreviewEl.innerHTML = '';
    this._render();
    if (latex) { sc.onDiracChanged(latex, false); sc.verifyNow(); }
    else {
      // Nothing parseable to show (e.g. too large): say why
      this.syncTextEl.textContent = result.reason || 'No expression generated';
    }
  }

  /** The generated expression in the chosen notation (processes have two). */
  _chosen(result) {
    if (!result.familiar) return result.latex;
    return result[this.notation].latex || result.familiar.latex || result.pqp.latex || '';
  }
  _chosenInfo(result) {
    const info = !result.familiar ? result.info || ''
      : (result[this.notation].latex ? result[this.notation] : result.familiar).info || result.info || '';
    return [result.note, info].filter(Boolean).join(' · ');   // note: why it is not in the form asked for
  }

  /**
   * Side by side: a quantum process in familiar and in PQP notation, each with
   * "Use" (puts it in the editor). Hidden for ordinary linear maps.
   */
  _showComparison(result) {
    const isProcess = !!(result && result.familiar);
    this.notationWrapEl.hidden = !isProcess;
    if (!this._compareEl) {
      this._compareEl = document.createElement('div');
      this._compareEl.className = 'dirac-compare';
      this.previewEl.after(this._compareEl);
    }
    this._compareEl.innerHTML = '';
    this._compareEl.hidden = !isProcess;
    if (!isProcess) return;
    for (const [key, title] of [['familiar', 'Familiar'], ['pqp', 'PQP (doubled)']]) {
      const col = document.createElement('div');
      col.className = 'dirac-compare-col' + (key === this.notation ? ' chosen' : '');
      const head = document.createElement('div');
      head.className = 'dirac-compare-head';
      head.textContent = title;
      const f = result[key];
      if (f.latex) {
        const use = document.createElement('button');
        use.className = 'dirac-snippet-btn';
        use.textContent = 'Use';
        use.title = `Put the ${title.toLowerCase()} form in the editor`;
        use.addEventListener('click', () => {
          this.textarea.value = f.latex;
          this.syncController.diracAuthored = false;
          this.syncController.diracGenerated = true;
          this.syncController.onDiracChanged(f.latex, false);
          this._render();
          this.syncController.verifyNow();
        });
        head.appendChild(use);
      }
      const body = document.createElement('div');
      body.className = 'dirac-compare-math';
      try {
        if (f.latex && typeof katex !== 'undefined') katex.render(f.latex, body, { displayMode: true, throwOnError: false });
        else body.textContent = f.latex || '';
      } catch { body.textContent = f.latex; }
      const note = document.createElement('div');
      note.className = 'dirac-compare-note';
      note.textContent = f.info || '';
      col.append(head, body, note);
      this._compareEl.appendChild(col);
    }
  }

  /* ---- Sync status bar ---- */

  _buildSyncBar() {
    // (part of the header row: it wraps onto a second line only when the panel is narrow)
    this.syncBarEl = document.createElement('span');
    this.syncBarEl.className = 'dirac-sync-bar';

    this.syncIconEl = document.createElement('span');
    this.syncIconEl.className = 'sync-icon verify-unknown';
    this.syncIconEl.textContent = '—';
    this.syncBarEl.appendChild(this.syncIconEl);

    this.syncTextEl = document.createElement('span');
    this.syncTextEl.className = 'sync-text';
    this.syncTextEl.textContent = 'No diagram linked';
    this.syncBarEl.appendChild(this.syncTextEl);

    const verifyBtn = document.createElement('button');
    verifyBtn.textContent = 'Verify';
    verifyBtn.title = 'Check equivalence with diagram';
    verifyBtn.addEventListener('click', () => {
      if (this.syncController) this.syncController.verifyNow();
    });
    this.syncBarEl.appendChild(verifyBtn);

    const genBtn = document.createElement('button');
    genBtn.textContent = 'Generate';
    genBtn.title = 'Generate Dirac expression from diagram';
    genBtn.addEventListener('click', () => this._onGenerate());
    this.syncBarEl.appendChild(genBtn);

    const saveBtn = document.createElement('button');
    saveBtn.textContent = '＋ Save';
    saveBtn.title = 'Keep this formula in the list below, for this diagram';
    saveBtn.addEventListener('click', () => this._saveFormula());
    this.syncBarEl.appendChild(saveBtn);

    this.docBarEl.appendChild(this.syncBarEl);
  }

  _onGenerate() {
    if (!this.syncController) return;
    const result = this._generate();
    if (!result) return;
    this._gen = result;

    // Show category + reason in sync bar
    this.syncTextEl.textContent = result.reason;
    this.syncIconEl.textContent = result.category === 'error' ? '✗' : '📝';
    this.syncIconEl.className = `sync-icon ${result.category === 'error' ? 'verify-fail' : 'verify-ok'}`;

    // Show info (non-parseable summaries) in a separate panel, never in textarea
    this._showInfoPanel(this._chosenInfo(result));
    this._showComparison(result);

    // Only put parseable LaTeX in the textarea
    const latex = this._chosen(result);
    if (latex) {
      if (!this.syncController.diracAuthored || !this.textarea.value.trim()) {
        this.textarea.value = latex;
        this.syncController.diracAuthored = false;
        this.syncController.diracGenerated = true;
        this.syncController.onDiracChanged(latex, false);
        this._render();
      } else {
        this._showGeneratedPreview({ ...result, latex });
      }
    }
  }

  _showInfoPanel(text) {
    if (!this._infoPanelEl) {
      this._infoPanelEl = document.createElement('div');
      this._infoPanelEl.style.cssText = 'padding:4px 8px;font-size:11px;color:var(--text-secondary);border-bottom:1px solid var(--border-color);';
      // Insert after sync bar
      this.docBarEl.after(this._infoPanelEl);
    }
    this._infoPanelEl.textContent = text;
    this._infoPanelEl.style.display = text ? '' : 'none';
  }

  _showGeneratedPreview(result) {
    // Create or update a generated-preview div below the main preview
    if (!this._genPreviewEl) {
      this._genPreviewEl = document.createElement('div');
      this._genPreviewEl.style.padding = '8px';
      this._genPreviewEl.style.borderTop = '1px solid var(--border-color)';
      this._genPreviewEl.style.fontSize = '11px';
      this.bodyEl.insertBefore(this._genPreviewEl, this.listEl);
    }
    this._genPreviewEl.innerHTML = '';

    const header = document.createElement('div');
    header.style.color = 'var(--text-secondary)';
    header.style.marginBottom = '4px';
    header.textContent = `Generated: ${result.reason}`;
    this._genPreviewEl.appendChild(header);

    const preview = document.createElement('div');
    preview.className = 'render-output';
    preview.style.fontSize = '16px';
    try {
      if (typeof katex !== 'undefined') {
        katex.render(result.latex || result.info || '', preview, { displayMode: true, throwOnError: false });
      } else {
        preview.textContent = result.display;
      }
    } catch { preview.textContent = result.latex || result.info || ''; }
    this._genPreviewEl.appendChild(preview);

    const useBtn = document.createElement('button');
    useBtn.className = 'dirac-snippet-btn';
    useBtn.textContent = 'Replace with generated';
    useBtn.addEventListener('click', () => {
      this.textarea.value = result.latex;
      this.syncController.diracAuthored = false;
      this.syncController.diracGenerated = true;
      this.syncController.onDiracChanged(result.latex, false);
      this._render();
      this._genPreviewEl.innerHTML = '';
    });
    this._genPreviewEl.appendChild(useBtn);
  }

  _updateSyncBar() {
    const doc = this.syncController ? this.syncController.doc : null;
    this.formWrapEl.hidden = !(doc && doc.kind === 'circuit');
    this.orderNoteEl.textContent = doc
      // the first wire is the top one of a circuit, the left one of a diagram (in its PQP frame)
      ? `⊗ order: ${tensorOrderLabels(doc.kind === 'circuit' ? 'top' : 'left')[doc.tensorOrder === 'little-endian' ? 'little-endian' : 'big-endian'].replace(/^./, c => c.toLowerCase())}`
      : '';
    if (!this.syncController) {
      this.syncIconEl.textContent = '—';
      this.syncIconEl.className = 'sync-icon verify-unknown';
      this.syncTextEl.textContent = 'No diagram linked';
      return;
    }
    const display = this.syncController.getStatusDisplay();
    this.syncIconEl.textContent = display.icon;
    this.syncIconEl.className = `sync-icon ${display.cls}`;
    this.syncTextEl.textContent = display.text;
  }

  /** The snippet buttons: a slim strip under the LaTeX (it scrolls sideways when narrow). */
  _buildToolbar(parent) {
    this.toolbarEl = document.createElement('div');
    this.toolbarEl.className = 'dirac-toolbar dirac-snippets';

    const snippets = [
      { label: '|ψ⟩', latex: '|\\psi\\rangle' },
      { label: '⟨ψ|', latex: '\\langle\\psi|' },
      { label: '⟨φ|ψ⟩', latex: '\\langle\\phi|\\psi\\rangle' },
      { label: '|0⟩', latex: '|0\\rangle' },
      { label: '|1⟩', latex: '|1\\rangle' },
      { label: '|+⟩', latex: '|+\\rangle' },
      { label: '|−⟩', latex: '|-\\rangle' },
      { label: '⊗', latex: '\\otimes' },
      { label: '⊕', latex: '\\oplus' },
      { label: '†', latex: '^\\dagger' },
      { label: 'Σ', latex: '\\sum_{i}' },
      { label: '√', latex: '\\frac{1}{\\sqrt{2}}' },
      { label: 'H', latex: 'H' },
      { label: 'ρ ↦', latex: '\\rho \\mapsto ' },
      { label: 'f̂', latex: '\\widehat{f}' },
      { label: 'tr', latex: '\\mathrm{tr}' },
      { label: 'CNOT', latex: '\\text{CNOT}' },
      { label: 'I', latex: '\\mathbb{I}' },
      { label: 'α|0⟩+β|1⟩', latex: '\\alpha|0\\rangle + \\beta|1\\rangle' },
    ];

    for (const s of snippets) {
      const btn = document.createElement('button');
      btn.className = 'dirac-snippet-btn';
      btn.textContent = s.label;
      btn.title = s.latex;
      btn.addEventListener('click', () => this._insertSnippet(s.latex));
      this.toolbarEl.appendChild(btn);
    }

    parent.appendChild(this.toolbarEl);
  }

  _buildBody() {
    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'dirac-body';

    // The formula, first: what the panel is for
    this.previewEl = document.createElement('div');
    this.previewEl.className = 'dirac-preview';
    this.renderEl = document.createElement('div');
    this.renderEl.className = 'render-output';
    this.previewEl.appendChild(this.renderEl);
    this.bodyEl.appendChild(this.previewEl);

    // The LaTeX to edit (two lines to start; it grows as you type, up to a point), snippets under it
    this.inputArea = document.createElement('div');
    this.inputArea.className = 'dirac-input-area';
    this.textarea = document.createElement('textarea');
    this.textarea.placeholder = 'Enter LaTeX (Dirac notation)…';
    this.textarea.spellcheck = false;
    this.textarea.rows = 2;
    this.textarea.value = '\\alpha|0\\rangle + \\beta|1\\rangle';
    this.textarea.addEventListener('input', () => this._onTextChanged());
    this.inputArea.appendChild(this.textarea);
    this._buildToolbar(this.inputArea);
    this.bodyEl.appendChild(this.inputArea);

    // Saved formulas list
    this.listEl = document.createElement('div');
    this.listEl.className = 'dirac-formula-list';
    this.bodyEl.appendChild(this.listEl);

    this.el.appendChild(this.bodyEl);
  }

  /** Fit the LaTeX box to its text (between two lines and about six). */
  _fitTextarea() {
    const ta = this.textarea;
    if (!ta || !ta.isConnected) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight + 2, 120) + 'px';
  }

  _insertSnippet(latex) {
    const ta = this.textarea;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const val = ta.value;
    ta.value = val.substring(0, start) + latex + val.substring(end);
    ta.selectionStart = ta.selectionEnd = start + latex.length;
    ta.focus();
    this._onTextChanged();
  }

  /** The student changed the expression (typing, snippet, or loading a saved formula). */
  _onTextChanged() {
    this._render();
    if (this.syncController) this.syncController.onDiracChanged(this.textarea.value.trim(), true);
  }

  _render() {
    this._fitTextarea();
    const latex = this.textarea.value.trim();
    if (!latex) {
      this.renderEl.innerHTML = '<span class="dirac-placeholder">The formula appears here as you type it (or press Generate)</span>';
      return;
    }
    try {
      if (typeof katex !== 'undefined') {
        // Still the generated expression: render the version whose terms are tagged
        // with what they come from, so hovering a term highlights it in the diagram
        const g = this._gen;
        const tagged = g && g.annotated && latex === (g.latex || '').trim();
        katex.render(tagged ? g.annotated : latex, this.renderEl, {
          displayMode: true,
          throwOnError: true,
          trust: ctx => ctx.command === '\\htmlData',
          strict: false,
        });
        this.renderEl.classList.toggle('linked', !!tagged);
        this.renderEl.title = tagged ? 'Hover a term to see where it comes from' : '';
      } else {
        this.renderEl.textContent = latex;
      }
    } catch (err) {
      this.renderEl.innerHTML = '';
      const errEl = document.createElement('div');
      errEl.className = 'render-error';
      errEl.textContent = err.message;
      this.renderEl.appendChild(errEl);
    }
  }

  _saveFormula() {
    const latex = this.textarea.value.trim();
    if (!latex || !this.linkedDocId) return;
    this._addFormula(this.linkedDocId, latex);
    this._renderList();
  }

  /** Keep a formula for a document (once). */
  _addFormula(docId, text) {
    if (!this.formulas.some(f => f.docId === docId && f.text === text)) this.formulas.push({ docId, text });
  }

  _renderListSoon() {
    clearTimeout(this._listTimer);
    this._listTimer = setTimeout(() => this._renderList(), 50);
  }

  /**
   * The saved formulas of the linked diagram or circuit only, each marked
   * with whether it is that document: ✓ equal, ≈ equal up to a number, ✗ not.
   * Formulas saved for other documents appear when you choose those.
   */
  _renderList() {
    if (!this.listEl) return;
    this.listEl.innerHTML = '';
    const doc = this.linkedDocId ? DocumentStore.get(this.linkedDocId) : null;
    const mine = this.formulas.map((f, i) => ({ ...f, i })).filter(f => doc && f.docId === doc.id);
    const others = this.formulas.length - mine.length;
    this.listEl.hidden = !this.formulas.length;
    if (!this.formulas.length) return;
    const head = document.createElement('div');
    head.className = 'dirac-formula-head';
    head.textContent = doc ? `Saved formulas for “${doc.name}”` : 'Saved formulas';
    if (others) {
      const o = document.createElement('span');
      o.className = 'dirac-formula-others';
      o.textContent = ` · ${others} more for other diagrams (choose one in “Linked to”)`;
      head.appendChild(o);
    }
    this.listEl.appendChild(head);
    if (!mine.length) {
      const none = document.createElement('div');
      none.className = 'dirac-formula-none';
      none.textContent = doc ? '＋ Save Formula keeps the expression above here, for this diagram.' : '';
      this.listEl.appendChild(none);
    }
    for (const f of mine) {
      const item = document.createElement('div');
      item.className = 'dirac-formula-item';

      // ✓ / ≈ / ✗: does it equal this document now?
      const mark = document.createElement('span');
      let r = null;
      try { r = SyncController.check(doc, f.text); } catch { /* unparseable: shown as ? */ }
      const cls = !r ? 'unknown' : r.exact ? 'ok' : r.status === 'equivalent' ? 'scalar' : r.status === 'unavailable' ? 'unknown' : 'fail';
      mark.className = `formula-mark ${cls}`;
      mark.textContent = { ok: '✓', scalar: '≈', fail: '✗', unknown: '?' }[cls];
      mark.title = r ? (r.exact ? 'Equal to the diagram' : r.hint || r.status) : 'Could not check';
      item.appendChild(mark);

      const preview = document.createElement('div');
      preview.className = 'formula-preview';
      try {
        if (typeof katex !== 'undefined') katex.render(f.text, preview, { displayMode: false, throwOnError: false });
        else preview.textContent = f.text;
      } catch { preview.textContent = f.text; }
      preview.style.cursor = 'pointer';
      preview.title = 'Put it in the editor';
      preview.addEventListener('click', () => { this.textarea.value = f.text; this._onTextChanged(); });
      item.appendChild(preview);

      const del = document.createElement('span');
      del.className = 'formula-delete';
      del.textContent = '✕';
      del.title = 'Delete this saved formula';
      del.addEventListener('click', () => { this.formulas.splice(f.i, 1); this._renderList(); });
      item.appendChild(del);
      this.listEl.appendChild(item);
    }
  }

  onResize() { /* no-op */ }

  destroy() {
    if (this._offHighlight) this._offHighlight();
    DocumentStore.offListChange(this._onStoreChange);
    window.removeEventListener('qpp:show-circuit', this._onShowCircuit);
    if (this.syncController) this.syncController.destroy();
    this.el.remove();
  }
}

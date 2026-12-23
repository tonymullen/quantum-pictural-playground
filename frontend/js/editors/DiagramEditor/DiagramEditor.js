/**
 * DiagramEditor — Full editor component for quantum pictorial diagrams.
 * Composes DiagramToolbar + DiagramCanvas + palette sidebar.
 * Supports multiple diagrams via DocumentStore.
 */
import { renameButton, renameInPlace, renameBlockedBy } from '../../ui/InlineRename.js';
import { namesUsedBy } from '../../core/ExerciseGrader.js';
import Session from '../../../core/js/workbooks/WorkbookSession.js';
import { latexToUnicode } from '../../core/LatexSymbols.js';
import DiagramCanvas from './DiagramCanvas.js';
import DiagramToolbar from './DiagramToolbar.js';
import { rulesFor } from './Rewrites.js';
import { isFolded } from './Fold.js';
import { isPauliBox } from './PauliBox.js';
import { NODE_TYPES } from './DiagramNode.js';
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { renderSumPicture } from './SumPicture.js';
import { ORIENTATIONS, firstWireSide, tensorOrderLabels } from '../../core/FlowDirection.js';
import { TENSOR_ORDERS } from '../../core/IR.js';
import { exportButton } from '../../../core/js/export/ExportHub.js';
import { diagramSource } from '../../export/Sources.js';
import { circuitFromDiagram } from '../CircuitEditor/DiagramCircuitLink.js';
import { toast } from '../../../core/js/ui/Toast.js';

/** How an oriented symbol reads: f, fᵀ, f†, f̄ (for states: the adjoint is ⟨ψ|). */
function orientedName(n) {
  const lbl = n.label || '?', f = n.flip || {};
  if (f.v && f.h) return lbl + 'ᵀ';
  if (f.v) return lbl + '†';
  if (f.h) return lbl + '\u0305';     // combining overline: f̄
  return lbl;
}

export default class DiagramEditor {
  static get typeName() { return 'Diagram Editor'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  /**
   * @param {HTMLElement} containerEl
   * @param {{ doc?: object, embedded?: boolean }} [options] — embedded: shown
   *   inside another editor (e.g. a proof step): edits `doc`, no document picker.
   */
  constructor(containerEl, options = {}) {
    this.container = containerEl;
    this.embedded = !!options.embedded;
    this.el = document.createElement('div');
    this.el.className = 'diagram-editor';
    this.container.appendChild(this.el);

    // Toolbar (includes diagram selector on the left)
    this.toolbar = new DiagramToolbar(this.el, {
      addNode: (t) => this.canvas.addNode(t),
      togglePalette: () => this._togglePalette(),
      deleteSelected: () => this.canvas.deleteSelected(),
      pullTaut: () => this.canvas.previewPullTaut(),
      insertSnake: () => this.canvas.insertSnake(),
      readCircuit: () => this._readAsCircuit(),
      copy: () => this.canvas.copySelection(),
      paste: e => this.canvas.paste({ alongside: !!(e && e.shiftKey) }),
      // touch screens: buttons for what the keyboard does
      undo: () => this.canvas.undo(),
      redo: () => this.canvas.redo(),
      selectMore: () => (this.canvas.addMode = !this.canvas.addMode),
      selectAll: () => this.canvas.selectAll(),
      frame: () => this.canvas.frameSelection(),
    });

    // --- Diagram document selector row ---
    this._buildDocSelector();

    // Canvas area wrapper
    this.canvasWrap = document.createElement('div');
    this.canvasWrap.style.flex = '1';
    this.canvasWrap.style.minHeight = '0';
    this.canvasWrap.style.position = 'relative';
    this.canvasWrap.style.overflow = 'hidden';
    this.el.appendChild(this.canvasWrap);

    // Palette sidebar
    this._buildPalette();
    this.canvasWrap.appendChild(this.inspector);

    // The document to show: given, saved in the panel state, the first
    // diagram, or a new empty one
    const st = options.state || {};
    let doc = options.doc || (st.docId && DocumentStore.get(st.docId))
      || DocumentStore.list('diagram').find(d => !d.ownerProof);
    let sumToShow = null;                  // a saved panel showing a mix: the canvas waits behind it
    if (doc && doc.kind === 'sum') { sumToShow = doc; doc = DocumentStore.list('diagram').find(d => !d.ownerProof); }
    if (!doc) doc = DocumentStore.create('diagram', `Diagram ${DocumentStore.list('diagram').filter(d => !d.ownerProof).length + 1}`);
    this.currentDocId = doc.id;

    // Canvas — pass the shared document
    this.canvas = new DiagramCanvas(this.canvasWrap, doc, {
      onSelectionChange: () => { this._refreshInspector(); this._refreshDerivedNote(); },
      onEditLabel: () => { this._refreshInspector(); this.inspLabel.focus({ preventScroll: true }); this.inspLabel.select(); },
    });

    // Restore the saved view (orientation, then pan/zoom or "fit to content")
    if (st.orientation && ORIENTATIONS[st.orientation]) {
      this.canvas.orientation = ORIENTATIONS[st.orientation];
      this.viewSelectEl.value = st.orientation;
      this._refreshOrderLabels();
    }
    if (st.structure) { this.canvas.showStructure = true; this.structureBox.checked = true; }
    if (st.phaseArcs === false) { this.canvas.showPhaseArcs = false; this.phaseArcsBox.checked = false; }
    if (st.view) {
      if (st.view.fitted) this.canvas._fitted = true;      // fits as soon as it has a size
      else Object.assign(this.canvas, { panX: st.view.panX, panY: st.view.panY, zoom: st.view.zoom });
    } else if (doc.nodes.size || doc.derivedFrom) {
      // No saved view: show whatever is in it (e.g. the wires of a new circuit's diagram) once the panel has a size
      this.canvas._fitted = true;
    }

    if (sumToShow && !this.embedded) this._showSum(sumToShow);
    this._refreshDocSelect();
    this._refreshInspector();
    if (this.embedded) {
      this._docLabelEl.hidden = this.docSelectEl.hidden = this._newBtnEl.hidden = this.renameBtn.hidden = true;
    }

    // A circuit editor asked to show its diagram: the first Diagram Editor takes it
    this._onShowCircuit = e => {
      if (this.embedded || e.detail.diagramHandled) return;
      e.detail.diagramHandled = true;
      const doc = DocumentStore.get(e.detail.diagramId);
      if (!doc) return;
      this._leaveSum();
      this.currentDocId = doc.id;
      this._refreshDocSelect();
      // Match the circuit editor's view (Circuit → or Algebraic ←)
      this.viewSelectEl.value = e.detail.orientation;
      this.canvas.setDocument(doc);
      this.canvas.setOrientation(e.detail.orientation);
      this._refreshOrderLabels();
      this._refreshDerivedNote();
    };
    window.addEventListener('qpp:show-circuit', this._onShowCircuit);
  }

  /* ---- Document selector ---- */

  _buildDocSelector() {
    this.docBarEl = document.createElement('div');
    this.docBarEl.className = 'diagram-toolbar doc-bar';

    const label = document.createElement('span');
    this._docLabelEl = label;
    label.textContent = 'Diagram:';
    label.style.color = 'var(--text-secondary)';
    this.docBarEl.appendChild(label);

    this.docSelectEl = document.createElement('select');
    this.docSelectEl.className = 'editor-type-select';
    this.docSelectEl.style.maxWidth = '160px';
    this.docSelectEl.addEventListener('change', () => this._onDocSelectChange());
    this.docBarEl.appendChild(this.docSelectEl);
    this.renameBtn = renameButton({ title: 'Rename this diagram', onClick: () => this._rename() });
    this.docBarEl.appendChild(this.renameBtn);

    const newBtn = document.createElement('button');
    newBtn.className = 'diagram-tool-btn';
    newBtn.style.width = 'auto'; newBtn.style.padding = '0 6px';
    newBtn.style.fontSize = '11px';
    newBtn.textContent = '＋ New';
    newBtn.title = 'Create a new diagram (then name it)';
    newBtn.addEventListener('click', () => this._createNewDiagram());
    this.docBarEl.appendChild(newBtn);
    this._newBtnEl = newBtn;

    // View orientation (this panel only) and tensor order (the document's setting)
    const mkSelect = (labelText, options, title, onChange) => {
      const lab = document.createElement('label');
      lab.className = 'diagram-bar-field';
      lab.title = title;
      lab.append(labelText);
      const sel = document.createElement('select');
      sel.className = 'editor-type-select';
      for (const [value, text] of options) {
        const o = document.createElement('option'); o.value = value; o.textContent = text; sel.appendChild(o);
      }
      sel.addEventListener('change', () => onChange(sel.value));
      lab.appendChild(sel);
      this.docBarEl.appendChild(lab);
      return sel;
    };
    this.viewSelectEl = mkSelect('View', Object.values(ORIENTATIONS).map(o => [o.id, o.label]),
      'Which way time flows in this panel (drawing only — does not change the maths)',
      id => { this.canvas.setOrientation(id); this._refreshOrderLabels(); this._renderSum(); });
    this.orderSelectEl = mkSelect('⊗ order', [
        ['big-endian', 'Left wire first (N&C)'], ['little-endian', 'Left wire last (Qiskit)']],
      'Which wire is the first tensor factor / leftmost ket digit (a setting of this diagram)',
      order => { const d = DocumentStore.get(this.currentDocId); if (d) d.setTensorOrder(order); });
    this.orderSelectEl.title = Object.values(TENSOR_ORDERS).join('\n');
    this._refreshOrderLabels();

    // Σ over basis indices (PQP's sums): a diagram setting
    const sumLab = document.createElement('label');
    sumLab.className = 'diagram-bar-field';
    sumLab.title = 'Sum the diagram over a basis index: states and effects labeled with it range over |0⟩, |1⟩ (PQP: Σᵢ)';
    sumLab.append('Σ over');
    this.sumInputEl = document.createElement('input');
    this.sumInputEl.type = 'text'; this.sumInputEl.className = 'diagram-sum-input'; this.sumInputEl.placeholder = '—';
    this.sumInputEl.spellcheck = false;
    const applySum = () => { const d = DocumentStore.get(this.currentDocId); if (d) d.setSumIndices(this.sumInputEl.value.split(/[\s,]+/)); this._refreshDerivedNote(); };
    this.sumInputEl.addEventListener('change', applySum);
    this.sumInputEl.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this.sumInputEl.blur(); });
    sumLab.appendChild(this.sumInputEl);
    this.docBarEl.appendChild(sumLab);
    this._sumLabEl = sumLab;

    // The ∘/⊗ structure: layers in sequence, pieces side by side (a view option)
    const structLab = document.createElement('label');
    structLab.className = 'diagram-bar-field';
    structLab.title = 'Show how the diagram reads as a formula: layers composed in sequence (∘, bottom to top) and pieces side by side (⊗), with the wires passing through a layer as identities (1). Click in a layer to select it, shift-click another (or drag a box round their numbers) to select the layers between too: the Numbers Editor shows their matrices and how they multiply';
    this.structureBox = document.createElement('input');
    this.structureBox.type = 'checkbox';
    this.structureBox.addEventListener('change', () => {
      this.canvas.showStructure = this.structureBox.checked;
      // hiding the layers lets go of a selected one
      if (!this.canvas.showStructure && this.canvas.selectedLayers) { this.canvas.selectedLayers = null; this.canvas._selectionChanged(); }
      this.canvas.draw();
    });
    structLab.append(this.structureBox, '∘⊗');
    this.docBarEl.appendChild(structLab);
    this._structLabEl = structLab;

    // Phase arcs: each spider's (numeric) phase as a colored arc round its rim (a view option)
    const arcLab = document.createElement('label');
    arcLab.className = 'diagram-bar-field';
    arcLab.title = 'Show each spider\'s phase as a colored arc round its rim: from the right, anticlockwise, like the complex plane, in the Amplitude Viewer\'s colors (phase 0 and symbolic phases have none). Select a spider to drag its phase round';
    this.phaseArcsBox = document.createElement('input');
    this.phaseArcsBox.type = 'checkbox';
    this.phaseArcsBox.checked = true;
    this.phaseArcsBox.addEventListener('change', () => { this.canvas.showPhaseArcs = this.phaseArcsBox.checked; this.canvas.draw(); });
    arcLab.append(this.phaseArcsBox, '◔');
    this.docBarEl.appendChild(arcLab);
    this._arcLabEl = arcLab;

    this._exportBtnEl = exportButton(() => diagramSource(this.canvas.doc, this.canvas.orientation, this, { phaseArcs: this.canvas.showPhaseArcs !== false }),
      { title: 'Export this diagram — PNG, JPEG, PDF or TikZ (opens Export Options)' });
    this.docBarEl.appendChild(this._exportBtnEl);

    this.derivedNoteEl = document.createElement('span');
    this.derivedNoteEl.className = 'diagram-derived-note';
    this.docBarEl.appendChild(this.derivedNoteEl);

    this._buildInspector();
    this.el.appendChild(this.docBarEl);

    // Listen for store changes (other editors may create/delete docs)
    this._onStoreChange = () => { if (this.canvas) this._refreshDocSelect(); };   // (not while the constructor makes its own diagram)
    DocumentStore.onListChange(this._onStoreChange);
    // whether ✎ is allowed depends on the open workbook (an exercise's documents keep their names)
    this._onSessionRename = () => this._refreshRenameBtn();
    Session.onChange(this._onSessionRename);
  }

  /** Panel state for workbooks. */
  getState() {
    const c = this.canvas;
    return { docId: this._sum ? this._sum.id : this.currentDocId, orientation: c.orientation.id, structure: !!c.showStructure, ...(c.showPhaseArcs === false ? { phaseArcs: false } : {}),
      view: { panX: c.panX, panY: c.panY, zoom: c.zoom, fitted: !!c._fitted } };
  }

  /** Show a document picked elsewhere (the Mix & Superpose Editor's Diagram button): a diagram, or a mix as its picture. */
  _link(id) {
    const doc = DocumentStore.get(id);
    if (!doc || this.embedded) return;
    if (doc.kind === 'sum') { this._showSum(doc); this._refreshDocSelect(); return; }
    if (doc.kind !== 'diagram') return;
    this._leaveSum();
    this.currentDocId = doc.id;
    this.canvas.setDocument(doc);
    this._refreshDocSelect();
    this._refreshInspector();
  }

  /** Show and edit another document (used when embedded). */
  showDocument(doc) {
    if (!doc || doc.id === this.currentDocId) return;
    this.currentDocId = doc.id;
    this.canvas.setDocument(doc);
    this._refreshDocSelect();
    this._refreshInspector();
  }

  /* ---- Inspector: label + leg counts of the selected node ---- */

  /** Name the first wire in the ⊗-order menu by where it is in this view (left in PQP, top in a circuit view). */
  _refreshOrderLabels() {
    if (!this.orderSelectEl || !this.canvas) return;
    const labels = tensorOrderLabels(firstWireSide(this.canvas.orientation));
    for (const o of this.orderSelectEl.options) if (labels[o.value]) o.textContent = labels[o.value];
  }

  /** While a label with LaTeX in it is being typed, show what it will become. */
  _showLabelPreview() {
    const v = this.inspLabel.value.trim(), u = latexToUnicode(v);
    this.inspLabelPreview.hidden = !v || u === v;
    this.inspLabelPreview.textContent = `→ ${u}`;
  }

  _buildInspector() {
    const el = document.createElement('div');
    el.className = 'diagram-inspector';
    this.inspector = el;

    this.inspType = document.createElement('span');
    this.inspType.className = 'insp-type';
    el.appendChild(this.inspType);

    this.inspLabelWrap = document.createElement('label');
    this.inspLabelWrap.className = 'insp-field';
    this.inspLabelWrap.append('Label');
    this.inspLabel = document.createElement('input');
    this.inspLabel.type = 'text';
    this.inspLabel.spellcheck = false;
    // LaTeX is welcome (\\psi, \\pi/2, 1/\\sqrt{2}, f_1, U^\\dagger): it is stored as Unicode
    this.inspLabel.placeholder = 'e.g. f, \\psi, \\pi/2';
    this.inspLabel.title = 'Label. You can type LaTeX: \\psi → ψ, \\alpha → α, \\pi/2 → π/2, 1/\\sqrt{2} → 1/√2, f_1 → f₁, U^\\dagger → U†';
    this.inspLabel.addEventListener('input', () => this._showLabelPreview());
    this.inspLabel.addEventListener('change', () => {
      const n = this._inspNode();
      const label = latexToUnicode(this.inspLabel.value.trim());
      this.inspLabel.value = label;
      this._showLabelPreview();
      if (n) this.canvas.setLabel(n, label);
      else { const w = this._inspWire(); if (w) this.canvas.setWireLabel(w, label); }
    });
    this.inspLabel.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { this.inspLabel.blur(); this.canvas.canvas.focus({ preventScroll: true }); }
      if (e.key === 'Escape') {
        const n = this._inspNode(); this.inspLabel.value = n ? n.label : ''; this._showLabelPreview();
        this.inspLabel.blur(); this.canvas.canvas.focus({ preventScroll: true });
      }
    });
    this.inspLabelWrap.appendChild(this.inspLabel);
    this.inspLabelPreview = document.createElement('span');
    this.inspLabelPreview.className = 'insp-latex-preview';
    this.inspLabelPreview.hidden = true;
    this.inspLabelWrap.appendChild(this.inspLabelPreview);
    el.appendChild(this.inspLabelWrap);

    const stepper = (name, get, set) => {
      const wrap = document.createElement('span');
      wrap.className = 'insp-field insp-stepper';
      wrap.append(name);
      const minus = document.createElement('button'); minus.textContent = '−';
      const val = document.createElement('span'); val.className = 'insp-count';
      const plus = document.createElement('button'); plus.textContent = '+';
      minus.title = `Remove ${name.toLowerCase()} leg`; plus.title = `Add ${name.toLowerCase()} leg`;
      minus.addEventListener('click', () => { const n = this._inspNode(); if (n) set(n, get(n) - 1); });
      plus.addEventListener('click', () => { const n = this._inspNode(); if (n) set(n, get(n) + 1); });
      wrap.append(minus, val, plus);
      el.appendChild(wrap);
      return { wrap, val, minus, plus };
    };
    const MAX_LEGS = 8;
    this.inspIn = stepper('In', n => n.inputs,
      (n, v) => this.canvas.setArity(n, Math.min(v, MAX_LEGS), n.outputs));
    this.inspOut = stepper('Out', n => n.outputs,
      (n, v) => this.canvas.setArity(n, n.inputs, Math.min(v, MAX_LEGS)));
    this._maxLegs = MAX_LEGS;

    // Orientation (PQP's asymmetric shapes) and sliding round bends
    this.inspOrient = document.createElement('span');
    this.inspOrient.className = 'insp-field insp-orient';
    const obtn = (text, title, fn) => {
      const b = document.createElement('button'); b.textContent = text; b.title = title;
      b.addEventListener('click', () => { const n = this._inspNode(); if (n) fn(n); this.canvas.canvas.focus({ preventScroll: true }); });
      this.inspOrient.appendChild(b); return b;
    };
    obtn('ᵀ', 'Transpose: rotate 180°', n => this.canvas.flip(n, 'T'));
    obtn('†', 'Adjoint: reflect top↔bottom', n => this.canvas.flip(n, 'adj'));
    obtn('‾', 'Conjugate: reflect left↔right', n => this.canvas.flip(n, 'conj'));
    this.inspSlide = obtn('↷ Slide', 'Slide round the cup/cap it touches — it becomes its transpose (S)', n => {
      const o = this.canvas.doc.slideOptions(n);
      if (o.length) this.canvas.slide(n, o[0]);
    });
    el.appendChild(this.inspOrient);

    // The doubled picture: thick (doubled) generators, pure vs general processes, leg types
    this.inspThick = document.createElement('label');
    this.inspThick.className = 'insp-field';
    this.inspThickBox = document.createElement('input');
    this.inspThickBox.type = 'checkbox';
    this.inspThickBox.title = 'Doubled (thick): the quantum process f̂ = f̄ ⊗ f';
    this.inspThickBox.addEventListener('change', () => { const n = this._inspNode(); if (n) this.canvas.setThick(n, this.inspThickBox.checked); });
    this.inspThick.append(this.inspThickBox, 'Thick');
    el.appendChild(this.inspThick);
    this.inspProcess = document.createElement('select');
    this.inspProcess.className = 'insp-select';
    for (const [v, t] of [['pure', 'Pure (doubled)'], ['process', 'General process']]) {
      const o = document.createElement('option'); o.value = v; o.textContent = t; this.inspProcess.appendChild(o);
    }
    this.inspProcess.title = 'Pure: the double of a symbol (f̄ ⊗ f). General: any quantum process, whose legs can be thin or thick';
    this.inspProcess.addEventListener('change', () => { const n = this._inspNode(); if (n) this.canvas.setProcess(n, this.inspProcess.value === 'process'); });
    el.appendChild(this.inspProcess);
    this.inspLeg = document.createElement('span');
    this.inspLeg.className = 'insp-field insp-orient';
    this.inspLeg.append('Leg');
    for (const [label, thick] of [['Thin', false], ['Thick', true]]) {
      const b = document.createElement('button'); b.textContent = label; b.dataset.thick = thick;
      b.title = thick ? 'A quantum leg (thick wire)' : 'A classical leg (thin wire)';
      b.addEventListener('click', () => {
        const sp = this.canvas.selectedPort, n = sp && this.canvas.nodes.get(sp.nodeId);
        if (n) { const keep = { ...sp }; this.canvas.setLegThick(n, sp.dir, sp.port, thick); this.canvas.selectedPort = keep; this.canvas.draw(); this._refreshInspector(); }
      });
      this.inspLeg.appendChild(b);
    }
    el.appendChild(this.inspLeg);

    // Fold the selection into one box (B) / unfold a folded box (U)
    this.inspFold = document.createElement('span');
    this.inspFold.className = 'insp-field insp-fold';
    const fbtn = (text, title, fn) => {
      const b = document.createElement('button'); b.textContent = text; b.title = title;
      b.addEventListener('click', () => { fn(); this.canvas.canvas.focus({ preventScroll: true }); });
      this.inspFold.appendChild(b); return b;
    };
    this.inspFoldBtn = fbtn('▭ Fold', 'Fold the selected nodes into one box (B): it means what is folded into it — unfold it again with U', () => this.canvas.foldSelection());
    this.inspUnfoldBtn = fbtn('⊞ Unfold', 'Put back what is folded into this box (U)', () => this.canvas.unfoldSelection());
    el.appendChild(this.inspFold);

    // Rewrites that apply to the selection (Rewrites.js): fusion, color change, …
    this.inspRules = document.createElement('span');
    this.inspRules.className = 'insp-field insp-rules';
    el.appendChild(this.inspRules);

    // Floats over the canvas (mounted in the constructor), so selecting
    // something never changes the toolbar layout or moves the canvas
    el.classList.add('floating');
  }

  /** The single selected node (or the node of a selected leg), or null. */
  /** The one wire selected (and no node): its label is edited here. */
  _inspWire() {
    if (!this.canvas || this.canvas.selectedNodes().length) return null;
    const ws = this.canvas.wires.filter(w => w.selected);
    return ws.length === 1 ? ws[0] : null;
  }

  _inspNode() {
    if (!this.canvas) return null;
    const sel = this.canvas.selectedNodes();
    if (sel.length === 1) return sel[0];
    const sp = this.canvas.selectedPort;
    return sel.length === 0 && sp ? this.canvas.nodes.get(sp.nodeId) || null : null;
  }

  _refreshInspector() {
    if (!this.inspector || !this.canvas) return;
    const sel = this.canvas.selectedNodes();
    const n = this._inspNode();
    const sp = this.canvas.selectedPort;
    this.inspType.title = '';
    // a generated diagram is view-only: the inspector only says what is selected;
    // a proof step given by an exercise also offers the rewrites (each makes the next step)
    const given = !!this.canvas.givenStep;
    const locked = this.canvas.readOnly && !given;
    this.inspector.classList.toggle('locked', locked);
    this.inspector.classList.toggle('given', given);
    if (given) {
      this.inspector.hidden = !sel.length;
      const what = n ? `${n.type.label}${n.label ? ` ${n.label}` : ''}` : `${sel.length} nodes selected`;
      this.inspType.textContent = `${what} · given step: a rewrite makes the next step`;
      this._refreshRules(sel);
      return;
    }
    if (locked) {
      this.inspector.hidden = !sel.length;
      const what = n ? `${n.type.label}${n.label ? ` ${n.label}` : ''}` : `${sel.length} nodes selected`;
      this.inspType.textContent = `${what} · generated from the circuit: edit the circuit to change it`;
      return;
    }
    this.inspLabelWrap.hidden = !n;
    const wire = !n && sel.length === 0 ? this._inspWire() : null;
    if (wire) {
      // a wire: only its name (an index name, as PQS writes on tensor networks), drawn beside it
      this.inspector.hidden = false;
      this.inspLabelWrap.hidden = false;
      for (const x of [this.inspIn.wrap, this.inspOut.wrap, this.inspOrient, this.inspThick, this.inspProcess, this.inspLeg, this.inspFold]) x.hidden = true;
      this.inspType.textContent = 'Wire · a name for it (an index, as PQS writes a, i, x on a tensor network), drawn beside it and not part of the maths';
      if (document.activeElement !== this.inspLabel || this._inspNodeId !== wire.id) { this.inspLabel.value = wire.label || ''; this._showLabelPreview(); }
      this._inspNodeId = wire.id;
      this.inspLabel.placeholder = 'e.g. a, i, x';
      this._refreshRules([]);
      return;
    }
    const folded = !!(n && isFolded(n) && !(sp && sel.length === 0));
    this.inspFoldBtn.hidden = !(sel.length > 1 || (sel.length === 1 && !isFolded(sel[0])));
    this.inspUnfoldBtn.hidden = !sel.some(isFolded);
    this.inspFold.hidden = this.inspFoldBtn.hidden && this.inspUnfoldBtn.hidden;
    // a state has only outputs and an effect only inputs (variableArity 'out' / 'in'); boxes and spiders both
    const va = n && n.type.variableArity;
    this.inspIn.wrap.hidden = !va || va === 'out';
    this.inspOut.wrap.hidden = !va || va === 'in';
    this.inspector.hidden = !n && sel.length < 2;
    if (!n) this.inspOrient.hidden = this.inspThick.hidden = this.inspProcess.hidden = this.inspLeg.hidden = true;
    if (!n) {
      if (sel.length > 1) {
        const l = this.canvas.selectionLegs();
        this.inspType.textContent = `${sel.length} nodes selected · ${l.inputs} in, ${l.outputs} out`;
        this.inspType.title = 'Cmd+C copies them as one piece; Cmd+V with a piece of the same legs replaces them';
      } else this.inspType.textContent = '';
      this._refreshRules(sel);
      return;
    }
    this.inspType.textContent = sp && sel.length === 0
      ? `${n.type.label} — ${sp.dir === 'in' ? 'input' : 'output'} leg selected (🗑 to remove)`
      : folded && isPauliBox(n) ? `Pauli box (PQS §6.2) · outputs: the outcome, then ${n.inputs} qubit${n.inputs === 1 ? '' : 's'} · ⟨k| on the outcome gives ½(I + (−1)ᵏP)`
      : folded ? `Folded box · ${n.definition.nodes.length} node${n.definition.nodes.length === 1 ? '' : 's'} inside · ${n.inputs} in, ${n.outputs} out`
      : n.isOrientable() ? `${n.type.label} · ${orientedName(n)}`
      : n.type.key === 'h-box' ? `H-box (PQS (10.8)) · every entry 1/√2 but the all-ones one, e^{iα}/√2 · phase ${n.label || 'π (none written)'}`
      : n.type.label;
    const legView = !!(sp && sel.length === 0);
    if (folded) {
      // its legs, thickness and orientation come from what is inside: only its name can change here
      this.inspIn.wrap.hidden = this.inspOut.wrap.hidden = this.inspOrient.hidden = this.inspThick.hidden = this.inspProcess.hidden = this.inspLeg.hidden = true;
      if (document.activeElement !== this.inspLabel || this._inspNodeId !== n.id) { this.inspLabel.value = n.label; this._showLabelPreview(); }
      this._inspNodeId = n.id;
      this.inspLabel.placeholder = isPauliBox(n) ? 'Pauli string: XZ, IYY, …' : 'name';
      this._refreshRules([]);
      return;
    }
    this.inspOrient.hidden = !(n.isOrientable() && !legView);
    // (a state or effect bends round its cup or cap: that is in the rewrites list)
    this.inspSlide.hidden = !this.canvas.doc.slideOptions(n).some(o => !o.bend);
    this.inspThick.hidden = !(n.isDoubleable() && !legView);
    this.inspThickBox.checked = !!n.thick;
    this.inspProcess.hidden = !(n.thick && n.isOrientable() && !legView);
    this.inspProcess.value = n.process ? 'process' : 'pure';
    this.inspLeg.hidden = !(legView && n.hasLegTypes());
    if (!this.inspLeg.hidden) {
      const t = n.portIsThick(sp.dir, sp.port);
      for (const b of this.inspLeg.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.thick === 'true') === t);
    }
    if (document.activeElement !== this.inspLabel || this._inspNodeId !== n.id) {
      this.inspLabel.value = n.label; this._showLabelPreview();
    }
    this._inspNodeId = n.id;
    const isSpider = n.type.key === 'z-spider' || n.type.key === 'x-spider';
    this.inspLabel.placeholder = isSpider ? 'phase: π/2, α, …' : n.type.key === 'h-box' ? 'phase (blank is π): π/2, α, …' : 'name';
    this.inspIn.val.textContent = n.inputs;
    this.inspOut.val.textContent = n.outputs;
    // a state or effect keeps at least one leg
    this.inspIn.minus.disabled = n.inputs === 0 || (n.type.variableArity === 'in' && n.inputs <= 1);
    this.inspOut.minus.disabled = n.outputs === 0 || (n.type.variableArity === 'out' && n.outputs <= 1);
    this.inspIn.plus.disabled = n.inputs >= this._maxLegs;
    this.inspOut.plus.disabled = n.outputs >= this._maxLegs;
    this._refreshRules(legView ? [] : sel);
  }

  /** Buttons for the rewrites that apply to the selected nodes. */
  _refreshRules(sel) {
    const rules = sel.length && !sel.some(isFolded) ? rulesFor(this.canvas.doc, sel.map(n => n.id)) : [];
    const key = rules.map(r => r.id + r.name).join('|') + '#' + sel.map(n => n.id).join(',');
    this.inspRules.hidden = !rules.length;
    if (key === this._rulesKey) return;
    this._rulesKey = key;
    this.inspRules.innerHTML = '';
    if (!rules.length) return;
    const lab = document.createElement('span'); lab.textContent = 'Rewrite'; lab.className = 'insp-dim';
    this.inspRules.appendChild(lab);
    const run = id => { this.canvas.rewrite(id); this.canvas.canvas.focus({ preventScroll: true }); };   // keys (Cmd+Z) go to the canvas
    for (const r of rules.filter(x => !x.group)) {
      const b = document.createElement('button');
      b.textContent = r.name;
      b.title = `${r.ref} — checked before it is applied`;
      b.addEventListener('click', () => run(r.id));
      this.inspRules.appendChild(b);
    }
    // the graph-like rules (PQS ch. 5, 7) and the H-box rules (PQS ch. 10) each share one menu, shown only when one of them applies
    for (const [group, label, title] of [
      ['graph', 'Graph-like ▾', 'Rewrites of graph-like diagrams (PQS ch. 5 and 7) that apply to the selection — checked before they are applied'],
      ['hbox', 'H-box ▾', 'Rewrites with H-boxes (PQS §10.2) that apply to the selection — checked before they are applied'],
    ]) {
      const these = rules.filter(x => x.group === group);
      if (!these.length) continue;
      const m = document.createElement('select');
      m.className = 'insp-rules-menu';
      m.title = title;
      m.appendChild(Object.assign(document.createElement('option'), { textContent: label, value: '', disabled: true, selected: true }));
      for (const r of these) m.appendChild(Object.assign(document.createElement('option'), { textContent: r.name, value: r.id, title: r.ref }));
      m.addEventListener('change', () => { const id = m.value; m.value = ''; if (id) run(id); });
      this.inspRules.appendChild(m);
    }
  }

  /** ✎ is off for a circuit's own diagram, and for a diagram the open exercise refers to by name. */
  _refreshRenameBtn() {
    if (!this.renameBtn) return;
    const why = this._renameBlocked(DocumentStore.get(this.currentDocId));
    this.renameBtn.disabled = !!why;
    this.renameBtn.title = why || 'Rename this diagram';
  }

  _refreshDocSelect() {
    // Proof steps are edited in the equation editor; listing them here would
    // let two panels edit one step at once (so they are left out)
    const docs = DocumentStore.list('diagram').filter(d => !d.ownerProof || d.id === this.currentDocId);
    const sums = this.embedded ? [] : DocumentStore.list('sum');
    // a mix shown here that was deleted: back to the diagram behind it
    if (this._sum && !sums.includes(this._sum)) this._leaveSum();
    this.docSelectEl.innerHTML = '';
    const fill = (parent, list) => {
      for (const d of list) {
        const opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = DocumentStore.displayName(d);
        parent.appendChild(opt);
      }
    };
    if (!sums.length) fill(this.docSelectEl, docs);
    else {
      // mixes and superpositions are listed too: drawn as PQP writes them (Σ pᵢ D̂ᵢ), read-only
      for (const [label, list] of [['Diagrams', docs], ['Mixes & superpositions', sums]]) {
        const g = document.createElement('optgroup'); g.label = label; fill(g, list); this.docSelectEl.appendChild(g);
      }
    }
    this.docSelectEl.value = this._sum ? this._sum.id : this.currentDocId;
    this._refreshRenameBtn();
    this._refreshDerivedNote();
  }

  _refreshDerivedNote() {
    if (this._sum) {
      if (this.toolbar && this.toolbar.setReadOnly) this.toolbar.setReadOnly(true, 'a mix is edited in the Mix & Superpose Editor');
      if (this.paletteEl) this.paletteEl.classList.remove('open');
      this.derivedNoteEl.textContent = `“${this._sum.name}” — view only: edit it in the Mix & Superpose Editor`;
      this.derivedNoteEl.hidden = false;
      return;
    }
    const doc = DocumentStore.get(this.currentDocId);
    const src = doc && doc.derivedFrom ? DocumentStore.get(doc.derivedFrom) : null;
    if (doc) this.orderSelectEl.value = doc.tensorOrder || 'big-endian';
    if (doc && document.activeElement !== this.sumInputEl) this.sumInputEl.value = (doc.sumIndices || []).join(', ');
    this.orderSelectEl.disabled = !!src;   // a generated diagram follows its circuit
    if (this.toolbar && this.toolbar.setReadOnly) this.toolbar.setReadOnly(!!src || !!this.canvas.givenStep);
    if (src && this.paletteEl) this.paletteEl.classList.remove('open');
    this.derivedNoteEl.textContent = src ? `Generated from circuit “${src.name}” — view only: edit the circuit to change it` : '';
    this.derivedNoteEl.hidden = !src;
  }

  _onDocSelectChange() {
    const id = this.docSelectEl.value;
    const doc = DocumentStore.get(id);
    if (!doc) return;
    if (doc.kind === 'sum') { this._showSum(doc); this._refreshDocSelect(); return; }
    const wasSum = !!this._sum;
    this._leaveSum();
    if (id === this.currentDocId) { if (wasSum) { this._refreshInspector(); this._refreshDerivedNote(); } return; }
    this.currentDocId = id;
    this.canvas.setDocument(doc);
    this._refreshDerivedNote();
  }

  /** Read this diagram as a circuit (DiagramToCircuit), kept in step with it, and show it in a Circuit Editor. */
  _readAsCircuit() {
    const doc = DocumentStore.get(this.currentDocId);
    if (!doc || this._sum) return;
    if (doc.derivedFrom) { toast(this.el, 'This diagram is drawn from a circuit: that circuit is the one to look at'); return; }
    if (doc.ownerProof) { toast(this.el, 'A step of a proof: copy it into a diagram of its own to read it as a circuit'); return; }
    const c = circuitFromDiagram(doc);
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
  }

  /** Why this diagram cannot be renamed here, or null. */
  _renameBlocked(doc) {
    if (this._sum) return 'Rename a mix in the Mix & Superpose Editor';
    if (!doc) return 'No diagram';
    if (doc.derivedFrom) return 'This diagram is named after its circuit: rename the circuit';
    return renameBlockedBy(Session.current.exercise, doc.name, namesUsedBy);
  }

  /** Name (a new diagram) or rename this one, in place of the diagram menu. */
  _rename(isNew = false) {
    const doc = DocumentStore.get(this.currentDocId);
    if (this._renameBlocked(doc)) return;
    renameInPlace(this.docSelectEl, { value: doc.name, kind: 'diagram', select: isNew,
      taken: n => DocumentStore.list('diagram').some(d => d !== doc && d.name === n),
      onCommit: n => { doc.rename(n); DocumentStore.notifyListChange(); this._refreshDocSelect(); } });
  }

  _createNewDiagram() {
    // a free name: Diagram N, counting up past any taken
    let k = DocumentStore.list('diagram').length + 1;
    while (DocumentStore.list('diagram').some(d => d.name === `Diagram ${k}`)) k++;
    const name = `Diagram ${k}`;
    const doc = DocumentStore.create('diagram', name);
    this._leaveSum();
    this.currentDocId = doc.id;
    this.canvas.setDocument(doc);
    this._refreshDocSelect();
    this._rename(true);
  }

  _buildPalette() {
    this.paletteEl = document.createElement('div');
    this.paletteEl.className = 'diagram-palette';

    const h4 = document.createElement('h4');
    h4.textContent = 'Components';
    this.paletteEl.appendChild(h4);

    for (const t of Object.values(NODE_TYPES)) {
      const item = document.createElement('div');
      item.className = 'palette-item';

      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      swatch.style.borderColor = t.color;
      swatch.style.background = t.color;
      // Adjust swatch shape per type
      if (t.shape === 'box') swatch.style.borderRadius = '3px';
      else if (t.shape === 'hbox') { swatch.style.borderRadius = '0'; swatch.style.width = '11px'; swatch.style.height = '11px'; swatch.style.margin = '0 4px'; swatch.style.borderColor = '#1e1e1e'; }
      else if (t.shape === 'morphbox') {
        swatch.style.borderRadius = '0'; swatch.style.border = 'none'; swatch.style.width = '22px'; swatch.style.height = '13px';
        swatch.style.clipPath = 'polygon(0 0,100% 0,68% 100%,0 100%)';
      }
      else if (t.shape === 'cup') {
        swatch.style.background = 'transparent';
        swatch.style.borderBottom = `2px solid ${t.color}`;
        swatch.style.borderLeft = `2px solid ${t.color}`;
        swatch.style.borderRight = `2px solid ${t.color}`;
        swatch.style.borderTop = 'none';
        swatch.style.borderRadius = '0 0 50% 50%';
      } else if (t.shape === 'cap') {
        swatch.style.background = 'transparent';
        swatch.style.borderTop = `2px solid ${t.color}`;
        swatch.style.borderLeft = `2px solid ${t.color}`;
        swatch.style.borderRight = `2px solid ${t.color}`;
        swatch.style.borderBottom = 'none';
        swatch.style.borderRadius = '50% 50% 0 0';
      } else if (t.shape === 'swap') {
        swatch.style.background = 'transparent';
        swatch.textContent = '╳';
        swatch.style.fontSize = '14px';
        swatch.style.color = t.color;
        swatch.style.textAlign = 'center';
        swatch.style.lineHeight = '18px';
        swatch.style.border = 'none';
      } else if (t.shape === 'dot') {
        swatch.style.width = '11px'; swatch.style.height = '11px'; swatch.style.margin = '0 4px';
        swatch.style.background = '#f4f4f4'; swatch.style.borderColor = '#1e1e1e'; swatch.style.borderWidth = '1.5px';
      } else if (t.shape === 'ground') {
        swatch.style.border = 'none'; swatch.style.background = 'transparent';
        swatch.textContent = '⏚'; swatch.style.color = t.color; swatch.style.fontSize = '16px'; swatch.style.lineHeight = '18px'; swatch.style.textAlign = 'center';
      } else if (t.shape === 'wire') {
        swatch.style.width = '2px'; swatch.style.borderRadius = '0';
        swatch.style.border = 'none'; swatch.style.margin = '0 8px';
      } else if (t.shape === 'triangle-down' || t.shape === 'triangle-up') {
        swatch.style.border = 'none'; swatch.style.borderRadius = '0';
        swatch.style.clipPath = t.shape === 'triangle-down'
          ? 'polygon(0 0,100% 0,50% 100%,0 35%)' : 'polygon(0 100%,100% 100%,50% 0,0 65%)';
      }
      item.appendChild(swatch);

      const label = document.createElement('span');
      label.textContent = t.label;
      item.appendChild(label);

      // Drag it onto the canvas (mouse, finger or pen), or tap it to add it in the middle
      item.addEventListener('pointerdown', e => this._paletteDrag(e, t, item));
      item.addEventListener('click', () => {
        if (this._paletteDragged) { this._paletteDragged = false; return; }   // that was a drop, not a tap
        this.canvas.addNode(t);
      });

      this.paletteEl.appendChild(item);
    }

    // PQS §6.2: a Pauli box, a folded box that knows its Pauli string (PauliBox.js)
    const pauli = document.createElement('div');
    pauli.className = 'palette-item';
    pauli.title = 'PQS §6.2: plug ⟨k| into its first output (the outcome) to get the Pauli projector ½(I + (−1)ᵏP). Rename it to change the string; U unfolds it';
    const sw = document.createElement('div');
    sw.className = 'swatch palette-pauli'; sw.textContent = 'P';
    pauli.append(sw, Object.assign(document.createElement('span'), { textContent: 'Pauli box (PQS)' }));
    const pauliType = { addTo: (x, y) => this.canvas.addPauliBox(x, y) };
    pauli.addEventListener('pointerdown', e => this._paletteDrag(e, pauliType, pauli));
    pauli.addEventListener('click', () => {
      if (this._paletteDragged) { this._paletteDragged = false; return; }
      this.canvas.addPauliBox();
    });
    this.paletteEl.appendChild(pauli);

    this.canvasWrap.appendChild(this.paletteEl);
  }

  /**
   * Drag a Components item onto the canvas with pointer events (HTML drag and
   * drop does not work with a finger): a ghost follows the pointer, and
   * dropping it over the canvas adds the piece there.
   */
  _paletteDrag(e, type, item) {
    if (e.button !== 0 || e.isPrimary === false) return;
    const sx0 = e.clientX, sy0 = e.clientY;
    let ghost = null;
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!ghost && Math.hypot(ev.clientX - sx0, ev.clientY - sy0) < 6) return;
      if (!ghost) {
        ghost = item.cloneNode(true);
        ghost.classList.add('palette-ghost');
        document.body.appendChild(ghost);
      }
      ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!ghost) return;                                   // a tap: the click adds it
      ghost.remove();
      this._paletteDragged = true;
      setTimeout(() => { this._paletteDragged = false; }, 0);
      if (ev.type === 'pointercancel') return;
      const rect = this.canvas.canvas.getBoundingClientRect();
      const sx = ev.clientX - rect.left, sy = ev.clientY - rect.top;
      if (sx < 0 || sy < 0 || sx > rect.width || sy > rect.height) return;
      const wc = this.canvas._screenToWorld(sx, sy);
      if (type.addTo) type.addTo(wc.x, wc.y); else this.canvas.addNode(type, wc.x, wc.y);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  _togglePalette() {
    this.paletteEl.classList.toggle('open');
  }

  /* ---- A mix or superposition, drawn as PQP writes it (read-only; js/editors/DiagramEditor/SumPicture.js) ----
     The canvas keeps its diagram behind the picture (currentDocId is unchanged), but takes
     no input while the picture covers it, and the panel saves the mix's id. */

  /** Show the sum `sum` in place of the canvas. */
  _showSum(sum) {
    if (this._sum === sum) { this._renderSum(); return; }
    this._leaveSum(true);
    this._sum = sum;
    this._onSumChange = () => {           // its terms' diagrams update on the same change: draw after them
      if (this._sumFrame) return;
      this._sumFrame = requestAnimationFrame(() => { this._sumFrame = 0; this._renderSum(); this._refreshDerivedNote(); });
    };
    sum.onChange(this._onSumChange);
    if (!this.sumViewEl) {
      this.sumViewEl = document.createElement('div');
      this.sumViewEl.className = 'sum-picture';
      this.canvasWrap.appendChild(this.sumViewEl);
    }
    this.sumViewEl.hidden = false;
    this.canvasWrap.classList.add('showing-sum');
    if (this.canvasWrap.contains(document.activeElement)) document.activeElement.blur();   // no keys reach the diagram behind it
    for (const e of this._diagramOnlyFields()) e.hidden = true;
    this._renderSum();
    this._refreshRenameBtn();
    this._refreshDerivedNote();
  }

  /** The bar's fields that belong to a diagram (hidden while a mix is shown). */
  _diagramOnlyFields() {
    return [this._sumLabEl, this._structLabEl, this._arcLabEl, this._exportBtnEl, this.orderSelectEl && this.orderSelectEl.parentElement].filter(Boolean);
  }

  /** Back to the canvas. */
  _leaveSum(quiet = false) {
    if (!this._sum) return;
    this._sum.offChange(this._onSumChange);
    if (this._sumFrame) cancelAnimationFrame(this._sumFrame);
    this._sumFrame = 0;
    this._sum = null;
    if (this.sumViewEl) { this.sumViewEl.hidden = true; this.sumViewEl.innerHTML = ''; }
    this.canvasWrap.classList.remove('showing-sum');
    for (const e of this._diagramOnlyFields()) e.hidden = false;
    if (!quiet) { this._refreshRenameBtn(); this._refreshDerivedNote(); }
  }

  _renderSum() {
    if (!this._sum || !this.sumViewEl) return;
    const h = this.canvasWrap.clientHeight || 300, w = this.canvasWrap.clientWidth || 400;
    // a term fits the panel's height, and in a narrow panel its width (with room for the weight)
    renderSumPicture(this.sumViewEl, this._sum, { orientation: this.canvas.orientation, height: Math.round(Math.min(h * 0.6, (w - 90) / 0.85)) });
  }

  onResize() {
    if (this.canvas) this.canvas.resize();
    if (this._sum) this._renderSum();
  }

  destroy() {
    this._leaveSum(true);
    DocumentStore.offListChange(this._onStoreChange);
    Session.offChange(this._onSessionRename);
    window.removeEventListener('qpp:show-circuit', this._onShowCircuit);
    if (this.canvas) this.canvas.destroy();
    this.el.remove();
  }
}

/**
 * CircuitEditor — Quirk-style circuit editor (no tool modes).
 *
 *   - Drag a gate from the palette onto a wire: onto a step to add it there,
 *     or into the gap between steps to insert a new step. An occupied cell
 *     is replaced.
 *   - Drag a placed gate to move it; drag it off the circuit to remove it.
 *   - Click a gate or a qubit label to select it; Shift/⌘-click adds a gate,
 *     dragging a box over empty space selects the gates in it, ⌘A selects
 *     them all; 🗑 / Delete removes the selection. The Numbers Editor shows
 *     the matrix of the selected gates (qpp:selection).
 *   - ⌘C / ⌘X copies / cuts the selected gates (a control or swap brings the
 *     rest of its step); ⌘V pastes them as new steps after the selection,
 *     from its top qubit — or, with nothing selected, at the end on the
 *     qubits they came from. The clipboard is shared, so they can go into
 *     another circuit.
 *   - The inspector shows the selection; Z(θ) and X(θ) take a phase, Ry(θ) an angle.
 *   - Each wire end has a picker for its input state / output effect (or ⏚).
 *   - M measures a qubit: from there on its wire is classical (drawn double),
 *     and only controls may sit on it — they make their step classically
 *     controlled. The circuit is then a quantum process, drawn doubled.
 *   - π (bookmark): drag it between two steps to mark the state there, π_n
 *     (after n steps; π₀ is the inputs). Click a bookmark's tab to show its
 *     state in the Amplitude Viewer and the Numbers Editor (click again: the
 *     output); drag the tab to move it, off the circuit to remove it.
 *   - G groups the steps the selected gates are in (first to last) into one
 *     labeled gate, drawn collapsed as a single box; click it to select the
 *     group (the Numbers Editor shows its matrix), double-click to expand
 *     and edit it (a bracket under the wires marks it; ⊟ collapses it).
 *     The label is edited in the inspector; Shift+G ungroups.
 *     A group covers only its qubits: drop a control beside it (on another
 *     qubit) to control the group — every gate in it — drawn as one dot
 *     linked to the box; drop any other gate beside it to run alongside.
 *   - The circuit wraps to the panel's width and scrolls up and down: each
 *     band below the first carries on the circuit (a dashed rule, "continued
 *     ↓", the qubit labels again, and arrowheads where the wires leave a band
 *     and come back in the next)
 *   - QFT and QFT† (palette): drop one on a wire and it covers that qubit and
 *     the ones below it — a collapsed group of H, controlled-phase and swap
 *     gates (expand it to see them). Drag the grip on its bottom edge, or
 *     use − / + in the inspector, to make it any number of qubits.
 *   - Readout (on unless turned off; exported too, as an option): past each output picker, the chance of
 *     measuring 1 on that wire (hover: P(0), P(1), its Bloch vector, and whether
 *     it is pure or entangled), of the state the circuit makes from its inputs;
 *     with an open input it is a map, so a dash.
 *   - Registers: click a qubit label, shift-click another, ▭ Register: a labeled
 *     box round those wires, read out as one number (a histogram of its values).
 *     Click its name tab to select it: rename it in the inspector, 🗑 removes it.
 *   - ▯ Slice (palette): drop it on a step to highlight that layer of gates, or
 *     ▯ Slice in the inspector for the selected gates' steps. Drag its tab to
 *     move it, its ◂ ▸ grips to cover more steps, off the circuit to remove it;
 *     click it to see its steps' matrices and their product in the Numbers Editor.
 *   - View: Circuit (time →) or Algebraic (time ←, reads like the formula).
 *   - ⊗ order: the document's tensor order (see IR.TENSOR_ORDERS).
 *
 * Every circuit keeps a generated PQP diagram (CircuitDiagramLink); the
 * Diagram button shows it in a Diagram Editor and links a Dirac editor.
 */
import { renameButton, renameInPlace, renameBlockedBy } from '../../ui/InlineRename.js';
import { namesUsedBy } from '../../core/ExerciseGrader.js';
import Session from '../../../core/js/workbooks/WorkbookSession.js';
import { latexToUnicode } from '../../core/LatexSymbols.js';
import CircuitDocument, { MAX_QUBITS, copyCells, MACROS } from './CircuitDocument.js';
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { derivedDiagram } from './CircuitDiagramLink.js';
import { follow as followDiagram, setReading, copyReading } from './DiagramCircuitLink.js';
import { READINGS, chanceText, scalarText } from '../../core/DiagramToCircuit.js';
import { GATES, CONTROL, ANTI_CONTROL, SWAP, MEASURE, IDENTITY, wireKinds, readoutOf, readoutOutcome, registerHeading, percentText, gateText, BOX_NAME } from '../../core/CircuitGates.js';
import Highlight from '../../../core/js/lib/Highlight.js';
import { bookmarkName } from '../Subject.js';
import { exportButton } from '../../../core/js/export/ExportHub.js';
import { toast } from '../../../core/js/ui/Toast.js';
import { circuitSource } from '../../export/Sources.js';

const PALETTE = [
  { gate: 'H' }, { gate: 'X' }, { gate: 'Y' }, { gate: 'Z' },
  { gate: 'S' }, { gate: 'Sdg' }, { gate: 'T' }, { gate: 'Tdg' },
  // Z(θ) starts at π/8 (π/4 is T, already on the palette); its angle, like X(θ)'s and R_y(θ)'s, is set in the inspector
  { gate: 'P', param: 'π/8' }, { gate: 'XP', param: 'π/4' }, { gate: 'RY', param: 'π/3' }, { gate: 'BOX', param: BOX_NAME }, { gate: IDENTITY },
  { gate: CONTROL }, { gate: ANTI_CONTROL }, { gate: SWAP }, { gate: MEASURE },
];
const TITLES = {
  H: 'Hadamard', X: 'Pauli X (X spider, phase π)', Y: 'Pauli Y', Z: 'Pauli Z (Z spider, phase π)',
  S: 'S = Z(π/2)', Sdg: 'S† = Z(−π/2)', T: 'T = Z(π/4)', Tdg: 'T† = Z(−π/4)',
  P: 'Z-phase gate Z(θ) = diag(1, e^{iθ}), a Z spider. It starts at π/8; set θ in the inspector (π/4 is T, π/2 is S)', XP: 'X-phase gate — an X spider',
  BOX: 'Named box U: a one-qubit gate known only by its name, like PQP’s box f — name it in the inspector. U†, Uᵀ and U* are the same box turned (adjoint, transpose, conjugate). It has no matrix, so it is checked with random values for it',
  RY: 'Y rotation R_y(θ) = [[cos θ/2, −sin θ/2], [sin θ/2, cos θ/2]] — real; controlled, onto a qubit in |0⟩, it sets a probability sin²(θ/2) (a channel of any strength)',
  [CONTROL]: 'Control: conditions every gate in its step on |1⟩',
  [ANTI_CONTROL]: 'Anti-control: conditions every gate in its step on |0⟩',
  [SWAP]: 'Swap: put two in one step',
  [IDENTITY]: 'Identity I: a placeholder that does nothing — it holds a place on a wire, or keeps a step that would otherwise be empty',
  [MEASURE]: 'Measure in the computational basis: the wire becomes classical (only controls can follow on it)',
};
const STATE_LABELS = { open: 'open', 0: '|0⟩', 1: '|1⟩', '+': '|+⟩', '-': '|−⟩', '+i': '|+i⟩', '-i': '|−i⟩', T: '|T⟩' };
const EFFECT_LABELS = { open: 'open', 0: '⟨0|', 1: '⟨1|', '+': '⟨+|', '-': '⟨−|', discard: '⏚' };
const CLASSICAL_OUT_LABELS = { open: 'open', 0: '0', 1: '1', discard: '⏚' };   // a bit: read, post-select, or delete
const METER = '<svg viewBox="0 0 24 16" width="22" height="15"><path d="M3 14 A9 9 0 0 1 21 14" fill="none" stroke="#1e1e1e" stroke-width="2"/><line x1="12" y1="14" x2="18" y2="4" stroke="#1e1e1e" stroke-width="2"/></svg>';

// Layout (circuit frame: time →; the Algebraic view mirrors it horizontally)
const DT = 58, DQ = 56, LEFT = 112, RIGHT_BASE = 84, TOP = 30, GATE = 38, DRAG_THRESHOLD = 4, BAND_GAP = 26;
/** The readouts at the ends of the wires: how far right of the output pickers they start, and how wide they are. */
const READOUT_X = 78, READOUT_W = 104;
const SLICE_DRAGS = new Set(['new-slice', 'slice', 'slice-start', 'slice-end']);
const SLICE_TITLE = 'Slice ▯: drag it onto a step to highlight that layer of gates (drag its ◂ ▸ grips to cover more steps) — click it to see its matrix, step by step, in the Numbers Editor';
/** Copied gates, shared by every Circuit Editor (so they can be pasted into another circuit). */
let clipboard = null;

const BOOKMARK_TITLE = 'Bookmark π: drag it between two steps to mark the state there (πₙ: after n steps) — see it in the Amplitude Viewer and the Numbers Editor';

export default class CircuitEditor {
  static get typeName() { return 'Circuit Editor'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.container = containerEl;
    this.selection = null;      // { kind:'cells', cells: [{t, q}, …] } | { kind:'qubit', q }
    this.orientation = st.orientation === 'algebraic' ? 'algebraic' : 'circuit';
    this.showReadout = st.readout !== false;   // the readouts at the ends of the wires (on unless turned off)
    this.drag = null;

    this.el = document.createElement('div');
    this.el.className = 'circuit-editor';
    this.container.appendChild(this.el);
    this._buildToolbar();
    this._buildDocBar();
    this._buildReadingBar();
    this._buildStage();
    this._offHighlight = Highlight.on(h => this._onHighlight(h));

    let doc = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0];
    if (!doc) doc = DocumentStore.add(CircuitDocument.fresh('Circuit 1', 2));
    this._onDocChange = () => this.render();
    this._setDoc(doc);

    this._onStoreChange = () => this._refreshDocSelect();
    DocumentStore.onListChange(this._onStoreChange);
    // whether ✎ is allowed depends on the open workbook (an exercise's documents keep their names)
    this._onSessionRename = () => this._refreshRenameBtn();
    Session.onChange(this._onSessionRename);
    window.addEventListener('pointermove', this._mm = e => this._onMouseMove(e));
    window.addEventListener('pointerup', this._mu = e => this._onMouseUp(e)); window.addEventListener('pointercancel', this._mu);
  }

  /* ---------------- Documents ---------------- */

  /** Panel state for workbooks. */
  getState() { return { docId: this.doc && this.doc.id, orientation: this.orientation, ...(this.showReadout ? {} : { readout: false }) }; }

  _setDoc(doc) {
    if (this.doc) { this.doc.offChange(this._onDocChange); this.selection = null; this._announceSelection(); }
    this.doc = doc;
    this.doc.onChange(this._onDocChange);
    this.selection = null;
    derivedDiagram(doc);                   // make sure its diagram exists and follows it
    if (doc.fromDiagram) followDiagram(doc);  // a reading of a diagram: it follows the diagram
    this._refreshDocSelect();
    this.render();
  }

  /** ✎ is off for a circuit the open exercise refers to by name. */
  _refreshRenameBtn() {
    if (!this.renameBtn) return;
    const why = this.doc && renameBlockedBy(Session.current.exercise, this.doc.name, namesUsedBy);
    this.renameBtn.disabled = !!why;
    this.renameBtn.title = why || 'Rename this circuit (its diagram follows)';
  }

  _refreshDocSelect() {
    const sel = this.docSelectEl;
    sel.innerHTML = '';
    for (const d of DocumentStore.list('circuit')) {
      const o = document.createElement('option'); o.value = d.id; o.textContent = d.name; sel.appendChild(o);
    }
    if (this.doc) sel.value = this.doc.id;
    this._refreshRenameBtn();
  }

  _newCircuit() {
    const n = DocumentStore.list('circuit').length + 1;
    const c = DocumentStore.add(CircuitDocument.fresh(`Circuit ${n}`, 2));
    this._setDoc(c);
    this._rename(true);
  }

  /** Name (a new circuit) or rename this one, in place of the circuit menu. Its diagram follows. */
  _rename(isNew = false) {
    const c = this.doc;
    if (!c || renameBlockedBy(Session.current.exercise, c.name, namesUsedBy)) return;
    renameInPlace(this.docSelectEl, { value: c.name, kind: 'circuit', select: isNew,
      taken: n => DocumentStore.list('circuit').some(d => d !== c && d.name === n),
      onCommit: n => { c.rename(n); DocumentStore.notifyListChange(); this._refreshDocSelect(); } });
  }

  /** Show this circuit's diagram in a Diagram Editor and link a Dirac editor to it. */
  _showDiagram() {
    const d = derivedDiagram(this.doc);
    window.dispatchEvent(new CustomEvent('qpp:show-circuit', { detail: {
      circuitId: this.doc.id, diagramId: d.id, orientation: this.orientation,
    } }));
  }

  /* ---------------- Building the UI ---------------- */

  _buildToolbar() {
    const bar = document.createElement('div');
    bar.className = 'diagram-toolbar circuit-toolbar';
    const group = document.createElement('div');
    group.className = 'tool-group';
    for (const cell of PALETTE) {
      const b = document.createElement('button');
      b.className = 'diagram-tool-btn circuit-palette-btn';
      b.dataset.gate = cell.gate;
      b.title = `${TITLES[cell.gate]} — drag onto a wire`;
      b.appendChild(this._cellFace(cell));
      b.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'new', cell }));
      group.appendChild(b);
    }
    // gates made of gates: QFT, QFT†
    for (const [kind, m] of Object.entries(MACROS)) {
      const b = document.createElement('button');
      b.className = 'diagram-tool-btn circuit-palette-btn';
      b.dataset.gate = kind;
      b.title = `${m.title} — drag onto a wire: it covers that qubit and the ones below (resize it afterwards)`;
      b.appendChild(this._macroFace(m.label));
      b.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'new-macro', macro: kind }));
      group.appendChild(b);
    }
    bar.appendChild(group);
    // markers, not gates: the bookmark π and the slice ▯
    const marks = document.createElement('div');
    marks.className = 'tool-group';
    const bm = document.createElement('button');
    bm.className = 'diagram-tool-btn circuit-palette-btn';
    bm.dataset.gate = 'bookmark';
    bm.title = BOOKMARK_TITLE;
    bm.appendChild(this._bookmarkFace('π'));
    bm.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'new-bookmark' }));
    marks.appendChild(bm);
    const sb = document.createElement('button');
    sb.className = 'diagram-tool-btn circuit-palette-btn';
    sb.dataset.gate = 'slice';
    sb.title = SLICE_TITLE;
    sb.appendChild(this._sliceFace('▯'));
    sb.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'new-slice' }));
    marks.appendChild(sb);
    bar.appendChild(marks);

    const util = document.createElement('div');
    util.className = 'tool-group';
    const trash = document.createElement('button');
    trash.className = 'diagram-tool-btn';
    trash.title = 'Delete selected (Del)';
    trash.textContent = '🗑';
    trash.addEventListener('click', () => this.deleteSelected());
    util.appendChild(trash);
    bar.appendChild(util);
    // On a touch screen (css/touch.css shows .touch-only): what the keyboard does elsewhere
    const touch = document.createElement('div'); touch.className = 'tool-group touch-only';
    const tb = (text, title, fn) => { const b = document.createElement('button'); b.className = 'diagram-tool-btn touch-only'; b.textContent = text; b.title = title; b.addEventListener('click', fn); touch.appendChild(b); return b; };
    tb('↶', 'Undo', () => { if (!this.doc.undo()) this._toast('Nothing to undo'); });
    tb('↷', 'Redo', () => { if (!this.doc.redo()) this._toast('Nothing to redo'); });
    const more = tb('⊕', 'Select more: while on, a tap adds to the selection, like Shift-click', () => {
      this.addMode = !this.addMode; more.classList.toggle('active', this.addMode);
    });
    tb('▣', 'Select every gate', () => this._selectCells(this.doc.columns.flatMap((col, t) => col.map((c, q) => (c ? { t, q } : null)).filter(Boolean))));
    bar.appendChild(touch);
    this.el.appendChild(bar);
  }

  _buildDocBar() {
    const bar = document.createElement('div');
    bar.className = 'diagram-toolbar doc-bar';
    const add = (...els) => els.forEach(e => bar.appendChild(e));
    const span = (text, cls = '') => { const s = document.createElement('span'); s.textContent = text; s.className = cls; return s; };
    const button = (text, title, fn) => {
      const b = document.createElement('button');
      b.className = 'diagram-tool-btn circuit-text-btn'; b.textContent = text; b.title = title;
      b.addEventListener('click', fn); return b;
    };
    const select = (options, title, fn) => {
      const s = document.createElement('select');
      s.className = 'editor-type-select'; s.title = title;
      for (const [v, t] of options) { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); }
      s.addEventListener('change', () => fn(s.value));
      return s;
    };

    this.docSelectEl = select([], 'Circuit', id => { const d = DocumentStore.get(id); if (d) this._setDoc(d); });
    this.viewSelectEl = select([['circuit', 'Circuit (time →)'], ['algebraic', 'Algebraic (time ←)']],
      'Which way time flows (drawing only)', v => { this.orientation = v; this.render(); });
    this.orderSelectEl = select([['big-endian', 'Top wire first (N&C)'], ['little-endian', 'Top wire last (Qiskit)']],
      'Which qubit is the first tensor factor / leftmost ket digit', v => this.doc.setTensorOrder(v));
    this.controlSelectEl = select([['box', 'Box'], ['hbox', 'H-box (PQS)']],
      'How ◇ Diagram draws gates with several controls (CCZ, Toffoli, controlled S, …): one box with the matrix, or Z spiders on an H-box (PQS (10.14))',
      v => this.doc.setControlStyle(v));

    const viewLab = span('View', 'diagram-bar-field'); viewLab.appendChild(this.viewSelectEl);
    const orderLab = span('⊗ order', 'diagram-bar-field'); orderLab.appendChild(this.orderSelectEl);
    const controlLab = span('Controls', 'diagram-bar-field'); controlLab.appendChild(this.controlSelectEl);
    this.renameBtn = renameButton({ title: 'Rename this circuit (its diagram follows)', onClick: () => this._rename() });
    add(span('Circuit:', 'circuit-dim'), this.docSelectEl, this.renameBtn,
      button('＋ New', 'Create a new circuit (then name it)', () => this._newCircuit()),
      button('＋ Qubit', 'Add a qubit (wire)', () => this._addQubit()),
      viewLab, orderLab, controlLab, this._readoutToggle(),
      button('◇ Diagram', 'Show the PQP diagram of this circuit and link the Dirac editor', () => this._showDiagram()),
      exportButton(() => circuitSource(this), { title: 'Export this circuit — PNG, JPEG, PDF, Quantikz or TikZ (opens Export Options)' }));

    this.inspectorEl = document.createElement('div');
    this.inspectorEl.className = 'diagram-inspector';
    this.inspTextEl = span('', 'insp-type');
    this.inspParamWrap = document.createElement('label');
    this.inspParamWrap.className = 'insp-field';
    this._inspParamName = document.createTextNode('Phase');
    this.inspParamWrap.append(this._inspParamName);
    this.inspParamEl = document.createElement('input');
    this.inspParamEl.type = 'text'; this.inspParamEl.spellcheck = false;
    this.inspParamEl.placeholder = 'π/4, \\pi/2, \\alpha, …';
    this.inspParamEl.title = 'Phase. You can type LaTeX: \\pi/4 → π/4, \\alpha → α, \\frac{\\pi}{2} → π/2';
    this.inspParamEl.addEventListener('change', () => {
      const v = latexToUnicode(this.inspParamEl.value.trim());
      this.inspParamEl.value = v;
      this._setParam(v);
    });
    this.inspParamEl.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { this.inspParamEl.blur(); this.stageWrap.focus({ preventScroll: true }); }
    });
    this.inspParamWrap.appendChild(this.inspParamEl);
    // a group: its label, expand / collapse, ungroup; a selection of gates: Group
    this.inspGroupWrap = document.createElement('span');
    this.inspGroupWrap.className = 'insp-field circuit-group-insp';
    const gl = document.createElement('label'); gl.className = 'insp-field'; gl.append('Label');
    this.inspGroupLabel = document.createElement('input');
    this.inspGroupLabel.type = 'text'; this.inspGroupLabel.spellcheck = false; this.inspGroupLabel.size = 10;
    this.inspGroupLabel.title = 'The group’s label (LaTeX such as \\psi works)';
    this.inspGroupLabel.addEventListener('change', () => {
      const g = this._selectedGroup(), v = latexToUnicode(this.inspGroupLabel.value.trim());
      if (g && v) this.doc.renameGroup(g.id, v);
    });
    this.inspGroupLabel.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { this.inspGroupLabel.blur(); this.stageWrap.focus({ preventScroll: true }); }
    });
    gl.appendChild(this.inspGroupLabel);
    const small = (text, title, fn) => { const b = document.createElement('button'); b.className = 'diagram-tool-btn circuit-text-btn'; b.textContent = text; b.title = title; b.addEventListener('click', fn); return b; };
    this.inspGroupFold = small('⊞ Expand', 'Expand or collapse the group', () => { const g = this._selectedGroup(); if (g) this.doc.setCollapsed(g.id, !g.collapsed); });
    // a QFT's size: − n +
    this.inspMacroWrap = document.createElement('span');
    this.inspMacroWrap.className = 'insp-field circuit-macro-size';
    this.inspMacroWrap.append('Qubits');
    const step = (text, title, dk) => small(text, title, () => {
      const g = this._selectedGroup();
      if (!g || !g.macro) return;
      try { this._typed(() => this.doc.resizeMacro(g.id, g.macro.n + dk)); } catch (err) { this._toast(err.message); }
    });
    this.inspMacroN = document.createElement('span'); this.inspMacroN.className = 'circuit-macro-n';
    this.inspMacroWrap.append(step('−', 'One qubit fewer', -1), this.inspMacroN, step('+', 'One qubit more (adds a wire if needed)', +1));
    this.inspGroupWrap.append(gl, this.inspMacroWrap, this.inspGroupFold, small('Ungroup', 'Ungroup (Shift+G)', () => this.ungroupSelected()));
    this.inspGroupBtn = small('▭ Group', 'Group the steps of the selected gates into one gate (G)', () => this.groupSelected());
    // a slice from the selected gates' steps; a register from the selected wires
    this.inspSliceBtn = small('▯ Slice', 'Highlight the steps of the selected gates as a slice (a layer: its matrix, step by step, is in the Numbers Editor)', () => this.sliceSelected());
    this.inspRegisterBtn = small('▭ Register', 'Name the selected wires as a register: a labeled box round them, read out as one number', () => this.registerSelected());
    // a register's or a slice's name, and removing it
    this.inspNameWrap = document.createElement('label'); this.inspNameWrap.className = 'insp-field'; this.inspNameWrap.append('Name');
    this.inspNameEl = document.createElement('input');
    this.inspNameEl.type = 'text'; this.inspNameEl.spellcheck = false; this.inspNameEl.size = 8;
    this.inspNameEl.title = 'Its name (LaTeX such as \\psi works)';
    this.inspNameEl.addEventListener('change', () => {
      const v = latexToUnicode(this.inspNameEl.value.trim()), s = this.selection;
      if (!v || !s) return;
      if (s.kind === 'register') this.doc.renameRegister(s.id, v);
      if (s.kind === 'slice') this.doc.renameSlice(s.id, v);
    });
    this.inspNameEl.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { this.inspNameEl.blur(); this.stageWrap.focus({ preventScroll: true }); }
    });
    this.inspNameWrap.appendChild(this.inspNameEl);
    this.inspRemoveBtn = small('Remove', 'Remove it (the wires and gates stay)', () => this.deleteSelected());
    this.inspectorEl.append(this.inspTextEl, this.inspParamWrap, this.inspGroupWrap, this.inspGroupBtn, this.inspSliceBtn, this.inspRegisterBtn, this.inspNameWrap, this.inspRemoveBtn);
    bar.appendChild(this.inspectorEl);
    this.el.appendChild(bar);
  }

  /** The Readout switch: the chance of |1⟩ at the end of each wire, and each register's values. */
  _readoutToggle() {
    const lab = document.createElement('label');
    lab.className = 'diagram-bar-field circuit-readout-toggle';
    lab.title = 'Readout: at the end of each wire, the probability of measuring 1 there (of its effect ⟨0|, ⟨+|, … when its output is one); for a register, the probability of each of its values (with every input set)';
    const box = document.createElement('input'); box.type = 'checkbox'; box.checked = this.showReadout;
    box.addEventListener('change', () => { this.showReadout = box.checked; this.render(); });
    this.readoutBox = box;
    lab.append(box, ' Readout');
    return lab;
  }

  /** A reading of a diagram (DiagramCircuitLink): which diagram, how it is read, and what the reading means. */
  _buildReadingBar() {
    const bar = document.createElement('div');
    bar.className = 'circuit-reading-bar';
    bar.hidden = true;
    const lab = document.createElement('span'); lab.className = 'circuit-dim';
    this.readingFromEl = lab;
    this.readingSelectEl = document.createElement('select');
    this.readingSelectEl.className = 'editor-type-select';
    for (const [v, r] of Object.entries(READINGS)) { const o = document.createElement('option'); o.value = v; o.textContent = r.label; o.title = r.title; this.readingSelectEl.appendChild(o); }
    this.readingSelectEl.addEventListener('change', () => setReading(this.doc, this.readingSelectEl.value));
    this.readingTextEl = document.createElement('span'); this.readingTextEl.className = 'circuit-reading-text';
    const copy = document.createElement('button');
    copy.className = 'diagram-tool-btn circuit-text-btn'; copy.textContent = 'Copy to edit';
    copy.title = 'This circuit is read again from its diagram whenever the diagram changes, so edits here do not last: make an ordinary circuit of it to edit';
    copy.addEventListener('click', () => { const c = copyReading(this.doc); this._setDoc(c); });
    bar.append(lab, this.readingSelectEl, copy, this.readingTextEl);
    this.readingBarEl = bar;
    this.el.appendChild(bar);
  }

  _renderReadingBar() {
    const doc = this.doc, bar = this.readingBarEl;
    if (!bar) return;
    const diagram = doc && doc.fromDiagram ? DocumentStore.get(doc.fromDiagram) : null;
    bar.hidden = !doc || !doc.fromDiagram;
    if (bar.hidden) return;
    this.readingFromEl.textContent = `Read from diagram “${diagram ? diagram.name : '?'}”:`;
    this.readingSelectEl.value = doc.reading;
    this.readingSelectEl.title = READINGS[doc.reading].title;
    const info = doc.readingInfo || {};
    this.readingTextEl.textContent = readingText(info, doc);
    this.readingTextEl.title = info.result ? info.result.notes.join('\n') : '';
    this.readingTextEl.classList.toggle('bad', !!info.why || (info.check && info.check.status === 'fail'));
  }

  _buildStage() {
    this.stageWrap = document.createElement('div');
    this.stageWrap.className = 'circuit-stage-wrap';
    this.stageWrap.tabIndex = 0;
    this.stageWrap.addEventListener('keydown', e => this._onKeyDown(e));
    this.stageWrap.addEventListener('pointerdown', e => {
      if (e.target === this.stageWrap || e.target === this.stage || e.target.tagName === 'svg' || e.target.tagName === 'line' || e.target.tagName === 'rect') {
        this._startMarquee(e);
      }
    });
    // it wraps to the panel's width: lay it out again when that changes
    if (typeof ResizeObserver !== 'undefined') { this._ro = new ResizeObserver(() => this.onResize()); this._ro.observe(this.stageWrap); }
    this.stage = document.createElement('div');
    this.stage.className = 'circuit-stage';
    this.stageWrap.appendChild(this.stage);
    this.el.appendChild(this.stageWrap);
  }

  /** The visual face of a cell (gate box, control dot, …). */
  _cellFace(cell) {
    const f = document.createElement('div');
    if (cell.gate === CONTROL) { f.className = 'cg-ctrl'; return f; }
    if (cell.gate === ANTI_CONTROL) { f.className = 'cg-actrl'; return f; }
    if (cell.gate === SWAP) { f.className = 'cg-swap'; f.textContent = '×'; return f; }
    if (cell.gate === MEASURE) { f.className = 'cg-gate cg-m'; f.innerHTML = METER; return f; }
    if (cell.gate === IDENTITY) { f.className = 'cg-gate cg-id'; f.textContent = 'I'; return f; }
    const g = GATES[cell.gate];
    const family = cell.gate === 'H' ? 'h' : g.zx.named ? 'box' : g.zx.spider === 'x' ? 'x' : g.zx.spider === 'z' ? 'z' : 'y';
    f.className = `cg-gate cg-${family}`;
    f.textContent = gateText(cell);
    return f;
  }

  /** A QFT / QFT† face (palette, dragging). */
  _macroFace(text) {
    const f = document.createElement('div');
    f.className = 'cg-gate cg-macro';
    f.textContent = text;
    return f;
  }

  /** A bookmark's tab. */
  _bookmarkFace(text) {
    const f = document.createElement('div');
    f.className = 'cg-bookmark';
    f.textContent = text;
    return f;
  }

  /** A slice's tab (palette, dragging). */
  _sliceFace(text) {
    const f = document.createElement('div');
    f.className = 'cg-slice';
    f.textContent = text;
    return f;
  }

  /* ---------------- Rendering ---------------- */

  /**
   * Layout, in the circuit frame (time →; the Algebraic view mirrors it).
   * The steps are laid out in slots: one per step, except that a collapsed
   * group takes one slot (wide enough for its label); then an empty slot to
   * drop into. The slots fill the panel's width and wrap: each band below
   * the first carries on the circuit, all its wires again (wrap: false lays
   * it out on one line; steps: N wraps after every N slots — both for export).
   */
  _geom({ wrap = true, steps = null, readout = null, trim = false, breaksAt = null } = {}) {
    const doc = this.doc, len = doc.columns.length, n = doc.nQubits;
    const byCount = Number.isInteger(steps) && steps > 0;
    // the readouts need room past the output pickers (on screen when shown; in an export when asked for)
    const withReadout = readout === null ? this.showReadout && wrap && !byCount : !!readout;
    const RIGHT = withReadout ? RIGHT_BASE + READOUT_X - 4 + READOUT_W : RIGHT_BASE;
    const avail = wrap && !byCount && this.stageWrap ? Math.max(LEFT + DT + RIGHT, this.stageWrap.clientWidth - 24) : Infinity;
    const limit = avail - 28;                // room for the arrowheads; only the last band needs room for the output pickers
    const slots = [], bandEnd = [];
    let x = LEFT, band = 0, inBand = 0;
    // breaksAt (exports, "as on screen"): the steps that start a new band (as the editor showed it)
    const fixed = breaksAt ? new Set(breaksAt) : null;
    const put = (sl, w) => {
      const full = fixed ? fixed.has(sl.t0) && x > LEFT : byCount ? inBand >= steps && !sl.empty : x + w > limit && x > LEFT;
      if (full) { bandEnd[band] = x; band++; x = LEFT; inBand = 0; }   // carry on in the next band
      inBand++;
      Object.assign(sl, { x0: x, w, cx: x + w / 2, band });
      slots.push(sl); x += w;
    };
    for (let t = 0; t <= len;) {
      const g = t < len ? doc.groupAt(t) : null;
      if (g && g.collapsed && g.start === t) {
        // the gates beside it are drawn side by side, one sub-slot per step that has any
        const beside = doc.groupBeside(g);
        const ts = [...new Set(beside.map(c => c.t))].sort((a, b) => a - b);
        const w = Math.max(DT, Math.round(7.5 * g.label.length + 30), ts.length * DT);
        const ctl = new Set(doc.groupControls(g).map(c => c.q));
        put({ t0: g.start, t1: g.end, group: g, ctl, besideTs: ts }, w);
        t = g.end + 1;
      } else {
        put({ t0: t, t1: t, group: null, empty: t === len }, DT);
        t++;
      }
    }
    bandEnd[band] = x;
    // the last band also holds the output pickers: what would run under them goes on to one more band
    const tail = slots.filter(sl => sl.band === band);
    if (!fixed && isFinite(avail) && x > avail - RIGHT && tail.length > 1) {
      const over = tail.filter(sl => sl.x0 + sl.w > avail - RIGHT);
      if (over.length < tail.length) {
        bandEnd[band] = Math.max(...tail.filter(sl => !over.includes(sl)).map(sl => sl.x0 + sl.w));
        band++; x = LEFT;
        for (const sl of over) { Object.assign(sl, { x0: x, cx: x + sl.w / 2, band }); x += sl.w; }
        bandEnd[band] = x;
      }
    }
    const bands = band + 1;
    const BAND_H = TOP * 2 + n * DQ, GAP = bands > 1 ? BAND_GAP : 0;
    const bandY = b => b * (BAND_H + GAP);
    const slotOf = t => slots.find(sl => sl.t0 <= t && t <= sl.t1) || slots[slots.length - 1];
    const end = bandEnd[bands - 1];
    // trim (exports): only as wide as the circuit, not the panel
    const W = Math.max(isFinite(avail) && !trim ? avail : 0, ...bandEnd.slice(0, -1).map(e => e + 28), end + RIGHT), H = bands * BAND_H + (bands - 1) * GAP;
    const alg = this.orientation === 'algebraic';
    const boundarySlot = b => slots.find(v => v.t0 === b) || null;
    return {
      n, W, H, alg, slots, slotOf, end, bands, readout: withReadout, RIGHT, readoutX: READOUT_X, readoutW: READOUT_W, DQ, TOP, bandEnd: b => bandEnd[b], bandY, BAND_H, GAP,
      colX: t => slotOf(t).cx,
      /** The band at a y on the stage, and the y within it. */
      bandAt: y => { const b = Math.max(0, Math.min(bands - 1, Math.floor(y / (BAND_H + GAP)))); return { b, ly: y - bandY(b) }; },
      /** The band step t is drawn in, and the top of that band. */
      bandOf: t => slotOf(t).band,
      yOf: t => bandY(slotOf(t).band),
      /** Where a cell is drawn: its step's center, or for one beside a collapsed group, its sub-slot. */
      cellX: (t, q) => {
        const sl = slotOf(t);
        if (!sl.group || !sl.besideTs.length || (q >= sl.group.q0 && q <= sl.group.q1) || sl.ctl.has(q)) return sl.cx;
        const k = sl.besideTs.indexOf(t);
        return sl.x0 + (k + 0.5) * sl.w / sl.besideTs.length;
      },
      /** The x of the boundary before step b (null inside a collapsed group), and its band. */
      boundaryX: b => { const sl = boundarySlot(b); return sl ? sl.x0 : null; },
      boundaryBand: b => { const sl = boundarySlot(b); return sl ? sl.band : 0; },
      /** Is step t inside a collapsed group (and, given q, is that cell drawn as part of the group's box)? */
      hidden: (t, q) => {
        const sl = t < len ? slotOf(t) : null;
        if (!sl || !sl.group) return false;
        return q === undefined || (q >= sl.group.q0 && q <= sl.group.q1) || sl.ctl.has(q);
      },
      /** The y of qubit q's wire — in the band of step t (or band `b`); the first band if neither is given. */
      wireY: (q, t, b) => TOP + q * DQ + DQ / 2 + (b !== undefined ? bandY(b) : t !== undefined ? bandY(slotOf(t).band) : 0),
      X: (cx, w = 0) => (alg ? W - cx - w : cx),          // left edge on screen for a box of width w
    };
  }

  render() {
    const doc = this.doc;
    if (!doc) return;
    this._validateSelection();
    this._renderReadingBar();
    const G = this._geom();
    this._wrapWidth = this.stageWrap.clientWidth;
    this.viewSelectEl.value = this.orientation;
    this.orderSelectEl.value = doc.tensorOrder;
    this.controlSelectEl.value = doc.controlStyle || 'box';
    const st = this.stage;
    st.innerHTML = '';
    st.style.width = G.W + 'px';
    st.style.height = G.H + 'px';

    // Wires and connectors (SVG)
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', G.W); svg.setAttribute('height', G.H);
    const line = (x1, y1, x2, y2, cls) => {
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', G.X(x1)); l.setAttribute('x2', G.X(x2));
      l.setAttribute('y1', y1); l.setAttribute('y2', y2);
      l.setAttribute('class', cls);
      svg.appendChild(l);
    };
    const wireStart = LEFT - 4, wireEnd = G.end + 4;
    const svgEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
    // Bands after the first carry on the circuit: a faint tint on every other one, a dashed rule between them
    for (let b = 0; b < G.bands; b++) {
      if (b % 2) svgEl('rect', { x: 0, y: G.bandY(b), width: G.W, height: G.BAND_H, class: 'cw-band' });
      if (b > 0) {
        const y = G.bandY(b) - G.GAP / 2;
        svgEl('line', { x1: 8, x2: G.W - 8, y1: y, y2: y, class: 'cw-band-rule' });
        const tx = svgEl('text', { x: G.alg ? G.W - 14 : 14, y: y - 4, class: 'cw-band-note', 'text-anchor': G.alg ? 'end' : 'start' });
        tx.textContent = 'continued ↓';
      }
    }
    // A measured wire is classical from its measurement on: drawn as a double line
    const { measuredAt, classicalBefore } = wireKinds(doc);
    const chevron = (x, y) => {                    // where a wire leaves a band, and where it comes back in the next
      const d = G.alg ? -1 : 1;
      svgEl('polyline', { points: `${G.X(x - 5 * d)},${y - 5} ${G.X(x)},${y} ${G.X(x - 5 * d)},${y + 5}`, class: 'cw-cont' });
    };
    for (let b = 0; b < G.bands; b++) {
      const last = b === G.bands - 1;
      const x0 = b === 0 ? wireStart : LEFT - 14, x1 = last ? wireEnd : G.bandEnd(b) + 6;
      for (let q = 0; q < G.n; q++) {
        const y = G.wireY(q, undefined, b), m = measuredAt[q];
        const mb = m >= 0 ? G.bandOf(m) : Infinity;
        if (mb > b) line(x0, y, x1, y, 'cw-wire');
        else if (mb < b) { line(x0, y - 2.5, x1, y - 2.5, 'cw-classical'); line(x0, y + 2.5, x1, y + 2.5, 'cw-classical'); }
        else {
          line(x0, y, G.colX(m), y, 'cw-wire');
          line(G.colX(m), y - 2.5, x1, y - 2.5, 'cw-classical');
          line(G.colX(m), y + 2.5, x1, y + 2.5, 'cw-classical');
        }
        if (!last) chevron(x1 + 6, y);
        if (b > 0) chevron(x0 + 6, y);
      }
    }
    doc.columns.forEach((col, t) => {
      const qs = col.map((c, q) => (c && c.gate !== MEASURE && c.gate !== IDENTITY ? q : -1)).filter(q => q >= 0);
      const linked = col.some(c => c && (c.gate === CONTROL || c.gate === ANTI_CONTROL || c.gate === SWAP));
      if (!linked || qs.length < 2 || G.hidden(t)) return;
      const x = G.colX(t), y0 = G.wireY(Math.min(...qs), t), y1 = G.wireY(Math.max(...qs), t);
      // A classical control's link is classical too (double), as in Quirk
      if (qs.some(q => classicalBefore[t].has(q))) { line(x - 2.5, y0, x - 2.5, y1, 'cw-classical'); line(x + 2.5, y0, x + 2.5, y1, 'cw-classical'); }
      else line(x, y0, x, y1, 'cw-link');
    });
    // A collapsed group's controls: a link from each to the box
    for (const sl of G.slots) {
      if (!sl.group) continue;
      for (const q of sl.ctl) {
        const y = G.wireY(q, sl.t0), edge = q < sl.group.q0 ? G.wireY(sl.group.q0, sl.t0) - GATE / 2 : G.wireY(sl.group.q1, sl.t0) + GATE / 2;
        if (classicalBefore[sl.group.start].has(q)) { line(sl.cx - 2.5, y, sl.cx - 2.5, edge, 'cw-classical'); line(sl.cx + 2.5, y, sl.cx + 2.5, edge, 'cw-classical'); }
        else line(sl.cx, y, sl.cx, edge, 'cw-link');
      }
    }
    // Bookmarks: a dashed line on a step boundary
    for (const b of doc.bookmarks) {
      const bx = G.boundaryX(b);
      const by = G.bandY(G.boundaryBand(b));
      if (bx !== null) line(bx, by + TOP - 6, bx, by + G.BAND_H - 4, 'cw-bookmark' + (doc.shownBookmark === b ? ' shown' : ''));
    }
    // Registers and slices: tinted boxes behind everything
    const under = (tag, attrs) => { const e = svgEl(tag, attrs); svg.insertBefore(e, svg.firstChild); return e; };
    for (const r of doc.registers) {
      const selected = this.selection && this.selection.kind === 'register' && this.selection.id === r.id;
      for (let b = 0; b < G.bands; b++) {
        const last = b === G.bands - 1;
        const x0 = b === 0 ? 4 : LEFT - 30, x1 = last ? wireEnd + (this.showReadout ? READOUT_X + READOUT_W + 4 : 74) : G.bandEnd(b) + 14;
        const y0 = G.wireY(r.q0, undefined, b) - DQ / 2 + 3, y1 = G.wireY(r.q1, undefined, b) + DQ / 2 - 3;
        under('rect', { x: G.X(x0, x1 - x0), y: y0, width: x1 - x0, height: y1 - y0, rx: 8, class: 'cw-register' + (selected ? ' selected' : '') });
      }
    }
    for (const x of doc.slices) {
      const selected = this.selection && this.selection.kind === 'slice' && this.selection.id === x.id;
      for (const part of this._sliceParts(G, x)) {
        under('rect', { x: G.X(part.x0 + 2, part.x1 - part.x0 - 4), y: G.bandY(part.band) + 6, width: part.x1 - part.x0 - 4, height: G.BAND_H - 30, rx: 6,
          class: 'cw-slice' + (selected ? ' selected' : '') });
      }
    }
    st.appendChild(svg);

    const place = (el, cx, cy, w, h) => {
      el.style.left = G.X(cx - w / 2, w) + 'px';
      el.style.top = (cy - h / 2) + 'px';
      el.style.width = w + 'px'; el.style.height = h + 'px';
      st.appendChild(el);
    };

    for (const b of doc.bookmarks) {
      if (G.boundaryX(b) === null) continue;            // inside a collapsed group
      const tab = this._bookmarkFace(bookmarkName(b));
      tab.classList.add('circuit-bookmark');
      tab.dataset.at = b;
      const shown = doc.shownBookmark === b;
      if (shown) tab.classList.add('shown');
      tab.title = `${bookmarkName(b)}: the state ${b === 0 ? 'at the inputs' : `after step${b === 1 ? '' : 's'} ${b === 1 ? '1' : `1–${b}`}`} · click to ${shown ? 'show the output instead' : 'show it in the Amplitude Viewer and the Numbers Editor'} · drag to move, off the circuit to remove`;
      tab.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'bookmark', from: b }));
      place(tab, G.boundaryX(b), G.bandY(G.boundaryBand(b)) + 13, 30, 18);
    }

    // Cells
    doc.columns.forEach((col, t) => col.forEach((cell, q) => {
      if (!cell || G.hidden(t, q)) return;
      const holder = document.createElement('div');
      holder.className = 'circuit-cell';
      holder.dataset.t = t; holder.dataset.q = q;
      const face = this._cellFace(cell);
      holder.appendChild(face);
      if (this._isSelected(t, q)) holder.classList.add('selected');
      holder.title = TITLES[cell.gate];
      holder.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'move', from: { t, q }, cell, add: e.shiftKey || e.metaKey || e.ctrlKey || this.addMode }));
      // hover-linking: this step ↔ its term in Dirac and its nodes in the diagram
      holder.addEventListener('mouseenter', () => Highlight.emit({ circuitId: doc.id, columns: [t], ...this._readNodes([t]) }, 'circuit'));
      holder.addEventListener('mouseleave', () => Highlight.clear('circuit'));
      const w = face.className.startsWith('cg-gate') ? Math.max(GATE, 12 + 7.5 * face.textContent.length) : GATE;
      place(holder, G.cellX(t, q), G.wireY(q, t), w, GATE);
    }));

    this._renderGroups(G, place);

    // Wire ends: input pickers, qubit labels (in every band), output pickers
    this._ends = { in: [], out: [], place, G, x: { in: 38, out: wireEnd + 40 } };          // (the Numbers Editor's tensor colors them: _placeLegMarks)
    for (let q = 0; q < G.n; q++) {
      const y = G.wireY(q);
      place(this._ends.in[q] = this._picker(STATE_LABELS, doc.inputs[q], v => doc.setInput(q, v), `Input of qubit ${q}`),
        38, y, 58, 22);
      for (let b = 0; b < G.bands; b++) {
        const lab = document.createElement('div');
        lab.className = 'circuit-qubit-label' + (b ? ' cont' : '');
        lab.textContent = `q${q}`;
        lab.title = b ? `Qubit ${q}, carried on from the band above (click to select it)` : 'Click to select this qubit (🗑 removes it) · shift-click another to select the wires between (▭ Register names them)';
        const sel = this.selection;
        if (sel && ((sel.kind === 'qubit' && sel.q === q) || (sel.kind === 'qubits' && sel.q0 <= q && q <= sel.q1))) lab.classList.add('selected');
        // Shift-click (or ⊕) another label: the wires between, to name as a register
        lab.addEventListener('pointerdown', e => {
          e.stopPropagation();
          const s = this.selection, add = e.shiftKey || e.metaKey || e.ctrlKey || this.addMode;
          if (add && s && (s.kind === 'qubit' || s.kind === 'qubits')) {
            const a = s.kind === 'qubit' ? s.q : s.anchor;
            this._select(a === q ? { kind: 'qubit', q } : { kind: 'qubits', q0: Math.min(a, q), q1: Math.max(a, q), anchor: a });
          } else this._select({ kind: 'qubit', q });
          this.stageWrap.focus({ preventScroll: true });
        });
        place(lab, b ? 72 : 88, G.wireY(q, undefined, b), 28, 20);
      }
      const classicalEnd = measuredAt[q] >= 0;
      place(this._ends.out[q] = this._picker(classicalEnd ? CLASSICAL_OUT_LABELS : EFFECT_LABELS, doc.outputs[q], v => doc.setOutput(q, v),
        classicalEnd ? `Output of qubit ${q} (classical after its measurement): read the bit, post-select 0 or 1, or delete it ⏚`
          : `Output of qubit ${q} (⏚ discards it)`),
        wireEnd + 40, G.wireY(q, undefined, G.bands - 1), 58, 22);
    }

    this._renderRegisters(G, place, wireEnd);
    this._renderSlices(G, place);
    if (this.showReadout) this._renderReadout(G, place, wireEnd);

    // Hover-linking: a band over the step another view points at
    this.hlBand = document.createElement('div');
    this.hlBand.className = 'circuit-hl-band';
    this.hlBand.hidden = true;
    st.appendChild(this.hlBand);
    this._placeBand(this._hlColumns);
    this._placeLegMarks(this._legMarks);

    // Drop indicator
    this.indicator = document.createElement('div');
    this.indicator.className = 'circuit-drop-indicator';
    this.indicator.hidden = true;
    st.appendChild(this.indicator);
    this._refreshInspector();
    this._announceSelection();
  }

  /** Groups: a collapsed one is a labeled box; an expanded one, a bracket under its steps. */
  _renderGroups(G, place) {
    const doc = this.doc;
    for (const g of doc.groups) {
      const sel = this.selection && this.selection.kind === 'group' && this.selection.id === g.id;
      const steps = g.start === g.end ? `step ${g.start + 1}` : `steps ${g.start + 1}–${g.end + 1}`;
      const columns = Array.from({ length: g.end - g.start + 1 }, (_, k) => g.start + k);
      const hover = el => {
        el.addEventListener('mouseenter', () => Highlight.emit({ circuitId: doc.id, columns, ...this._readNodes(columns) }, 'circuit'));
        el.addEventListener('mouseleave', () => Highlight.clear('circuit'));
      };
      if (g.collapsed) {
        const sl = G.slots.find(v => v.group && v.group.id === g.id);
        const [q0, q1] = doc.groupQubits(g) || [0, 0];
        const box = document.createElement('div');
        box.className = 'circuit-group-box' + (sel || this._groupFullySelected(g) ? ' selected' : '');
        box.dataset.group = g.id;
        const lab = document.createElement('span'); lab.className = 'cg-group-label'; lab.textContent = g.label;
        const exp = document.createElement('button'); exp.className = 'cg-group-toggle'; exp.textContent = '⊞'; exp.title = 'Expand the group to see and edit its gates';
        exp.addEventListener('pointerdown', e => e.stopPropagation());
        exp.addEventListener('click', e => { e.stopPropagation(); doc.setCollapsed(g.id, false); });
        box.append(lab, exp);
        if (g.macro) {
          const grip = document.createElement('div');
          grip.className = 'cg-group-grip';
          grip.title = `Drag to make it more or fewer qubits (now ${g.macro.n})`;
          grip.addEventListener('pointerdown', e => { e.stopPropagation(); this._startDrag(e, { kind: 'resize-macro', group: g.id, label: g.label }); });
          box.appendChild(grip);
          box.title = `${MACROS[g.macro.kind].title} on ${g.macro.n} qubit${g.macro.n === 1 ? '' : 's'} (${g.q0}–${g.q1}) · click to select it, double-click to see its gates, drag its bottom edge to resize it`;
        }
        box.title = `Group “${g.label}”: ${steps} · click to select it (its matrix is in the Numbers Editor), double-click to expand and edit it`;
        box.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          e.preventDefault(); e.stopPropagation();
          this.stageWrap.focus({ preventScroll: true });
          // a second click expands (the first one redraws the box, so there is no dblclick on it)
          if (e.detail >= 2) { this.selection = { kind: 'group', id: g.id }; doc.setCollapsed(g.id, false); return; }
          if (e.shiftKey || e.metaKey || e.ctrlKey || this.addMode) { this._selectCells([...this._selectedCells(), ...doc.groupCells(g).filter(c => !this._isSelected(c.t, c.q))]); return; }
          // select it, and get ready to drag it: along the circuit, or up and down the qubits
          this._startDrag(e, { kind: 'group', group: g.id, grabQ: this._rowAt(e.clientY), label: g.label });
          this._select({ kind: 'group', id: g.id });
        });
        hover(box);
        const top = G.wireY(q0, g.start) - GATE / 2, h = G.wireY(q1, g.start) - G.wireY(q0, g.start) + GATE;
        place(box, sl.cx, top + h / 2, sl.w - 12, h);
        // its controls: one dot each (on every one of its steps underneath)
        for (const { q, anti } of doc.groupControls(g)) {
          const cell = { gate: anti ? ANTI_CONTROL : CONTROL };
          const dot = document.createElement('div');
          dot.className = 'circuit-group-ctrl';
          dot.dataset.group = g.id; dot.dataset.q = q;
          dot.appendChild(this._cellFace(cell));
          const cells = Array.from({ length: g.end - g.start + 1 }, (_, k) => ({ t: g.start + k, q }));
          if (cells.every(c => this._isSelected(c.t, c.q))) dot.classList.add('selected');
          dot.title = `${anti ? 'Anti-control' : 'Control'} on the group “${g.label}”: every gate in it is controlled by qubit ${q} · drag it off to remove it`;
          dot.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'groupctrl', group: g.id, q, cell, add: e.shiftKey || e.metaKey || e.ctrlKey || this.addMode }));
          hover(dot);
          place(dot, sl.cx, G.wireY(q, g.start), GATE, GATE);
        }
      } else {
        // a bracket under its steps — a piece in each band they are in (label and ⊟ on the first)
        const pieces = new Map();
        for (const sl of G.slots) {
          if (sl.t1 < g.start || sl.t0 > g.end) continue;
          const p = pieces.get(sl.band) || { x0: Infinity, x1: -Infinity };
          p.x0 = Math.min(p.x0, sl.x0); p.x1 = Math.max(p.x1, sl.x0 + sl.w);
          pieces.set(sl.band, p);
        }
        let first = true;
        for (const [band, p] of [...pieces].sort((a, b) => a[0] - b[0])) {
          const br = document.createElement('div');
          br.className = 'circuit-group-bracket' + (sel ? ' selected' : '') + (first ? '' : ' cont');
          br.dataset.group = g.id;
          const lab = document.createElement('span'); lab.className = 'cg-group-label'; lab.textContent = first ? g.label : `${g.label} (cont.)`;
          br.appendChild(lab);
          if (first) {
            const col = document.createElement('button'); col.className = 'cg-group-toggle'; col.textContent = '⊟'; col.title = 'Collapse the group into one gate';
            col.addEventListener('pointerdown', e => e.stopPropagation());
            col.addEventListener('click', e => { e.stopPropagation(); doc.setCollapsed(g.id, true); });
            br.appendChild(col);
          }
          br.title = `Group “${g.label}”: ${steps} · click to select it, ⊟ to collapse it`;
          br.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            e.preventDefault(); e.stopPropagation();
            this.stageWrap.focus({ preventScroll: true });
            this._startDrag(e, { kind: 'group', group: g.id, grabQ: null, label: g.label });     // the bracket moves it along the circuit only
            this._select({ kind: 'group', id: g.id });
          });
          hover(br);
          place(br, (p.x0 + p.x1) / 2, G.bandY(band) + G.BAND_H - 13, p.x1 - p.x0 - 6, 18);
          first = false;
        }
      }
    }
  }

  _groupFullySelected(g) {
    const cells = this.doc.groupCells(g);
    return cells.length > 0 && cells.every(c => this._isSelected(c.t, c.q));
  }

  /** A reading of a diagram: the diagram nodes these steps come from (for the diagram's hover-linking). */
  _readNodes(columns) {
    const d = this.doc;
    if (!d || !d.fromDiagram || !d.columnNodes) return {};
    const ids = [...new Set(columns.flatMap(t => (typeof t === 'number' && d.columnNodes[t]) || []))];
    return ids.length ? { docId: d.fromDiagram, nodeIds: ids } : {};
  }

  _onHighlight(h) {
    if (h.source === 'circuit') return;
    // the Numbers Editor's tensor: its legs (wire ends) in their colors, an entry's index beside each
    if (h.circuitLegs || (h.clear && this._legMarks && this._legMarks.source === h.source)) {
      this._legMarks = h.circuitLegs && this.doc && h.circuitId === this.doc.id ? { source: h.source, legs: h.circuitLegs } : null;
      this._placeLegMarks(this._legMarks);
      if (h.circuitLegs) return;
    }
    let cols = !h.clear && h.circuitId && this.doc && h.circuitId === this.doc.id && h.columns ? h.columns : null;
    // a node of the diagram this circuit reads: the steps it became
    if (!cols && !h.clear && this.doc && this.doc.fromDiagram && h.docId === this.doc.fromDiagram && h.nodeIds && this.doc.columnNodes) {
      const ts = this.doc.columnNodes.map((ns, t) => (ns.some(id => h.nodeIds.includes(id)) ? t : -1)).filter(t => t >= 0);
      if (ts.length) cols = ts;
    }
    this._hlColumns = cols;
    this._placeBand(cols);
  }

  /**
   * The legs of the tensor the Numbers Editor shows: each wire end (input or
   * output picker) outlined in its leg's color, and for a hovered entry its
   * index (0 or 1) beside it.
   */
  _placeLegMarks(marks) {
    if (!this._ends) return;
    for (const dir of ['in', 'out']) for (const el of this._ends[dir]) if (el) el.style.outline = '';
    for (const el of this._legEls || []) el.remove();
    this._legEls = [];
    if (!marks) return;
    const { place, G } = this._ends;
    for (const m of marks.legs) {
      const el = this._ends[m.dir][m.q];
      if (!el) continue;
      el.style.outline = `2px solid ${m.color}`; el.style.outlineOffset = '1px';
      if (m.value === null || m.value === undefined) continue;
      const b = document.createElement('div');
      b.className = 'circuit-leg-index'; b.textContent = String(m.value); b.style.background = m.color;
      // on the picker's top-right corner
      const y = m.dir === 'in' ? G.wireY(m.q) : G.wireY(m.q, undefined, G.bands - 1);
      place(b, this._ends.x[m.dir] + 27, y - 13, 18, 18);
      this._legEls.push(b);
    }
  }

  /** Show the band over a step (or over the inputs / outputs). */
  _placeBand(cols) {
    if (!this.hlBand) return;
    const c = cols && cols.find(x => x !== undefined && x !== null);
    if (c === undefined || c === null) { this.hlBand.hidden = true; return; }
    const G = this._geom();
    let cx = c === 'in' ? 38 : c === 'out' ? G.end + 44 : G.colX(c);
    let w = c === 'in' || c === 'out' ? 66 : G.slotOf(c).w - 6;
    const band = c === 'in' ? 0 : c === 'out' ? G.bands - 1 : G.bandOf(c);
    if (typeof c === 'number') {
      // several steps (a slice): one band over all of them in this row of the circuit
      const ts = cols.filter(t => typeof t === 'number' && t < this.doc.columns.length && G.bandOf(t) === band);
      const x0 = Math.min(...ts.map(t => G.colX(t) - (G.slotOf(t).w - 6) / 2)), x1 = Math.max(...ts.map(t => G.colX(t) + (G.slotOf(t).w - 6) / 2));
      cx = (x0 + x1) / 2; w = x1 - x0;
    }
    this.hlBand.style.left = G.X(cx - w / 2, w) + 'px';
    this.hlBand.style.top = (G.bandY(band) + 2) + 'px';
    this.hlBand.style.width = w + 'px';
    this.hlBand.style.height = (G.BAND_H - 4) + 'px';
    this.hlBand.hidden = false;
  }

  _picker(labels, value, onChange, title) {
    const s = document.createElement('select');
    s.className = 'circuit-picker' + (value === 'open' ? ' open' : '');
    s.title = title;
    for (const [v, t] of Object.entries(labels)) {
      const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o);
    }
    s.value = value;
    s.addEventListener('pointerdown', e => e.stopPropagation());
    s.addEventListener('change', () => onChange(s.value));
    return s;
  }

  /** Where a slice is drawn: one part per band it is in, { band, x0, x1 } (circuit frame). */
  _sliceParts(G, x) {
    const byBand = new Map();
    for (const sl of G.slots) {
      if (sl.empty || sl.t1 < x.start || sl.t0 > x.end) continue;
      const p = byBand.get(sl.band) || { band: sl.band, x0: Infinity, x1: -Infinity };
      p.x0 = Math.min(p.x0, sl.x0); p.x1 = Math.max(p.x1, sl.x0 + sl.w);
      byBand.set(sl.band, p);
    }
    return [...byBand.values()];
  }

  /** Registers: a name tab at the top left of each box (click to select it). */
  _renderRegisters(G, place) {
    for (const r of this.doc.registers) {
      const lab = document.createElement('div');
      lab.className = 'circuit-register-label';
      if (this.selection && this.selection.kind === 'register' && this.selection.id === r.id) lab.classList.add('selected');
      lab.textContent = r.label;
      const k = r.q1 - r.q0 + 1;
      lab.title = `Register ${r.label}: qubit${k === 1 ? ` ${r.q0}` : `s ${r.q0}–${r.q1}`} · click to select it (rename it in the inspector, 🗑 removes the register, not the wires)`;
      lab.addEventListener('pointerdown', e => { e.stopPropagation(); this._select({ kind: 'register', id: r.id }); this.stageWrap.focus({ preventScroll: true }); });
      const w = Math.max(22, 10 + 7.5 * r.label.length);
      place(lab, 10 + w / 2, G.wireY(r.q0) - DQ / 2 + 4, w, 16);
    }
  }

  /** Slices: a tab under each, ◂ label ▸ — drag the label to move it, a grip to resize it, click to select it. */
  _renderSlices(G, place) {
    for (const x of this.doc.slices) {
      const parts = this._sliceParts(G, x);
      if (!parts.length) continue;
      const p = parts[0];
      const tab = document.createElement('div');
      tab.className = 'circuit-slice-tab';
      if (this.selection && this.selection.kind === 'slice' && this.selection.id === x.id) tab.classList.add('selected');
      const grip = (text, kind, title) => {
        const g = document.createElement('span'); g.className = 'circuit-slice-grip'; g.textContent = text; g.title = title;
        g.addEventListener('pointerdown', e => this._startDrag(e, { kind, slice: x.id }));
        return g;
      };
      const name = document.createElement('span'); name.className = 'circuit-slice-name'; name.textContent = x.label;
      name.title = `Slice ${x.label}: step${x.start === x.end ? ` ${x.start + 1}` : `s ${x.start + 1}–${x.end + 1}`} · click to see its matrix in the Numbers Editor · drag to move, off the circuit to remove`;
      name.addEventListener('pointerdown', e => this._startDrag(e, { kind: 'slice', slice: x.id, grab: this._stepTarget(e.clientX, e.clientY) }));
      tab.append(grip('◂', 'slice-start', 'Drag to change the first step'), name, grip('▸', 'slice-end', 'Drag to change the last step'));
      const w = Math.max(56, Math.min(p.x1 - p.x0 - 4, 40 + 7.5 * x.label.length));
      place(tab, (p.x0 + p.x1) / 2, G.bandY(p.band) + G.BAND_H - 13, w, 18);
    }
  }

  /**
   * The readouts at the ends of the wires: the chance of measuring 1 on each wire, and for a register the
   * chance of each of its values — of the state the circuit makes, before its outputs (a post-selection or a
   * discard there is not applied). With an open input the circuit is a map, not a state: then a dash.
   */
  _renderReadout(G, place, wireEnd) {
    const doc = this.doc, last = G.bands - 1;
    const r = readoutOf(doc);
    const { measuredAt } = wireKinds(doc);
    const x0 = wireEnd + READOUT_X;
    const none = el => { el.classList.add('none'); el.textContent = '—'; el.title = r.why; };
    if (r.why) {
      for (let q = 0; q < doc.nQubits; q++) if (!doc.registerOf(q)) {
        const el = document.createElement('div'); el.className = 'circuit-readout'; none(el);
        place(el, x0 + READOUT_W / 2, G.wireY(q, undefined, last), READOUT_W, 30);
      }
    }
    for (const w of r.wires || []) {
      const el = document.createElement('div');
      el.className = 'circuit-readout';
      const bar = document.createElement('div'); bar.className = 'circuit-readout-bar';
      const fill = document.createElement('div'); fill.className = 'circuit-readout-fill'; fill.style.width = `${Math.max(0, Math.min(1, w.p)) * 100}%`;
      bar.appendChild(fill);
      const txt = document.createElement('div'); txt.className = 'circuit-readout-text'; txt.textContent = `${readoutOutcome(w)} ${percentText(w.p)}`;
      el.append(txt, bar);
      const fixed = (r.wires || []).filter(v => v.bra).length;
      el.title = (w.bra ? `Qubit ${w.q}: the chance it gives ${readoutOutcome(w)} is ${percentText(w.p)}, on its own`
          + (r.joint != null ? `; all ${fixed} post-selected wires together come out right with ${percentText(r.joint)}` : '') + '\n' : '')
        + `Qubit ${w.q}: P(0) = ${percentText(1 - w.p1)}, P(1) = ${percentText(w.p1)} · Bloch vector (${w.bloch.map(v => v.toFixed(2)).join(', ')})`
        + (w.purity > 0.999 ? ' — a pure state of its own' : ` — mixed (length ${w.purity.toFixed(2)}): ${measuredAt[w.q] >= 0 ? 'it was measured' : 'entangled with other wires'}`);
      place(el, x0 + READOUT_W / 2, G.wireY(w.q, undefined, last), READOUT_W, 30);
    }
    for (const reg of doc.registers) {
      const top = G.wireY(reg.q0, undefined, last) - DQ / 2 + 8, bottom = G.wireY(reg.q1, undefined, last) + DQ / 2 - 8;
      const el = document.createElement('div');
      el.className = 'circuit-readout register';
      const rr = (r.registers || []).find(x => x.reg.id === reg.id);
      if (!rr) none(el);
      else {
        const { k, p, ties } = rr;
        const bin = v => v.toString(2).padStart(k, '0');
        const head = document.createElement('div'); head.className = 'circuit-readout-text';
        head.textContent = registerHeading(rr);
        el.appendChild(head);
        if (k <= 5) {
          const hist = document.createElement('div'); hist.className = 'circuit-readout-hist';
          p.forEach((pv, v) => {
            const b = document.createElement('div'); b.className = 'circuit-readout-col' + (ties.includes(v) ? ' best' : '');
            b.style.height = `${Math.max(pv > 1e-9 ? 4 : 0, pv * 100)}%`;
            b.title = `${reg.label} = ${v} (${bin(v)}): ${percentText(pv)}`;
            hist.appendChild(b);
          });
          el.appendChild(hist);
          if (k <= 3) {                                   // up to 8 values: each one's number under its bar
            const axis = document.createElement('div'); axis.className = 'circuit-readout-axis';
            p.forEach((_, v) => { const t = document.createElement('span'); t.textContent = v; axis.appendChild(t); });
            el.appendChild(axis);
          }
        } else {
          const list = document.createElement('div'); list.className = 'circuit-readout-list';
          list.textContent = p.map((pv, v) => [v, pv]).filter(([, pv]) => pv > 1e-9).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([v, pv]) => `${v}: ${percentText(pv)}`).join(' · ');
          el.appendChild(list);
        }
        el.title = `Register ${reg.label} (qubit${k === 1 ? ` ${reg.q0}` : `s ${reg.q0}–${reg.q1}`}, ${doc.tensorOrder === 'little-endian' ? 'the top wire the last digit' : 'the top wire the first digit'}): the probability of each value\n`
          + p.map((pv, v) => (pv > 1e-9 ? `${v} (${bin(v)}): ${percentText(pv)}` : null)).filter(Boolean).join('\n');
      }
      place(el, x0 + READOUT_W / 2, (top + bottom) / 2, READOUT_W, Math.max(30, bottom - top));
    }
  }

  /* ---------------- Selection & inspector ---------------- */

  _select(sel) {
    this.selection = sel;
    this.render();
  }
  /** Select what was just made (a dropped gate, a paste): other views may keep showing what they did. */
  _selectNew(sel) { this._newSel = true; this._select(sel); this._newSel = false; }
  _selectNewCells(cells) { this._selectNew(cells.length ? { kind: 'cells', cells } : null); }

  /** Select some cells [{t, q}, …] (none: nothing). */
  _selectCells(cells) { this._select(cells.length ? { kind: 'cells', cells } : null); }

  /** The selected cells [{t, q}, …] (none for a qubit or nothing). */
  _selectedCells() {
    const s = this.selection;
    if (s && s.kind === 'group') { const g = this.doc.group(s.id); return g ? this.doc.groupCells(g) : []; }
    return s && s.kind === 'cells' ? s.cells : [];
  }
  _selectedGroup() { return this.selection && this.selection.kind === 'group' ? this.doc.group(this.selection.id) : null; }
  _isSelected(t, q) { return this._selectedCells().some(c => c.t === t && c.q === q); }

  /** Tell other views (the Numbers Editor) which gates are selected, when that changes. */
  _announceSelection() {
    if (!this.doc) return;
    const cells = this._selectedCells().map(({ t, q }) => ({ t, q }));
    const sl = this.selection && this.selection.kind === 'slice' ? this.doc.slice(this.selection.id) : null;
    const steps = sl ? [sl.start, sl.end] : null;
    const key = this.doc.id + ':' + cells.map(c => `${c.t}.${c.q}`).join(',') + (steps ? `|${steps}` : '');
    if (key === this._announced) return;
    this._announced = key;
    // created: the selection is what was just added (it was selected for you, not chosen)
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('qpp:selection', { detail: { docId: this.doc.id, cells, steps, created: !!this._newSel } }));
  }

  _validateSelection() {
    const s = this.selection;
    if (!s) return;
    if (s.kind === 'cells') {
      const cells = s.cells.filter(c => this.doc.cell(c.t, c.q));
      this.selection = cells.length ? { kind: 'cells', cells } : null;
    }
    if (s.kind === 'qubit' && s.q >= this.doc.nQubits) this.selection = null;
    if (s.kind === 'group' && !this.doc.group(s.id)) this.selection = null;
    if (s.kind === 'qubits' && s.q1 >= this.doc.nQubits) this.selection = null;
    if (s.kind === 'register' && !this.doc.register(s.id)) this.selection = null;
    if (s.kind === 'slice' && !this.doc.slice(s.id)) this.selection = null;
  }

  _refreshInspector() {
    const s = this.selection;
    const grp = this._selectedGroup();
    const cells = this._selectedCells();
    this.inspGroupWrap.hidden = !grp;
    this.inspGroupBtn.hidden = !(s && s.kind === 'cells' && cells.length);
    this.inspSliceBtn.hidden = !(s && (s.kind === 'cells' || s.kind === 'group') && cells.length);
    this.inspRegisterBtn.hidden = !(s && (s.kind === 'qubit' || s.kind === 'qubits'));
    const named = s && (s.kind === 'register' || s.kind === 'slice') ? (s.kind === 'register' ? this.doc.register(s.id) : this.doc.slice(s.id)) : null;
    this.inspNameWrap.hidden = this.inspRemoveBtn.hidden = !named;
    if (named) {
      this.inspParamWrap.hidden = true;
      if (document.activeElement !== this.inspNameEl) this.inspNameEl.value = named.label;
      if (s.kind === 'register') {
        const k = named.q1 - named.q0 + 1;
        this.inspTextEl.textContent = `Register · qubit${k === 1 ? ` ${named.q0}` : `s ${named.q0}–${named.q1}`} · read out as a number from 0 to ${2 ** k - 1} (${this.doc.tensorOrder === 'little-endian' ? 'top wire last' : 'top wire first'})`;
        this.inspRemoveBtn.title = 'Remove the register (the wires stay)';
      } else {
        this.inspTextEl.textContent = `Slice · step${named.start === named.end ? ` ${named.start + 1}` : `s ${named.start + 1}–${named.end + 1}`} · its matrix, step by step, is in the Numbers Editor`;
        this.inspRemoveBtn.title = 'Remove the slice (the gates stay)';
      }
      return;
    }
    if (grp) {
      this.inspParamWrap.hidden = true;
      const qs = this.doc.groupQubits(grp);
      this.inspTextEl.textContent = `Group · ${grp.start === grp.end ? `step ${grp.start + 1}` : `steps ${grp.start + 1}–${grp.end + 1}`}${qs ? `, qubits ${qs[0]}–${qs[1]}` : ''} · its matrix is in the Numbers Editor`;
      if (document.activeElement !== this.inspGroupLabel) this.inspGroupLabel.value = grp.label;
      this.inspGroupFold.textContent = grp.collapsed ? '⊞ Expand' : '⊟ Collapse';
      this.inspMacroWrap.hidden = !grp.macro;
      if (grp.macro) {
        this.inspMacroN.textContent = String(grp.macro.n);
        this.inspTextEl.textContent = `${MACROS[grp.macro.kind].title} · qubits ${grp.q0}–${grp.q1} · ${grp.end - grp.start + 1} steps · its matrix is in the Numbers Editor`;
      }
      return;
    }
    const cell = cells.length === 1 ? this.doc.cell(cells[0].t, cells[0].q) : null;
    const g = cell && GATES[cell.gate];
    this.inspParamWrap.hidden = !(g && g.param);
    if (g && g.param === 'name') {
      this._inspParamName.data = 'Name';
      this.inspParamEl.placeholder = 'U, f, f†, fᵀ, f*, …';
      this.inspParamEl.title = 'The box’s name. After it, † (or ^\\dagger) is its adjoint, ᵀ (or ^T) its transpose, * its conjugate: the same box turned, as PQP draws them';
    } else if (g && g.param) {
      const angle = g.param === 'angle';
      this._inspParamName.data = angle ? 'Angle' : 'Phase';
      this.inspParamEl.placeholder = angle ? 'π/3, 0.927 (radians), \\theta, …' : 'π/4, \\pi/2, \\alpha, …';
      this.inspParamEl.title = angle
        ? 'Rotation angle θ: a multiple of π, a number of radians (0.927), or a symbol. Controlled on |1⟩, onto a qubit in |0⟩, it sets the probability sin²(θ/2): θ = π/3 gives 1/4, θ = π/2 gives 1/2'
        : 'Phase. You can type LaTeX: \\pi/4 → π/4, \\alpha → α, \\frac{\\pi}{2} → π/2';
    }
    if (!s) { this.inspTextEl.textContent = `Drag gates onto the wires · drag a box to select${clipboard ? ' · ⌘V pastes' : ''}`; return; }
    if (s.kind === 'qubit') { this.inspTextEl.textContent = `Qubit ${s.q} selected (🗑 to remove) · shift-click another label to select the wires between`; return; }
    if (s.kind === 'qubits') { this.inspTextEl.textContent = `Qubits ${s.q0}–${s.q1} selected`; return; }
    if (!cell) {
      const steps = [...new Set(cells.map(c => c.t))].sort((a, b) => a - b);
      const qs = [...new Set(cells.map(c => c.q))].sort((a, b) => a - b);
      this.inspTextEl.textContent = `${cells.length} gates · step${steps.length === 1 ? '' : 's'} ${range(steps.map(t => t + 1))}, qubit${qs.length === 1 ? '' : 's'} ${qs.join(', ')} · their matrix is in the Numbers Editor`;
      return;
    }
    const sel1 = cells[0];
    const name = g ? (g.param === 'name' ? `Named box ${gateText(cell)}` : g.label) : cell.gate === CONTROL ? 'Control •'
      : cell.gate === ANTI_CONTROL ? 'Anti-control ∘' : cell.gate === MEASURE ? 'Measure' : cell.gate === IDENTITY ? 'Identity I (does nothing)' : 'Swap ×';
    this.inspTextEl.textContent = `${name} · step ${sel1.t + 1}, qubit ${sel1.q}`;
    if (g && g.param && document.activeElement !== this.inspParamEl) this.inspParamEl.value = cell.param || '';
  }

  /** A slice over the steps of the selected gates. */
  sliceSelected() {
    const cells = this._selectedCells();
    if (!cells.length) { this._toast('Select some gates first: their steps become the slice'); return null; }
    const ts = cells.map(c => c.t);
    const x = this.doc.addSlice(Math.min(...ts), Math.max(...ts));
    this._select({ kind: 'slice', id: x.id });
    this._toast(`Slice ${x.label} · its matrix, step by step, is in the Numbers Editor`);
    return x;
  }

  /** A register of the selected wires. */
  registerSelected() {
    const s = this.selection;
    if (!s || (s.kind !== 'qubit' && s.kind !== 'qubits')) { this._toast('Select wires first: click a qubit label, shift-click another'); return null; }
    const [q0, q1] = s.kind === 'qubit' ? [s.q, s.q] : [s.q0, s.q1];
    try {
      const r = this.doc.addRegister(q0, q1);
      this._select({ kind: 'register', id: r.id });
      return r;
    } catch (err) { this._toast(err.message); return null; }
  }

  _setParam(value) {
    const cells = this._selectedCells();
    const s = cells.length === 1 && cells[0];
    const cell = s && this.doc.cell(s.t, s.q);
    if (!cell || !value || value === cell.param) return;
    this.doc.setCell(s.t, s.q, { ...cell, param: value });
  }

  deleteSelected() {
    const s = this.selection;
    if (!s) { this._toast('Select a gate or a qubit to delete'); return; }
    if (s.kind === 'register') { this.doc.removeRegister(s.id); this._select(null); return; }
    if (s.kind === 'slice') { this.doc.removeSlice(s.id); this._select(null); return; }
    if (s.kind === 'qubits') { this._toast('Select one qubit to remove it'); return; }
    if (s.kind === 'cells' || s.kind === 'group') this.doc.clearCells(this._selectedCells());
    else if (this.doc.nQubits <= 1) { this._toast('A circuit needs at least one qubit'); return; }
    else this.doc.removeQubit(s.q);
    this.selection = null;
    this.render();
  }

  /** Group the steps the selected gates are in (first to last) into one gate. */
  groupSelected() {
    const cells = this._selectedCells();
    if (!cells.length) { this._toast('Select the gates to group (drag a box over them)'); return null; }
    const g = this.doc.groupSteps(Math.min(...cells.map(c => c.t)), Math.max(...cells.map(c => c.t)));
    if (g) { this._select({ kind: 'group', id: g.id }); this._toast(`Grouped as “${g.label}” · rename it in the inspector`); }
    return g;
  }

  /** Ungroup the selected group (or the groups the selected gates are in). */
  ungroupSelected() {
    const g = this._selectedGroup();
    const ids = g ? [g.id] : [...new Set(this._selectedCells().map(c => this.doc.groupAt(c.t)).filter(Boolean).map(x => x.id))];
    if (!ids.length) { this._toast('Select a group to ungroup'); return; }
    const cells = this._selectedCells();
    for (const id of ids) this.doc.ungroup(id);
    this._selectCells(cells);
  }

  /** Copy (or cut) the selected gates to the shared clipboard. */
  copySelected(cut = false) {
    const frag = copyCells(this.doc, this._selectedCells());
    if (!frag) { this._toast('Select gates to copy'); return false; }
    clipboard = frag;
    const what = `${frag.count} gate${frag.count === 1 ? '' : 's'}`;
    if (cut) {
      // cut what was copied (a control's step goes as a whole)
      const cells = this._selectedCells().flatMap(({ t, q }) => {
        const col = this.doc.columns[t];
        const linked = col.some(c => c && (c.gate === CONTROL || c.gate === ANTI_CONTROL || c.gate === SWAP));
        return linked ? col.map((c, k) => (c && c.gate !== MEASURE && c.gate !== IDENTITY ? { t, q: k } : null)).filter(Boolean) : [{ t, q }];
      });
      this.doc.clearCells(cells);
      this._select(null);
      this._toast(`Cut ${what}`);
    } else this._toast(`Copied ${what} · ⌘V pastes`);
    return true;
  }

  /**
   * Paste the clipboard as new steps: after the selected gates, from their
   * top qubit; at the end from a selected qubit; with nothing selected, at
   * the end on the qubits they were copied from.
   */
  paste() {
    if (!clipboard) { this._toast('Nothing copied yet: select gates and press ⌘C'); return null; }
    const cells = this._selectedCells(), s = this.selection;
    let at = this.doc.columns.length, top = clipboard.top;
    if (cells.length) { at = Math.max(...cells.map(c => c.t)) + 1; top = Math.min(...cells.map(c => c.q)); }
    else if (s && s.kind === 'qubit') top = s.q;
    if (clipboard.height > MAX_QUBITS) { this._toast(`It needs ${clipboard.height} qubits (at most ${MAX_QUBITS})`); return null; }
    const placed = this._typed(() => this.doc.pasteCells(clipboard, at, top));
    if (!placed) return null;
    this._selectNewCells(placed);
    this.stageWrap.focus({ preventScroll: true });
    return placed;
  }

  _addQubit() {
    if (this.doc.nQubits >= MAX_QUBITS) { this._toast(`At most ${MAX_QUBITS} qubits`); return; }
    this.doc.addQubit();
  }

  /* ---------------- Drag and drop ---------------- */

  _startDrag(e, info) {
    if (e && e.isPrimary === false) return;   // a second finger: not a drag of its own
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    // selecting redraws the stage, replacing the element under the finger: keep the finger's events
    // with the editor, which stays (a mouse's events go wherever the mouse is anyway)
    try { this.el.setPointerCapture(e.pointerId); } catch { /* not supported */ }
    this.stageWrap.focus({ preventScroll: true });
    const ghost = document.createElement('div');
    ghost.className = 'circuit-ghost';
    if (info.kind === 'new-macro') ghost.appendChild(this._macroFace(MACROS[info.macro].label));
    else if (SLICE_DRAGS.has(info.kind)) ghost.appendChild(this._sliceFace(info.kind === 'new-slice' ? '▯' : (this.doc.slice(info.slice) || { label: '▯' }).label));
    else if (info.kind === 'group') {
      const f = document.createElement('div'); f.className = 'cg-group-ghost'; f.textContent = info.label; ghost.appendChild(f);
    } else ghost.appendChild(info.cell ? this._cellFace(info.cell) : this._bookmarkFace(info.kind === 'bookmark' ? bookmarkName(info.from) : 'π'));
    ghost.hidden = true;
    document.body.appendChild(ghost);
    this.drag = { ...info, ghost, sx: e.clientX, sy: e.clientY, moved: false, target: null };
  }

  /** Drag a box over empty space to select the gates in it (Shift / ⌘ adds to the selection). */
  _startMarquee(e) {
    if (e && e.isPrimary === false) return;   // a second finger: not a drag of its own
    if (e.button !== 0) return;
    e.preventDefault();
    // selecting redraws the stage, replacing the element under the finger: keep the finger's events
    // with the editor, which stays (a mouse's events go wherever the mouse is anyway)
    try { this.el.setPointerCapture(e.pointerId); } catch { /* not supported */ }
    this.stageWrap.focus({ preventScroll: true });
    const add = e.shiftKey || e.metaKey || e.ctrlKey || this.addMode;
    const box = document.createElement('div');
    box.className = 'circuit-marquee'; box.hidden = true;
    this.stage.appendChild(box);
    this.marquee = { sx: e.clientX, sy: e.clientY, add, base: add ? this._selectedCells() : [], box, moved: false, cells: [] };
  }

  _moveMarquee(e) {
    const m = this.marquee;
    if (!m.moved && Math.hypot(e.clientX - m.sx, e.clientY - m.sy) < DRAG_THRESHOLD) return;
    m.moved = true;
    const x0 = Math.min(m.sx, e.clientX), x1 = Math.max(m.sx, e.clientX);
    const y0 = Math.min(m.sy, e.clientY), y1 = Math.max(m.sy, e.clientY);
    const sr = this.stage.getBoundingClientRect();
    Object.assign(m.box.style, { left: `${x0 - sr.left}px`, top: `${y0 - sr.top}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
    m.box.hidden = false;
    m.cells = [];
    for (const el of this.stage.querySelectorAll('.circuit-cell')) {
      const r = el.getBoundingClientRect();
      const t = +el.dataset.t, q = +el.dataset.q;
      const hit = r.right >= x0 && r.left <= x1 && r.bottom >= y0 && r.top <= y1;
      if (hit) m.cells.push({ t, q });
      el.classList.toggle('selected', hit || m.base.some(c => c.t === t && c.q === q));
    }
    for (const el of this.stage.querySelectorAll('.circuit-group-box')) {
      const r = el.getBoundingClientRect();
      const hit = r.right >= x0 && r.left <= x1 && r.bottom >= y0 && r.top <= y1;
      const g = this.doc.group(el.dataset.group);
      if (hit && g) m.cells.push(...this.doc.groupCells(g));
      el.classList.toggle('selected', hit);
    }
  }

  _endMarquee() {
    const m = this.marquee;
    this.marquee = null;
    m.box.remove();
    if (!m.moved) { if (!m.add) this._select(null); return; }
    const cells = [...m.base];
    for (const c of m.cells) if (!cells.some(x => x.t === c.t && x.q === c.q)) cells.push(c);
    this._selectCells(cells);
  }

  _onMouseMove(e) {
    if (e && e.isPrimary === false) return;   // a second finger: not a drag of its own
    if (this.marquee) { this._moveMarquee(e); return; }
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_THRESHOLD) return;
    d.moved = true;
    d.ghost.hidden = false;
    d.ghost.style.left = e.clientX + 'px';
    d.ghost.style.top = e.clientY + 'px';
    if (d.kind === 'resize-macro') {
      d.ghost.hidden = true;
      const g = this.doc.group(d.group);
      // how many qubits: down to the wire under the pointer (one more past the last wire, to add qubits)
      const r = this.stage.getBoundingClientRect(), G = this._geom();
      const { ly } = G.bandAt(e.clientY - r.top);
      const row = Math.floor((ly - TOP) / DQ);
      d.k = Math.max(1, Math.min(MAX_QUBITS - g.q0, row - g.q0 + 1));
      if (!d.preview) { d.preview = document.createElement('div'); d.preview.className = 'circuit-resize-preview'; this.stage.appendChild(d.preview); }
      const sl = G.slots.find(v => v.group && v.group.id === g.id);
      const top = G.wireY(g.q0, sl.t0) - GATE / 2, bottom = top + (d.k - 1) * DQ + GATE;
      Object.assign(d.preview.style, { left: G.X(sl.cx - (sl.w - 12) / 2, sl.w - 12) + 'px', top: top + 'px', width: (sl.w - 12) + 'px', height: (bottom - top) + 'px' });
      d.preview.textContent = `${d.k} qubit${d.k === 1 ? '' : 's'}`;
      return;
    }
    if (SLICE_DRAGS.has(d.kind)) {
      d.target = this._stepTarget(e.clientX, e.clientY);
      d.ghost.hidden = d.kind === 'slice-start' || d.kind === 'slice-end';
      d.ghost.classList.toggle('removing', d.kind === 'slice' && d.target.off);
      this._showSlicePreview(d.target.off ? null : this._sliceRange(d));
      return;
    }
    const bookmark = d.kind === 'bookmark' || d.kind === 'new-bookmark';
    // a group dragged by its bracket (under the wires) moves only in time: aim on the top wire
    let cy = e.clientY;
    if (d.kind === 'group' && d.grabQ === null) {
      const top = this.stage.getBoundingClientRect().top, G = this._geom();
      cy = top + G.bandY(G.bandAt(e.clientY - top).b) + TOP + DQ / 2;
    }
    d.target = bookmark ? this._boundaryTarget(e.clientX, e.clientY) : this._dropTarget(e.clientX, cy);
    if (d.kind === 'group') { this._showIndicator(this._groupGap(d.target)); return; }
    d.ghost.classList.toggle('removing', (d.kind === 'move' || d.kind === 'bookmark') && !!d.target && d.target.off);
    this._showIndicator(d.target);
  }

  _onMouseUp(e) {
    if (e && e.isPrimary === false) return;   // a second finger: not a drag of its own
    if (this.marquee) { this._endMarquee(); return; }
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    d.ghost.remove();
    this._showIndicator(null);
    if (d.kind === 'bookmark' || d.kind === 'new-bookmark') { this._dropBookmark(d); return; }
    if (SLICE_DRAGS.has(d.kind)) { this._showSlicePreview(null); this._dropSlice(d); return; }
    if (d.kind === 'groupctrl') { this._dropGroupControl(d); return; }
    if (d.kind === 'group') { if (d.moved) this._dropGroup(d); return; }
    if (d.kind === 'resize-macro') { this._dropResize(d); return; }
    if (d.kind === 'new-macro') { if (d.moved) this._dropMacro(d); return; }
    if (d.moved && d.target && d.target.beside) {
      const t = d.target;
      try {
        const pos = this._typed(() => this.doc.placeBesideGroup(t.beside, t.q, d.cell, d.kind === 'move' ? d.from : null));
        if (pos) {
          const g = this.doc.group(t.beside);
          if (d.cell.gate === CONTROL || d.cell.gate === ANTI_CONTROL) this._toast(`Every gate in “${g.label}” is now controlled by qubit ${t.q}`);
          if (d.kind === 'move') this._selectCells(pos); else this._selectNewCells(pos);
        }
      } catch (err) { this._toast(err.message); }
      return;
    }
    if (!d.moved) {
      if (d.kind !== 'move') return;
      const { t: ft, q: fq } = d.from;
      if (!d.add) this._selectCells([{ t: ft, q: fq }]);
      else if (this._isSelected(ft, fq)) this._selectCells(this._selectedCells().filter(c => c.t !== ft || c.q !== fq));
      else this._selectCells([...this._selectedCells(), { t: ft, q: fq }]);
      return;
    }
    const t = d.target;
    if (!t || t.blocked) { if (t && t.blocked) this._toast('Expand the group to put gates in it'); return; }
    if (d.kind === 'new') {
      if (t.off) return;
      const pos = this._typed(() => (t.insert ? this.doc.insertCell(t.t, t.q, d.cell) : this.doc.setCell(t.t, t.q, d.cell)));
      this._selectNewCells(pos ? [pos] : []);
    } else if (t.off) {
      this._typed(() => this.doc.setCell(d.from.t, d.from.q, null));       // dragged off the circuit: remove
      this._select(null);
    } else if (!(t.t === d.from.t && t.q === d.from.q && !t.insert)) {
      const pos = this._typed(() => this.doc.moveCell(d.from, t));
      this._selectCells(pos ? [pos] : []);
    }
  }

  /** The qubit row at a client y (clamped to the circuit). */
  _rowAt(clientY) {
    const r = this.stage.getBoundingClientRect();
    const { ly } = this._geom().bandAt(clientY - r.top);
    return Math.max(0, Math.min(this.doc.nQubits - 1, Math.floor((ly - TOP) / DQ)));
  }

  /** For a group being dragged: the gap it would go into (a drop target), or null. */
  _groupGap(t) {
    if (!t || t.off) return null;
    if (t.insert) return t;
    return t.t === this.doc.columns.length && !t.beside && !t.blocked ? { ...t, insert: true } : null;
  }

  /**
   * A QFT / QFT† from the palette let go: new steps there (before the step it
   * is on, or in the gap), on that qubit and the ones below it (two at least).
   */
  _dropMacro(d) {
    const t = d.target, n = this.doc.nQubits;
    if (!t || t.off) return;
    if (t.blocked || t.beside) { this._toast('Put it before or after the group'); return; }
    let q0 = t.q, k = n - q0;
    if (k < 2 && n >= 2) { q0 = n - 2; k = 2; }
    try {
      const g = this._typed(() => this.doc.insertMacro(d.macro, t.t, q0, Math.max(1, k)));
      if (g) { this._selectNew({ kind: 'group', id: g.id }); this._toast(`${g.label} on qubits ${g.q0}–${g.q1} · drag its bottom edge (or − / + in the inspector) to resize it`); }
    } catch (err) { this._toast(err.message); }
  }

  /** The grip on a QFT's bottom edge let go: that many qubits. */
  _dropResize(d) {
    const g = this.doc.group(d.group);
    if (d.preview) d.preview.remove();
    if (!g || !d.moved || !d.k || d.k === g.macro.n) return;
    try { this._typed(() => this.doc.resizeMacro(g.id, d.k)); this._select({ kind: 'group', id: g.id }); }
    catch (err) { this._toast(err.message); }
  }

  /** A group let go: into a gap between steps (it moves there), and / or onto other qubits. */
  _dropGroup(d) {
    const g = this.doc.group(d.group), t = d.target;
    if (!g || !t) return;
    if (t.off) { this._toast('To delete a group, select it and press Delete'); return; }
    const gap = this._groupGap(t);
    const own = (t.beside === g.id) || (t.blocked && t.group === g.id);
    if (!gap && !own) { this._toast('Drop the group between two steps'); return; }
    const dq = d.grabQ === null || t.q === undefined ? 0 : t.q - d.grabQ;
    try {
      const moved = this._typed(() => this.doc.moveGroup(g.id, gap ? gap.t : null, dq));
      if (moved) this._select({ kind: 'group', id: g.id });
    } catch (err) { this._toast(err.message); }
  }

  /** A group's control let go: click selects it, off the circuit removes it, beside the group on another qubit moves it. */
  _dropGroupControl(d) {
    const g = this.doc.group(d.group), t = d.target;
    if (!g) return;
    const cells = Array.from({ length: g.end - g.start + 1 }, (_, k) => ({ t: g.start + k, q: d.q }));
    if (!d.moved) { this._selectCells(d.add ? [...this._selectedCells(), ...cells] : cells); return; }
    if (!t) return;
    if (t.off) { this.doc.uncontrolGroup(g.id, d.q); this._select(null); return; }
    if (t.beside === g.id) {
      try { this._typed(() => this.doc.moveGroupControl(g.id, d.q, t.q)); } catch (err) { this._toast(err.message); }
      return;
    }
    this._toast('A group’s control stays beside its group: drag it off the circuit to remove it');
  }

  /** A bookmark let go: click (show / hide its state), move, place a new one, or remove one dragged off. */
  _dropBookmark(d) {
    const doc = this.doc, t = d.target;
    if (d.kind === 'bookmark' && !d.moved) doc.showBookmark(doc.shownBookmark === d.from ? null : d.from);
    else if (!d.moved || !t) return;
    else if (d.kind === 'new-bookmark') { if (!t.off) doc.addBookmark(t.at); }
    else if (t.off) doc.removeBookmark(d.from);
    else doc.moveBookmark(d.from, t.at);
    // a shown bookmark replaces the selection: selected gates would show their matrix instead of its state
    if (doc.shownBookmark !== null && this.selection) this._select(null);
  }

  /** The steps a slice drag would cover: [start, end], or null. */
  _sliceRange(d) {
    const len = this.doc.columns.length, t = d.target;
    if (!t || t.off || !len) return null;
    if (d.kind === 'new-slice') return [t.t0, t.t1];
    const x = this.doc.slice(d.slice);
    if (!x) return null;
    if (d.kind === 'slice-start') return [Math.min(t.t0, x.end), Math.max(t.t0, x.end)];
    if (d.kind === 'slice-end') return [Math.min(x.start, t.t1), Math.max(x.start, t.t1)];
    const w = x.end - x.start, delta = d.grab && !d.grab.off ? t.t0 - d.grab.t0 : 0;
    const start = Math.max(0, Math.min(len - 1 - w, x.start + delta));
    return [start, start + w];
  }

  /** Outline the steps a slice drag would cover (null: none). */
  _showSlicePreview(range) {
    for (const el of this._slicePreview || []) el.remove();
    this._slicePreview = [];
    if (!range) return;
    const G = this._geom();
    for (const p of this._sliceParts(G, { start: range[0], end: range[1] })) {
      const el = document.createElement('div');
      el.className = 'circuit-slice-preview';
      Object.assign(el.style, { left: G.X(p.x0 + 2, p.x1 - p.x0 - 4) + 'px', top: (G.bandY(p.band) + 6) + 'px', width: (p.x1 - p.x0 - 4) + 'px', height: (G.BAND_H - 30) + 'px' });
      this.stage.appendChild(el);
      this._slicePreview.push(el);
    }
  }

  /** A slice let go: click (select it), place a new one, move or resize one, or remove one dragged off. */
  _dropSlice(d) {
    const doc = this.doc;
    if (!d.moved) {
      if (d.kind === 'new-slice') return;
      const sel = this.selection && this.selection.kind === 'slice' && this.selection.id === d.slice;
      if (sel && d.kind === 'slice') this._select(null);
      else { if (doc.shownBookmark !== null) doc.showBookmark(null); this._select({ kind: 'slice', id: d.slice }); }
      return;
    }
    if (d.target && d.target.off) { if (d.kind === 'slice') { doc.removeSlice(d.slice); this._select(null); } return; }
    const range = this._sliceRange(d);
    if (!range) { if (d.kind === 'new-slice') this._toast('Drop the slice onto a step (add gates first)'); return; }
    if (doc.shownBookmark !== null) doc.showBookmark(null);
    if (d.kind === 'new-slice') { const x = doc.addSlice(range[0], range[1]); this._select({ kind: 'slice', id: x.id }); }
    else { doc.setSliceSteps(d.slice, range[0], range[1]); this._select({ kind: 'slice', id: d.slice }); }
  }

  /** The step under client (x, y) — { t0, t1 } (a collapsed group: its first and last step) — or { off: true }. */
  _stepTarget(clientX, clientY) {
    const wr = this.stageWrap.getBoundingClientRect();
    if (clientX < wr.left || clientX > wr.right || clientY < wr.top || clientY > wr.bottom) return { off: true };
    const r = this.stage.getBoundingClientRect();
    const G = this._geom();
    const x = clientX - r.left, y = clientY - r.top;
    if (y > G.H + 10 || !this.doc.columns.length) return { off: true };
    const cx = G.alg ? G.W - x : x;
    const { b } = G.bandAt(y);
    if (cx < LEFT - DT || cx > G.bandEnd(b) + DT) return { off: true };
    const inBand = G.slots.filter(v => v.band === b && !v.empty);
    if (!inBand.length) return { off: true };
    const sl = inBand.find(v => cx < v.x0 + v.w) || inBand[inBand.length - 1];
    return { t0: sl.t0, t1: sl.t1 };
  }

  /** The step boundary nearest client (x, y) — { at } (0: before the first step) — or { off: true }. */
  _boundaryTarget(clientX, clientY) {
    const wr = this.stageWrap.getBoundingClientRect();
    if (clientX < wr.left || clientX > wr.right || clientY < wr.top || clientY > wr.bottom) return { off: true };
    const r = this.stage.getBoundingClientRect();
    const G = this._geom();
    const x = clientX - r.left, y = clientY - r.top;
    if (y > G.H + 10) return { off: true };
    const cx = G.alg ? G.W - x : x;
    const { b } = G.bandAt(y);
    if (cx < LEFT - DT || cx > G.bandEnd(b) + DT / 2) return { off: true };
    // the nearest boundary in that band that shows (not inside a collapsed group); its end is the next band's start
    const inBand = G.slots.filter(v => v.band === b);
    let best = null;
    for (const sl of inBand) if (!best || Math.abs(sl.x0 - cx) < Math.abs(best.x - cx)) best = { x: sl.x0, at: sl.t0 };
    const lastSl = inBand[inBand.length - 1];
    if (lastSl && b < G.bands - 1 && Math.abs(lastSl.x0 + lastSl.w - cx) < Math.abs(best.x - cx)) best = { at: lastSl.t1 + 1 };
    return { at: best.at };
  }

  /**
   * Make an edit, but take it back if it puts a gate on a classical wire
   * (strict PQP typing: after a measurement only controls may follow).
   */
  _typed(edit) {
    const before = this._classicalErrors();
    const result = edit();
    const err = this._classicalErrors().find(m => !before.includes(m));
    if (err) {
      this.doc.undo();
      this._toast(err.replace(/^Step \d+: /, ''));
      return null;
    }
    return result;
  }

  _classicalErrors() {
    if (!this.doc.isMixed()) return [];
    return this.doc.toIR().diagnostics.filter(d => d.severity === 'error' && /classical/.test(d.message)).map(d => d.message);
  }

  /**
   * Where a drop at client (x, y) lands: { t, q, insert } for a step or a
   * gap between steps, { off: true } outside the circuit, or null.
   */
  _dropTarget(clientX, clientY) {
    const r = this.stage.getBoundingClientRect();
    const wr = this.stageWrap.getBoundingClientRect();
    if (clientX < wr.left || clientX > wr.right || clientY < wr.top || clientY > wr.bottom) return { off: true };
    const G = this._geom();
    const x = clientX - r.left, y = clientY - r.top;
    const cx = G.alg ? G.W - x : x;
    const { b, ly } = G.bandAt(y);
    const q = Math.floor((ly - TOP) / DQ);
    if (q < 0 || q >= G.n) return { off: true };
    if (cx < LEFT - DT / 2 || cx > G.bandEnd(b) + DT / 2) return { off: true };
    const nCols = this.doc.columns.length;
    const inBand = G.slots.filter(v => v.band === b);
    const sl = inBand.find(v => cx < v.x0 + v.w);
    if (!sl) return { t: inBand[inBand.length - 1].t1 + 1 >= nCols ? nCols : inBand[inBand.length - 1].t1 + 1, q, insert: inBand[inBand.length - 1].t1 + 1 < nCols };
    const f = (cx - sl.x0) / sl.w;
    const gapAt = t => (t >= nCols ? { t: nCols, q, insert: false } : { t, q, insert: true });
    if (sl.empty) return { t: nCols, q, insert: false };
    if (f < 0.2) return gapAt(sl.t0);
    if (f > 0.8) return gapAt(sl.t1 + 1);
    if (sl.group) return q >= sl.group.q0 && q <= sl.group.q1 ? { blocked: true, group: sl.group.id, q } : { beside: sl.group.id, t: sl.t0, q, insert: false };
    return { t: sl.t0, q, insert: false };
  }

  _showIndicator(t) {
    const ind = this.indicator;
    if (!ind) return;
    if (!t || t.off || t.blocked) { ind.hidden = true; return; }
    const G = this._geom();
    ind.hidden = false;
    if (t.at !== undefined) {
      const cx = G.boundaryX(t.at);
      ind.className = 'circuit-drop-indicator gap bookmark';
      ind.style.left = G.X(cx - 2, 4) + 'px'; ind.style.top = (G.bandY(G.boundaryBand(t.at)) + 4) + 'px';
      ind.style.width = '4px'; ind.style.height = (G.BAND_H - 8) + 'px';
    } else if (t.insert) {
      const cx = G.boundaryX(t.t) ?? G.end;
      const by = G.boundaryX(t.t) === null ? G.bandY(G.bands - 1) : G.bandY(G.boundaryBand(t.t));
      ind.className = 'circuit-drop-indicator gap';
      ind.style.left = G.X(cx - 2, 4) + 'px'; ind.style.top = (by + TOP / 2) + 'px';
      ind.style.width = '4px'; ind.style.height = (G.BAND_H - TOP) + 'px';
    } else {
      ind.className = 'circuit-drop-indicator slot';
      ind.style.left = G.X(G.colX(t.t) - GATE / 2 - 3, GATE + 6) + 'px';
      ind.style.top = (G.wireY(t.q, t.t) - GATE / 2 - 3) + 'px';
      ind.style.width = (GATE + 6) + 'px'; ind.style.height = (GATE + 6) + 'px';
    }
  }

  /* ---------------- Keyboard ---------------- */

  _onKeyDown(e) {
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.deleteSelected(); }
    else if (e.key === 'Escape') { this._select(null); }
    else if ((e.key === 'c' || e.key === 'x') && mod && !e.shiftKey) { e.preventDefault(); this.copySelected(e.key === 'x'); }
    else if (e.key === 'v' && mod && !e.shiftKey) { e.preventDefault(); this.paste(); }
    else if ((e.key === 'g' || e.key === 'G') && !mod && !e.altKey) { e.preventDefault(); if (e.shiftKey) this.ungroupSelected(); else this.groupSelected(); }
    else if (e.key === 'Enter' && this._selectedGroup()) { e.preventDefault(); const g = this._selectedGroup(); this.doc.setCollapsed(g.id, !g.collapsed); }
    else if (e.key === 'a' && mod) {
      e.preventDefault();
      this._selectCells(this.doc.columns.flatMap((col, t) => col.map((c, q) => (c ? { t, q } : null)).filter(Boolean)));
    }
    else if (e.key === 'z' && mod && !e.shiftKey) { e.preventDefault(); if (!this.doc.undo()) this._toast('Nothing to undo'); }
    else if ((e.key === 'z' && mod && e.shiftKey) || (e.key === 'y' && mod)) { e.preventDefault(); if (!this.doc.redo()) this._toast('Nothing to redo'); }
  }

  _toast(msg) { toast(this.el, msg); }

  /** The circuit wraps to the panel's width: lay it out again when that changes. */
  onResize() {
    const w = this.stageWrap ? this.stageWrap.clientWidth : 0;
    if (w && w !== this._wrapWidth) { this._wrapWidth = w; this.render(); }
  }

  destroy() {
    if (this._offHighlight) this._offHighlight();
    if (this._ro) this._ro.disconnect();
    if (this.doc) this.doc.offChange(this._onDocChange);
    DocumentStore.offListChange(this._onStoreChange);
    Session.offChange(this._onSessionRename);
    window.removeEventListener('pointermove', this._mm);
    window.removeEventListener('pointerup', this._mu); window.removeEventListener('pointercancel', this._mu);
    if (this.drag) this.drag.ghost.remove();
    if (this.doc) { this.selection = null; this._announceSelection(); }
    this.el.remove();
  }
}

/** "2–4" for consecutive numbers, else "1, 3, 4". */
function range(ns) {
  const consecutive = ns.every((n, i) => i === 0 || n === ns[i - 1] + 1);
  return ns.length > 2 && consecutive ? `${ns[0]}–${ns[ns.length - 1]}` : ns.join(', ');
}

/** What a reading of a diagram means, in a line: how it equals the diagram, how likely its post-selections are, its notes. */
export function readingText(info, doc) {
  if (info.why) return `Cannot be read as a circuit: ${info.why}${doc && doc.columns.length ? ' (showing the last reading that did)' : ''}`;
  const { result, check } = info;
  if (!result || !check) return '';
  const parts = [];
  if (check.status === 'fail') parts.push(`✗ not the diagram: ${check.hint}`);
  else if (check.status !== 'ok') parts.push(`not checked: ${check.hint}`);
  else {
    const s = check.scalar ? scalarText(check.scalar) : '1';
    const sym = check.symbols && check.symbols.length ? ` (checked for random values of ${check.symbols.join(', ')})` : '';
    if (check.deterministic) parts.push(`every measurement outcome, corrected, gives the diagram${sym}`);
    else parts.push(`${s === '1' ? 'circuit = diagram' : `diagram = ${s} × circuit`}${sym}`);
  }
  const ch = check.chance, ps = result.counts.postselected;
  if (ch) {
    const unit = ch.assumed && ch.assumed.length ? `, if ${ch.assumed.join(', ')} ${ch.assumed.length === 1 ? 'is' : 'are'} unitary` : '';
    if (ps === 0 && ch.every !== undefined && Math.abs(ch.every - 1) < 1e-9) parts.push(`no post-selection: it works every time${unit}`);
    else if (ch.every !== undefined) parts.push(`${ps} output${ps === 1 ? '' : 's'} post-selected: they all come out right with probability ${chanceText(ch.every)} for every input${unit}`);
    else parts.push(`${ps} output${ps === 1 ? '' : 's'} post-selected: they all come out right with probability between ${chanceText(ch.min)} and ${chanceText(ch.max)}, depending on the input${unit}`);
  }
  return [...parts, ...result.notes].join(' · ');
}

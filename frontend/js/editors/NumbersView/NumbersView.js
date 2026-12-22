/**
 * NumbersView — the numbers behind a picture.
 *
 * Linked to a circuit or diagram (or the gates selected in a circuit, its
 * shown bookmark π_n, the nodes selected in a diagram, or — with only wires
 * selected — what is on those wires: everything that flows into them; see
 * Subject.js), it shows:
 *   · the matrix, written out (exact where it can be: 1/√2 · [[1, 1], [1, −1]]),
 *     or as a color map: brightness = magnitude, hue = phase
 *     (red 0, green π/2, cyan π, violet 3π/2), rows and columns labeled by basis states
 *   · for a state: its state vector or its density matrix ρ = |ψ⟩⟨ψ| (a switch
 *     picks which); a mixed state has only ρ, unless ρ is pure (rank 1)
 *   · for one qubit: the Bloch sphere (a pure state on the surface, a mixed one inside)
 *   · as a tensor (PQS ch. 2): the same numbers as an array with one axis per leg, each
 *     of length 2, or flattened to the vector/matrix; each leg has a color, and hovering
 *     an entry shows its index on each leg of the diagram (TensorArray.js)
 *   · for a quantum process (the doubled picture): its density operator /
 *     channel, and the probabilities of its classical outcomes
 *
 * (Amplitudes and their probabilities, in circle notation or as a list:
 * the Amplitude Viewer.)
 *
 * PQP makes the point that pictures and numbers say the same thing; this
 * panel keeps the numbers one glance away.
 */
import DocumentStore from '../DocumentStore.js';
import { fillDocSelect } from '../../ui/DocPicker.js';
import { subjectOf, sumNote, bookmarkName } from '../Subject.js';
import { densityOf, pureVector, basisLabels, choiOf } from '../../core/DensityMatrix.js';
import { evaluateDiagram, symbolsNote } from '../../core/ProcessDirac.js';
import Tensor from '../../core/Tensor.js';
import C from '../../core/Complex.js';
import Highlight from '../../core/Highlight.js';
import { legsOf, tensorArrayEl, MAX_LEGS } from './TensorArray.js';
import { niceMatrix, niceComplex, nicePhase, phaseDegrees, percent as pct } from '../../core/NiceNumbers.js';
import { matrixKinds, rank, singularValues, schmidtCoefficients, hermitianEigenvalues } from '../../core/LinAlg.js';
import { exportButton } from '../../export/ExportHub.js';
import { matrixSource } from '../../export/Sources.js';

/** What the reader does to an entry: hover with a mouse, tap with a finger. */
const POINT = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'tap' : 'hover';
const MAX_DIM = 64;           // matrices up to 64 × 64 (6 qubits) are drawn
const MAX_NUM_COLS = 16, MAX_NUM_ROWS = 64;   // …and written out up to 16 columns, 64 rows

export default class NumbersView {
  static get typeName() { return 'Numbers Editor'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.container = containerEl;
    this.el = document.createElement('div');
    this.el.className = 'numbers-view';
    containerEl.appendChild(this.el);

    // Linked to: …
    const bar = document.createElement('div');
    bar.className = 'numbers-bar';
    const lab = document.createElement('span'); lab.textContent = 'Linked to:'; lab.className = 'numbers-dim';
    this.selectEl = document.createElement('select');
    this.selectEl.className = 'editor-type-select';
    this.selectEl.addEventListener('change', () => this._link(this.selectEl.value || null));
    this.selNoteEl = document.createElement('span'); this.selNoteEl.className = 'numbers-dim';
    this.wholeBtn = document.createElement('button');
    this.wholeBtn.className = 'numbers-btn'; this.wholeBtn.textContent = 'Whole diagram';
    this.wholeBtn.title = 'Show the whole circuit or diagram rather than the selection';
    this.wholeBtn.hidden = true;
    // Whole diagram ↔ Selection: the selection is kept (it is still selected in its editor), so it can be shown again
    this.wholeBtn.addEventListener('click', () => {
      if (this.selection && this.whole) { this.whole = false; this.render(); return; }
      if (this.selection) this.whole = true;
      if (this.doc && this.doc.kind === 'circuit') this.doc.showBookmark(null);
      this.render();
    });
    // A circuit: what to show — the selection (or the shown bookmark), the whole circuit, or any steps a…b (a slice)
    this.showWrap = document.createElement('span'); this.showWrap.className = 'numbers-show'; this.showWrap.hidden = true;
    const showLab = document.createElement('span'); showLab.className = 'numbers-dim'; showLab.textContent = 'Show';
    this.showEl = document.createElement('select'); this.showEl.className = 'editor-type-select';
    this.showEl.title = 'What to show: the selection in the circuit, the whole circuit, or any of its steps (a slice: their matrix, step by step)';
    this.showEl.addEventListener('change', () => this._setShow(this.showEl.value));
    this.stepsWrap = document.createElement('span'); this.stepsWrap.className = 'numbers-steps'; this.stepsWrap.hidden = true;
    const num = title => { const i = document.createElement('input'); i.type = 'number'; i.min = 1; i.step = 1; i.className = 'numbers-step-input'; i.title = title;
      i.addEventListener('change', () => this._readSteps()); i.addEventListener('keydown', e => e.stopPropagation()); return i; };
    this.stepFromEl = num('The first step of the slice'); this.stepToEl = num('The last step of the slice');
    const dash = document.createElement('span'); dash.className = 'numbers-dim'; dash.textContent = '–';
    this.stepsWrap.append(this.stepFromEl, dash, this.stepToEl);
    // hovering the step fields shades those steps in the circuit
    this.stepsWrap.addEventListener('mouseenter', () => {
      if (!this.steps || !this.doc) return;
      const [a, b] = this._clampSteps();
      Highlight.emit({ circuitId: this.doc.id, columns: Array.from({ length: b - a + 1 }, (_, k) => a + k) }, this._source);
    });
    this.stepsWrap.addEventListener('mouseleave', () => Highlight.clear(this._source));
    this.showWrap.append(showLab, this.showEl, this.stepsWrap);
    bar.append(lab, this.selectEl, this.showWrap, this.selNoteEl, this.wholeBtn);
    this.el.appendChild(bar);
    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'numbers-body';
    this.el.appendChild(this.bodyEl);
    this.tipEl = document.createElement('div');
    this.tipEl.className = 'numbers-tip'; this.tipEl.hidden = true;
    this.el.appendChild(this.tipEl);

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this._onSelection = e => {
      if (!this.doc || e.detail.docId !== this.doc.id) return;
      const nodeIds = e.detail.nodeIds || [], wireIds = e.detail.wireIds || [], cells = e.detail.cells || [];
      const layers = Array.isArray(e.detail.layers) ? e.detail.layers : null, steps = Array.isArray(e.detail.steps) ? e.detail.steps : null;
      // Showing the whole circuit, and the selection is just what was added (a dropped gate, a paste):
      // keep showing the whole circuit, with the new selection there to show when asked for
      const showingWhole = !this.steps && (this.whole || !this.selection) && !(this.doc.kind === 'circuit' && this.doc.shownBookmark !== null);
      this.selection = nodeIds.length || wireIds.length || cells.length || layers || steps ? { nodeIds, wireIds, cells, layers, steps } : null;
      this.whole = !!(e.detail.created && showingWhole && this.selection);   // else a new selection is shown (but chosen steps stay until Show changes)
      this._scheduleRender();
    };
    window.addEventListener('qpp:selection', this._onSelection);

    this.doc = null; this.selection = null;
    this.matrixView = st.matrixView === 'colour' ? 'colour' : 'numbers';
    this.stateView = st.stateView === 'density' ? 'density' : 'vector';
    this.tensorView = st.tensorView === 'flat' ? 'flat' : 'array';
    this._source = 'numbers-' + Math.random().toString(36).slice(2, 8);   // hover-linking (Highlight.js)
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0] || DocumentStore.list('diagram')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null, matrixView: this.matrixView, stateView: this.stateView, tensorView: this.tensorView }; }

  _refreshSelect() { fillDocSelect(this.selectEl, this.doc ? this.doc.id : ''); }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDocChange);
    this.doc = id ? DocumentStore.get(id) : null;
    this.selection = null; this.whole = false; this.steps = null;
    if (this.doc) this.doc.onChange(this._onDocChange);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this.render();
  }

  _scheduleRender() {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this.render());
  }

  /**
   * What to evaluate: the selected nodes (a fragment of a diagram); with only
   * wires selected, what is on them (their past); otherwise the whole document.
   * @returns {{ ir, what: string, wires?: object }|{ none: string }}
   */
  _subject() {
    if (this.steps && this.doc.kind === 'circuit') return subjectOf(this.doc, { steps: this._clampSteps() });
    return subjectOf(this.doc, this.whole ? null : this.selection);
  }

  /** The chosen steps, inside the circuit as it is now (0-based, first ≤ last). */
  _clampSteps() {
    const last = Math.max(0, this.doc.columns.length - 1), c = t => Math.max(0, Math.min(last, t));
    const [a, b] = this.steps.map(c);
    return a <= b ? [a, b] : [b, a];
  }

  /** The Show menu (a circuit): 'auto' (the selection, or the shown bookmark), 'whole', or 'steps'. */
  _setShow(v) {
    if (v === 'steps') {
      if (!this.steps) {
        // start from the selected gates' steps, else every step
        const sel = this.selection, ts = sel && Array.isArray(sel.steps) ? sel.steps : sel && sel.cells && sel.cells.length ? sel.cells.map(c => c.t) : null;
        this.steps = ts ? [Math.min(...ts), Math.max(...ts)] : [0, Math.max(0, this.doc.columns.length - 1)];
      }
    } else {
      this.steps = null;
      this.whole = v === 'whole' && !!this.selection;
      if (v === 'whole') this.doc.showBookmark(null);
    }
    this.render();
  }

  _readSteps() {
    const n = this.doc ? this.doc.columns.length : 0;
    const a = Math.round(+this.stepFromEl.value || 1), b = Math.round(+this.stepToEl.value || n);
    this.steps = [a - 1, b - 1];
    this.render();
  }

  /** The Show menu's options and the step fields, as things are now. */
  _refreshShow() {
    const circ = !!this.doc && this.doc.kind === 'circuit' && this.doc.columns.length > 0;
    this.showWrap.hidden = !circ;
    this.wholeBtn.hidden = this.wholeBtn.hidden || circ;
    if (!circ) return;
    const b = this.doc.shownBookmark, opts = [];
    if (this.selection) opts.push(['auto', 'Selection']);
    else if (b !== null && b !== undefined) opts.push(['auto', `At ${bookmarkName(b)}`]);
    opts.push([this.selection || (b !== null && b !== undefined) ? 'whole' : 'auto', 'Whole circuit'], ['steps', 'Steps']);
    this.showEl.replaceChildren(...opts.map(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; }));
    this.showEl.value = this.steps ? 'steps' : this.whole ? 'whole' : 'auto';
    this.stepsWrap.hidden = !this.steps;
    if (this.steps) {
      const n = this.doc.columns.length, [a, c] = this._clampSteps();
      for (const i of [this.stepFromEl, this.stepToEl]) i.max = n;
      this.stepFromEl.value = a + 1; this.stepToEl.value = c + 1;
    }
  }

  /** A note saying which wires the selected gates' matrix acts on. */
  _gatesNote(g) {
    const others = this.doc.nQubits - g.qubits.length;
    const parts = [`On ${g.label}${others ? ` only (the other ${others === 1 ? 'qubit is' : others + ' qubits are'} left out: there it is the identity)` : ''}, in ⊗ order${g.qubits.length > 1 ? ` (${this.doc.tensorOrder === 'little-endian' ? 'the top wire is the last ket digit' : 'the top wire is the first ket digit'})` : ''}`];
    if (g.steps.length > 1) parts.push('the steps are composed in circuit order (the first selected step acts first)');
    if (g.grew) parts.push('a control or swap makes its whole step one gate, so the rest of its step is included');
    this._note(parts.map(p => p[0].toUpperCase() + p.slice(1)).join('. ') + '.');
  }

  /** A note saying what "on the selected wire" means here, when it is more than a state of that wire. */
  _wireNote(w) {
    const parts = [];
    const one = w.count === 1;
    if (w.inputs) parts.push(`what is on ${one ? 'it' : 'them'} depends on ${w.inputs} open input${w.inputs === 1 ? '' : 's'} below, so it is a map from ${w.inputs === 1 ? 'that input' : 'those inputs'}`);
    const others = w.outputs - w.selected.length;
    if (others > 0) parts.push(`what flows into ${one ? 'it' : 'them'} has ${others} other output wire${others === 1 ? '' : 's'}, included as ${others === 1 ? 'a' : ''} further output${others === 1 ? '' : 's'}: the selected ${one ? 'wire is output' : 'wires are outputs'} ${w.selected.map(i => i + 1).join(', ')} of ${w.outputs}, left to right`);
    if (parts.length) this._note(parts.map(p => p[0].toUpperCase() + p.slice(1)).join('. ') + '.');
  }

  /** A note on a layer of the ∘/⊗ view: what its identities are, and how the layers make the whole. */
  _layerNote(l) {
    const parts = [];
    if (l.kind === 'steps') {
      if (l.identities) parts.push(`a wire with no gate in a step is the identity there, so each step is a matrix on all ${l.nQubits} wires and the steps multiply`);
      if (l.to !== undefined) parts.push('the first step acts first, so it is on the right');
      if (parts.length) this._note(parts.map(p => p[0].toUpperCase() + p.slice(1)).join('. ') + '.');
      return;
    }
    if (l.to !== undefined) {
      if (l.identities) parts.push('the wires passing through each layer are part of it as identities (marked 1), so each layer’s inputs match the outputs of the one below, and the layers multiply');
    } else if (l.identities) parts.push(`The wire${l.identities === 1 ? '' : 's'} passing through this layer ${l.identities === 1 ? 'is' : 'are'} part of it as ${l.identities === 1 ? 'an identity' : 'identities'} (marked 1), so its legs, read left to right, match the layers below and above`);
    if (l.count > 1) parts.push(`the whole diagram is layer ${l.count} ∘ ${l.count > 2 ? '… ∘ ' : ''}layer 1 (and any scalars), where wires that cross between layers are swaps`);
    if (parts.length) this._note(parts.map(p => p[0].toUpperCase() + p.slice(1)).join('. ') + '.');
  }

  /**
   * Adjacent layers, multiplied out: L_n · … · L_1 = M, each layer's matrix
   * written out (or as a color map) side by side. The first layer acts first,
   * so it is on the right.
   */
  _layersProduct(l, T) {
    const parts = l.parts.slice().reverse();
    const names = parts.map(p => p.name || `L${sub(p.index + 1)}`);
    this._section(l.kind === 'steps' ? 'As a product of its steps' : 'As a product of its layers', `${names.join(' · ')} = M — the first ${l.kind === 'steps' ? 'step' : 'layer'} acts first, so it is on the right`);
    const row = document.createElement('div'); row.className = 'numbers-product';
    const labelsFor = (M, kinds) => kinds
      ? [pairLabels(kinds.out), pairLabels(kinds.in).map(bra)]
      : [basisLabels(Math.round(Math.log2(M.rows))), basisLabels(Math.round(Math.log2(M.cols))).map(bra)];
    const term = (caption, title, M, kinds) => {
      const col = document.createElement('div'); col.className = 'numbers-product-term';
      const cap = document.createElement('div'); cap.className = 'numbers-product-cap'; cap.textContent = caption; cap.title = title;
      col.appendChild(cap);
      const [rl, cl] = labelsFor(M, kinds);
      const before = this.bodyEl.childNodes.length;
      const tooBig = M.cols > MAX_NUM_COLS || M.rows > MAX_NUM_ROWS;
      if (this.matrixView === 'numbers' && !tooBig) this._numbers(M, rl, cl); else this._heatmap(M, rl, cl);
      col.append(...[...this.bodyEl.childNodes].slice(before));
      const dims = document.createElement('div'); dims.className = 'numbers-dim'; dims.textContent = `${M.rows} × ${M.cols}`;
      col.appendChild(dims);
      row.appendChild(col);
    };
    const op = text => { const o = document.createElement('div'); o.className = 'numbers-product-op'; o.textContent = text; row.appendChild(o); };
    parts.forEach((p, i) => {
      if (i) op('·');
      term(`${names[i]} · ${p.caption || `layer ${p.index + 1}`}`,
        (() => { const what = p.caption ? p.caption[0].toUpperCase() + p.caption.slice(1) : `Layer ${p.index + 1}`;
          return p.identities ? `${what}, with ${p.identities} wire${p.identities === 1 ? '' : 's'} ${p.caption ? 'idle' : 'passing through'} as identit${p.identities === 1 ? 'y' : 'ies'}` : what; })(),
        p.tensor, p.kinds);
    });
    op('=');
    const first = parts[parts.length - 1].kinds, last = parts[0].kinds;
    term('M', 'The product: what these layers do together', T, first && last ? { in: first.in, out: last.out } : null);
    this.bodyEl.appendChild(row);
  }

  render() {
    Highlight.clear(this._source);        // the tensor's leg marks go with it
    this.bodyEl.innerHTML = '';
    this.tipEl.hidden = true;
    this.wholeBtn.hidden = !this.selection && !(this.doc && this.doc.kind === 'circuit' && this.doc.shownBookmark !== null);
    if (this.doc) this.wholeBtn.textContent = this.selection && this.whole ? 'Selection' : this.doc.kind === 'circuit' ? 'Whole circuit' : 'Whole diagram';
    this.wholeBtn.title = this.selection && this.whole ? 'Show the selection again' : 'Show the whole circuit or diagram rather than the selection';
    this._refreshShow();
    if (!this.doc) { this._note('Link a circuit or diagram to see its numbers'); this.selNoteEl.textContent = ''; return; }
    let subj;
    try { subj = this._subject(); } catch (e) { this._note(`Could not read the diagram: ${e.message}`); return; }
    if (subj.none) { this.selNoteEl.textContent = ''; this.wholeBtn.hidden = this.doc.kind === 'circuit'; this._note(subj.none); return; }
    this.selNoteEl.textContent = subj.what;
    this._subj = subj;
    const ir = subj.ir;
    if (subj.sum && !ir.isValid) { this._note(sumNote(subj)); return; }
    if (!ir.isValid) { this._note('The diagram has errors: ' + ir.diagnostics.filter(d => d.severity === 'error').map(d => d.message).join('; ')); return; }
    const { tensor: T, symbolic, reason } = evaluateDiagram(ir);
    if (!T) { this._note(symbolic ? symbolsNote(ir) : (reason || 'No numbers for this')); return; }
    const kinds = ir.doubled && ir.boundaryKinds ? ir.boundaryKinds : null;
    if (kinds) this._process(T, kinds); else this._linear(T, ir);
    const openIn = kinds ? kinds.in.length : (T.cols > 1 ? 1 : 0);
    if (subj.wires || subj.gates || subj.layer || (subj.bookmark !== undefined && openIn)) {
      const head = this.bodyEl.querySelector('.numbers-head');
      const before = this.bodyEl.childNodes.length;
      if (subj.wires) this._wireNote(subj.wires);
      else if (subj.gates) this._gatesNote(subj.gates);
      else if (subj.layer) { this._layerNote(subj.layer); if (subj.layer.parts) this._layersProduct(subj.layer, T); }
      else this._note('The circuit has open inputs, so this bookmark is a map from them, not a state: choose input states (|0⟩, |+⟩, …) to see the state there.');
      // what was just added goes up, under the heading
      if (head) head.after(...[...this.bodyEl.childNodes].slice(before));
    }
  }

  /* ---------------- An ordinary linear map ---------------- */

  _linear(T, ir) {
    const nOut = Math.round(Math.log2(T.rows)), nIn = Math.round(Math.log2(T.cols));
    const what = T.rows === 1 && T.cols === 1 ? 'a scalar' : nIn === 0 ? `a state of ${nOut} qubit${nOut === 1 ? '' : 's'}`
      : nOut === 0 ? `an effect on ${nIn} qubit${nIn === 1 ? '' : 's'}` : `a map from ${nIn} to ${nOut} qubit${nOut === 1 ? '' : 's'}`;
    this._head(`It is ${what}`, `${T.rows} × ${T.cols}`);
    if (T.rows === 1 && T.cols === 1) { this._big(fmt(T.get(0, 0))); this._tensor(T, ir); return; }
    if (nIn === nOut && nIn > 0) {
      const U = T, UdU = Tensor.mul(Tensor.dagger(U), U), k = UdU.get(0, 0);
      const isUnitary = Math.abs(k[1]) < 1e-9 && k[0] > 1e-12 && Tensor.equal(UdU, Tensor.scale(k, Tensor.identity(T.cols)), 1e-8);
      if (isUnitary) this._badge(Math.abs(k[0] - 1) < 1e-9 ? 'unitary: U†U = 1' : `unitary up to the scalar √${round(k[0])}: U†U = ${round(k[0])}·1`);
    }
    const norm2 = T.d.reduce((s, z) => s + C.abs2(z), 0);
    if (nIn === 0) {
      this._state({ n: nOut, psi: T, rho: () => Tensor.mul(T, Tensor.dagger(T)), vecSub: 'its amplitudes, one per basis state',
        rhoSub: `a pure state: rank 1, tr ρ² = (tr ρ)²${Math.abs(norm2 - 1) > 1e-9 ? ` (tr ρ = ⟨ψ|ψ⟩ = ${round(norm2)})` : ''}` });
    } else this._matrix(nOut === 0 ? 'Row' : 'Matrix', T, basisLabels(nOut), basisLabels(nIn).map(bra));
    this._tensor(T, ir);
    this._properties(T, nIn, nOut);
    if (nIn === 0) {
      if (nOut === 1) {
        const a = T.get(0, 0), b = T.get(1, 0);
        const rho = Tensor.mul(T, Tensor.dagger(T));
        this._section('Bloch sphere', 'a pure state is on the surface');
        const fb = fmt(b), neg = /^[-−]/.test(fb) && !/[+]|\s[-−]\s/.test(fb.slice(1));
        this._bloch(blochOf(rho), `${fmt(a)} |0⟩ ${neg ? '−' : '+'} ${neg ? fb.slice(1) : fb} |1⟩`);
      }
    }
  }

  /**
   * What kind of map it is (PQP §4.3, §5.1): self-adjoint, positive, a
   * projector, an isometry; its rank and, when self-adjoint, its eigenvalues;
   * for a state of several qubits, how entangled it is across each cut
   * (Schmidt coefficients: one means a product state).
   */
  _properties(T, nIn, nOut) {
    const k = matrixKinds(T);
    const rows = [];
    const yes = (ok, text, why) => rows.push({ ok, text, why });
    const r = rank(T);
    if (nIn > 0 && nOut > 0) {
      if (nIn === nOut) {
        yes(k.selfAdjoint, 'self-adjoint', 'f† = f');
        yes(k.positive, 'positive', 'f = g†∘g for some g: self-adjoint with no negative eigenvalue');
        yes(k.projector, 'a projector', 'positive and P∘P = P');
      }
      if (nOut >= nIn && !k.unitary) yes(k.isometry, 'an isometry', 'f†∘f = 1');
    }
    this._section('Properties', `rank ${r} (of at most ${Math.min(T.rows, T.cols)})`);
    if (rows.length) {
      const ul = document.createElement('ul');
      ul.className = 'numbers-props';
      for (const x of rows) {
        const li = document.createElement('li');
        li.className = x.ok ? 'yes' : 'no';
        li.textContent = `${x.ok ? '✓' : '✗'} ${x.ok ? '' : 'not '}${x.text}`;
        li.title = x.why;
        ul.appendChild(li);
      }
      this.bodyEl.appendChild(ul);
    }
    const list = xs => xs.map(round).join(', ');
    if (k.eigenvalues) this._note(`Eigenvalues: ${list(k.eigenvalues)}`);
    else if (nIn > 0 && nOut > 0) this._note(`Singular values: ${list(singularValues(T))}`);
    if (nIn === 0 && nOut >= 2) {
      const lines = [];
      for (let a = 1; a < nOut; a++) {
        const sc = schmidtCoefficients(T, a);
        const cut = `${a === 1 ? 'wire 1' : `wires 1–${a}`} | ${a + 1 === nOut ? `wire ${nOut}` : `wires ${a + 1}–${nOut}`}`;
        lines.push(`${cut}: ${sc.length === 1 ? 'a product (Schmidt rank 1)' : `entangled, Schmidt rank ${sc.length}`} — coefficients ${list(sc)}`);
      }
      this._section('Entanglement', 'the Schmidt coefficients across each cut, in ⊗ order: one coefficient means a product state');
      for (const l of lines) this._note(l);
    }
  }

  /* ---------------- A quantum process (the doubled picture) ---------------- */

  _process(T, kinds) {
    const nq = k => k.filter(x => x === 'q').length, nc = k => k.filter(x => x === 'c').length;
    const isState = kinds.in.length === 0;
    const desc = isState
      ? `a quantum state (${nq(kinds.out)} qubit${nq(kinds.out) === 1 ? '' : 's'}${nc(kinds.out) ? `, ${nc(kinds.out)} classical bit${nc(kinds.out) === 1 ? '' : 's'}` : ''})`
      : `a quantum process: ${kinds.in.length} wire${kinds.in.length === 1 ? '' : 's'} in, ${kinds.out.length} out`;
    this._head(`It is ${desc}`, 'doubled picture');
    if (!isState) {
      const causal = isCausal(T, kinds);
      this._badge(causal ? 'causal: discarding the output = discarding the input' : 'not causal (discarding its output ≠ discarding its input)');
      this._matrix('As a doubled matrix', T, pairLabels(kinds.out), pairLabels(kinds.in), 'each quantum wire is a pair (conjugate, plain) — PQP’s f̂ = f̄ ⊗ f');
      this._choi(T, kinds);
      return;
    }
    // A state: its density operator (classical wires on the diagonal)
    const rho = densityOf(T, kinds.out);
    const n = kinds.out.length;
    const tr = Tensor.trace(rho)[0];
    const r = rank(rho), purity = Tensor.trace(Tensor.mul(rho, rho))[0] / (tr * tr);
    this._state({ n, psi: r === 1 ? pureVector(rho) : null, rho: () => rho,
      vecSub: 'ρ is pure (rank 1), so ρ = |ψ⟩⟨ψ|: ψ is fixed up to a global phase, chosen so its largest amplitude is positive',
      rhoSub: `ρ = Σ ${'|b⟩⟨a|'} · ρ(a,b)${nc(kinds.out) ? ' — a classical wire’s block is diagonal' : ''}${Math.abs(tr - 1) > 1e-9 ? ` (tr ρ = ${round(tr)})` : ''}`,
      mixed: r === 1 ? '' : `ρ is mixed (rank ${r}, purity tr ρ² = ${round(purity)} < 1): a probabilistic mixture of ${r} pure states, so no single |ψ⟩ gives ρ = |ψ⟩⟨ψ|` });
    if (nc(kinds.out) && nq(kinds.out)) {
      const cIdx = kinds.out.map((k, i) => (k === 'c' ? i : -1)).filter(i => i >= 0);
      const probs = new Map();
      for (let i = 0; i < rho.rows; i++) {
        const key = cIdx.map(w => (i >> (n - 1 - w)) & 1).join('');
        probs.set(key, (probs.get(key) || 0) + rho.get(i, i)[0] / tr);
      }
      this._section('Classical outcomes', 'the probability of each value of the classical wires');
      this._bars([...probs].sort().map(([k, p]) => ({ label: k, p })));
    }
    if (n === 1 && kinds.out[0] === 'q') {
      this._section('Bloch sphere', 'a mixed state is inside the sphere; its length is its purity');
      this._bloch(blochOf(rho), `purity tr ρ² = ${round(purity)}`);
    }
  }

  /* ---------------- Drawing ---------------- */

  /**
   * The Choi matrix Λ = Σᵢⱼ |i⟩⟨j| ⊗ Φ(|i⟩⟨j|), with what it says at a glance:
   * Φ is completely positive exactly when Λ ≥ 0, and its rank is the fewest
   * Kraus operators Φ can be written with.
   */
  _choi(T, kinds) {
    const L = choiOf(T, kinds);
    const eig = hermitianEigenvalues(L);
    const cp = eig && eig.every(x => x > -1e-9);
    this._badge(cp ? 'completely positive: its Choi matrix Λ ≥ 0'
      : eig ? 'not completely positive: its Choi matrix has a negative eigenvalue'
        : 'not completely positive: its Choi matrix is not self-adjoint');
    const r = rank(L);
    if (cp) this._badge(r === 1 ? 'Choi rank 1: one Kraus operator (a pure map, doubled)' : `Choi rank ${r}: at least ${r} Kraus operators`);
    const labels = choiLabels(kinds);
    this._matrix('Choi matrix Λ', L, labels, labels.map(bra),
      'Λ = Σᵢⱼ |i⟩⟨j| ⊗ Φ(|i⟩⟨j|): rows and columns are input ⊗ output — in PQP’s picture, the process with its input bent round a doubled cup');
  }

  /**
   * As a tensor (PQS ch. 2): one axis per leg, each of length 2. The legs,
   * each in its color; the array (or, with the switch, the same numbers
   * flattened). Hovering it colors the legs in the diagram, and an entry
   * writes its index (0 or 1) beside each one.
   */
  _tensor(T, ir) {
    // a product of steps or layers (Subject.js) has no boundary of its own: its legs are its matrix's shape
    if (!ir.inputBoundary || !ir.outputBoundary) {
      const bits = n => Math.round(Math.log2(n));
      if ((1 << bits(T.rows)) !== T.rows || (1 << bits(T.cols)) !== T.cols) return;
      const end = k => Array.from({ length: k }, (_, i) => ({ nodeId: null, portIndex: i }));
      ir = { nodes: new Map(), outputBoundary: end(bits(T.rows)), inputBoundary: end(bits(T.cols)) };
    }
    const legs = legsOf(ir), N = legs.length, nOut = legs.filter(l => l.dir === 'out').length, nIn = N - nOut;
    // a leg whose wire has a name (an index, as PQS writes them) is called by it
    if (this.doc && this.doc.kind === 'diagram') for (const l of legs) {
      const name = l.port && wireName(this.doc, l.port);
      if (name) l.name = `${name} (${l.name})`;
    }
    if ((1 << nOut) !== T.rows || (1 << nIn) !== T.cols) return;          // not one qubit per leg
    const s = document.createElement('div'); s.className = 'numbers-section numbers-state-as';
    const t = document.createElement('span'); t.textContent = 'As a tensor';
    const sw = document.createElement('span'); sw.className = 'numbers-switch';
    for (const [key, label, tip] of [['array', 'Array', 'An axis for each leg, each of length 2: nested grids, each block marked with its index on that axis'],
      ['flat', 'Flattened', 'The same numbers in a line: the output legs’ digits make the row, the input legs’ the column — the vector or matrix above']]) {
      const b = document.createElement('button');
      b.className = 'numbers-btn' + (this.tensorView === key ? ' on' : ''); b.textContent = label; b.title = tip;
      b.addEventListener('click', () => { if (this.tensorView !== key) { this.tensorView = key; this.render(); } });
      sw.appendChild(b);
    }
    const sum = document.createElement('span'); sum.className = 'numbers-dim';
    sum.textContent = N === 0 ? 'no legs: an array with no axes, which is a single number'
      : `${N} leg${N === 1 ? '' : 's'} (${nIn} in, ${nOut} out): an array with ${N} ax${N === 1 ? 'is' : 'es'}, each of length 2 — 2${sup(N)} = ${1 << N} number${N ? 's' : ''}`;
    s.append(t, sw, sum);
    this.bodyEl.appendChild(s);
    if (!N) return;
    if (N > MAX_LEGS) { this._note(`Arrays are drawn up to ${MAX_LEGS} legs (${1 << MAX_LEGS} numbers)`); return; }

    // the diagram's legs (or the circuit's wire ends), in their colors, while the pointer is over the tensor
    // (an entry: its index on each leg)
    const diagramId = this.doc && this.doc.kind === 'diagram' ? this.doc.id : null;
    const wires = this.doc && this.doc.kind === 'circuit' ? circuitLegs(this.doc, this._subj, nIn, nOut) : null;
    const emit = (idx, only = null) => {
      const pick = (l, k) => only === null || only === k;
      if (diagramId) {
        const marks = legs.map((l, k) => l.port && pick(l, k) ? { ...l.port, color: l.color, value: idx ? idx[k] : null } : null).filter(Boolean);
        Highlight.emit({ docId: diagramId, legs: marks }, this._source);
      } else if (wires) {
        const marks = legs.map((l, k) => pick(l, k) ? { dir: l.dir, q: wires[l.dir][l.k], color: l.color, value: idx ? idx[k] : null } : null).filter(Boolean);
        Highlight.emit({ circuitId: this.doc.id, circuitLegs: marks }, this._source);
      }
    };
    const chips = document.createElement('div'); chips.className = 'tensor-legs';
    const chipEls = legs.map((l, k) => {
      const c = document.createElement('span'); c.className = 'tensor-leg';
      c.style.borderColor = l.color; c.style.color = l.color; c.textContent = l.name;
      c.title = l.port ? `Leg ${l.name}: axis ${k + 1} of the array (hover to find it in the diagram)`
        : wires ? `Leg ${l.name}: axis ${k + 1} of the array — qubit ${wires[l.dir][l.k]}’s ${l.dir === 'in' ? 'input' : 'output'} (hover to find it in the circuit)`
        : `Leg ${l.name}: axis ${k + 1} of the array`;
      c.addEventListener('mouseenter', () => { arr._mark(null, k); emit(null, k); });
      c.addEventListener('mouseleave', () => { arr._mark(null); Highlight.clear(this._source); });
      chips.appendChild(c);
      return c;
    });
    const arr = tensorArrayEl({ T, legs, view: this.tensorView, onHover: (idx, leg) => {
      chipEls.forEach((c, k) => { c.textContent = idx ? `${legs[k].name} = ${idx[k]}` : legs[k].name; c.classList.toggle('hot', leg === k); });
      if (idx === null && leg === undefined) { Highlight.clear(this._source); return; }
      emit(idx, leg === undefined ? null : leg);
    } });
    arr.addEventListener('mouseenter', () => emit(null));
    this.bodyEl.append(chips, arr);
  }

  _note(text) { const p = document.createElement('div'); p.className = 'numbers-note'; p.textContent = text; this.bodyEl.appendChild(p); }
  _head(text, side) {
    const h = document.createElement('div'); h.className = 'numbers-head';
    const a = document.createElement('span'); a.textContent = text;
    const b = document.createElement('span'); b.className = 'numbers-dim'; b.textContent = side;
    h.append(a, b); this.bodyEl.appendChild(h);
  }
  _badge(text) { const b = document.createElement('div'); b.className = 'numbers-badge'; b.textContent = text; this.bodyEl.appendChild(b); }
  _big(text) { const b = document.createElement('div'); b.className = 'numbers-big'; b.textContent = text; this.bodyEl.appendChild(b); }
  _section(title, sub) {
    const s = document.createElement('div'); s.className = 'numbers-section';
    const t = document.createElement('span'); t.textContent = title;
    const d = document.createElement('span'); d.className = 'numbers-dim'; d.textContent = sub || '';
    s.append(t, d); this.bodyEl.appendChild(s);
  }

  /**
   * A state, as its state vector or its density matrix: a switch picks which
   * (kept for every state the panel shows). A mixed state has no state
   * vector, so it shows ρ, with the vector button off.
   * @param {{ n: number, psi: Tensor|null, rho: () => Tensor, vecSub: string, rhoSub: string, mixed?: string }} o
   */
  _state(o) {
    const s = document.createElement('div'); s.className = 'numbers-section numbers-state-as';
    const t = document.createElement('span'); t.textContent = 'State as';
    const sw = document.createElement('span'); sw.className = 'numbers-switch';
    const view = o.psi ? this.stateView : 'density';
    for (const [key, label, tip] of [['vector', 'State vector |ψ⟩', 'Its amplitudes: a column, one entry per basis state'],
      ['density', 'Density matrix ρ', 'ρ = |ψ⟩⟨ψ| (for a mixed state, the mixture of its pure states)']]) {
      const b = document.createElement('button');
      b.textContent = label; b.dataset.view = key;
      b.className = view === key ? 'on' : '';
      b.disabled = key === 'vector' && !o.psi;
      b.title = b.disabled ? `No state vector: ${o.mixed}` : tip;
      b.addEventListener('click', () => { if (this.stateView !== key) { this.stateView = key; this.render(); } });
      sw.appendChild(b);
    }
    s.append(t, sw);
    this.bodyEl.appendChild(s);
    const labels = basisLabels(o.n);
    if (view === 'vector') this._matrix('State vector |ψ⟩', o.psi, labels, ['·'], o.vecSub);
    else {
      const rho = o.rho();
      if (rho.rows > MAX_DIM) { this._note(`ρ is ${rho.rows} × ${rho.rows}: too large to draw`); return; }
      this._matrix(o.psi ? 'Density matrix ρ = |ψ⟩⟨ψ|' : 'Density matrix ρ', rho, labels, labels.map(bra), [o.rhoSub, o.mixed].filter(Boolean).join(' · '));
    }
  }

  /**
   * A matrix section: its numbers written out, or its color map (a switch in
   * the heading picks which; the choice is kept for every matrix in the panel).
   */
  _matrix(title, M, rowLabels, colLabels, sub = '') {
    const s = document.createElement('div'); s.className = 'numbers-section';
    const t = document.createElement('span'); t.textContent = title;
    const sw = document.createElement('span'); sw.className = 'numbers-switch';
    for (const [key, label, tip] of [['numbers', 'Numbers', 'The entries, written out'], ['colour', 'Color map', 'Brightness: size · color: phase (red 0, green π/2, cyan π, violet 3π/2)']]) {
      const b = document.createElement('button');
      b.textContent = label; b.title = tip;
      b.className = this.matrixView === key ? 'on' : '';
      b.addEventListener('click', () => { if (this.matrixView !== key) { this.matrixView = key; this.render(); } });
      sw.appendChild(b);
    }
    const tooBig = M.cols > MAX_NUM_COLS || M.rows > MAX_NUM_ROWS;
    const numbers = this.matrixView === 'numbers' && !tooBig;
    const d = document.createElement('span'); d.className = 'numbers-dim';
    d.textContent = [sub, numbers ? `${POINT} an entry for its size and phase` : `brightness: size · color: phase (${POINT} a cell)`,
      this.matrixView === 'numbers' && tooBig ? `too large to write out (up to ${MAX_NUM_COLS} columns), so as a color map` : ''].filter(Boolean).join(' · ');
    const ex = exportButton(() => matrixSource(M, rowLabels, colLabels, { title: `${title}${this.doc ? ` · ${this.doc.name}` : ''}`, view: numbers ? 'numbers' : 'colour', owner: this }),
      { className: 'mini', text: '⤓', title: `Export this ${M.cols === 1 ? 'vector' : 'matrix'} — PNG, JPEG, PDF, LaTeX (opens Export Options)` });
    s.append(t, sw, ex, d); this.bodyEl.appendChild(s);
    // the symbol the hover tip names an entry with: ⟨0|M|1⟩, ⟨0|ψ⟩, ⟨0|ρ|1⟩
    this._entrySym = /Λ/.test(title) ? 'Λ' : /ρ/.test(title) ? 'ρ' : /ψ/.test(title) ? 'ψ' : 'M';
    if (numbers) this._numbers(M, rowLabels, colLabels); else this._heatmap(M, rowLabels, colLabels);
  }

  /** An entry, named in Dirac notation where its labels are kets and bras: ⟨0|M|1⟩, ⟨0|ψ⟩, the entry for ⟨1|. */
  _entryName(M, rowLabels, colLabels, i, j) {
    const ket = l => /^\|.*⟩$/.test(l || ''), braL = l => /^⟨.*\|$/.test(l || '');
    const r = rowLabels[i], c = colLabels[j], S = this._entrySym || 'M';
    if (M.cols === 1 && ket(r)) return `⟨${r.slice(1, -1)}|${S}⟩`;
    if (M.rows === 1 && braL(c)) return `the entry for ${c}`;
    if (ket(r) && braL(c)) return `⟨${r.slice(1, -1)}|${S}|${c.slice(1, -1)}⟩`;
    return M.cols === 1 ? `entry ${r}` : M.rows === 1 ? `entry ${c}` : `row ${r}, column ${c}`;
  }

  /** "⟨0|M|1⟩ = 2 · size 2, phase 0" */
  _entryTip(M, rowLabels, colLabels, i, j, z) {
    const named = this._entryName(M, rowLabels, colLabels, i, j);
    const sep = named.startsWith('⟨') ? ' = ' : ': ';
    return `${named}${sep}${niceComplex(z)}${C.abs(z) > 1e-9 ? ` · size ${niceComplex([C.abs(z), 0])}, phase ${nicePhase(z)}` : ''}`;
  }

  /** A matrix written out: rows labeled by kets, columns by bras, a common factor in front. */
  _numbers(M, rowLabels, colLabels) {
    const { factor, cells } = niceMatrix(M);
    const wrap = document.createElement('div'); wrap.className = 'numbers-scroll numbers-matrix';
    const colHead = M.cols > 1;
    if (factor) { const f = document.createElement('span'); f.className = 'numbers-factor'; f.textContent = `${factor} ·`; if (colHead) f.classList.add('below-head'); wrap.appendChild(f); }
    const table = document.createElement('table');
    if (colHead) {
      const tr = document.createElement('tr');
      tr.appendChild(document.createElement('th'));
      for (const l of colLabels) { const th = document.createElement('th'); th.className = 'col'; th.textContent = l; tr.appendChild(th); }
      table.appendChild(tr);
    }
    cells.forEach((row, i) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.className = 'row'; th.textContent = M.rows > 1 ? rowLabels[i] : ''; tr.appendChild(th);
      row.forEach((text, j) => {
        const td = document.createElement('td');
        if (j === 0) td.classList.add('first');
        if (j === row.length - 1) td.classList.add('last');
        if (i === 0) td.classList.add('top');
        if (i === cells.length - 1) td.classList.add('bottom');
        td.textContent = text;
        const z = M.get(i, j);
        if (C.abs(z) < 1e-9) td.classList.add('zero');
        td.title = `${this._entryTip(M, rowLabels, colLabels, i, j, z)}${C.abs(z) > 1e-9 ? ` · ≈ ${fmt(z)}` : ''}`;
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    wrap.appendChild(table);
    this.bodyEl.appendChild(wrap);
  }

  /** A color map of a complex matrix (hue = phase, lightness = magnitude). */
  _heatmap(M, rowLabels, colLabels) {
    if (M.rows > MAX_DIM || M.cols > MAX_DIM) { this._note(`${M.rows} × ${M.cols}: too large to draw (up to ${MAX_DIM} × ${MAX_DIM})`); return; }
    const max = Math.max(1e-12, ...M.d.map(z => C.abs(z)));
    const cell = Math.max(10, Math.min(40, Math.floor(360 / Math.max(M.rows, M.cols))));
    const labW = Math.min(64, 8 + 7 * Math.max(...rowLabels.map(l => l.length))), labH = M.cols > 1 ? 18 : 0;
    const dpr = window.devicePixelRatio || 1;
    const cv = document.createElement('canvas');
    const W = labW + M.cols * cell + 2, H = labH + M.rows * cell + 2;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.className = 'numbers-heat';
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    ctx.font = '10px var(--font-mono, monospace)'; ctx.fillStyle = '#9a9a9a'; ctx.textBaseline = 'middle';
    const showCols = M.cols > 1 && cell >= 14;
    if (showCols) { ctx.textAlign = 'center'; colLabels.forEach((l, j) => ctx.fillText(l, labW + j * cell + cell / 2, labH / 2)); }
    ctx.textAlign = 'right';
    if (cell >= 12) rowLabels.forEach((l, i) => ctx.fillText(l, labW - 4, labH + i * cell + cell / 2));
    for (let i = 0; i < M.rows; i++) for (let j = 0; j < M.cols; j++) {
      const z = M.get(i, j), m = C.abs(z) / max;
      ctx.fillStyle = m < 1e-9 ? '#202020' : colourOf(z, m);
      ctx.fillRect(labW + j * cell + 1, labH + i * cell + 1, cell - 1, cell - 1);
    }
    cv.addEventListener('mousemove', e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left - labW, y = e.clientY - r.top - labH;
      const j = Math.floor(x / cell), i = Math.floor(y / cell);
      if (i < 0 || j < 0 || i >= M.rows || j >= M.cols) { this.tipEl.hidden = true; return; }
      const z = M.get(i, j);
      this.tipEl.textContent = this._entryTip(M, rowLabels, colLabels, i, j, z);
      const er = this.el.getBoundingClientRect();
      this.tipEl.style.left = (e.clientX - er.left + 12) + 'px'; this.tipEl.style.top = (e.clientY - er.top + 12) + 'px';
      this.tipEl.hidden = false;
    });
    cv.addEventListener('mouseleave', () => { this.tipEl.hidden = true; });
    const wrap = document.createElement('div'); wrap.className = 'numbers-scroll'; wrap.appendChild(cv);
    this.bodyEl.appendChild(wrap);
  }

  /** Probabilities as horizontal bars. */
  _bars(items) {
    const box = document.createElement('div'); box.className = 'numbers-bars';
    const shown = items.length > 64 ? items.filter(x => x.p > 1e-9) : items;
    for (const { label, p } of shown) {
      const row = document.createElement('div'); row.className = 'numbers-bar-row';
      const l = document.createElement('span'); l.className = 'numbers-bar-label'; l.textContent = label;
      const track = document.createElement('span'); track.className = 'numbers-bar-track';
      const fill = document.createElement('span'); fill.className = 'numbers-bar-fill'; fill.style.width = `${Math.max(0, Math.min(1, p)) * 100}%`;
      track.appendChild(fill);
      const v = document.createElement('span'); v.className = 'numbers-bar-value'; v.textContent = pct(p);
      row.append(l, track, v); box.appendChild(row);
    }
    this.bodyEl.appendChild(box);
  }

  /** A Bloch sphere with the state's vector (x, y, z). */
  /**
   * The Bloch ball, in a true (orthographic) projection you can turn by
   * dragging (double-click: back to the usual view). The vector is colored
   * by its length |r| — green 1 (pure), yellow ½, red 0 (maximally mixed) —
   * and the dashed circle through its tip is the sphere of radius |r|: in an
   * orthographic view a sphere is always a circle, so the length can be
   * read off from any angle. A dashed drop line to the equator separates
   * height from direction; what is behind the center is drawn dimmer, and a
   * vector pointing away from you has a hollow tip.
   */
  _bloch({ x, y, z }, caption) {
    const S = 220, dpr = window.devicePixelRatio || 1, R = 80, cx = S / 2, cy = S / 2 + 4;
    const cv = document.createElement('canvas');
    cv.width = S * dpr; cv.height = S * dpr; cv.style.width = S + 'px'; cv.style.height = S + 'px';
    cv.className = 'numbers-bloch-canvas';
    cv.title = 'Drag to turn the ball · double-click for the usual view';
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const r = Math.min(1, Math.hypot(x, y, z));
    const col = blochColour(r);
    if (!this._blochView) this._blochView = { ...BLOCH_VIEW };
    const view = this._blochView;

    const draw = () => {
      const { az, el } = view;
      const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
      // camera: w toward the viewer, u to the right, v up
      const u = [-sa, ca, 0], v = [-se * ca, -se * sa, ce], w = [ce * ca, ce * sa, se];
      const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      const P = p => ({ px: cx + R * dot(p, u), py: cy - R * dot(p, v), d: dot(p, w) });
      ctx.clearRect(0, 0, S, S);
      const line = (a, b, style, width = 1, dash = []) => {
        const A = P(a), B = P(b);
        ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash);
        ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(B.px, B.py); ctx.stroke(); ctx.setLineDash([]);
      };
      // the equator, its far half dimmer
      for (const front of [false, true]) {
        ctx.strokeStyle = front ? '#6a6a6a' : '#454545'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath();
        let pen = false;
        for (let k = 0; k <= 96; k++) {
          const t = 2 * Math.PI * k / 96, p = P([Math.cos(t), Math.sin(t), 0]);
          if ((p.d >= 0) !== front) { pen = false; continue; }
          pen ? ctx.lineTo(p.px, p.py) : ctx.moveTo(p.px, p.py); pen = true;
        }
        ctx.stroke(); ctx.setLineDash([]);
      }
      // axes (both directions), labeled at the + ends and at |1⟩
      for (const [a, label] of [[[0, 0, 1], '|0⟩'], [[0, 0, -1], '|1⟩'], [[1, 0, 0], '|+⟩'], [[-1, 0, 0], ''], [[0, 1, 0], '|+i⟩'], [[0, -1, 0], '']]) {
        const back = P(a).d < -1e-9;
        line([0, 0, 0], a, back ? '#3e3e3e' : '#5a5a5a');
        if (label) {
          const t = P(a.map(c => c * 1.2));
          ctx.fillStyle = back ? '#6e6e6e' : '#a8a8a8'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, t.px, t.py);
        }
      }
      // the outline: a circle in any orthographic view
      ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      // the sphere of radius |r| (its outline: a circle of radius |r|·R)
      if (r > 0.02 && r < 0.995) {
        ctx.strokeStyle = col; ctx.globalAlpha = 0.55; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.arc(cx, cy, R * r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      // drop line: tip → its shadow on the equator plane → center
      const tip = [x, y, z], foot = [x, y, 0];
      if (Math.abs(z) > 0.02 && Math.hypot(x, y) > 0.02) {
        line(tip, foot, '#8a8a8a', 1, [2, 2]);
        line([0, 0, 0], foot, '#6a6a6a', 1, [2, 2]);
        const F = P(foot); ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(F.px, F.py, 2, 0, Math.PI * 2); ctx.fill();
      }
      // the vector
      const T = P(tip), O = P([0, 0, 0]), away = T.d < -1e-6;
      ctx.globalAlpha = away ? 0.75 : 1;
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(O.px, O.py); ctx.lineTo(T.px, T.py); ctx.stroke();
      ctx.beginPath(); ctx.arc(T.px, T.py, 4.5, 0, Math.PI * 2);
      if (away) { ctx.fillStyle = '#1e1e1e'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
      else { ctx.fillStyle = col; ctx.fill(); }
      ctx.globalAlpha = 1;
      if (r <= 0.02) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill(); }
    };
    draw();

    // drag to turn
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      view.az = drag.az - (e.clientX - drag.x) * 0.012;
      view.el = Math.max(-1.45, Math.min(1.45, drag.el + (e.clientY - drag.y) * 0.012));
      draw();
    });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('dblclick', () => { Object.assign(view, BLOCH_VIEW); draw(); });

    const wrap = document.createElement('div'); wrap.className = 'numbers-bloch';
    const cap = document.createElement('div'); cap.className = 'numbers-dim';
    const len = document.createElement('b'); len.style.color = col; len.textContent = `|r| = ${round(r)}`;
    cap.append(`r = (${round(x)}, ${round(y)}, ${round(z)}), `, len, caption ? ' · ' + caption : '');
    // the length scale: red (maximally mixed) → yellow → green (pure)
    const scale = document.createElement('div'); scale.className = 'numbers-bloch-scale';
    const bar = document.createElement('span'); bar.className = 'numbers-bloch-bar';
    const mark = document.createElement('i'); mark.style.left = `${r * 100}%`; bar.appendChild(mark);
    const l0 = document.createElement('span'); l0.textContent = '0 maximally mixed';
    const l1 = document.createElement('span'); l1.textContent = '1 pure';
    scale.append(l0, bar, l1);
    scale.title = 'The length of the Bloch vector: 1 on the surface (a pure state), less inside (mixed), 0 at the center (I/2)';
    wrap.append(cv, cap, scale);
    this.bodyEl.appendChild(wrap);
  }

  onResize() {}
  destroy() {
    Highlight.clear(this._source);
    window.removeEventListener('qpp:selection', this._onSelection);
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

/* ---------------- Helpers ---------------- */

const bra = l => l.replace('|', '⟨').replace('⟩', '|');

/**
 * A circuit's tensor legs as its qubits: { in: [q…], out: [q…] }, leg k of
 * each kind on qubit in[k] / out[k] — the wires whose end is open, in ⊗ order
 * (top wire first, or last for Qiskit's order). For the whole circuit or its
 * selected gates; null when the legs can't be matched to wires.
 */
function wireName(doc, port) {
  const n = doc.nodes.get(port.nodeId);
  if (!n) return '';
  let w = doc.wireOnPort(port.nodeId, port.dir, port.port);
  if (!w && n.type.key === 'identity') w = doc.wireOnPort(port.nodeId, port.dir === 'in' ? 'out' : 'in', 0);   // a Wire piece's open end
  return (w && w.label) || '';
}

function circuitLegs(doc, subj, nIn, nOut) {
  if (!subj || subj.wires || subj.layer || subj.bookmark !== undefined) return null;
  const c = subj.gates ? subj.gates.circuit : doc, qs = subj.gates ? subj.gates.qubits : [...Array(doc.nQubits).keys()];
  const order = list => (c.tensorOrder === 'little-endian' ? [...list].reverse() : list);
  const ins = order(qs.filter((q, i) => (c.inputs ? c.inputs[i] : 'open') === 'open'));
  const outs = order(qs.filter((q, i) => (c.outputs ? c.outputs[i] : 'open') === 'open'));
  return ins.length === nIn && outs.length === nOut ? { in: ins, out: outs } : null;
}
const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[+d]).join('');
const sup = n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
/** Labels for the doubled picture's index: a pair (a, b) per quantum wire, one bit per classical wire. */
const pairLabels = kinds => {
  let labels = [''];
  for (const k of kinds) labels = labels.flatMap(l => (k === 'q' ? ['00', '01', '10', '11'].map(p => l + (l ? ' ' : '') + p) : ['0', '1'].map(b => l + (l ? ' ' : '') + b)));
  return labels.map(l => l || '·');
};

/** The Choi matrix's basis: input bits, then output bits, |i r⟩ (a space between them). */
const choiLabels = kinds => {
  const bits = n => Array.from({ length: 1 << n }, (_, k) => (n ? k.toString(2).padStart(n, '0') : ''));
  return bits(kinds.in.length).flatMap(i => bits(kinds.out.length).map(r => `|${[i, r].filter(Boolean).join(' ')}⟩`));
};

/** The usual view of the Bloch ball: z up, x toward the viewer (a little to the left), y to the right. */
const BLOCH_VIEW = { az: 25 * Math.PI / 180, el: 18 * Math.PI / 180 };

/** A Bloch vector's color by its length: red 0 → yellow ½ → green 1 (hue 0° → 60° → 120°). */
export function blochColour(r) {
  const t = Math.max(0, Math.min(1, r));
  return `hsl(${Math.round(120 * t)}, 80%, ${Math.round(52 - 6 * Math.abs(t - 0.5))}%)`;
}

/** Bloch vector of a one-qubit (possibly unnormalized) density matrix. */
function blochOf(rho) {
  const tr = Tensor.trace(rho)[0] || 1;
  const r01 = rho.get(0, 1);
  return { x: 2 * r01[0] / tr, y: -2 * r01[1] / tr, z: (rho.get(0, 0)[0] - rho.get(1, 1)[0]) / tr };
}

/** Causal: discarding the output gives discarding the input (D = trace on pairs, sum on bits). */
function isCausal(T, kinds) {
  const disc = list => {
    let v = [[1, 0]];
    for (const k of list) v = v.flatMap(x => (k === 'q' ? [x, [0, 0], [0, 0], x] : [x, x]));
    return Tensor.fromRows([v]);
  };
  return Tensor.equal(Tensor.mul(disc(kinds.out), T), disc(kinds.in), 1e-8);
}

function colourOf(z, m) {
  return `hsl(${phaseDegrees(z).toFixed(0)}, 80%, ${(12 + 48 * Math.sqrt(m)).toFixed(0)}%)`;
}
const round = x => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(3).replace(/0+$/, '').replace(/\.$/, ''));
function fmt([a, b]) {
  if (Math.abs(b) < 1e-9) return round(a);
  if (Math.abs(a) < 1e-9) return `${round(b)}i`;
  return `${round(a)}${b < 0 ? ' − ' : ' + '}${round(Math.abs(b))}i`;
}

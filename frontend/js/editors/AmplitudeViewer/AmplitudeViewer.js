/**
 * AmplitudeViewer — a state's amplitudes, in one of two notations (a switch
 * in the bar picks which; the choice is kept with the panel):
 *
 * Circles — circle notation (as in Johnston, Harrigan & Gimeno-Segovia,
 * Programming Quantum Computers). A circle per basis state: its filled area is the probability, the line in
 * it the phase (to the right for 0, turning anticlockwise, as in the complex
 * plane), and the fill colored by phase (red 0, green π/2, cyan π,
 * violet 3π/2), as in the Numbers Editor's color map. A mixed state has no
 * phases: its circles show only the probabilities, in gray.
 *
 * The circles always form a full rectangle, 2ᵃ wide and 2ᵇ high, the one
 * that best fits the panel (the largest circles); it is re-chosen as the
 * panel is resized.
 *
 * List — a row per basis state (the Born rule's probabilities of measuring
 * every qubit): the amplitude written out, a bar for its probability (colored by
 * its phase), the probability and the phase. Past 32 states, the zero
 * amplitudes are left out.
 *
 * Linked to a circuit (its shown bookmark π_n, or its output) or a diagram
 * (the wires selected in it, or the whole), as worked out by Subject.js.
 *
 * Part of a state (StateParts.js): the Wires chips pick which wires to show,
 * and with measured wires "Split by outcome" shows one panel per outcome —
 * each outcome leaves the other wires in a state of their own, with
 * amplitudes again. A part that is entangled with the wires left out has no
 * amplitudes of its own: it is drawn in gray (the probabilities of measuring
 * just it), and the panel says so, naming the wires it is entangled with.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { fillDocSelect } from '../../../core/js/ui/DocPicker.js';
import { subjectOf, bookmarkName, sumNote } from '../Subject.js';
import { evaluateDiagram, symbolsNote } from '../../core/ProcessDirac.js';
import { stateFromDoubled, basisLabels } from '../../core/DensityMatrix.js';
import { stateParts, outer } from '../../core/StateParts.js';
import Tensor from '../../core/Tensor.js';
import C from '../../core/Complex.js';
import { niceComplex, nicePhase, phaseDegrees, percent as pct } from '../../core/NiceNumbers.js';
import { exportButton } from '../../../core/js/export/ExportHub.js';
import { circlesSource, ampListSource, stackedSource, qsphereSource } from '../../export/Sources.js';
import { phaseColour, MIXED_GREY } from '../../core/PhaseColour.js';
import { qsphereLayout } from '../../core/QSphere.js';
import { sphereCanvas, drawQSphere, HOME_VIEW } from '../../ui/SphereView.js';

const MAX_QUBITS = 10;          // up to 1024 circles
const QSPHERE_MAX = 7;          // up to 128 dots on the Q-sphere
const LABEL = 0.3;              // a label's height, as a fraction of a circle's cell
const MAX_CELL = 180;           // one qubit does not fill a whole screen

/**
 * The rectangle to lay N = 2ⁿ circles out in, to fit a W × H area: the
 * columns × rows (both powers of two) that give the largest circles; of
 * equally good ones, the one whose shape is closest to the area's.
 * @returns {{ cols: number, rows: number, cell: number }}
 */
export function circleGrid(N, W, H, labelFrac = LABEL) {
  let best = null;
  for (let cols = 1; cols <= N; cols *= 2) {
    const rows = N / cols;
    const cell = Math.min(W / cols, H / (rows * (1 + labelFrac)));
    const shape = Math.abs(Math.log((cols / (rows * (1 + labelFrac))) / (W / H)));
    if (!best || cell > best.cell * 1.001 || (Math.abs(cell - best.cell) <= best.cell * 0.001 && shape < best.shape)) {
      best = { cols, rows, cell, shape };
    }
  }
  return { cols: best.cols, rows: best.rows, cell: best.cell };
}

const LIST_ALL_UP_TO = 32;      // longer lists leave out the zero amplitudes

export default class AmplitudeViewer {
  static get typeName() { return 'Amplitude Viewer'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.container = containerEl;
    this.el = document.createElement('div');
    this.el.className = 'amp-viewer';
    containerEl.appendChild(this.el);

    const bar = document.createElement('div');
    bar.className = 'amp-bar';
    const lab = document.createElement('span'); lab.textContent = 'Linked to:'; lab.className = 'amp-dim';
    this.selectEl = document.createElement('select');
    this.selectEl.className = 'editor-type-select';
    this.selectEl.addEventListener('change', () => this._link(this.selectEl.value || null));
    this.whatEl = document.createElement('span'); this.whatEl.className = 'amp-what';
    this.outBtn = document.createElement('button');
    this.outBtn.className = 'numbers-btn';
    this.outBtn.hidden = true;
    // Whole diagram ↔ Selection: the selection is kept (it is still selected in its editor), so it can be shown again
    this.outBtn.addEventListener('click', () => {
      if (this.selection && this.whole) { this.whole = false; this.render(); return; }
      if (this.selection) this.whole = true;
      if (this.doc && this.doc.kind === 'circuit') this.doc.showBookmark(null);
      this.render();
    });
    // A circuit: the state after which step (default: the end, the circuit's output)
    this.step = null;
    this.stepWrap = document.createElement('span'); this.stepWrap.className = 'amp-step'; this.stepWrap.hidden = true;
    const stepLab = document.createElement('span'); stepLab.className = 'amp-dim'; stepLab.textContent = 'After step';
    this.stepEl = document.createElement('select'); this.stepEl.className = 'editor-type-select';
    this.stepEl.title = 'The state after which step of the circuit: 0 is the inputs; the last is the end, the circuit’s output';
    this.stepEl.addEventListener('change', () => {
      const v = this.stepEl.value;
      this.step = v === 'end' ? null : +v;
      if (this.doc && this.doc.shownBookmark !== null) this.doc.showBookmark(null);   // the menu says what is shown
      this._bm = null;
      this.render();
    });
    this.stepWrap.append(stepLab, this.stepEl);
    this.legendEl = document.createElement('span');
    this.legendEl.className = 'amp-legend';
    this.view = ['list', 'qsphere'].includes(st.view) ? st.view : 'circles';
    this._qview = { ...HOME_VIEW };       // every Q-sphere of the panel is seen from here
    this.switchEl = document.createElement('span');
    this.switchEl.className = 'numbers-switch amp-switch';
    for (const [key, label, tip] of [['circles', 'Circles', 'Circle notation: a circle per basis state'], ['list', 'List', 'A row per basis state: amplitude, probability, phase'], ['qsphere', 'Q-sphere', 'The Q-sphere (as in Qiskit): a dot per basis state, higher the fewer 1s it has; area the probability, color the phase']]) {
      const b = document.createElement('button');
      b.textContent = label; b.title = tip; b.dataset.view = key;
      b.addEventListener('click', () => { if (this.view !== key) { this.view = key; this.render(); } });
      this.switchEl.appendChild(b);
    }
    // Which wires to show, and whether to split on the measured ones
    this.show = Array.isArray(st.show) ? st.show : null;
    this.split = st.split !== false;
    this.wiresEl = document.createElement('span');
    this.wiresEl.className = 'amp-wires';
    this.splitEl = document.createElement('label');
    this.splitEl.className = 'amp-split';
    this.splitBox = document.createElement('input'); this.splitBox.type = 'checkbox';
    this.splitBox.addEventListener('change', () => { this.split = this.splitBox.checked; this.render(); });
    this.splitEl.append(this.splitBox, document.createTextNode(' Split by outcome'));
    this.splitEl.title = 'One panel per outcome of the measured wires: each outcome leaves the other wires in a state of their own, with amplitudes';
    this.exportBtn = exportButton(() => this._exportSource(), { title: 'Export what is shown — circles, list or Q-sphere — as PNG, JPEG, PDF or TikZ (opens Export Options)' });
    bar.append(lab, this.selectEl, this.switchEl, this.stepWrap, this.whatEl, this.outBtn, this.wiresEl, this.splitEl, this.exportBtn);
    this.el.appendChild(bar);
    // the key, on a row of its own under the bar (it wraps, left-aligned)
    this.el.appendChild(this.legendEl);
    // the phase colors on the complex unit circle, in the corner (Q-sphere and List: the circles have their hands)
    this.wheelEl = phaseWheel();
    this.el.appendChild(this.wheelEl);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'amp-body';
    this.el.appendChild(this.bodyEl);

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this._onSelection = e => {
      if (!this.doc || e.detail.docId !== this.doc.id || this.doc.kind !== 'diagram') return;
      const nodeIds = e.detail.nodeIds || [], wireIds = e.detail.wireIds || [];
      const layers = Array.isArray(e.detail.layers) ? e.detail.layers : null;
      this.selection = nodeIds.length || wireIds.length || layers ? { nodeIds, wireIds, layers } : null;
      this.whole = false;                  // a new selection is shown
      this._scheduleRender();
    };
    window.addEventListener('qpp:selection', this._onSelection);
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.onResize());
      this._ro.observe(this.bodyEl);
    }

    this.doc = null; this.selection = null; this.state = null;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0] || DocumentStore.list('diagram')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null, view: this.view, show: this.show, split: this.split }; }

  /** What ⤓ Export exports: the circles (in the rectangle shown) or the list — one per panel. */
  _exportSource() {
    const s = this.state;
    if (!s || s.none || !s.panels.length) return null;
    const what = `${this.doc ? this.doc.name : ''}${s.what ? ` · ${s.what}` : ''}`;
    const svg = this.bodyEl.querySelector('.circle-grid');
    const one = (P, title) => (this.view === 'list' ? ampListSource(P, title, this)
      : this.view === 'qsphere' ? qsphereSource(P, this._qview, title, this) : circlesSource(P, svg ? +svg.dataset.cols : null, title, this));
    if (s.panels.length === 1 && !s.panels[0].caption && !s.panels[0].kind) return one(s.panels[0], what);
    return stackedSource(s.panels.map(P => ({ source: one(P, what), caption: [P.caption, P.short].filter(Boolean).join(' · ') })),
      `${this.view === 'list' ? 'Amplitudes' : this.view === 'qsphere' ? 'Q-sphere' : 'Circle notation'} · ${what}`, this.view === 'list' ? 'amplist' : this.view, this);
  }

  _refreshSelect() { fillDocSelect(this.selectEl, this.doc ? this.doc.id : ''); }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDocChange);
    const was = this.doc;
    this.doc = id ? DocumentStore.get(id) : null;
    this.selection = null; this.whole = false;
    if (was && was !== this.doc) { this.show = null; this.step = null; }
    if (this.doc) this.doc.onChange(this._onDocChange);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this.render();
  }

  _scheduleRender() {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this.render());
  }

  /**
   * Work out the state to draw: { amps: [ [re, im] … ] (normalized), mixed, n }
   * or a message saying why there is none.
   */
  _evaluate() {
    const doc = this.doc;
    if (!doc) return { none: 'Link a circuit or diagram to see its state in circle notation' };
    let subj;
    try {
      subj = doc.kind === 'circuit' && this.step !== null
        ? { ir: doc.stateAt(this.step).toIR(), bookmark: this.step, what: this.step === 0 ? 'The inputs (before step 1)' : `After step ${this.step}` }
        : subjectOf(doc, this.whole ? null : this.selection, { gates: false });
    } catch (e) { return { none: `Could not read it: ${e.message}` }; }
    if (subj.none) return subj;
    const ir = subj.ir;
    const circuit = doc.kind === 'circuit';
    const where = subj.what || (circuit ? 'The output' : 'The whole diagram');
    if (subj.sum && !subj.ir.isValid) return { what: where, none: sumNote(subj) };
    if (!ir.isValid) return { what: where, none: 'It has errors: ' + ir.diagnostics.filter(d => d.severity === 'error').map(d => d.message).join('; ') };
    const { tensor: T, symbolic, reason } = evaluateDiagram(ir);
    if (!T) return { what: where, none: symbolic ? symbolsNote(ir) : (reason || 'No numbers for this') };
    const kinds = ir.doubled && ir.boundaryKinds ? ir.boundaryKinds : null;
    const openIn = kinds ? kinds.in.length : Math.round(Math.log2(T.cols));
    const nOut = kinds ? kinds.out.length : Math.round(Math.log2(T.rows));
    if (openIn > 0) {
      return { what: where, none: circuit
        ? `This has ${openIn} open input${openIn === 1 ? '' : 's'}, so it is a map, not a state. Choose the input states (|0⟩, |+⟩, …) at the left of the circuit to see its state.`
        : 'This has open inputs, so it is a map, not a state. Select a wire to see what is on it, or close the inputs with states.' };
    }
    if (nOut === 0) return { what: where, none: 'It is a scalar (no output wires), not a state' };
    if (nOut > MAX_QUBITS) return { what: where, none: `${nOut} qubits: too many circles to draw (up to ${MAX_QUBITS} qubits)` };
    // Each wire's name: a circuit's qubit (q0 …, in ⊗ order), a diagram's output (out0 …)
    const names = subj.wireNames && subj.wireNames.length === nOut ? subj.wireNames
      : Array.from({ length: nOut }, (_, k) => (circuit ? `q${doc.tensorOrder === 'little-endian' ? nOut - 1 - k : k}` : `out${k}`));
    const wireKinds = kinds ? kinds.out : names.map(() => 'q');
    const show = this.show && this.show.every(w => w < nOut) && this.show.length < nOut ? this.show : null;
    const measured = wireKinds.some(k => k === 'c');
    const base = { what: where, n: nOut, names, kinds: wireKinds, measured };
    let rho;
    if (kinds) {
      const st = stateFromDoubled(T, kinds.out);
      if (!measured && !show && st.psi) return { ...base, panels: [this._panel(st.psi.d.map(z => [...z]), nOut, names, {})] };
      rho = st.rho;
    } else {
      const norm = Math.sqrt(T.d.reduce((a, z) => a + C.abs2(z), 0));
      if (!(norm > 1e-12)) return { ...base, none: 'It is the zero vector: no state (post-selecting something impossible?)' };
      // the whole state as it is (its global phase kept)
      if (!show) return { ...base, panels: [this._panel(T.d.map(([a, b]) => [a / norm, b / norm]), nOut, names, { normalised: Math.abs(norm - 1) > 1e-9 })] };
      rho = outer(new Tensor(T.rows, 1, T.d.map(([a, b]) => [a / norm, b / norm])));
    }
    if (!(Tensor.trace(rho)[0] > 1e-12)) return { ...base, none: 'It is the zero vector: no state (post-selecting something impossible?)' };
    const parts = stateParts(rho, wireKinds, { show: show || undefined, split: this.split });
    const list = ws => ws.map(w => names[w]).join(', ');
    const panels = parts.panels.map(P => {
      const caption = P.outcome.length ? `${P.outcome.map(o => `${names[o.wire]} = ${o.bit}`).join(', ')} · probability ${pct(P.p)}` : '';
      let note = '', kind = '';
      if (P.entangledWith) {
        kind = 'entangled';
        note = `with ${list(P.entangledWith)}: ${P.wires.length === 1 ? `${list(P.wires)} has` : `${list(P.wires)} have`} no amplitudes of ${P.wires.length === 1 ? 'its' : 'their'} own, `
          + `so no phases. In gray: the probabilities of measuring just ${list(P.wires)}. Show ${list(P.entangledWith)} too to see amplitudes.`;
      } else if (P.mixedBy === 'measured') {
        kind = 'mixed';
        note = `because ${list(parts.measured)} ${parts.measured.length === 1 ? 'was' : 'were'} measured: no amplitudes, so no phases. Tick “Split by outcome” to see each outcome’s amplitudes.`;
      } else if (P.mixedBy) {
        kind = 'mixed';
        note = `state (purity ${P.purity.toFixed(3)}): no state vector, so no phases. In gray: the probabilities.`;
      }
      const amps = P.amps || P.probs.map(p => [Math.sqrt(p), 0]);
      const short = P.entangledWith ? `entangled with ${list(P.entangledWith)}: probabilities only` : kind ? 'mixed: probabilities only' : '';
      return { ...this._panel(amps, P.wires.length, P.wires.map(w => names[w]), { mixed: !P.amps && P.wires.length > 0, purity: P.purity }), caption, note, short, kind, p: P.p, part: !!show };
    });
    return { ...base, panels, split: this.split };
  }

  /** One panel's drawing data: amplitudes (or, mixed, √probabilities), basis labels, the wires it is of. */
  _panel(amps, n, wireNames, { mixed = false, purity = 1, normalised = false }) {
    return { amps, n, mixed, purity, normalised, wireNames, labels: basisLabels(n) };
  }

  /** The After step menu (a circuit): 0 (the inputs) … the end; a bookmark shown in the circuit takes it over. */
  _refreshStep() {
    const doc = this.doc, circ = !!doc && doc.kind === 'circuit';
    this.stepWrap.hidden = !circ;
    if (!circ) return;
    const n = doc.columns.length, bm = doc.shownBookmark;
    if (bm !== this._bm) { if (bm !== null) this.step = null; this._bm = bm; }   // a bookmark clicked in the circuit is shown
    if (this.step !== null && this.step >= n) this.step = null;                  // that step is gone: the end
    const opts = [];
    for (let t = 0; t < n; t++) opts.push([String(t), t === 0 ? '0 · the inputs' : String(t)]);
    opts.push(['end', n === 0 ? '0 · the inputs' : `${n} · the end`]);
    this.stepEl.replaceChildren(...opts.map(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; }));
    this.stepEl.value = this.step !== null ? String(this.step) : bm !== null && bm < n ? String(bm) : 'end';
  }

  render() {
    this._refreshStep();
    this.state = this._evaluate();
    this._key = null;
    for (const b of this.switchEl.children) b.className = b.dataset.view === this.view ? 'on' : '';
    this.bodyEl.classList.toggle('list', this.view === 'list');
    this.bodyEl.classList.toggle('qsphere', this.view === 'qsphere');
    const s = this.state;
    const circuit = this.doc && this.doc.kind === 'circuit';
    const bookmarked = circuit && this.doc.shownBookmark !== null;
    this.whatEl.textContent = s.what || '';
    this.outBtn.hidden = circuit || !this.selection;
    const back = this.selection && this.whole;
    this.outBtn.textContent = back ? 'Selection' : circuit ? 'Show the output' : 'Whole diagram';
    this.outBtn.title = back ? 'Show the selection again'
      : circuit ? `Show the circuit's output rather than ${bookmarked ? bookmarkName(this.doc.shownBookmark) : 'the selection'}` : 'Show the whole diagram rather than the selection';
    this._renderWires(s);
    if (s.none) {
      this.legendEl.textContent = '';
      this.wheelEl.hidden = true;
      this.bodyEl.innerHTML = '';
      const p = document.createElement('div'); p.className = 'amp-note'; p.textContent = s.none;
      this.bodyEl.appendChild(p);
      return;
    }
    const list = this.view === 'list';
    const P = s.panels;
    const anyPure = P.some(x => !x.mixed && x.n), ent = P.some(x => x.kind === 'entangled');
    this.legendEl.textContent = (!anyPure
      ? `${ent ? 'entangled with wires not shown' : `mixed${P.length === 1 ? ` (purity ${P[0].purity.toFixed(3)})` : ''}`}: no amplitudes, so no phases · ${list ? 'bar' : 'filled area'}: probability`
      : list ? 'bar: probability, colored by phase (red 0, green π/2, cyan π, violet 3π/2)'
        : this.view === 'qsphere' ? 'dot area: probability · color: phase (red 0, green π/2, cyan π, violet 3π/2) · height: the number of 1s, |0…\u20600⟩ at the top'
          : 'filled area: probability · line and color: phase (right is 0, anticlockwise)')
      + (P.some(x => x.normalised) ? ' · normalized' : '') + (P.some(x => x.part && !x.mixed && x.n) ? ' · phases relative (a part has no global phase)' : '');
    this.wheelEl.hidden = !(anyPure && this.view !== 'circles');
    if (list) this._list(); else if (this.view === 'qsphere') this._qspheres(); else this._layout();
  }

  /** The Wires chips (which wires to show) and the Split switch (with measured wires). */
  _renderWires(s) {
    this.wiresEl.innerHTML = '';
    const n = s && !s.none ? s.n : (s && s.n) || 0;
    this.wiresEl.hidden = !(s && s.names && n >= 2);
    this.splitEl.hidden = !(s && s.measured);
    this.splitBox.checked = this.split;
    if (this.wiresEl.hidden) return;
    const lab = document.createElement('span'); lab.className = 'amp-dim'; lab.textContent = 'Wires:';
    this.wiresEl.appendChild(lab);
    const shown = this.show && this.show.every(w => w < n) && this.show.length < n ? this.show : [...Array(n).keys()];
    s.names.forEach((name, w) => {
      const b = document.createElement('button');
      const on = shown.includes(w);
      b.className = 'amp-wire' + (on ? ' on' : '') + (s.kinds[w] === 'c' ? ' measured' : '');
      b.textContent = name;
      b.title = `${on ? 'Hide' : 'Show'} ${name}${s.kinds[w] === 'c' ? ' (measured)' : ''} · shift-click: show just ${name}`;
      b.addEventListener('click', e => {
        let next = e.shiftKey ? [w] : on ? shown.filter(x => x !== w) : [...shown, w].sort((a, b2) => a - b2);
        if (!next.length) next = [w];
        this.show = next.length === n ? null : next;
        this.render();
      });
      this.wiresEl.appendChild(b);
    });
    if (this.show) {
      const all = document.createElement('button'); all.className = 'amp-wire all'; all.textContent = 'All';
      all.title = 'Show every wire';
      all.addEventListener('click', () => { this.show = null; this.render(); });
      this.wiresEl.appendChild(all);
    }
  }

  /** A panel's heading (an outcome) and note (why it has no amplitudes), above its circles or list. */
  _panelHead(P) {
    const head = document.createElement('div');
    head.className = 'amp-panel-head';
    const of = P.n && P.wireNames.length < this.state.n ? `${P.caption ? '' : 'State of '}${P.wireNames.join(', ')}` : '';
    const text = [P.caption, of && P.caption ? `state of ${of}` : of].filter(Boolean).join(' · ');
    if (text) { const c = document.createElement('div'); c.className = 'amp-caption'; c.textContent = text; head.appendChild(c); }
    if (P.note) {
      const m = document.createElement('div'); m.className = `amp-why ${P.kind}`;
      const tag = document.createElement('b'); tag.textContent = P.kind === 'entangled' ? 'Entangled' : 'Mixed';
      m.append(tag, document.createTextNode(' ' + P.note));
      head.appendChild(m);
    }
    if (!P.n) { const z = document.createElement('div'); z.className = 'amp-note'; z.textContent = 'Every wire shown was measured: this outcome’s probability is all there is.'; head.appendChild(z); }
    return head;
  }

  /** The amplitudes as a list: a row per basis state (a list per panel). */
  _list() {
    this.bodyEl.innerHTML = '';
    for (const P of this.state.panels) {
      const wrap = document.createElement('div'); wrap.className = 'amp-panel';
      wrap.appendChild(this._panelHead(P));
      if (P.n) wrap.appendChild(this._listOf(P));
      this.bodyEl.appendChild(wrap);
    }
  }

  _listOf(s) {
    const names = s.labels;
    const frag = document.createElement('div');
    const box = document.createElement('div');
    box.className = 'amp-list' + (s.mixed ? ' mixed' : '');
    const head = document.createElement('div'); head.className = 'amp-row amp-list-head';
    for (const t of [s.wireNames.length < this.state.n ? s.wireNames.join(' ') : '', s.mixed ? '' : 'amplitude', 'probability', '', s.mixed ? '' : 'phase']) { const c = document.createElement('span'); c.textContent = t; head.appendChild(c); }
    box.appendChild(head);
    const skip = s.amps.length > LIST_ALL_UP_TO;
    let hidden = 0;
    s.amps.forEach((z, i) => {
      const p = C.abs2(z), zero = p < 1e-12;
      if (skip && zero) { hidden++; return; }
      const row = document.createElement('div'); row.className = 'amp-row' + (zero ? ' zero' : '');
      const cell = (text, cls) => { const c = document.createElement('span'); c.className = cls; c.textContent = text; row.appendChild(c); return c; };
      cell(names[i], 'amp-label');
      cell(s.mixed || zero ? (zero && !s.mixed ? '0' : '') : niceComplex(z), 'amp-amp');
      const track = cell('', 'amp-track');
      const fill = document.createElement('span'); fill.className = 'amp-fill';
      fill.style.width = `${Math.min(1, p) * 100}%`;
      fill.style.background = s.mixed ? MIXED_GREY : phaseColour(z);
      track.appendChild(fill);
      cell(pct(p), 'amp-p');
      cell(s.mixed || zero ? '' : nicePhase(z), 'amp-phase');
      row.title = `${names[i]} (${i}): ${s.mixed ? '' : `amplitude ${niceComplex(z)} · `}probability ${pct(p)}${!s.mixed && !zero ? ` · phase ${nicePhase(z)}` : ''}`;
      box.appendChild(row);
    });
    frag.appendChild(box);
    if (hidden) { const n = document.createElement('div'); n.className = 'amp-note'; n.textContent = `${hidden} basis states with amplitude 0 not listed`; frag.appendChild(n); }
    return frag;
  }

  /** Lay the circles out: the panels (one, or one per outcome) in the arrangement that gives the largest circles. */
  _layout() {
    const s = this.state;
    if (!s || s.none || this.view !== 'circles') return;
    const P = s.panels, k = P.length;
    const pad = 12, HEAD = P.some(x => x.caption || x.note || x.part) ? (P.some(x => x.note) ? 80 : 22) : 0, GAP = 14;
    const W = Math.max(40, this.bodyEl.clientWidth - 2 * pad), H = Math.max(40, this.bodyEl.clientHeight - 2 * pad);
    const N = Math.max(1, ...P.map(x => x.amps.length));
    // the panels' columns × rows: the one with the largest circles
    let best = null;
    for (let pc = 1; pc <= k; pc++) {
      const pr = Math.ceil(k / pc);
      const pw = (W - GAP * (pc - 1)) / pc, ph = (H - GAP * (pr - 1)) / pr - HEAD;
      if (pw < 20 || ph < 20) continue;
      const g = circleGrid(N, pw, ph);
      if (!best || g.cell > best.g.cell * 1.001) best = { pc, pw, ph, g };
    }
    if (!best) best = { pc: 1, pw: W, ph: H, g: circleGrid(N, W, H) };
    const cell = Math.min(best.g.cell, MAX_CELL);
    const labels = cell >= 30;
    const key = `${k}:${N}:${best.pc}:${best.g.cols}:${cell.toFixed(1)}:${labels}`;
    if (key === this._key && this.bodyEl.firstChild && this._drawn === s) return;
    this._key = key; this._drawn = s;
    const box = document.createElement('div');
    box.className = 'amp-panels';
    box.style.gridTemplateColumns = `repeat(${best.pc}, auto)`;
    for (const x of P) {
      const wrap = document.createElement('div'); wrap.className = 'amp-panel' + (x.kind ? ` ${x.kind}` : '');
      wrap.style.maxWidth = `${Math.max(best.pw, best.g.cols * cell)}px`;
      if (HEAD) wrap.appendChild(this._panelHead(x));
      if (x.n) wrap.appendChild(this._grid(x, best.g.cols, cell, labels));
      box.appendChild(wrap);
    }
    this.bodyEl.innerHTML = '';
    this.bodyEl.appendChild(box);
  }

  /** One panel's circles, cols wide. */
  _grid(s, cols, cell, labels) {
    const N = s.amps.length, rows = Math.ceil(N / cols);
    const lh = labels ? cell * LABEL : 0;
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    const svg = el('svg', { width: (cols * cell).toFixed(1), height: (rows * (cell + lh)).toFixed(1), class: 'circle-grid' });
    svg.dataset.cols = cols; svg.dataset.rows = rows;
    const R = cell * 0.41, names = s.labels;
    const font = Math.max(9, Math.min(15, cell * 0.17));
    s.amps.forEach((z, i) => {
      const cx = (i % cols) * cell + cell / 2, cy = Math.floor(i / cols) * (cell + lh) + cell / 2;
      const m = Math.sqrt(C.abs2(z));
      const grp = el('g', { class: 'circle-cell' });
      const tip = el('title', {});
      tip.textContent = `${names[i]}${s.wireNames.length < this.state.n ? ` of ${s.wireNames.join(' ')}` : ''} (${i}): ${s.mixed ? '' : `amplitude ${niceComplex(z)} · `}probability ${pct(m * m)}${!s.mixed && m > 1e-9 ? ` · phase ${nicePhase(z)}` : ''}`;
      grp.appendChild(tip);
      grp.appendChild(el('circle', { cx, cy, r: R, class: 'bg' }));
      if (m > 1e-9) {
        grp.appendChild(el('circle', { cx, cy, r: (R * m).toFixed(2), class: s.mixed ? 'fill mixed' : 'fill', fill: s.mixed ? MIXED_GREY : phaseColour(z) }));
        if (!s.mixed) {
          const a = phaseDegrees(z) * Math.PI / 180;
          const line = { x1: cx, y1: cy, x2: (cx + R * Math.cos(a)).toFixed(2), y2: (cy - R * Math.sin(a)).toFixed(2) };
          grp.appendChild(el('line', { ...line, class: 'phase-under', 'stroke-width': Math.max(3, cell * 0.06) }));
          grp.appendChild(el('line', { ...line, class: 'phase', 'stroke-width': Math.max(1.5, cell * 0.03) }));
        }
      }
      grp.appendChild(el('circle', { cx, cy, r: R, class: 'rim', 'stroke-width': Math.max(1.2, cell * 0.018) }));
      if (labels) {
        const t = el('text', { x: cx, y: cy + R + lh * 0.55, class: 'label', 'font-size': font.toFixed(1) });
        t.textContent = names[i];
        grp.appendChild(t);
      }
      svg.appendChild(grp);
    });
    return svg;
  }

  /**
   * The Q-spheres: one per panel (one, or one per outcome), as big as the panels' arrangement allows. They are all
   * seen from the same side, and turn together.
   */
  _qspheres() {
    const s = this.state;
    if (!s || s.none || this.view !== 'qsphere') return;
    const P = s.panels, k = P.length;
    const pad = 12, HEAD = P.some(x => x.caption || x.note || x.part) ? (P.some(x => x.note) ? 80 : 22) : 0, GAP = 14;
    const W = Math.max(40, this.bodyEl.clientWidth - 2 * pad), H = Math.max(40, this.bodyEl.clientHeight - 2 * pad);
    let best = null;
    for (let pc = 1; pc <= k; pc++) {
      const pr = Math.ceil(k / pc), size = Math.min((W - GAP * (pc - 1)) / pc, (H - GAP * (pr - 1)) / pr - HEAD);
      if (!best || size > best.size) best = { pc, size };
    }
    const size = Math.round(Math.max(140, Math.min(520, best.size)));
    const key = `q:${k}:${best.pc}:${size}`;
    if (key === this._key && this.bodyEl.firstChild && this._drawn === s) return;
    this._key = key; this._drawn = s;
    this._spheres = [];
    const box = document.createElement('div');
    box.className = 'amp-panels';
    box.style.gridTemplateColumns = `repeat(${best.pc}, auto)`;
    for (const x of P) {
      const wrap = document.createElement('div'); wrap.className = 'amp-panel' + (x.kind ? ` ${x.kind}` : '');
      wrap.style.maxWidth = `${Math.max(size, 260)}px`;
      if (HEAD) wrap.appendChild(this._panelHead(x));
      if (x.n > QSPHERE_MAX) {
        const m = document.createElement('div'); m.className = 'amp-note';
        m.textContent = `${x.n} qubits: ${2 ** x.n} dots are too many to read on the Q-sphere (up to ${QSPHERE_MAX} qubits). Circles and List show up to ${MAX_QUBITS}.`;
        wrap.appendChild(m);
      } else if (x.n) wrap.appendChild(this._qsphere(x, size));
      box.appendChild(wrap);
    }
    this.bodyEl.innerHTML = '';
    this.bodyEl.appendChild(box);
  }

  /** One panel's Q-sphere, a canvas size × size; hovering a dot says which basis state it is, and its amplitude. */
  _qsphere(x, size) {
    const layout = qsphereLayout(x.labels), part = x.wireNames.length < this.state.n ? ` of ${x.wireNames.join(' ')}` : '';
    let dots = [];
    const sp = sphereCanvas({ size, view: this._qview,
      title: 'Drag to turn the Q-sphere · double-click for the usual view · hover a dot for its amplitude',
      onTurn: () => this._spheres.forEach(c => c.canvas.isConnected && c.draw()),
      paint: (ctx, Pj, geom) => { dots = drawQSphere(ctx, Pj, geom, { layout, amps: x.amps, mixed: x.mixed }); },
      hit: (px, py) => {
        for (let i = dots.length - 1; i >= 0; i--) {          // the front ones were drawn last
          const d = dots[i];
          if (Math.hypot(px - d.px, py - d.py) > d.r + 3) continue;
          const z = x.amps[d.index], m2 = C.abs2(z);
          return `${x.labels[d.index]}${part} (${d.index}): ${x.mixed ? '' : `amplitude ${niceComplex(z)} · `}probability ${pct(m2)}${!x.mixed && m2 > 1e-12 ? ` · phase ${nicePhase(z)}` : ''}`;
        }
        return '';
      } });
    this._spheres.push(sp);
    return sp.canvas;
  }

  onResize() { if (this.view === 'qsphere') this._qspheres(); else this._layout(); }

  destroy() {
    window.removeEventListener('qpp:selection', this._onSelection);
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    if (this._ro) this._ro.disconnect();
    cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

/**
 * A small color wheel: the complex unit circle, each phase in its color (phaseColour), 1, i, −1, −i marked. A
 * reminder of what the colors mean, wherever there are no clock hands to say it.
 */
function phaseWheel() {
  const NS = 'http://www.w3.org/2000/svg', S = 78, c = S / 2, r = 20, w = 8;
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const box = document.createElement('div');
  box.className = 'amp-wheel';
  box.title = 'Phase colors: the amplitude’s phase on the complex unit circle — red 0 (1), green π/2 (i), cyan π (−1), violet 3π/2 (−i)';
  const svg = el('svg', { width: S, height: S, viewBox: `0 0 ${S} ${S}`, 'aria-label': 'phase color wheel' });
  const N = 72;
  for (let k = 0; k < N; k++) {
    const a0 = 2 * Math.PI * k / N, a1 = 2 * Math.PI * (k + 1.06) / N, mid = (a0 + a1) / 2;
    const pt = (a, rr) => `${(c + rr * Math.cos(a)).toFixed(2)},${(c - rr * Math.sin(a)).toFixed(2)}`;
    const R1 = r + w / 2, R0 = r - w / 2;
    svg.appendChild(el('path', { d: `M${pt(a0, R0)} L${pt(a0, R1)} A${R1},${R1} 0 0 0 ${pt(a1, R1)} L${pt(a1, R0)} A${R0},${R0} 0 0 1 ${pt(a0, R0)} Z`,
      fill: phaseColour([Math.cos(mid), Math.sin(mid)]) }));
  }
  svg.appendChild(el('line', { x1: c - r + w, y1: c, x2: c + r - w, y2: c, class: 'axis' }));
  svg.appendChild(el('line', { x1: c, y1: c - r + w, x2: c, y2: c + r - w, class: 'axis' }));
  for (const [x, y, t, anchor] of [[S - 2, c, '1', 'end'], [c, 6, 'i', 'middle'], [2, c, '−1', 'start'], [c, S - 5, '−i', 'middle']]) {
    const tx = el('text', { x, y, 'text-anchor': anchor, 'dominant-baseline': 'middle', class: 'lab' }); tx.textContent = t; svg.appendChild(tx);
  }
  box.appendChild(svg);
  return box;
}

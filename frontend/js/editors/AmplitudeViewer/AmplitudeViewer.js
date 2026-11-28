/**
 * AmplitudeViewer — a state's amplitudes, in one of two notations (a switch
 * in the bar picks which; the choice is kept with the panel):
 *
 * Circles — circle notation (as in Johnston, Harrigan & Gimeno-Segovia,
 * Programming Quantum Computers). A circle per basis state: its filled area is the probability, the line in
 * it the phase (to the right for 0, turning anticlockwise, as in the complex
 * plane), and the fill coloured by phase (red 0, green π/2, cyan π,
 * violet 3π/2), as in the Numbers Editor's colour map. A mixed state has no
 * phases: its circles show only the probabilities, in grey.
 *
 * The circles always form a full rectangle, 2ᵃ wide and 2ᵇ high, the one
 * that best fits the panel (the largest circles); it is re-chosen as the
 * panel is resized.
 *
 * List — a row per basis state (the Born rule's probabilities of measuring
 * every qubit): the amplitude written out, a bar for its probability (coloured by
 * its phase), the probability and the phase. Past 32 states, the zero
 * amplitudes are left out.
 *
 * Linked to a circuit (its shown bookmark π_n, or its output) or a diagram
 * (the wires selected in it, or the whole), as worked out by Subject.js.
 */
import DocumentStore from '../DocumentStore.js';
import { subjectOf, bookmarkName } from '../Subject.js';
import { evaluateDiagram } from '../../core/ProcessDirac.js';
import { stateFromDoubled, basisLabels } from '../../core/DensityMatrix.js';
import C from '../../core/Complex.js';
import { niceComplex, nicePhase, phaseDegrees } from '../../core/NiceNumbers.js';
import { exportButton } from '../../export/ExportHub.js';
import { circlesSource, ampListSource } from '../../export/Sources.js';

const MAX_QUBITS = 10;          // up to 1024 circles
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
    this.outBtn.addEventListener('click', () => {
      this.selection = null;
      if (this.doc && this.doc.kind === 'circuit') this.doc.showBookmark(null);
      this.render();
    });
    this.legendEl = document.createElement('span');
    this.legendEl.className = 'amp-dim amp-legend';
    this.view = st.view === 'list' ? 'list' : 'circles';
    this.switchEl = document.createElement('span');
    this.switchEl.className = 'numbers-switch amp-switch';
    for (const [key, label, tip] of [['circles', 'Circles', 'Circle notation: a circle per basis state'], ['list', 'List', 'A row per basis state: amplitude, probability, phase']]) {
      const b = document.createElement('button');
      b.textContent = label; b.title = tip; b.dataset.view = key;
      b.addEventListener('click', () => { if (this.view !== key) { this.view = key; this.render(); } });
      this.switchEl.appendChild(b);
    }
    this.exportBtn = exportButton(() => this._exportSource(), { title: 'Export what is shown — circles or list — as PNG, JPEG, PDF or TikZ (opens Export Options)' });
    bar.append(lab, this.selectEl, this.switchEl, this.whatEl, this.outBtn, this.exportBtn, this.legendEl);
    this.el.appendChild(bar);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'amp-body';
    this.el.appendChild(this.bodyEl);

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this._onSelection = e => {
      if (!this.doc || e.detail.docId !== this.doc.id || this.doc.kind !== 'diagram') return;
      const nodeIds = e.detail.nodeIds || [], wireIds = e.detail.wireIds || [];
      this.selection = nodeIds.length || wireIds.length ? { nodeIds, wireIds } : null;
      this._scheduleRender();
    };
    window.addEventListener('qpp:selection', this._onSelection);
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._layout());
      this._ro.observe(this.bodyEl);
    }

    this.doc = null; this.selection = null; this.state = null;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0] || DocumentStore.list('diagram')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null, view: this.view }; }

  /** What ⤓ Export exports: the circles (in the rectangle shown) or the list. */
  _exportSource() {
    const s = this.state;
    if (!s || s.none) return null;
    const what = `${this.doc ? this.doc.name : ''}${s.what ? ` · ${s.what}` : ''}`;
    if (this.view === 'list') return ampListSource(s, what, this);
    const svg = this.bodyEl.querySelector('.circle-grid');
    return circlesSource(s, svg ? +svg.dataset.cols : null, what, this);
  }

  _refreshSelect() {
    const cur = this.doc ? this.doc.id : '';
    this.selectEl.innerHTML = '';
    const none = document.createElement('option'); none.value = ''; none.textContent = '(none)'; this.selectEl.appendChild(none);
    for (const [label, docs] of [['Circuits', DocumentStore.list('circuit')], ['Diagrams', DocumentStore.list('diagram').filter(d => !d.ownerProof)],
      ['Proof steps', DocumentStore.list('diagram').filter(d => d.ownerProof)]]) {
      if (!docs.length) continue;
      const g = document.createElement('optgroup'); g.label = label;
      for (const d of docs) { const o = document.createElement('option'); o.value = d.id; o.textContent = DocumentStore.displayName(d); g.appendChild(o); }
      this.selectEl.appendChild(g);
    }
    this.selectEl.value = cur;
  }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDocChange);
    this.doc = id ? DocumentStore.get(id) : null;
    this.selection = null;
    if (this.doc) this.doc.onChange(this._onDocChange);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this.render();
  }

  _scheduleRender() {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this.render());
  }

  /**
   * Work out the state to draw: { amps: [ [re, im] … ] (normalised), mixed, n }
   * or a message saying why there is none.
   */
  _evaluate() {
    const doc = this.doc;
    if (!doc) return { none: 'Link a circuit or diagram to see its state in circle notation' };
    let subj;
    try { subj = subjectOf(doc, this.selection, { gates: false }); } catch (e) { return { none: `Could not read it: ${e.message}` }; }
    if (subj.none) return subj;
    const ir = subj.ir;
    const circuit = doc.kind === 'circuit';
    const where = subj.what || (circuit ? 'The output' : 'The whole diagram');
    if (!ir.isValid) return { what: where, none: 'It has errors: ' + ir.diagnostics.filter(d => d.severity === 'error').map(d => d.message).join('; ') };
    const { tensor: T, symbolic, reason } = evaluateDiagram(ir);
    if (!T) return { what: where, none: symbolic ? 'It has symbols (boxes f, phases α, …), so it has no numbers — give them values to see it' : (reason || 'No numbers for this') };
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
    let amps, mixed = false, purity = 1;
    if (kinds) {
      const s = stateFromDoubled(T, kinds.out);
      if (s.psi) amps = s.psi.d.map(z => [...z]);
      else {
        mixed = true; purity = s.purity;
        // a mixed state: no phases, only the probabilities (as magnitudes)
        amps = Array.from({ length: s.rho.rows }, (_, i) => [Math.sqrt(Math.max(0, s.rho.get(i, i)[0])), 0]);
      }
    } else amps = T.d.map(z => [...z]);
    const norm = Math.sqrt(amps.reduce((a, z) => a + C.abs2(z), 0));
    if (!(norm > 1e-12)) return { what: where, none: 'It is the zero vector: no state (post-selecting something impossible?)' };
    return { what: where, n: nOut, mixed, purity, normalised: Math.abs(norm - 1) > 1e-9, amps: amps.map(([a, b]) => [a / norm, b / norm]) };
  }

  render() {
    this.state = this._evaluate();
    this._key = null;
    for (const b of this.switchEl.children) b.className = b.dataset.view === this.view ? 'on' : '';
    this.bodyEl.classList.toggle('list', this.view === 'list');
    const s = this.state;
    const circuit = this.doc && this.doc.kind === 'circuit';
    const bookmarked = circuit && this.doc.shownBookmark !== null;
    this.whatEl.textContent = s.what || '';
    this.outBtn.hidden = !(bookmarked || this.selection);
    this.outBtn.textContent = circuit ? 'Show the output' : 'Whole diagram';
    this.outBtn.title = circuit ? `Show the circuit's output rather than ${bookmarked ? bookmarkName(this.doc.shownBookmark) : 'the selection'}` : 'Show the whole diagram rather than the selection';
    if (s.none) {
      this.legendEl.textContent = circuit && !bookmarked ? 'Tip: drag a π bookmark between two steps of the circuit to see the state there' : '';
      this.bodyEl.innerHTML = '';
      const p = document.createElement('div'); p.className = 'amp-note'; p.textContent = s.none;
      this.bodyEl.appendChild(p);
      return;
    }
    const list = this.view === 'list';
    this.legendEl.textContent = (s.mixed
      ? `mixed (purity ${s.purity.toFixed(3)}): no state vector, so no phases · ${list ? 'bar' : 'filled area'}: probability`
      : list ? 'bar: probability, coloured by phase (red 0, green π/2, cyan π, violet 3π/2)'
        : 'filled area: probability · line and colour: phase (right is 0, anticlockwise)') + (s.normalised ? ' · normalised' : '');
    if (list) this._list(); else this._layout();
  }

  /** The amplitudes as a list: a row per basis state. */
  _list() {
    const s = this.state, names = basisLabels(s.n);
    const box = document.createElement('div');
    box.className = 'amp-list' + (s.mixed ? ' mixed' : '');
    const head = document.createElement('div'); head.className = 'amp-row amp-list-head';
    for (const t of ['', s.mixed ? '' : 'amplitude', 'probability', '', s.mixed ? '' : 'phase']) { const c = document.createElement('span'); c.textContent = t; head.appendChild(c); }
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
      fill.style.background = s.mixed ? '#8a8a8a' : phaseColour(z);
      track.appendChild(fill);
      cell(pct(p), 'amp-p');
      cell(s.mixed || zero ? '' : nicePhase(z), 'amp-phase');
      row.title = `${names[i]} (${i}): ${s.mixed ? '' : `amplitude ${niceComplex(z)} · `}probability ${pct(p)}${!s.mixed && !zero ? ` · phase ${nicePhase(z)}` : ''}`;
      box.appendChild(row);
    });
    this.bodyEl.innerHTML = '';
    this.bodyEl.appendChild(box);
    if (hidden) { const n = document.createElement('div'); n.className = 'amp-note'; n.textContent = `${hidden} basis states with amplitude 0 not listed`; this.bodyEl.appendChild(n); }
  }

  /** Lay the circles out in the rectangle that best fits the panel now. */
  _layout() {
    const s = this.state;
    if (!s || s.none || this.view !== 'circles') return;
    const N = s.amps.length;
    const pad = 12;
    const W = Math.max(40, this.bodyEl.clientWidth - 2 * pad), H = Math.max(40, this.bodyEl.clientHeight - 2 * pad);
    const g = circleGrid(N, W, H);
    const cell = Math.min(g.cell, MAX_CELL);
    const labels = cell >= 30;
    const lh = labels ? cell * LABEL : 0;
    const key = `${N}:${g.cols}:${cell.toFixed(1)}:${labels}`;
    if (key === this._key && this.bodyEl.firstChild && this._drawn === s) return;
    this._key = key; this._drawn = s;
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    const svg = el('svg', { width: (g.cols * cell).toFixed(1), height: (g.rows * (cell + lh)).toFixed(1), class: 'circle-grid' });
    svg.dataset.cols = g.cols; svg.dataset.rows = g.rows;
    const R = cell * 0.41, names = basisLabels(s.n);
    const font = Math.max(9, Math.min(15, cell * 0.17));
    s.amps.forEach((z, i) => {
      const cx = (i % g.cols) * cell + cell / 2, cy = Math.floor(i / g.cols) * (cell + lh) + cell / 2;
      const m = Math.sqrt(C.abs2(z));
      const grp = el('g', { class: 'circle-cell' });
      const tip = el('title', {});
      tip.textContent = `${names[i]} (${i}): ${s.mixed ? '' : `amplitude ${niceComplex(z)} · `}probability ${pct(m * m)}${!s.mixed && m > 1e-9 ? ` · phase ${nicePhase(z)}` : ''}`;
      grp.appendChild(tip);
      grp.appendChild(el('circle', { cx, cy, r: R, class: 'bg' }));
      if (m > 1e-9) {
        grp.appendChild(el('circle', { cx, cy, r: (R * m).toFixed(2), class: s.mixed ? 'fill mixed' : 'fill', fill: s.mixed ? '#8a8a8a' : phaseColour(z) }));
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
    this.bodyEl.innerHTML = '';
    this.bodyEl.appendChild(svg);
  }

  onResize() { this._layout(); }

  destroy() {
    window.removeEventListener('qpp:selection', this._onSelection);
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    if (this._ro) this._ro.disconnect();
    cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

/** The colour map's hue for a phase, at full strength. */
function phaseColour(z) {
  const hue = ((C.arg(z) / (2 * Math.PI)) * 360 + 360) % 360;
  return `hsl(${hue.toFixed(0)}, 80%, 55%)`;
}
const pct = p => (p < 1e-12 ? '0' : p > 1 - 1e-12 ? '100%' : `${(100 * p).toFixed(p < 0.01 ? 2 : 1)}%`);

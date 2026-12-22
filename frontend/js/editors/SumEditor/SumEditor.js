/**
 * SumEditor — the Mix & Superpose Editor: combine circuits and diagrams of
 * the same type, with weights, into a mixture Σ pᵢ ρᵢ (a mixed state, or a
 * channel) or a superposition Σ cᵢ |ψᵢ⟩. Its document is a SumDocument.
 *
 *   ┌ [Mixed (Z) ▾] [name……] ↶ ↷           Numbers · Amplitudes ┐
 *   │ [ Mix | Superpose ]  Run one term at random, forgetting which    │
 *   │ ☐ Record which term ran   ☐ Compare with superposing            │
 *   │  1/2  ·  [zero ▾]   1 qubit                        ↑ ↓ ✕       │
 *   │  1/2  ·  [one ▾]    1 qubit                        ↑ ↓ ✕       │
 *   │  [＋ Add a term… ▾]                                              │
 *   │  p ━━━━●━━━━ 0.30                                                │
 *   │  ⚠ problems · 💡 hints (with a button where one helps)           │
 *   │  Familiar  ½|0⟩⟨0| + ½|1⟩⟨1|     PQP  ½ zero^ + ½ one^          │
 *   │  ρ: mixed, rank 2, purity ½                                      │
 *   └──────────────────────────────────────────────────────────────────┘
 *
 * The mode is always chosen here, never read off the weights; the hints
 * only suggest. Terms are live: editing a term's circuit updates the sum.
 * The controls are rebuilt only when the sum's shape changes (terms, mode,
 * symbols), so a slider keeps its drag while the results follow it.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import SumDocument, { kindsText } from './SumDocument.js';
import { densityOf } from '../../core/DensityMatrix.js';
import { rank } from '../../core/LinAlg.js';
import Tensor from '../../core/Tensor.js';

const MODE_TEXT = {
  mix: { label: 'Mix', what: 'Run one term at random (probability pᵢ), forgetting which: Σ pᵢ ρᵢ, density matrices added' },
  superpose: { label: 'Superpose', what: 'Add the pictures as they are: Σ cᵢ |ψᵢ⟩, amplitudes added (they can interfere)' },
};
const round = x => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : String(+x.toFixed(3)));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export default class SumEditor {
  static get typeName() { return 'Mix & Superpose Editor'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.el = el('div', 'sum-editor');
    containerEl.appendChild(this.el);
    this.compareOn = !!st.compare;

    // ── bar: which sum, its name, undo, views ──
    const bar = el('div', 'sum-bar');
    this.selectEl = el('select', 'editor-type-select');
    this.selectEl.addEventListener('change', () => {
      if (this.selectEl.value === '__new') { this._newSum(); return; }
      this._link(this.selectEl.value || null);
    });
    this.nameEl = el('input', 'sum-name');
    this.nameEl.type = 'text'; this.nameEl.title = 'Its name';
    this.nameEl.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this.nameEl.blur(); });
    this.nameEl.addEventListener('change', () => {
      const v = this.nameEl.value.trim();
      if (this.doc && v && v !== this.doc.name) { this.doc.rename(v); DocumentStore.notifyListChange(); }
    });
    this.undoBtn = el('button', 'numbers-btn', '↶'); this.undoBtn.title = 'Undo';
    this.redoBtn = el('button', 'numbers-btn', '↷'); this.redoBtn.title = 'Redo';
    this.undoBtn.addEventListener('click', () => this.doc && this.doc.undo());
    this.redoBtn.addEventListener('click', () => this.doc && this.doc.redo());
    const views = this.viewsEl = el('span', 'sum-views');
    for (const [type, label, tip] of [['Diagram Editor', 'Diagram', 'Draw it as PQP writes it: each term’s diagram with its weight (doubled, in a mix)'], ['Numbers Editor', 'Numbers', 'Show ρ, its rank and purity, the Bloch ball'], ['Amplitude Viewer', 'Amplitudes', 'Show it in circle notation (a mixed state: probabilities)']]) {
      const b = el('button', 'numbers-btn', label); b.title = tip;
      b.addEventListener('click', () => this.doc && window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type, docId: this.doc.id, owner: this } })));
      views.appendChild(b);
    }
    bar.append(this.selectEl, this.nameEl, this.undoBtn, this.redoBtn, views);
    this.bodyEl = el('div', 'sum-body');
    this.controlsEl = el('div', 'sum-controls');
    this.resultEl = el('div', 'sum-result');
    this.bodyEl.append(this.controlsEl, this.resultEl);
    this.el.append(bar, this.bodyEl);

    this._onStore = () => { this._refreshSelect(); this._shapeKey = null; this._scheduleRender(); };
    DocumentStore.onListChange(this._onStore);
    this._onDoc = () => this._scheduleRender();

    this.doc = null;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('sum')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null, compare: this.compareOn }; }

  _refreshSelect() {
    const cur = this.doc ? this.doc.id : '';
    this.selectEl.innerHTML = '';
    const none = el('option', '', '(none)'); none.value = ''; this.selectEl.appendChild(none);
    for (const d of DocumentStore.list('sum')) { const o = el('option', '', d.name); o.value = d.id; this.selectEl.appendChild(o); }
    const nw = el('option', '', '＋ New mix or superposition'); nw.value = '__new'; this.selectEl.appendChild(nw);
    this.selectEl.value = cur;
  }

  _newSum() {
    const s = DocumentStore.add(new SumDocument(SumDocument.defaultName('mix')));
    this._refreshSelect();
    this._link(s.id);
  }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDoc);
    this.doc = id ? DocumentStore.get(id) : null;
    if (this.doc && this.doc.kind !== 'sum') this.doc = null;
    if (this.doc) this.doc.onChange(this._onDoc);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this._shapeKey = null;
    this.render();
  }

  _scheduleRender() {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this.render());
  }

  /** What the controls are built from: rebuild them only when it changes. */
  _shape() {
    const d = this.doc;
    if (!d) return 'none';
    const docs = DocumentStore.list().filter(x => x.kind === 'circuit' || x.kind === 'diagram').map(x => `${x.id}:${DocumentStore.displayName(x)}`);
    return JSON.stringify([d.id, d.mode, d.record, d.terms.map(t => t.ref), d.symbols(), docs, this.compareOn]);
  }

  render() {
    const d = this.doc;
    this.nameEl.hidden = this.undoBtn.hidden = this.redoBtn.hidden = this.viewsEl.hidden = !d;
    if (!d) {
      this.controlsEl.innerHTML = ''; this.resultEl.innerHTML = ''; this._shapeKey = 'none';
      const p = el('div', 'sum-empty');
      p.append(el('p', '', 'Combine quantum states (or processes) of the same type, with weights, in one of two ways:'),
        el('p', '', 'Mix: run one at random and forget which — a mixed state, Σ pᵢ ρᵢ (or a channel, for processes).'),
        el('p', '', 'Superpose: add the states themselves — Σ cᵢ |ψᵢ⟩, a pure state whose amplitudes interfere.'),
        el('p', 'sum-dim', 'Each term is a circuit or diagram in this workbook, and stays linked to it: edit the circuit and the mix follows.'));
      const b = el('button', 'numbers-btn', '＋ New mix');
      b.addEventListener('click', () => this._newSum());
      p.appendChild(b);
      this.controlsEl.appendChild(p);
      return;
    }
    if (document.activeElement !== this.nameEl) this.nameEl.value = d.name;
    this.undoBtn.disabled = !d.canUndo(); this.redoBtn.disabled = !d.canRedo();
    const res = d.check();
    const key = this._shape();
    if (key !== this._shapeKey) { this._shapeKey = key; this._buildControls(res); }
    else this._syncControls(res);
    this._renderResult(res);
  }

  /* ---------------- controls ---------------- */

  _buildControls(res) {
    const d = this.doc;
    const c = this.controlsEl;
    c.innerHTML = '';

    // mode
    const modeRow = el('div', 'sum-mode-row');
    const seg = el('div', 'sum-seg');
    for (const m of ['mix', 'superpose']) {
      const b = el('button', 'sum-seg-btn' + (d.mode === m ? ' on' : ''), MODE_TEXT[m].label);
      b.title = MODE_TEXT[m].what;
      b.addEventListener('click', () => d.setMode(m));
      seg.appendChild(b);
    }
    modeRow.append(seg, el('span', 'sum-dim sum-mode-what', MODE_TEXT[d.mode].what));
    c.appendChild(modeRow);

    const opts = el('div', 'sum-opts');
    if (d.mode === 'mix') opts.appendChild(this._check('Record which term ran', d.record, v => d.setRecord(v),
      'Keep a classical wire saying which term ran: Σ pᵢ ρᵢ ⊗ |i⟩⟨i|. Unticked, it is forgotten (discarded)'));
    opts.appendChild(this._check(d.mode === 'mix' ? 'Compare with superposing' : 'Compare with mixing', this.compareOn,
      v => { this.compareOn = v; this._shapeKey = null; this.render(); },
      'The same terms the other way, with the same probability for each (pᵢ ↔ |cᵢ|²): they differ only in the cross terms'));
    c.appendChild(opts);

    // terms
    const list = el('div', 'sum-terms');
    this._weightEls = [];
    this._noteEls = [];
    d.terms.forEach((t, i) => {
      const row = el('div', 'sum-term');
      const w = el('input', 'sum-weight');
      w.type = 'text'; w.value = t.weight; w.spellcheck = false;
      w.title = d.mode === 'mix' ? 'Probability: 1/2, 0.3, p, 1-p …' : 'Amplitude: 1/√2, -1/2, i/√2, e^(iπ/4)/√2 …';
      w.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') w.blur(); });
      w.addEventListener('change', () => d.setWeight(i, w.value.trim() || '0'));
      this._weightEls.push(w);
      const pick = this._docSelect(t.ref, ref => d.setTermRef(i, ref));
      const note = el('span', 'sum-term-note');
      this._noteEls.push(note);
      const tools = el('span', 'sum-term-tools');
      for (const [txt, tip, fn, off] of [['↑', 'Move up', () => d.moveTerm(i, i - 1), i === 0], ['↓', 'Move down', () => d.moveTerm(i, i + 1), i === d.terms.length - 1], ['✕', 'Remove this term', () => d.removeTerm(i), false]]) {
        const b = el('button', 'sum-icon', txt); b.title = tip; b.disabled = off;
        b.addEventListener('click', fn);
        tools.appendChild(b);
      }
      row.append(w, el('span', 'sum-dim', '·'), pick, note, tools);
      list.appendChild(row);
    });
    const add = this._docSelect(null, ref => d.addTerm(ref), '＋ Add a term…');
    add.title = d.isUniformAuto() || !d.terms.length
      ? `A new term keeps the weights uniform (${d.mode === 'mix' ? '1/n each' : '1/√n each'}) until you type one in`
      : 'A new term gets 1/n; the weights you typed stay';
    add.classList.add('sum-add');
    list.appendChild(add);
    if (!DocumentStore.list('circuit').length && !DocumentStore.list('diagram').length)
      list.appendChild(el('div', 'sum-dim', 'Make a circuit or diagram first: its terms are circuits and diagrams in this workbook'));
    c.appendChild(list);

    // parameters
    const syms = d.symbols();
    this._sliders = new Map();
    if (syms.length) {
      const ps = el('div', 'sum-params');
      for (const s of syms) {
        const row = el('label', 'sum-param');
        const v = typeof d.params[s] === 'number' ? d.params[s] : null;
        const range = el('input'); range.type = 'range'; range.min = d.mode === 'mix' ? '0' : '-1'; range.max = '1'; range.step = '0.01';
        range.value = v === null ? '0.5' : String(v);
        const num = el('input', 'sum-param-num'); num.type = 'number'; num.step = '0.01'; num.value = v === null ? '' : String(v);
        num.placeholder = '?';
        range.addEventListener('input', () => { num.value = range.value; d.previewParam(s, Number(range.value)); });
        range.addEventListener('change', () => d.setParam(s, Number(range.value)));
        num.addEventListener('keydown', e => e.stopPropagation());
        num.addEventListener('change', () => { if (num.value !== '' && isFinite(+num.value)) d.setParam(s, Number(num.value)); });
        row.append(el('span', 'sum-param-name', s), range, num);
        ps.appendChild(row);
        this._sliders.set(s, { range, num });
      }
      c.appendChild(ps);
    }
    this._syncControls(res);
  }

  /** Values and notes only — the inputs stay (and keep their focus or drag). */
  _syncControls(res) {
    const d = this.doc;
    d.terms.forEach((t, i) => {
      const w = this._weightEls && this._weightEls[i];
      if (w && document.activeElement !== w) w.value = t.weight;
      const note = this._noteEls && this._noteEls[i];
      if (!note) return;
      const info = res.terms[i];
      note.classList.toggle('bad', !!(info && info.problem));
      note.textContent = !info ? '' : info.problem ? (info.doc ? 'can’t be added' : 'missing') : kindsText(info.type) + (info.kinds ? ' · doubled' : '');
      note.title = info && info.problem ? info.problem : info && info.kinds ? 'Already in the doubled picture (it measures, discards or has thick wires)' : 'A pure picture';
    });
    for (const [s, { range, num }] of this._sliders || []) {
      const v = d.params[s];
      if (typeof v === 'number') {
        if (document.activeElement !== range) range.value = String(v);
        if (document.activeElement !== num) num.value = String(v);
      }
    }
  }

  _check(label, on, fn, tip) {
    const l = el('label', 'sum-check'); l.title = tip;
    const b = el('input'); b.type = 'checkbox'; b.checked = on;
    b.addEventListener('change', () => fn(b.checked));
    l.append(b, document.createTextNode(' ' + label));
    return l;
  }

  /** A menu of the circuits and diagrams that can be terms. */
  _docSelect(cur, onPick, placeholder = null) {
    const s = el('select', 'editor-type-select sum-doc');
    if (placeholder) { const o = el('option', '', placeholder); o.value = ''; s.appendChild(o); }
    let found = false;
    // (a circuit's generated diagram is the circuit itself: listed once, as the circuit)
    for (const [label, docs] of [['Circuits', DocumentStore.list('circuit')], ['Diagrams', DocumentStore.list('diagram').filter(x => !x.ownerProof && !x.derivedFrom)],
      ['Proof steps', DocumentStore.list('diagram').filter(x => x.ownerProof)]]) {
      if (!docs.length) continue;
      const g = el('optgroup'); g.label = label;
      for (const x of docs) { const o = el('option', '', DocumentStore.displayName(x)); o.value = x.id; if (x.id === cur) found = true; g.appendChild(o); }
      s.appendChild(g);
    }
    if (cur && !found) {
      const doc = DocumentStore.get(cur);     // a document not offered here (e.g. a generated diagram), or a deleted one
      const o = el('option', '', doc ? DocumentStore.displayName(doc) : '(missing)'); o.value = cur; s.insertBefore(o, s.firstChild);
    }
    s.value = cur || '';
    s.addEventListener('change', () => { if (s.value) onPick(s.value); if (placeholder) s.value = ''; });
    return s;
  }

  /* ---------------- results ---------------- */

  _renderResult(res) {
    const d = this.doc;
    const r = this.resultEl;
    r.innerHTML = '';
    if (!d.terms.length) {
      r.appendChild(el('div', 'sum-start', `Add ${d.mode === 'mix' ? 'the circuits or diagrams to mix' : 'the circuits or diagrams to superpose'} with “＋ Add a term…” — states of the same type (e.g. one-qubit circuits with fixed inputs). Their weights start uniform.`));
      return;
    }
    if (res.problems.length) {
      const ul = el('ul', 'sum-msgs');
      for (const p of res.problems) ul.appendChild(el('li', 'sum-problem', p));
      r.appendChild(ul);
    }
    if (res.hints.length) {
      const ul = el('ul', 'sum-msgs');
      for (const h of res.hints) {
        const li = el('li', 'sum-hint', h.text);
        const act = h.kind === 'superpose' && d.mode !== 'superpose' ? ['Superpose', () => d.setMode('superpose')]
          : h.kind === 'mix' && !this.compareOn ? ['Compare', () => { this.compareOn = true; this._shapeKey = null; this.render(); }] : null;
        if (act) { const b = el('button', 'numbers-btn', act[0]); b.addEventListener('click', act[1]); li.appendChild(b); }
        ul.appendChild(li);
      }
      r.appendChild(ul);
    }
    if (!res.ok) return;
    const g = d.generateDirac();
    r.appendChild(this._diracBlock(g, null));
    r.appendChild(this._summary(g.tensor, g.kinds, res));
    if (this.compareOn) {
      const cmp = d.compare();
      if (!cmp) { r.appendChild(el('div', 'sum-dim', 'Every term is already doubled: superposing and mixing add the same things')); return; }
      const box = el('div', 'sum-compare');
      box.appendChild(el('div', 'sum-compare-head', cmp.mode === 'mix'
        ? `Mixed instead, with the same probabilities (pᵢ = |cᵢ|²: ${cmp.weights.join(', ')})`
        : `Superposed instead, with the same probabilities (cᵢ = √pᵢ: ${cmp.weights.join(', ')})`));
      box.appendChild(this._diracBlock(cmp.dirac, null));
      box.appendChild(this._summary(cmp.tensor, cmp.kinds, cmp.check));
      box.appendChild(el('div', 'sum-dim', 'Same terms, same probability for each: the difference is only the cross terms cᵢc̄ⱼ|ψᵢ⟩⟨ψⱼ| — coherence, which is what lets the terms interfere.'));
      r.appendChild(box);
    }
  }

  /** Familiar and PQP notation side by side. */
  _diracBlock(g) {
    const wrap = el('div', 'sum-dirac');
    for (const [label, part] of [['Familiar', g.familiar], ['PQP', g.pqp]]) {
      const col = el('div', 'sum-dirac-col');
      col.appendChild(el('div', 'sum-dirac-label', label));
      const body = el('div', 'sum-dirac-tex');
      if (typeof katex !== 'undefined') katex.render(part.latex, body, { displayMode: true, throwOnError: false });
      else body.textContent = part.latex;
      col.appendChild(body);
      col.appendChild(el('div', 'sum-dim', part.info));
      wrap.appendChild(col);
    }
    return wrap;
  }

  /** One line about the result: pure or mixed, rank, purity, normalization. */
  _summary(T, kinds, res) {
    const line = el('div', 'sum-summary');
    const isMap = kinds ? kinds.in.length > 0 : T.cols > 1;
    if (isMap) {
      line.textContent = res.pure ? 'A linear map (a superposition of maps)' : 'A quantum process (a channel): open it in the Numbers Editor to see it act';
      return line;
    }
    if (!kinds) {
      const n2 = T.normSq();
      line.textContent = Math.abs(n2 - 1) < 1e-9 ? 'A pure state: |ψ⟩, normalized' : `A pure state, not normalized: ⟨ψ|ψ⟩ = ${round(n2)} (divide by √${round(n2)} to normalize)`;
      return line;
    }
    if (kinds.out.every(k => k === 'c')) {
      const p = T.d.map(z => z[0]);
      line.textContent = `A probability distribution: ${p.map(round).join(', ')}${Math.abs(p.reduce((a, b) => a + b, 0) - 1) > 1e-9 ? ' (sub-normalized)' : ''}`;
      return line;
    }
    const rho = densityOf(T, kinds.out);
    const tr = Tensor.trace(rho)[0];
    if (!(tr > 1e-12)) { line.textContent = 'The zero state'; return line; }
    const r = rank(rho);
    const pur = Tensor.trace(Tensor.mul(rho, rho))[0] / (tr * tr);
    const parts = [r === 1 ? 'ρ is pure (rank 1): a single |ψ⟩ gives it' : `ρ is mixed: rank ${r}`, `purity tr ρ² = ${round(pur)}`];
    if (kinds.out.some(k => k === 'c')) parts.push('with a classical record');
    if (Math.abs(tr - 1) > 1e-9) parts.push(`tr ρ = ${round(tr)} (sub-normalized)`);
    line.textContent = parts.join(' · ');
    return line;
  }

  onResize() {}

  destroy() {
    cancelAnimationFrame(this._raf);
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDoc);
    this.el.remove();
  }
}

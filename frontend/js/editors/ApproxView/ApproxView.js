/**
 * Approximation View — how H and T gates get close to any one-qubit gate
 * (Picturing Quantum Software §11.1.2; js/core/ApproxSynthesis.js).
 *
 * Linked to a one-qubit circuit, it takes the circuit's matrix as the target U
 * (any gate: Z(π/7) is not Clifford+T) and shows:
 *
 *   Words of H and T   every word up to a T-count, once each (the Matsumoto–Amano
 *                      normal form), as a cloud on a Bloch sphere you can turn:
 *                      where each word sends |0⟩, or the turn each word makes, as a
 *                      point of the Bloch ball (axis × angle/π). The cloud fills in
 *                      as the T-count grows: the words are dense. Then the word
 *                      nearest U at each T-count, found by searching them all.
 *   ε and T-count      the error against the T-count, both on log scales: the best
 *                      words, Solovay–Kitaev's levels, and the 3·log₂(1/ε) the best
 *                      possible needs.
 *   Solovay–Kitaev     its levels U₀ … U_n: the error, the length, and for the level
 *                      picked, the balanced group commutator v w v† w† = Δ drawn as a
 *                      path on the sphere, four turns by φ that nearly close up, the
 *                      gap being the small turn Δ.
 *
 * Words can be opened as new circuits of the workbook.
 */
import DocumentStore from '../DocumentStore.js';
import { fillDocSelect } from '../../ui/DocPicker.js';
import CircuitDocument from '../CircuitEditor/CircuitDocument.js';
import { circuitTensor } from '../../core/CircuitGates.js';
import { matrixOf } from '../../core/ExactSynthesis.js';
import * as A from '../../core/ApproxSynthesis.js';

const SEARCH_T = 16;                 // the best words are searched up to this T-count (about 5 million words)
const CLOUD_MAX = 10;                // the cloud goes up to this T-count (about 74 000 words)
const OPEN_MAX = 2500;               // longest circuit offered to open
const BLUE = '#338ced', ORANGE = '#e76624';
const LABEL = { Sdg: 'S†', Tdg: 'T†' };
const deg = r => `${(r * 180 / Math.PI).toPrecision(r * 180 / Math.PI < 1 ? 2 : 3)}°`;
const sci = e => (e < 1e-12 ? '0 (exact)' : e >= 0.01 ? e.toFixed(3) : e.toExponential(1));
const words = gates => gates.map(g => LABEL[g] || g).join(' ');

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const svg = (tag, attrs = {}) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

const NETS = new Map();              // base nets for Solovay–Kitaev, by T-count, kept for the session
const netOf = n => { if (!NETS.has(n)) NETS.set(n, A.baseNet(n)); return NETS.get(n); };
const CLOUDS = new Map();            // the clouds, by picture and T-count
function cloudOf(picture, n) {
  const key = `${picture}:${n}`;
  if (CLOUDS.has(key)) return CLOUDS.get(key);
  const seen = new Map();
  A.eachWord(n, (q, code) => {
    let p;
    if (picture === 'ball') { const r = A.rotationOf(q); p = r.axis.map(c => c * r.angle / Math.PI); }
    else p = A.apply(q, [0, 0, 1]);
    const k = p.map(c => Math.round(c * 2000)).join(',');
    const t = code.t + code.m, had = seen.get(k);
    if (!had || t < had.t) seen.set(k, { p, t });
  });
  const pts = [...seen.values()].sort((a, b) => b.t - a.t);       // the cheapest last, on top
  CLOUDS.set(key, pts);
  return pts;
}

export default class ApproxView {
  static get typeName() { return 'Approximation View'; }
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.el = el('div', 'approx');
    containerEl.appendChild(this.el);
    const bar = el('div', 'approx-bar');
    this.selectEl = el('select', 'editor-type-select');
    this.selectEl.addEventListener('change', () => this._link(this.selectEl.value || null));
    bar.append(el('span', 'approx-dim', 'Target:'), this.selectEl);
    this.bodyEl = el('div', 'approx-body');
    this.el.append(bar, this.bodyEl);

    this.cloudT = Number.isInteger(st.cloudT) ? Math.max(0, Math.min(CLOUD_MAX, st.cloudT)) : 6;
    this.picture = st.picture === 'point' ? 'point' : 'ball';
    this.net = [6, 8, 10].includes(st.net) ? st.net : 8;
    this.depth = Number.isInteger(st.depth) ? Math.max(0, Math.min(4, st.depth)) : 3;
    this.level = Number.isInteger(st.level) ? st.level : 1;
    this.view = { az: 25 * Math.PI / 180, el: 18 * Math.PI / 180 };

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this.doc = null;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit').find(c => c.nQubits === 1) || DocumentStore.list('circuit')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() {
    return { docId: this.doc ? this.doc.id : null, cloudT: this.cloudT, picture: this.picture, net: this.net, depth: this.depth, level: this.level };
  }

  _refreshSelect() { fillDocSelect(this.selectEl, this.doc ? this.doc.id : '', { kinds: ['circuit'] }); }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDocChange);
    const d = id ? DocumentStore.get(id) : null;
    this.doc = d && d.kind === 'circuit' ? d : null;
    if (this.doc) this.doc.onChange(this._onDocChange);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this.render();
  }

  _scheduleRender() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.render(), 150);
  }

  /** The target: the linked circuit's 2 × 2 matrix as a quaternion, or { why }. */
  _target() {
    const c = this.doc;
    if (!c) return { why: 'Pick a one-qubit circuit: its gate is the target to approximate' };
    if (c.nQubits !== 1) return { why: `“${c.name}” has ${c.nQubits} qubits. Approximation here is for one-qubit gates` };
    const T = circuitTensor({ ...c, inputs: ['open'], outputs: ['open'] });
    if (!T || T.rows !== 2 || T.cols !== 2) return { why: `the matrix of “${c.name}” cannot be worked out (a measurement, or an unknown gate?)` };
    const U = [[T.d[0], T.d[1]], [T.d[2], T.d[3]]];
    // unitary? (U†U = I)
    const col = j => [U[0][j], U[1][j]], ip = (a, b) => [a[0][0] * b[0][0] + a[0][1] * b[0][1] + a[1][0] * b[1][0] + a[1][1] * b[1][1], a[0][0] * b[0][1] - a[0][1] * b[0][0] + a[1][0] * b[1][1] - a[1][1] * b[1][0]];
    const g = ip(col(0), col(1)), n0 = ip(col(0), col(0))[0], n1 = ip(col(1), col(1))[0];
    if (Math.abs(n0 - 1) > 1e-6 || Math.abs(n1 - 1) > 1e-6 || Math.hypot(...g) > 1e-6) return { why: `“${c.name}” is not a unitary gate` };
    return { q: A.quatOf(U) };
  }

  render() {
    const keepTop = this.bodyEl.scrollTop;
    this.bodyEl.innerHTML = '';
    const t = this._target();
    if (t.why) { this._note(t.why + '.'); return; }
    const target = t.q, rot = A.rotationOf(target);
    const exact = !matrixOf(this.doc).why;

    const head = el('div', 'approx-head');
    head.append(el('span', '', `${this.doc.name}: U turns the Bloch sphere by ${deg(rot.angle)} about (${rot.axis.map(c => c.toFixed(2)).join(', ')})`),
      el('span', 'approx-dim', 'gates are compared up to a global phase'));
    this.bodyEl.appendChild(head);
    this._note(exact
      ? 'U is a Clifford+T gate, so H and T make it exactly (the Optimizer’s Exact synthesis builds it). The search below finds it too, with ε = 0. Try a gate that is not, such as Z(π/7).'
      : 'U is not a Clifford+T gate, so no circuit of H and T gates is exactly U. But they come as close as you like. ε is how far off a circuit V is: the least, over global phases, of the largest amount by which U and V move a state apart: min over φ of ‖U − e^(iφ)V‖.');

    this.best = A.bestWords(target, SEARCH_T);
    this.sk = A.solovayKitaev(target, this.depth, { net: netOf(this.net) });
    this._words(target);
    this._chart();
    this._solovayKitaev(target);
    this.bodyEl.scrollTop = keepTop;
  }

  /* ---------------- Words of H and T ---------------- */

  _words(target) {
    this._section('Words of H and T', 'every Clifford+T gate once: Tᵃ(HT | SHT)* C, a = 0 or 1 (Matsumoto–Amano normal form)');
    const ctl = el('div', 'approx-controls');
    const range = el('input'); range.type = 'range'; range.min = 0; range.max = CLOUD_MAX; range.value = this.cloudT;
    range.className = 'approx-range';
    const out = el('span', 'approx-mono');
    const count = n => (n === 0 ? 24 : 24 + 72 * (2 ** n - 1));
    const say = () => { out.textContent = `T-count ≤ ${this.cloudT} · ${count(this.cloudT).toLocaleString('en-US')} words`; };
    say();
    range.addEventListener('input', () => { this.cloudT = +range.value; say(); this._drawCloud(target); this._fillBest(); });
    const pic = el('select', 'editor-type-select');
    for (const [v, txt] of [['ball', 'each word as a turn (the Bloch ball)'], ['point', 'where each word sends |0⟩']]) { const o = el('option', '', txt); o.value = v; pic.appendChild(o); }
    pic.value = this.picture;
    pic.addEventListener('change', () => { this.picture = pic.value; this._drawCloud(target); this._cloudCaption(); });
    ctl.append(el('span', 'approx-dim', 'Show'), pic, range, out);
    this.bodyEl.appendChild(ctl);

    const row = el('div', 'approx-row');
    this.cloudEl = el('div', 'approx-sphere');
    this.cloudCap = el('div', 'approx-caption');
    const side = el('div', 'approx-side');
    this.bestEl = el('div', 'approx-best');
    side.append(this.bestEl);
    const wrap = el('div', 'approx-figure'); wrap.append(this.cloudEl, this.cloudCap);
    row.append(wrap, side);
    this.bodyEl.appendChild(row);
    this._drawCloud(target);
    this._cloudCaption();
    this._fillBest();
  }

  _cloudCaption() {
    this.cloudCap.innerHTML = '';
    const key = (color, ring, text) => { const s = el('span', 'approx-key'); const m = el('i', ring ? 'ring' : ''); m.style.borderColor = color; if (!ring) m.style.background = color; s.append(m, text); return s; };
    this.cloudCap.append(
      el('div', '', this.picture === 'ball'
        ? 'Each dot is a word, drawn as the turn it makes: along its axis, as far out as its angle over π. The center is no turn; the surface, half a turn (opposite points are the same turn).'
        : 'Each dot is where a word sends |0⟩. This is only part of a gate: Z(θ) leaves |0⟩ where it is, so U and a word can agree here and still differ. The Bloch ball shows all of it.'),
      el('div', '', 'Darker: fewer T gates.'),
      key('#ffffff', true, 'U'), key(BLUE, true, 'the nearest word with this T-count'));
  }

  _bestAt(n) { return this.best[Math.min(n, this.best.length - 1)]; }

  _fillBest() {
    const box = this.bestEl;
    box.innerHTML = '';
    const b = this._bestAt(this.cloudT);
    const line = el('div', 'approx-best-line');
    line.append(el('span', 'approx-dim', `Nearest word with T-count ≤ ${this.cloudT}: `), el('b', '', `ε = ${sci(b.eps)}`),
      el('span', 'approx-dim', ` · Bloch sphere off by ${deg(A.blochTurn(b.eps))} · ${b.gates.length} gates, ${b.tCount} T`));
    box.appendChild(line);
    box.appendChild(el('div', 'approx-word', b.gates.length ? words(b.gates) : '(no gates)'));
    const btn = el('button', 'approx-btn', 'Open this word');
    btn.title = 'Add this word to the workbook as a circuit, and open it in a Circuit Editor';
    btn.addEventListener('click', () => this._open(b.gates, `nearest word, T ≤ ${this.cloudT}`));
    box.appendChild(btn);

    // the table: each T-count at which the best word gets better
    const t = el('table', 'approx-table');
    const hr = el('tr'); ['T-count', 'ε', 'off by', 'gates', ''].forEach(h => hr.appendChild(el('th', '', h))); t.appendChild(hr);
    let prev = Infinity;
    for (const r of this.best) {
      if (r.eps >= prev - 1e-12) continue;
      prev = r.eps;
      const tr = el('tr', r.tCount <= this.cloudT && this._bestAt(this.cloudT).tCount === r.tCount ? 'on' : '');
      [String(r.tCount), sci(r.eps), deg(A.blochTurn(r.eps)), String(r.gates.length)].forEach(v => tr.appendChild(el('td', '', v)));
      tr.title = words(r.gates) || '(no gates)';
      const td = el('td'), open = el('button', 'approx-btn approx-mini', 'open');
      open.title = `Add the best word with T-count ${r.tCount} to the workbook as a circuit`;
      open.addEventListener('click', () => this._open(r.gates, `nearest word, T = ${r.tCount}`));
      td.appendChild(open); tr.appendChild(td);
      t.appendChild(tr);
      if (r.eps < 1e-12) break;
    }
    box.appendChild(el('div', 'approx-dim', `the best word at every T-count up to ${SEARCH_T}, by trying them all (only those that improve are listed):`));
    box.appendChild(t);
  }

  _drawCloud(target) {
    const host = this.cloudEl;
    host.innerHTML = '';
    const pts = cloudOf(this.picture, this.cloudT);
    const b = this._bestAt(this.cloudT);
    const mark = q => (this.picture === 'ball' ? (() => { const r = A.rotationOf(q); return r.axis.map(c => c * r.angle / Math.PI); })() : A.apply(q, [0, 0, 1]));
    const tMax = Math.max(1, this.cloudT);
    this._sphere(host, (ctx, P, R) => {
      const size = pts.length > 20000 ? 1.4 : pts.length > 3000 ? 2 : 3;
      for (const { p, t } of pts) {
        const s = P(p);
        const light = 30 + 45 * (t / tMax);                       // fewer T: darker
        ctx.globalAlpha = s.d < 0 && this.picture === 'point' ? 0.3 : 0.85;
        ctx.fillStyle = `hsl(212, 75%, ${light}%)`;
        ctx.fillRect(s.px - size / 2, s.py - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      const ring = (p, color, r) => {
        const s = P(p);
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#1e1e1e'; ctx.beginPath(); ctx.arc(s.px, s.py, r + 1.5, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(s.px, s.py, r, 0, Math.PI * 2); ctx.stroke();
      };
      ring(mark(b.q), BLUE, 6);
      ring(mark(target), '#ffffff', 8.5);
    }, { ball: this.picture === 'ball' });
  }

  /**
   * An orthographic Bloch sphere, turned by dragging (double-click: back to the usual view). draw(ctx, P, R)
   * paints on it; P(p) → { px, py, d } (d > 0: the front).
   */
  _sphere(host, paint, { ball = false, size = 300 } = {}) {
    const S = size, dpr = window.devicePixelRatio || 1, R = S * 0.38, cx = S / 2, cy = S / 2;
    const cv = el('canvas', 'approx-canvas');
    cv.width = S * dpr; cv.height = S * dpr; cv.style.width = S + 'px'; cv.style.height = S + 'px';
    cv.title = 'Drag to turn the sphere · double-click for the usual view';
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const view = this.view;
    const draw = () => {
      const { az, el: e } = view;
      const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(e), se = Math.sin(e);
      const u = [-sa, ca, 0], v = [-se * ca, -se * sa, ce], w = [ce * ca, ce * sa, se];
      const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      const P = p => ({ px: cx + R * dot(p, u), py: cy - R * dot(p, v), d: dot(p, w) });
      ctx.clearRect(0, 0, S, S);
      ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      for (const front of [false, true]) {                // the equator
        ctx.strokeStyle = front ? '#5a5a5a' : '#3a3a3a'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath();
        let pen = false;
        for (let k = 0; k <= 96; k++) {
          const t = 2 * Math.PI * k / 96, p = P([Math.cos(t), Math.sin(t), 0]);
          if ((p.d >= 0) !== front) { pen = false; continue; }
          pen ? ctx.lineTo(p.px, p.py) : ctx.moveTo(p.px, p.py); pen = true;
        }
        ctx.stroke(); ctx.setLineDash([]);
      }
      const labels = ball ? [[[0, 0, 1], 'Z'], [[1, 0, 0], 'X'], [[0, 1, 0], 'Y']] : [[[0, 0, 1], '|0⟩'], [[0, 0, -1], '|1⟩'], [[1, 0, 0], '|+⟩'], [[0, 1, 0], '|+i⟩']];
      for (const [a, label] of labels) {
        const p = P(a), o = P([0, 0, 0]);
        ctx.strokeStyle = p.d < 0 ? '#353535' : '#4a4a4a'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(o.px, o.py); ctx.lineTo(p.px, p.py); ctx.stroke();
        const t = P(a.map(c => c * 1.16));
        ctx.fillStyle = p.d < 0 ? '#6e6e6e' : '#a8a8a8'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, t.px, t.py);
      }
      paint(ctx, P, R);
    };
    draw();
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
    cv.addEventListener('dblclick', () => { view.az = 25 * Math.PI / 180; view.el = 18 * Math.PI / 180; draw(); });
    host.appendChild(cv);
  }

  /* ---------------- ε against T-count ---------------- */

  _chart() {
    this._section('ε and T-count', 'both on log scales');
    const W = 460, H = 230, L = 52, Rm = 14, Tm = 12, B = 36;
    const sk = this.sk;
    const xMax = Math.max(100, ...sk.map(s => s.tCount)) * 1.3, xMin = 1;
    const FLOOR = 1e-7;
    const yMin = Math.min(1e-3, ...sk.map(s => Math.max(FLOOR, s.eps)), ...this.best.map(b => Math.max(FLOOR, b.eps))) / 2, yMax = 2;
    const X = t => L + (Math.log10(Math.max(xMin, t)) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * (W - L - Rm);
    const Y = e => Tm + (Math.log10(yMax) - Math.log10(Math.max(yMin, e))) / (Math.log10(yMax) - Math.log10(yMin)) * (H - Tm - B);

    const legend = el('div', 'approx-legend');
    const key = (style, text) => { const s = el('span', 'approx-key'); const m = el('i', style.cls || ''); Object.assign(m.style, style.css || {}); s.append(m, text); return s; };
    legend.append(key({ css: { background: BLUE } }, 'nearest word (searched)'), key({ css: { background: ORANGE }, cls: 'dot' }, 'Solovay–Kitaev levels'),
      key({ cls: 'dash' }, 'ε = 2^(−T/3): about what the best words reach (Ross–Selinger: T ≈ 3 log₂(1/ε))'));
    this.bodyEl.appendChild(legend);

    const s = svg('svg', { class: 'approx-chart', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Error ε against T-count, log scales' });
    // grid and axes
    for (let k = 0; 10 ** k <= xMax; k++) {
      const x = X(10 ** k);
      s.append(svg('line', { x1: x, x2: x, y1: Tm, y2: H - B, class: 'grid' }));
      const t = svg('text', { x, y: H - B + 14, class: 'tick', 'text-anchor': 'middle' }); t.textContent = (10 ** k).toLocaleString('en-US'); s.append(t);
    }
    for (let k = 0; 10 ** -k >= yMin; k++) {
      const y = Y(10 ** -k);
      s.append(svg('line', { x1: L, x2: W - Rm, y1: y, y2: y, class: 'grid' }));
      const t = svg('text', { x: L - 6, y: y + 3.5, class: 'tick', 'text-anchor': 'end' }); t.textContent = k === 0 ? '1' : `10⁻${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]}`; s.append(t);
    }
    const xl = svg('text', { x: (L + W - Rm) / 2, y: H - 4, class: 'axis', 'text-anchor': 'middle' }); xl.textContent = 'T-count'; s.append(xl);
    const yl = svg('text', { x: 12, y: (Tm + H - B) / 2, class: 'axis', 'text-anchor': 'middle', transform: `rotate(-90 12 ${(Tm + H - B) / 2})` }); yl.textContent = 'ε'; s.append(yl);
    // the reference
    let d = '';
    for (let t = 1; t <= xMax; t *= 1.05) { const e = 2 ** (-t / 3); if (e < yMin) break; d += `${d ? 'L' : 'M'}${X(t).toFixed(1)},${Y(e).toFixed(1)}`; }
    s.append(svg('path', { d, class: 'ref' }));
    // the best words: a step line
    let pd = '', last = null;
    for (const b of this.best) {
      if (b.k < 1) continue;
      const x = X(b.k), y = Y(Math.max(FLOOR, b.eps));
      pd += last === null ? `M${x},${y}` : `H${x}V${y}`;
      last = y;
      if (b.eps < 1e-12) break;
    }
    s.append(svg('path', { d: pd, fill: 'none', stroke: BLUE, 'stroke-width': 2 }));
    let prev = Infinity;
    for (const b of this.best) {
      if (b.k < 1 || b.eps >= prev - 1e-12) continue;
      prev = b.eps;
      const g = svg('g');
      g.append(svg('circle', { cx: X(b.tCount), cy: Y(Math.max(FLOOR, b.eps)), r: 3, fill: BLUE }), svg('circle', { cx: X(b.tCount), cy: Y(Math.max(FLOOR, b.eps)), r: 9, fill: 'transparent' }));
      const tt = svg('title'); tt.textContent = `nearest word with T-count ${b.tCount}: ε = ${sci(b.eps)}, ${b.gates.length} gates`; g.append(tt);
      s.append(g);
      if (b.eps < 1e-12) break;
    }
    // Solovay–Kitaev
    for (const k of sk) {
      if (k.tCount < 1) continue;
      const x = X(k.tCount), y = Y(Math.max(FLOOR, k.eps));
      const g = svg('g', { class: 'sk' });
      g.append(svg('circle', { cx: x, cy: y, r: 5, fill: ORANGE, stroke: '#1e1e1e', 'stroke-width': 2 }), svg('circle', { cx: x, cy: y, r: 11, fill: 'transparent' }));
      const lab = svg('text', { x: x + 8, y: y - 6, class: 'tick' }); lab.textContent = `U${'₀₁₂₃₄'[k.level]}`; g.append(lab);
      const tt = svg('title'); tt.textContent = `Solovay–Kitaev level ${k.level}: ε = ${sci(k.eps)}, T-count ${k.tCount}, ${k.gates.length} gates`; g.append(tt);
      s.append(g);
    }
    const box = el('div', 'approx-scroll'); box.appendChild(s); this.bodyEl.appendChild(box);
    this._note('Both get as close as you like. Solovay–Kitaev’s cost grows like a power of log(1/ε), which is what the theorem promises: polynomial in the number of digits of precision. The best words need only about 3 log₂(1/ε) T gates, which is what good synthesis algorithms (Ross and Selinger’s, for Z rotations) reach in practice.');
  }

  /* ---------------- Solovay–Kitaev ---------------- */

  _solovayKitaev(target) {
    this._section('Solovay–Kitaev', 'Dawson and Nielsen’s version: U_n = V W V† W† U_{n−1}');
    const ctl = el('div', 'approx-controls');
    const netSel = el('select', 'editor-type-select');
    for (const n of [6, 8, 10]) { const o = el('option', '', `base: all words with T ≤ ${n}`); o.value = n; netSel.appendChild(o); }
    netSel.value = this.net;
    netSel.addEventListener('change', () => { this.net = +netSel.value; this.render(); });
    const depthSel = el('select', 'editor-type-select');
    for (let n = 0; n <= 4; n++) { const o = el('option', '', `${n} level${n === 1 ? '' : 's'}`); o.value = n; depthSel.appendChild(o); }
    depthSel.value = this.depth;
    depthSel.addEventListener('change', () => { this.depth = +depthSel.value; this.level = Math.min(Math.max(1, this.level), this.depth); this.render(); });
    ctl.append(netSel, depthSel);
    this.bodyEl.appendChild(ctl);
    this._note('U₀ is the base word nearest U. Then, level by level: Δ = U U_{n−1}† is what is still wrong, a small turn by θ. Write it as a balanced group commutator Δ = v w v† w†, with v and w turns by a bigger angle φ ≈ √(2θ). Approximate v and w by V and W at the level below, and take U_n = V W V† W† U_{n−1}. The errors in V and W mostly cancel in the commutator, so ε goes to about c·ε^(3/2) at each level, while the word gets about five times longer.');

    const t = el('table', 'approx-table approx-sk');
    const hr = el('tr'); ['level', 'ε', 'Δ turns by θ', 'v, w turn by φ', 'gates', 'T-count', 'merged'].forEach(h => hr.appendChild(el('th', '', h))); t.appendChild(hr);
    if (this.level > this.depth) this.level = this.depth;
    for (const k of this.sk) {
      const tr = el('tr', k.level === this.level ? 'on pick' : 'pick');
      const merged = A.simplify(k.gates).length;
      [`U${'₀₁₂₃₄'[k.level]}`, sci(k.eps), k.level ? deg(k.delta) : '—', k.level ? deg(k.phi) : '—', k.gates.length.toLocaleString('en-US'), k.tCount.toLocaleString('en-US'), merged.toLocaleString('en-US')]
        .forEach(v => tr.appendChild(el('td', '', v)));
      tr.title = k.level ? 'Show this level’s commutator below' : 'The base word';
      tr.addEventListener('click', () => { this.level = k.level; this.render(); });
      t.appendChild(tr);
    }
    const w = el('div', 'approx-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
    this.bodyEl.appendChild(el('div', 'approx-dim', 'merged: neighboring diagonal gates merged (T T = S, …) and H H cancelled, the same map'));

    const k = this.sk[this.level];
    const actions = el('div', 'approx-actions');
    const gates = A.simplify(k.gates);
    const btn = el('button', 'approx-btn', `Open U${'₀₁₂₃₄'[k.level]} as a circuit`);
    if (gates.length > OPEN_MAX) { btn.disabled = true; btn.title = `${gates.length.toLocaleString('en-US')} gates: too long to open (at most ${OPEN_MAX})`; }
    else btn.title = 'Add this level’s word (merged) to the workbook, and open it in a Circuit Editor';
    btn.addEventListener('click', () => this._open(gates, `Solovay–Kitaev U${k.level}`));
    actions.appendChild(btn);
    this.bodyEl.appendChild(actions);
    if (k.level >= 1) this._commutator(k);
  }

  /**
   * The commutator of level k as a walk through the turns themselves. A turn is a point of the Bloch ball (its axis,
   * as far out as its angle); no turn is the center. Doing w†, then v†, w and v moves the turn done so far along four
   * legs, each of length φ, and they nearly close up: the walk ends at Δ, only θ from the center, and off to one side
   * of the loop. Drawn enlarged around the center, in a view that can be turned.
   */
  _commutator(k) {
    const { v, w, phi, delta } = k;
    const steps = [[A.conj(w), ORANGE, 'w†'], [A.conj(v), BLUE, 'v†'], [w, ORANGE, 'w'], [v, BLUE, 'v']];
    const vec = q => { const r = A.rotationOf(q); return r.axis.map(c => c * r.angle); };   // the turn as axis × angle (radians)
    const legs = [];
    let g = [1, 0, 0, 0];
    for (const [q, color, name] of steps) {
      const r = A.rotationOf(q), pts = [];
      for (let i = 0; i <= 32; i++) {
        const a = r.angle * i / 32, s = Math.sin(a / 2);
        pts.push(vec(A.mul([Math.cos(a / 2), s * r.axis[0], s * r.axis[1], s * r.axis[2]], g)));
      }
      legs.push({ pts, color, name });
      g = A.mul(q, g);
    }
    const end = vec(g);
    // the frame: v's axis, w's axis, and the third direction (where Δ points, nearly)
    const unit = x => { const n = Math.hypot(...x) || 1; return x.map(c => c / n); };
    const av = A.rotationOf(v).axis, aw = unit(A.rotationOf(w).axis.map((c, i) => c - (A.rotationOf(w).axis[0] * av[0] + A.rotationOf(w).axis[1] * av[1] + A.rotationOf(w).axis[2] * av[2]) * av[i]));
    const an = [av[1] * aw[2] - av[2] * aw[1], av[2] * aw[0] - av[0] * aw[2], av[0] * aw[1] - av[1] * aw[0]];
    const local = x => [x[0] * av[0] + x[1] * av[1] + x[2] * av[2], x[0] * aw[0] + x[1] * aw[1] + x[2] * aw[2], x[0] * an[0] + x[1] * an[1] + x[2] * an[2]];
    const span = Math.max(...legs.flatMap(l => l.pts.map(p => Math.hypot(...p))), 1e-9);

    this._section(`Level ${k.level}: Δ as a commutator`, `θ = ${deg(delta)}, φ = ${deg(phi)}`);
    const row = el('div', 'approx-row');
    const S = 300, dpr = window.devicePixelRatio || 1, scale = S * 0.62 / span, cx = S / 2, cy = S / 2;
    const cv = el('canvas', 'approx-canvas');
    cv.width = S * dpr; cv.height = S * dpr; cv.style.width = S + 'px'; cv.style.height = S + 'px';
    cv.title = 'Drag to turn the view · double-click for the usual view';
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const HOME = { az: -0.5, el: 0.55 };
    const view = this._commView || (this._commView = { ...HOME });
    const draw = () => {
      const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
      const u = [-sa, ca, 0], up = [-se * ca, -se * sa, ce];
      const P0 = x => { const l = local(x); return [scale * (l[0] * u[0] + l[1] * u[1] + l[2] * u[2]), -scale * (l[0] * up[0] + l[1] * up[1] + l[2] * up[2])]; };
      // centered on the walk
      const all = legs.flatMap(l => l.pts).map(P0), xs = all.map(c => c[0]), ys = all.map(c => c[1]);
      const ox = cx - (Math.max(...xs) + Math.min(...xs)) / 2, oy = cy - (Math.max(...ys) + Math.min(...ys)) / 2;
      const P = x => { const q = P0(x); return [q[0] + ox, q[1] + oy]; };
      ctx.clearRect(0, 0, S, S);
      // the three directions, faint, through the center (no turn)
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const d of [av, aw, an]) {
        const a = P(d.map(c => -c * span * 0.75)), b = P(d.map(c => c * span * 0.75));
        ctx.strokeStyle = '#3c3c3c'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]);
      }
      const arrow = (p0, p1, color) => {
        const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), L = 8;
        ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...p1);
        ctx.lineTo(p1[0] - L * Math.cos(a - 0.4), p1[1] - L * Math.sin(a - 0.4)); ctx.lineTo(p1[0] - L * Math.cos(a + 0.4), p1[1] - L * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
      };
      const mid = legs.flatMap(l => l.pts).reduce((m, p) => { const q = P(p); return [m[0] + q[0], m[1] + q[1]]; }, [0, 0]).map(c => c / (legs.length * 33));
      for (const l of legs) {
        ctx.strokeStyle = l.color; ctx.lineWidth = 2; ctx.beginPath();
        l.pts.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
        arrow(P(l.pts[l.pts.length - 5]), P(l.pts[l.pts.length - 1]), l.color);
        const [lx, ly] = P(l.pts[16]), dx = lx - mid[0], dy = ly - mid[1], dn = Math.hypot(dx, dy) || 1;
        ctx.fillStyle = '#cccccc'; ctx.font = '12px sans-serif';
        ctx.fillText(l.name, lx + dx / dn * 14, ly + dy / dn * 14);
      }
      // the gap: from no turn to Δ
      const o = P([0, 0, 0]), e = P(end);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(...o); ctx.lineTo(...e); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(...o, 4, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(...e, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillText('no turn', o[0] + 8, o[1] + 12); ctx.fillText('Δ', e[0] + 8, e[1] - 8);
    };
    draw();
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      view.az = drag.az - (e.clientX - drag.x) * 0.012;
      view.el = Math.max(-1.45, Math.min(1.45, drag.el + (e.clientY - drag.y) * 0.012));
      draw();
    });
    const stopDrag = () => { drag = null; };
    cv.addEventListener('pointerup', stopDrag); cv.addEventListener('pointercancel', stopDrag);
    cv.addEventListener('dblclick', () => { Object.assign(view, HOME); draw(); });

    const cap = el('div', 'approx-caption');
    const ratio = phi > 0 ? delta / phi : 0;
    cap.append(
      el('div', '', `Every turn of the Bloch sphere is a point of the Bloch ball: along its axis, as far out as its angle. The center is no turn at all. Start there and do w†, then v†, w and v: each moves the turn done so far by φ = ${deg(phi)}, along the four colored legs. They nearly close up. The walk ends at Δ = v w v† w†, a turn of only θ = ${deg(delta)} (the white line), ${ratio < 0.01 ? 'less than a hundredth' : `${ratio.toFixed(2)} times`} of φ, and it sticks out of the loop’s plane: turns do not commute, and this is how much.`),
      el('div', 'approx-dim', `Shown enlarged: the legs reach ${deg(span)} from the center. Since v and w are big turns next to Δ, errors of size δ in V and W change the commutator by only about δ·φ, not δ, and φ ≈ √(2θ) is itself small: that is where ε^(3/2) comes from.`));
    const wrap = el('div', 'approx-figure'); wrap.append(cv);
    row.append(wrap, cap);
    this.bodyEl.appendChild(row);
  }

  /* ---------------- Helpers ---------------- */

  _note(text) { this.bodyEl.appendChild(el('div', 'approx-note', text)); }
  _section(title, sub) { const s = el('div', 'approx-section'); s.append(el('span', '', title), el('span', 'approx-dim', sub)); this.bodyEl.appendChild(s); }

  /** A word as a one-qubit circuit of the workbook, opened beside this panel. */
  _open(gates, what) {
    const src = this.doc;
    const c = DocumentStore.add(CircuitDocument.fresh(`${src.name} · ${what}`, 1));
    c._edit(() => { c.columns = gates.map(g => [{ gate: g }]); });
    (src.inputs || []).forEach((s, q) => c.setInput(q, s));
    (src.outputs || []).forEach((s, q) => c.setOutput(q, s));
    c._undoStack = [];
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
  }

  onResize() {}
  destroy() {
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    clearTimeout(this._timer);
    this.el.remove();
  }
}

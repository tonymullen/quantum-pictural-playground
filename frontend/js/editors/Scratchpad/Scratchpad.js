/**
 * Scratchpad — a notepad and a calculator for the mathematics of quantum computing.
 *
^ *   ┌ ⌨ Type  ✎ Pen  ⌫ Erase  ● ● ●  ↶ ↷ │  = Calculate  Operations ▾  │  Σ / T  ?  ┐
 *   │ 1  A := \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}        (rendered)       │
 *   │ 2  H|0\rangle = \frac{1}{\sqrt2}|0\rangle + …                                  │
 *   │    …ink drawn anywhere over the page…                                         │
 *   └ status: what the last calculation said                                       ┘
 *
 * The page is lines of typed LaTeX (math lines) or plain notes (text lines, with $…$ for math), and ink on top:
 * the two modes don't mix: with ⌨ Type every pointer, a stylus too, works on the lines (clicking, selecting); with
 * ✎ Pen a stylus, mouse or finger writes, and ⌫ Erase removes whole strokes (so does a stylus's eraser end). Ink is
 * kept as notes; it is not recognized as mathematics.
 *
 * Calculating (⌘↵ / Ctrl+Enter, or = Calculate) works on the selected part of a math line, or on all of it:
 *   an expression          writes "expression = value" on a new line below
 *   an equation  a = b     says whether it is true (or true up to a factor, or for every value of θ)
 *   a definition  A := …   gives the name a value for the lines below (as in a notebook)
 * Operations ▾ lists what can be done with the value: a determinant, eigenvalues, the Bloch vector, … (ScratchMath).
 *
 * ⌘Z / ⇧⌘Z (Ctrl+Z / Ctrl+Shift+Z), or ↶ ↷, undo and redo every change to the page: typing (a burst on one line is
 * one step), new and deleted lines, results, and ink. The history lasts the session; it is not saved.
 *
 * State (saved with the workbook): { lines: [{ kind: 'math'|'text', src }], ink: [{ p: [x, y, …], w, c }], tool }.
 */
import * as SM from '../../core/ScratchMath.js';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const SVG = 'http://www.w3.org/2000/svg';
const INKS = ['#e0e0e0', '#4fc1ff', '#f07070'];
const HELP = [
  ['H|0\\rangle', 'apply a gate to a ket (H, X, Y, Z, S, T, I, CNOT, CZ, SWAP)'],
  ['(H \\otimes I)|00\\rangle', 'tensor products'],
  ['\\langle 0|H|1\\rangle', 'bras, brakets, matrix elements'],
  ['A := \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}', 'define a name (also |\\psi\\rangle := …, \\theta := \\pi/4)'],
  ['XY = iZ', 'check an equation'],
  ['e^{-i\\theta X/2}', 'exponentials of matrices'],
  ['A^\\dagger,\\ A^T,\\ A^{-1},\\ A^2,\\ \\det A,\\ \\mathrm{tr}\\,A', 'adjoint, transpose, inverse, powers, determinant, trace'],
  ['[X, Y],\\ \\{X, Y\\}', 'commutator and anticommutator'],
];

export default class Scratchpad {
  static get typeName() { return 'Scratchpad'; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.lines = Array.isArray(st.lines) && st.lines.length ? st.lines.map(l => ({ kind: l.kind === 'text' ? 'text' : 'math', src: String(l.src || '') }))
      : [{ kind: 'text', src: 'Type LaTeX on a math line, then ⌘↵ (Ctrl+Enter) to calculate. Name things with :=, check equations with =.' }, { kind: 'math', src: '' }];
    this.ink = Array.isArray(st.ink) ? st.ink.filter(s => s && Array.isArray(s.p)) : [];
    this.tool = ['pen', 'erase'].includes(st.tool) ? st.tool : 'type';
    this.inkColour = INKS[0];
    this.active = -1;              // the line being edited
    this.lastLine = null;          // …or last edited (the Operations menu takes the focus)
    this.selection = null;         // { line, start, end } of the last selection in a math line
    this.undoStack = []; this.redoStack = [];   // snapshots of the page, for ⌘Z / ⇧⌘Z (this session only)

    this.el = el('div', 'scratch');
    containerEl.appendChild(this.el);
    this._buildBar();
    this.scroll = el('div', 'scratch-scroll');
    this.page = el('div', 'scratch-page');
    this.linesEl = el('div', 'scratch-lines');
    this.svg = document.createElementNS(SVG, 'svg'); this.svg.setAttribute('class', 'scratch-ink');
    this.page.append(this.linesEl, this.svg);
    this.scroll.appendChild(this.page);
    this.helpEl = el('div', 'scratch-help'); this.helpEl.hidden = true;
    this.status = el('div', 'scratch-status');
    this.el.append(this.scroll, this.helpEl, this.status);
    this._buildHelp();
    this._wireInk();
    this.el.tabIndex = -1;                       // so ⌘Z works with no line being edited (after inking, say)
    this.el.addEventListener('keydown', e => { if (e.target === this.el || !e.target.closest('textarea, input, select')) this._undoKey(e); });
    this.page.addEventListener('pointerdown', () => { if (!document.activeElement || !this.el.contains(document.activeElement)) this.el.focus({ preventScroll: true }); });
    this.renderLines();
    this.renderInk();
    this._setTool(this.tool);
    this._undoButtons();
  }

  getState() {
    return { lines: this.lines.map(l => ({ kind: l.kind, src: l.src })), ink: this.ink, ...(this.tool !== 'type' ? { tool: this.tool } : {}) };
  }
  onResize() { this._sizePage(); }
  destroy() { this.el.remove(); }

  _changed() { window.dispatchEvent(new CustomEvent('qpp:panel-changed')); }

  /* ---------------- The bar ---------------- */

  _buildBar() {
    const bar = el('div', 'scratch-bar');
    // buttons keep the line's focus and selection (mousedown would take them)
    const btn = (text, title, fn, cls = '') => {
      const b = el('button', `scratch-btn ${cls}`, text); b.title = title; b.type = 'button';
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', fn); return b;
    };
    this.toolBtns = {
      type: btn('⌨ Type', 'Type on the lines: a stylus clicks and selects here, as a mouse does', () => this._setTool('type')),
      pen: btn('✎ Pen', 'Write ink with a stylus, the mouse or a finger (with a stylus about, a resting palm is ignored)', () => this._setTool('pen')),
      erase: btn('⌫ Erase', 'Erase ink strokes (a stylus’s eraser end erases too)', () => this._setTool('erase')),
    };
    const swatches = el('span', 'scratch-swatches');
    this.swatchEls = INKS.map(c => {
      const s = btn('', 'Ink color', () => { this.inkColour = c; this.swatchEls.forEach(x => x.classList.toggle('on', x === s)); if (this.tool === 'type') this._setTool('pen'); }, 'scratch-swatch');
      s.style.background = c; swatches.appendChild(s); return s;
    });
    this.swatchEls[0].classList.add('on');
    const undo = btn('↶', 'Undo (⌘Z / Ctrl+Z): typing, lines, results and ink', () => this.undo());
    const redo = btn('↷', 'Redo (⇧⌘Z / Ctrl+Shift+Z)', () => this.redo());
    this.undoBtn = undo; this.redoBtn = redo;
    const clear = btn('Clear ink', 'Remove all the ink', () => { if (!this.ink.length) return; this._record('ink'); this.ink = []; this.renderInk(); this._changed(); });
    this.calcBtn = btn('= Calculate', 'Work out the selected math, or the whole line (⌘↵ / Ctrl+Enter)', () => this.calculate(), 'scratch-calc');
    this.opsSel = el('select', 'editor-type-select scratch-ops');
    this.opsSel.title = 'What can be done with the selected math, or the line';
    this.opsSel.addEventListener('mousedown', () => this._fillOps());
    this.opsSel.addEventListener('focus', () => this._fillOps());
    this.opsSel.addEventListener('change', () => { const id = this.opsSel.value; this.opsSel.value = ''; if (id) this.operate(id); });
    this._fillOps();
    const kind = btn('Σ / T', 'Switch the line between math and text', () => this._toggleKind());
    const help = btn('?', 'What you can type', () => { this.helpEl.hidden = !this.helpEl.hidden; });
    bar.append(this.toolBtns.type, this.toolBtns.pen, this.toolBtns.erase, swatches, undo, redo, clear, el('span', 'scratch-sep'),
      this.calcBtn, this.opsSel, el('span', 'scratch-sep'), kind, help);
    this.el.appendChild(bar);
  }

  _buildHelp() {
    this.helpEl.appendChild(el('div', 'scratch-help-title', 'What you can type (LaTeX)'));
    const t = el('table');
    for (const [tex, what] of HELP) {
      const tr = el('tr'), a = el('td'), b = el('td', '', what);
      this._renderMath(a, tex); tr.append(a, b); t.appendChild(tr);
    }
    this.helpEl.appendChild(t);
    this.helpEl.appendChild(el('div', 'scratch-dim', 'Ink is kept as notes; it is not read as mathematics.'));
  }

  _setTool(tool) {
    this.tool = tool;
    for (const [k, b] of Object.entries(this.toolBtns)) b.classList.toggle('on', k === tool);
    this.page.classList.toggle('inking', tool !== 'type');
    this.page.classList.toggle('erasing', tool === 'erase');
  }

  /* ---------------- Lines ---------------- */

  _renderMath(target, tex) {
    if (typeof katex !== 'undefined') {
      try { katex.render(tex, target, { throwOnError: false, displayMode: false }); return; } catch { /* below */ }
    }
    target.textContent = tex;
  }

  _renderText(target, src) {
    target.innerHTML = '';
    src.split(/(\$[^$]+\$)/).forEach(part => {
      if (/^\$[^$]+\$$/.test(part)) { const s = el('span'); this._renderMath(s, part.slice(1, -1)); target.appendChild(s); }
      else if (part) target.appendChild(document.createTextNode(part));
    });
  }

  renderLines() {
    this.linesEl.innerHTML = '';
    this.lineEls = this.lines.map((line, i) => {
      const row = el('div', `scratch-line ${line.kind}`);
      row.dataset.i = i;
      const gutter = el('span', 'scratch-gutter', line.kind === 'math' ? String(i + 1) : '¶');
      const body = el('div', 'scratch-body');
      const view = el('div', 'scratch-view');
      const input = el('textarea', 'scratch-input'); input.rows = 1; input.spellcheck = line.kind === 'text'; input.value = line.src;
      input.placeholder = line.kind === 'math' ? 'LaTeX, e.g. H|0\\rangle' : 'A note ($…$ for math)';
      const preview = el('div', 'scratch-preview');
      const verdict = el('span', 'scratch-verdict');
      body.append(view, input, preview);
      row.append(gutter, body, verdict);
      view.addEventListener('click', () => this.edit(i));
      input.addEventListener('input', () => { this._record('type', i); line.src = input.value; delete line.verdict; verdict.textContent = ''; verdict.className = 'scratch-verdict'; this._autosize(input); this._preview(i); this._changed(); });
      input.addEventListener('keydown', e => this._key(e, i));
      input.addEventListener('select', () => this._rememberSelection(i));
      input.addEventListener('keyup', () => this._rememberSelection(i));
      input.addEventListener('mouseup', () => this._rememberSelection(i));
      input.addEventListener('blur', () => setTimeout(() => { if (this.active === i && document.activeElement !== input) this._stopEditing(i); }, 0));
      this.linesEl.appendChild(row);
      if (line.verdict) { verdict.textContent = line.verdict.mark; verdict.classList.add(line.verdict.kind); verdict.title = line.verdict.text; }   // kept until the line changes
      const r = { row, view, input, preview, verdict };
      this._showView(i, r);
      return r;
    });
    this._sizePage();
  }

  _showView(i, r = this.lineEls[i]) {
    const line = this.lines[i];
    r.row.classList.remove('editing');
    if (line.kind === 'math') {
      if (line.src.trim()) this._renderMath(r.view, line.src); else r.view.innerHTML = '<span class="scratch-dim">math…</span>';
    } else if (line.src.trim()) this._renderText(r.view, line.src); else r.view.innerHTML = '<span class="scratch-dim">note…</span>';
  }

  _preview(i) {
    const r = this.lineEls[i], line = this.lines[i];
    if (line.kind === 'math') { if (line.src.trim()) this._renderMath(r.preview, line.src); else r.preview.innerHTML = ''; }
    else this._renderText(r.preview, line.src);
  }

  _autosize(input) { input.style.height = 'auto'; input.style.height = `${input.scrollHeight}px`; }

  edit(i, caret = null) {
    if (i < 0 || i >= this.lines.length) return;
    if (this.active >= 0 && this.active !== i && this.lineEls[this.active]) this._stopEditing(this.active);
    this.active = i; this.lastLine = i;
    const r = this.lineEls[i];
    r.row.classList.add('editing');
    this._preview(i);
    r.input.focus();
    this._autosize(r.input);
    const at = caret === 'start' ? 0 : r.input.value.length;
    r.input.setSelectionRange(at, at);
    this._fillOps();
    this._sizePage();
  }

  _stopEditing(i) {
    if (!this.lineEls[i]) return;
    this._showView(i);
    if (this.active === i) this.active = -1;
    this._sizePage();
  }

  _rememberSelection(i) {
    const inp = this.lineEls[i].input;
    this.selection = inp.selectionStart !== inp.selectionEnd ? { line: i, start: inp.selectionStart, end: inp.selectionEnd } : null;
    this._fillOps();
  }

  insertLine(at, line, edit = true) {
    this._record('lines');
    this.lines.splice(at, 0, line);
    this.renderLines();
    if (edit) this.edit(at);
    this._changed();
  }

  _key(e, i) {
    const inp = this.lineEls[i].input;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); this.calculate(); return; }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.insertLine(i + 1, { kind: this.lines[i].kind, src: '' }); return; }
    if (e.key === 'Backspace' && !inp.value && this.lines.length > 1) {
      e.preventDefault(); this._record('lines'); this.lines.splice(i, 1); this.active = -1; this.renderLines(); this.edit(Math.max(0, i - 1)); this._changed(); return;
    }
    if (e.key === 'ArrowUp' && inp.selectionStart === 0 && i > 0) { e.preventDefault(); this.edit(i - 1); return; }
    if (e.key === 'ArrowDown' && inp.selectionEnd === inp.value.length && i < this.lines.length - 1) { e.preventDefault(); this.edit(i + 1, 'start'); return; }
    if (this._undoKey(e)) return;
    if (e.key === 'Escape') { inp.blur(); }
  }

  _toggleKind() {
    const i = this.active >= 0 ? this.active : this.lines.length - 1;
    this._record('lines');
    this.lines[i].kind = this.lines[i].kind === 'math' ? 'text' : 'math';
    this.renderLines(); this.edit(i); this._changed();
  }

  /* ---------------- Calculating ---------------- */

  /** What to work on: the selected part of the line being edited, or the whole line. */
  _target() {
    const i = this.active >= 0 ? this.active : (this.selection ? this.selection.line : (this.lastLine ?? -1));
    if (i < 0 || this.lines[i].kind !== 'math') return null;
    const src = this.lines[i].src;
    const sel = this.selection && this.selection.line === i ? src.slice(this.selection.start, this.selection.end) : '';
    return { i, src: sel.trim() ? sel : src, part: !!sel.trim() };
  }

  _say(text, kind = '') { this.status.textContent = text; this.status.className = `scratch-status ${kind}`; }

  calculate() {
    const t = this._target();
    if (!t || !t.src.trim()) { this._say('Click a math line (or select part of one) first.'); return; }
    const defs = SM.definitionsBefore(this.lines.map(l => (l.kind === 'math' ? l.src : '')), t.i);
    const r = t.part ? { kind: 'expr', src: t.src } : SM.readLine(t.src);
    const verdictEl = this.lineEls[t.i].verdict;
    verdictEl.textContent = ''; verdictEl.className = 'scratch-verdict';
    if (r.kind === 'def') {
      const v = SM.evaluate(r.rhs, defs);
      if (v.value) this._say(`${r.name.trim()} is now ${v.value.rows === 1 && v.value.cols === 1 ? 'a number' : `a ${v.value.rows}×${v.value.cols} ${v.value.cols === 1 ? 'vector' : 'matrix'}`}, for the lines below.`, 'ok');
      else this._say(v.error || `Define ${v.missing.join(', ')} first`, 'bad');
      return;
    }
    if (r.kind === 'eq') {
      const c = SM.checkEquation(r.sides, defs);
      this.lines[t.i].verdict = { mark: { true: '✓', false: '✗', 'up-to': '≈', unknown: '?' }[c.verdict], kind: c.verdict, text: c.text };
      verdictEl.textContent = this.lines[t.i].verdict.mark;
      verdictEl.classList.add(c.verdict);
      verdictEl.title = c.text;
      this._say(c.text, c.verdict === 'true' ? 'ok' : c.verdict === 'false' ? 'bad' : '');
      return;
    }
    this.operate('evaluate', t);
  }

  operate(id, t = this._target()) {
    if (!t || !t.src.trim()) { this._say('Click a math line (or select part of one) first.'); return; }
    const defs = SM.definitionsBefore(this.lines.map(l => (l.kind === 'math' ? l.src : '')), t.i);
    const res = SM.runOperation(id, t.src, defs);
    if (res.error) { this._say(res.error, 'bad'); return; }
    this._say('');
    this.selection = null;
    this.insertLine(t.i + 1, { kind: 'math', src: res.line }, false);
    this.edit(t.i + 1);
  }

  _fillOps() {
    const t = this._target();
    let ops = [];
    if (t && t.src.trim()) {
      const r = t.part ? { kind: 'expr' } : SM.readLine(t.src);
      if (r.kind === 'expr') {
        const defs = SM.definitionsBefore(this.lines.map(l => (l.kind === 'math' ? l.src : '')), t.i);
        const v = SM.evaluate(t.src, defs);
        if (v.value) ops = SM.operationsFor(v.value);
      }
    }
    this.opsSel.innerHTML = '';
    const head = el('option', '', ops.length ? 'Operations…' : 'Operations… (select some math)'); head.value = '';
    this.opsSel.appendChild(head);
    for (const o of ops) { const opt = el('option', '', o.label); opt.value = o.id; this.opsSel.appendChild(opt); }
    this.opsSel.disabled = false;
  }

  /* ---------------- Ink ---------------- */

  _wireInk() {
    let stroke = null, erasing = false, pen = false, erasedThisDrag = false;
    const at = e => { const r = this.page.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
    const eraseAt = p => {
      const hit = this.ink.filter(s => { for (let k = 0; k < s.p.length; k += 2) if (Math.hypot(s.p[k] - p[0], s.p[k + 1] - p[1]) < 10 + (s.w || 2)) return true; return false; });
      if (!hit.length) return;
      if (!erasedThisDrag) { this._record('ink'); erasedThisDrag = true; }   // one undo step per drag
      this.ink = this.ink.filter(s => !hit.includes(s));
      this.renderInk(); this._changed();
    };
    this.page.addEventListener('pointerdown', e => {
      if (e.pointerType === 'pen') pen = true;
      if (this.tool === 'type') return;                                                  // typing: no ink, from anything
      if (e.pointerType === 'touch' && pen) return;                                     // a palm, while a stylus is about
      e.preventDefault();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      this.page.setPointerCapture(e.pointerId);
      erasing = this.tool === 'erase' || (e.buttons & 32) !== 0;                          // a stylus's eraser end
      erasedThisDrag = false;
      if (erasing) { eraseAt(at(e)); return; }
      const w = e.pointerType === 'pen' ? 1.4 + 2.2 * (e.pressure || 0.5) : 2.2;
      stroke = { p: at(e), w: Math.round(w * 10) / 10, c: this.inkColour };
      this._live = this._pathEl(stroke); this.svg.appendChild(this._live);
    });
    this.page.addEventListener('pointermove', e => {
      if (erasing && e.buttons) { eraseAt(at(e)); return; }
      if (!stroke) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs) { const p = at(ev); const n = stroke.p.length; if (Math.hypot(p[0] - stroke.p[n - 2], p[1] - stroke.p[n - 1]) > 1.2) stroke.p.push(...p); }
      this._live.setAttribute('d', this._pathD(stroke.p));
    });
    const end = () => {
      erasing = false;
      if (!stroke) return;
      if (stroke.p.length === 2) stroke.p.push(stroke.p[0] + 0.5, stroke.p[1] + 0.5);   // a dot
      this._record('ink'); this.ink.push(stroke);
      stroke = null; this._live = null;
      this.renderInk(); this._changed();
    };
    this.page.addEventListener('pointerup', end);
    this.page.addEventListener('pointercancel', end);
  }

  _pathD(p) {
    if (p.length <= 4) return `M${p[0]} ${p[1]} L${p[p.length - 2]} ${p[p.length - 1]}`;
    let d = `M${p[0]} ${p[1]}`;
    for (let k = 2; k < p.length - 2; k += 2) {
      const mx = (p[k] + p[k + 2]) / 2, my = (p[k + 1] + p[k + 3]) / 2;
      d += ` Q${p[k]} ${p[k + 1]} ${mx} ${my}`;
    }
    return d + ` L${p[p.length - 2]} ${p[p.length - 1]}`;
  }

  _pathEl(s) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', this._pathD(s.p));
    path.setAttribute('stroke', s.c || INKS[0]); path.setAttribute('stroke-width', s.w || 2);
    path.setAttribute('fill', 'none'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
    return path;
  }

  renderInk() {
    this.svg.innerHTML = '';
    for (const s of this.ink) this.svg.appendChild(this._pathEl(s));
    this._sizePage();
  }

  /* ---------------- Undo ---------------- */

  _snapshot() {
    return { lines: this.lines.map(l => ({ kind: l.kind, src: l.src })), ink: this.ink.slice(), line: this.active >= 0 ? this.active : this.lastLine };
  }

  /**
   * Remember the page as it is, before a change. A burst of typing on one line is one step: a new step starts
   * when another line is typed in, something else changes, or the typing pauses for a few seconds.
   */
  _record(kind, line = null) {
    const now = Date.now(), last = this._last;
    if (kind === 'type' && last && last.kind === 'type' && last.line === line && now - last.t < 2500) { last.t = now; return; }
    this.undoStack.push(this._snapshot());
    if (this.undoStack.length > 200) this.undoStack.shift();
    this.redoStack = [];
    this._last = { kind, line, t: now };
    this._undoButtons();
  }

  _restore(snap) {
    this.lines = snap.lines.map(l => ({ ...l }));
    this.ink = snap.ink.slice();
    this.active = -1; this.selection = null; this._last = null;
    this.renderLines(); this.renderInk();
    if (snap.line !== null && snap.line !== undefined && snap.line < this.lines.length) this.edit(snap.line);
    this._undoButtons();
    this._changed();
  }

  undo() {
    if (!this.undoStack.length) { this._say('Nothing to undo.'); return; }
    this.redoStack.push(this._snapshot());
    this._restore(this.undoStack.pop());
  }

  redo() {
    if (!this.redoStack.length) { this._say('Nothing to redo.'); return; }
    this.undoStack.push(this._snapshot());
    this._restore(this.redoStack.pop());
  }

  _undoButtons() {
    if (this.undoBtn) this.undoBtn.disabled = !this.undoStack.length;
    if (this.redoBtn) this.redoBtn.disabled = !this.redoStack.length;
  }

  /** ⌘Z / Ctrl+Z undoes, ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y redoes (the page's history, not the text box's). */
  _undoKey(e) {
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); return true; }
    if (mod && k === 'y' && !e.metaKey) { e.preventDefault(); this.redo(); return true; }
    return false;
  }

  /** The page is as tall as its lines and its ink, and a screen more to write in. */
  _sizePage() {
    if (!this.page) return;
    let maxY = 0;
    for (const s of this.ink) for (let k = 1; k < s.p.length; k += 2) maxY = Math.max(maxY, s.p[k]);
    const h = Math.max(this.linesEl.offsetHeight + 240, maxY + 160, (this.scroll.clientHeight || 300));
    this.page.style.minHeight = `${h}px`;
    this.svg.setAttribute('height', h);
    this.svg.setAttribute('width', this.page.clientWidth || 800);
  }
}

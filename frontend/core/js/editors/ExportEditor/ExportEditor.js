/**
 * ExportEditor — "Export Options": how to export what an editor's ⤓ Export
 * button handed over (ExportHub): a diagram, a proof, a circuit, a state in
 * circle notation or as a list, a matrix or vector.
 *
 *   Image: PNG, JPEG or PDF, at a width in pixels (the height follows), on
 *          white, transparent (PNG) or dark (as on screen)
 *   LaTeX: TikZ (the picture itself), Quantikz (circuits) or amsmath
 *          (matrices written out), sized to the full or half width of an ACM
 *          two-column page (\textwidth or \columnwidth) — optionally as a
 *          standalone document that compiles on its own
 *
 * Save… asks where to save the file where the browser can (Chrome, Edge);
 * otherwise the file is downloaded.
 */
import { currentExport, onExport, offExport } from '../../export/ExportHub.js';
import { THEMES } from '../../../../js/export/Sources.js';
import TikzContext from '../../export/TikzContext.js';
import { saveBlob, canChooseLocation } from '../../export/Save.js';
import { jpegToPdf } from '../../export/Pdf.js';

const FORMATS = [['png', 'PNG'], ['jpg', 'JPEG'], ['pdf', 'PDF'], ['tex', 'LaTeX']];
const LATEX_KIND = { tikz: 'TikZ', quantikz: 'Quantikz', amsmath: 'amsmath (pmatrix)' };
/** ACM two-column (acmart sigconf): \textwidth ≈ 7 in, \columnwidth ≈ 3.33 in. */
const WIDTHS = { full: { tex: '\\textwidth', pt: '506pt', label: 'Full width — \\textwidth (7 in, figure*)' },
  half: { tex: '\\columnwidth', pt: '241pt', label: 'Half width — \\columnwidth (3.33 in, figure)' } };
const PACKAGE = { tikz: '\\usepackage{tikz}', quantikz: '\\usepackage{tikz}\n\\usepackage{quantikz}', amsmath: '\\usepackage{amsmath}' };

/** Draw a source onto a new canvas `width` pixels wide. */
export function renderToCanvas(source, width, theme, opts = {}) {
  const { w, h } = source.size(opts);
  const s = width / Math.max(1, w);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(width)); cv.height = Math.max(1, Math.round(h * s));
  const ctx = cv.getContext('2d');
  if (theme.bg) { ctx.fillStyle = theme.bg; ctx.fillRect(0, 0, cv.width, cv.height); }
  ctx.scale(s, s);
  source.draw(ctx, theme, opts);
  return cv;
}

/** The LaTeX for a source. */
export function latexFor(source, { kind = source.latexKinds[0], width = 'half', standalone = false, opts = {} } = {}) {
  const W = standalone ? WIDTHS[width].pt : WIDTHS[width].tex;
  let body = source.latex ? source.latex(kind, { ...opts, width: W }) : null;
  if (!body) {
    const t = new TikzContext();
    source.draw(t, THEMES.white, opts);
    body = t.toTikz({ width: W, naturalWidth: source.size(opts).w });
  }
  if (!standalone) return body;
  return [`\\documentclass[border=4pt${kind === 'amsmath' ? ',varwidth' : ''}]{standalone}`, PACKAGE[kind] || PACKAGE.tikz, '\\usepackage{xcolor}',
    '\\begin{document}', body, '\\end{document}', ''].join('\n');
}

export default class ExportEditor {
  static get typeName() { return 'Export Options'; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.opts = {
      format: FORMATS.some(f => f[0] === st.format) ? st.format : 'png',
      width: Number(st.width) > 0 ? Number(st.width) : 1600,
      bg: THEMES[st.bg] ? st.bg : 'white',
      latexKind: st.latexKind || null,
      latexWidth: WIDTHS[st.latexWidth] ? st.latexWidth : 'half',
      standalone: !!st.standalone,
    };
    this.el = document.createElement('div');
    this.el.className = 'export-editor';
    containerEl.appendChild(this.el);
    this._onExport = s => this.show(s);
    onExport(this._onExport);
    this.show(currentExport());
  }

  getState() { return { ...this.opts }; }

  show(source) {
    this.source = source || null;
    this.name = null;
    // the source's own options (e.g. a circuit: on one line or wrapped), starting from what it suggests
    this.srcOpts = {};
    for (const op of (this.source && this.source.options) || []) this.srcOpts[op.key] = op.value;
    if (this.source && (!this.opts.latexKind || !this.source.latexKinds.includes(this.opts.latexKind))) this.opts.latexKind = this.source.latexKinds[0];
    this.render();
  }

  _ext() { return this.opts.format === 'tex' ? 'tex' : this.opts.format; }

  render() {
    const el = this.el, s = this.source, o = this.opts;
    el.innerHTML = '';
    const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const head = h('div', 'export-head');
    head.append(h('span', 'export-dim', 'Exporting:'), h('span', 'export-title', s ? s.title : 'nothing yet'));
    if (s) {
      const again = h('button', 'export-btn', '↻');
      again.title = 'Read it again (after changing it)';
      again.addEventListener('click', () => this.render());
      head.appendChild(again);
    }
    el.appendChild(head);
    if (!s) {
      el.appendChild(h('div', 'export-note', 'Click ⤓ Export in a Diagram, Proof, Circuit, Amplitude Viewer or Numbers editor (each matrix and vector has one) to export it here.'));
      return;
    }
    const form = h('div', 'export-form');
    const row = (label, ...kids) => { const r = h('div', 'export-row'); r.append(h('span', 'export-label', label), ...kids); form.appendChild(r); return r; };
    const choice = (name, items, value, onPick) => {
      const box = h('span', 'export-choice');
      for (const [v, text, tip, disabled] of items) {
        const b = h('button', value === v ? 'on' : '', text);
        b.dataset.value = v; if (tip) b.title = tip; if (disabled) b.disabled = true;
        b.addEventListener('click', () => { onPick(v); this.render(); });
        box.appendChild(b);
      }
      box.dataset.name = name;
      return box;
    };
    row('Format', choice('format', FORMATS.map(([v, t]) => [v, t]), o.format, v => { o.format = v; if (v !== 'png' && o.bg === 'transparent') o.bg = 'white'; }));
    const so = this.srcOpts;
    for (const op of s.options || []) {
      if (op.showIf && !op.showIf(so)) continue;
      if (op.choices) row(op.label, choice(op.key, op.choices, so[op.key], v => { so[op.key] = v; }));
      else if (op.type === 'number') {
        const inp = h('input'); inp.type = 'number'; inp.min = op.min ?? 1; inp.step = 1; inp.value = so[op.key]; inp.className = 'export-width'; inp.dataset.option = op.key;
        inp.addEventListener('change', () => { const v = Math.round(Number(inp.value)); if (v >= (op.min ?? 1)) { so[op.key] = v; this.render(); } else inp.value = so[op.key]; });
        row(op.label, inp, op.note ? h('span', 'export-dim', op.note) : '');
      }
    }
    const size = s.size(so);
    if (o.format !== 'tex') {
      const wIn = h('input'); wIn.type = 'number'; wIn.min = 50; wIn.max = 12000; wIn.step = 50; wIn.value = o.width; wIn.className = 'export-width';
      const dims = h('span', 'export-dim');
      const setDims = () => { dims.textContent = `→ ${o.width} × ${Math.round(size.h * o.width / size.w)} px`; };
      wIn.addEventListener('change', () => { const v = Math.round(Number(wIn.value)); if (v >= 50 && v <= 12000) { o.width = v; this.render(); } else wIn.value = o.width; });
      setDims();
      const presets = h('span', 'export-presets');
      for (const v of [800, 1600, 3200]) { const b = h('button', o.width === v ? 'on' : '', String(v)); b.addEventListener('click', () => { o.width = v; this.render(); }); presets.appendChild(b); }
      row('Width', wIn, h('span', 'export-dim', 'px'), presets, dims);
      row('Background', choice('bg', [['white', 'White', 'Dark lines on white — for papers'],
        ['transparent', 'Transparent', 'No background (PNG only)', o.format !== 'png'], ['dark', 'Dark', 'As on screen']], o.bg, v => { o.bg = v; }));
    } else {
      row('LaTeX', choice('latexKind', s.latexKinds.map(k => [k, LATEX_KIND[k], k === 'quantikz' ? 'The circuit in Quantikz (needs the quantikz package)' : k === 'amsmath' ? 'The entries as a pmatrix' : 'The picture itself, in TikZ']), o.latexKind, v => { o.latexKind = v; }));
      if (o.latexKind !== 'amsmath') {
        row('Size', choice('latexWidth', Object.entries(WIDTHS).map(([k, w]) => [k, k === 'full' ? 'Full width' : 'Half width', w.label]), o.latexWidth, v => { o.latexWidth = v; }),
          h('span', 'export-dim', o.latexWidth === 'full' ? '\\textwidth · 7 in (ACM two-column)' : '\\columnwidth · 3.33 in (ACM two-column)'));
      }
      const sa = h('label', 'export-check');
      const cb = h('input'); cb.type = 'checkbox'; cb.checked = o.standalone;
      cb.addEventListener('change', () => { o.standalone = cb.checked; this.render(); });
      sa.append(cb, ' Standalone document (compiles on its own)');
      row('', sa);
    }
    el.appendChild(form);

    // preview
    const prev = h('div', 'export-preview');
    let latex = null;
    try {
      if (o.format === 'tex') {
        latex = latexFor(s, { kind: o.latexKind, width: o.latexWidth, standalone: o.standalone, opts: this.srcOpts });
        const ta = h('textarea', 'export-code'); ta.readOnly = true; ta.value = latex; ta.spellcheck = false;
        prev.appendChild(ta);
      } else {
        const theme = THEMES[o.bg];
        const pw = Math.min(560, Math.max(120, (this.el.clientWidth || 600) - 40));
        const dpr = window.devicePixelRatio || 1;
        const cv = renderToCanvas(s, pw * dpr, theme, this.srcOpts);
        cv.style.width = pw + 'px'; cv.style.height = (cv.height / dpr) + 'px';
        cv.className = 'export-canvas' + (o.bg === 'transparent' ? ' checker' : '');
        prev.appendChild(cv);
      }
    } catch (e) {
      prev.appendChild(h('div', 'export-error', `Could not draw it: ${e.message}`));
    }
    el.appendChild(prev);

    // file name and save
    const foot = h('div', 'export-foot');
    const nameIn = h('input'); nameIn.className = 'export-name'; nameIn.spellcheck = false;
    nameIn.value = this.name || s.filename;
    nameIn.addEventListener('input', () => { this.name = nameIn.value.trim(); });
    const save = h('button', 'export-btn primary', canChooseLocation() ? 'Save…' : 'Download');
    save.title = canChooseLocation() ? 'Choose where to save it' : 'Your browser saves it to its downloads folder (or asks, if its settings say so)';
    save.addEventListener('click', () => this.save(latex));
    foot.append(h('span', 'export-label', 'File'), nameIn, h('span', 'export-dim', '.' + this._ext()), save);
    if (o.format === 'tex') {
      const copy = h('button', 'export-btn', 'Copy');
      copy.title = 'Copy the LaTeX';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(latex); this._status('Copied the LaTeX'); }
        catch { this._status('Could not copy: select the text and copy it'); }
      });
      foot.appendChild(copy);
    }
    el.appendChild(foot);
    this.statusEl = h('div', 'export-status',
      canChooseLocation() ? 'Save… asks where to save the file.' : 'This browser saves to its downloads folder (Chrome and Edge let you choose where).');
    if (o.format === 'tex') this.statusEl.textContent += ` Needs ${PACKAGE[o.latexKind].replace(/\n/g, ' ')}${o.latexKind === 'tikz' ? ' and xcolor' : ''}.`;
    el.appendChild(this.statusEl);
  }

  _status(text) { if (this.statusEl) this.statusEl.textContent = text; }

  /** Make the file and save it. */
  async save(latex) {
    const s = this.source, o = this.opts;
    if (!s) return;
    const name = `${(this.name || s.filename).replace(/\.[a-z]+$/i, '') || 'export'}.${this._ext()}`;
    let blob;
    try {
      if (o.format === 'tex') blob = new Blob([latex || latexFor(s, { kind: o.latexKind, width: o.latexWidth, standalone: o.standalone, opts: this.srcOpts })], { type: 'text/x-tex' });
      else {
        const theme = THEMES[o.format === 'png' ? o.bg : (o.bg === 'transparent' ? 'white' : o.bg)];
        const cv = renderToCanvas(s, o.width, theme, this.srcOpts);
        const type = o.format === 'png' ? 'image/png' : 'image/jpeg';
        const img = await new Promise(res => cv.toBlob(res, type, 0.92));
        if (!img) throw new Error('the image could not be made (too large?)');
        blob = o.format === 'pdf' ? jpegToPdf(new Uint8Array(await img.arrayBuffer()), cv.width, cv.height) : img;
      }
    } catch (e) { this._status(`Could not export: ${e.message}`); return; }
    const r = await saveBlob(blob, name);
    this._status(r.how === 'picked' ? `Saved ${r.name}` : r.how === 'downloaded' ? `Downloaded ${r.name}` : 'Not saved');
    this.lastSaved = { ...r, size: blob.size, type: blob.type };
  }

  onResize() { if (this.source && this.opts.format !== 'tex') { clearTimeout(this._rt); this._rt = setTimeout(() => this.render(), 120); } }

  destroy() {
    offExport(this._onExport);
    clearTimeout(this._rt);
    this.el.remove();
  }
}

/**
 * TikzContext — a stand-in for a canvas 2D context that writes TikZ.
 *
 * Anything that draws itself on a canvas (diagram nodes and wires, the
 * Amplitude Viewer's circles, …) can draw on this instead, and what comes
 * out is the same picture as TikZ: paths (lines, Bézier curves, arcs as
 * Bézier curves, rectangles) filled and stroked in their colours, and text
 * as nodes. Coordinates are canvas pixels; the picture's unit (\qppu) is set
 * so the whole drawing is the width asked for (e.g. \columnwidth), line
 * widths and text scaling with it, as they do in a PNG.
 *
 *   const t = new TikzContext();  draw(t);  t.toTikz({ width: '\\columnwidth', naturalWidth: 600 })
 */

const IDENTITY = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [                 // m · n (apply n first)
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const scaleOf = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
const num = v => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };

/** A CSS colour as { hex: 'RRGGBB', alpha } (null for none / transparent). */
export function parseColour(c) {
  if (!c || c === 'none' || c === 'transparent') return null;
  c = String(c).trim();
  let m;
  if ((m = /^#([0-9a-f]{3})$/i.exec(c))) return { hex: m[1].split('').map(x => x + x).join('').toUpperCase(), alpha: 1 };
  if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c))) return { hex: m[1].toUpperCase(), alpha: m[2] ? parseInt(m[2], 16) / 255 : 1 };
  if ((m = /^rgba?\(([^)]+)\)$/i.exec(c))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    const hex = p.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
    return { hex, alpha: p.length > 3 ? p[3] : 1 };
  }
  if ((m = /^hsla?\(([^)]+)\)$/i.exec(c))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    const [h, s, l] = [((p[0] % 360) + 360) % 360, p[1] / 100, p[2] / 100];
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    const hex = [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
    return { hex, alpha: p.length > 3 ? p[3] : 1 };
  }
  const named = { white: 'FFFFFF', black: '000000', red: 'FF0000', green: '008000', blue: '0000FF' };
  return named[c.toLowerCase()] ? { hex: named[c.toLowerCase()], alpha: 1 } : { hex: '000000', alpha: 1 };
}

const GREEK = { α: '\\alpha', β: '\\beta', γ: '\\gamma', δ: '\\delta', ε: '\\varepsilon', ζ: '\\zeta', η: '\\eta', θ: '\\theta',
  ι: '\\iota', κ: '\\kappa', λ: '\\lambda', μ: '\\mu', ν: '\\nu', ξ: '\\xi', π: '\\pi', ρ: '\\rho', σ: '\\sigma', τ: '\\tau',
  υ: '\\upsilon', φ: '\\phi', χ: '\\chi', ψ: '\\psi', ω: '\\omega', Γ: '\\Gamma', Δ: '\\Delta', Θ: '\\Theta', Λ: '\\Lambda',
  Ξ: '\\Xi', Π: '\\Pi', Σ: '\\Sigma', Φ: '\\Phi', Ψ: '\\Psi', Ω: '\\Omega' };
const SYMBOLS = { '−': '-', '⊗': '\\otimes ', '·': '\\cdot ', '†': '^{\\dagger}', '⟩': '\\rangle ', '⟨': '\\langle ', '|': '|',
  '√': '\\surd ', '∘': '\\circ ', '⏚': '\\top ', '×': '\\times ', '≈': '\\approx ', '%': '\\%', '#': '\\#', '&': '\\&', '_': '\\_',
  '{': '\\{', '}': '\\}', '′': "'", '∑': '\\sum ', 'ᵀ': '^{T}', '‾': '\\overline{\\ }', '₀': '_0', '₁': '_1', '₂': '_2', '₃': '_3',
  '₄': '_4', '₅': '_5', '₆': '_6', '₇': '_7', '₈': '_8', '₉': '_9', '\\': '\\backslash ', '^': '\\hat{}', '~': '\\sim ', '$': '\\$' };

/** Text drawn on the canvas as LaTeX (math mode: labels like π/2, ψ, |01⟩, 1/√2). */
export function textToLatex(text) {
  let out = '', word = '';
  // a word (two or more letters: a name like CH, amplitude, q0) upright; one letter italic, as maths writes it
  const flush = () => { if (word) out += word.length > 1 ? `\\mathrm{${word}}` : word; word = ''; };
  for (const ch of String(text)) {
    if (/[A-Za-z]/.test(ch) || (word && /[0-9]/.test(ch))) { word += ch; continue; }
    flush();
    if (GREEK[ch]) out += GREEK[ch] + ' ';
    else if (SYMBOLS[ch] !== undefined) out += SYMBOLS[ch];
    else if (ch === ' ') out += '\\ ';
    else out += ch;
  }
  flush();
  return `$${out.trim()}$`;
}

export default class TikzContext {
  constructor() {
    this._stack = [];
    this._s = { m: IDENTITY, fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, dash: [], font: '10px sans-serif',
      textAlign: 'start', textBaseline: 'alphabetic', globalAlpha: 1, lineCap: 'butt', lineJoin: 'miter' };
    this._path = [];          // [['M', x, y] | ['L', x, y] | ['C', x1, y1, x2, y2, x, y] | ['Z']] in device coordinates
    this._cur = null;
    this.out = [];            // TikZ commands
    this.colours = new Map(); // hex → name
    this.canvas = { width: 0, height: 0 };
    this.__orient = undefined;
  }

  /* ---- state ---- */
  get fillStyle() { return this._s.fillStyle; } set fillStyle(v) { this._s.fillStyle = v; }
  get strokeStyle() { return this._s.strokeStyle; } set strokeStyle(v) { this._s.strokeStyle = v; }
  get lineWidth() { return this._s.lineWidth; } set lineWidth(v) { this._s.lineWidth = v; }
  get font() { return this._s.font; } set font(v) { this._s.font = v; }
  get textAlign() { return this._s.textAlign; } set textAlign(v) { this._s.textAlign = v; }
  get textBaseline() { return this._s.textBaseline; } set textBaseline(v) { this._s.textBaseline = v; }
  get globalAlpha() { return this._s.globalAlpha; } set globalAlpha(v) { this._s.globalAlpha = v; }
  get lineCap() { return this._s.lineCap; } set lineCap(v) { this._s.lineCap = v; }
  get lineJoin() { return this._s.lineJoin; } set lineJoin(v) { this._s.lineJoin = v; }
  set shadowBlur(v) {} set shadowColor(v) {} set lineDashOffset(v) {} set imageSmoothingEnabled(v) {}
  set globalCompositeOperation(v) {} set miterLimit(v) {} set filter(v) {} set direction(v) {}
  save() { this._stack.push({ ...this._s, dash: [...this._s.dash] }); }
  restore() { if (this._stack.length) this._s = this._stack.pop(); }
  setLineDash(d) { this._s.dash = [...(d || [])]; }
  getLineDash() { return [...this._s.dash]; }

  /* ---- transforms ---- */
  transform(a, b, c, d, e, f) { this._s.m = mul(this._s.m, [a, b, c, d, e, f]); }
  setTransform(a, b, c, d, e, f) {
    if (typeof a === 'object' && a) ({ a, b, c, d, e, f } = a);
    this._s.m = a === undefined ? IDENTITY : [a, b, c, d, e, f];
  }
  resetTransform() { this._s.m = IDENTITY; }
  getTransform() { const [a, b, c, d, e, f] = this._s.m; return { a, b, c, d, e, f }; }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(t) { const c = Math.cos(t), s = Math.sin(t); this.transform(c, s, -s, c, 0, 0); }

  /* ---- paths ---- */
  beginPath() { this._path = []; this._cur = null; }
  _pt(x, y) { return apply(this._s.m, x, y); }
  moveTo(x, y) { const [X, Y] = this._pt(x, y); this._path.push(['M', X, Y]); this._cur = [x, y]; this._start = [x, y]; }
  lineTo(x, y) {
    if (!this._cur) { this.moveTo(x, y); return; }
    const [X, Y] = this._pt(x, y); this._path.push(['L', X, Y]); this._cur = [x, y];
  }
  bezierCurveTo(x1, y1, x2, y2, x, y) {
    if (!this._cur) this.moveTo(x1, y1);
    const a = this._pt(x1, y1), b = this._pt(x2, y2), c = this._pt(x, y);
    this._path.push(['C', ...a, ...b, ...c]); this._cur = [x, y];
  }
  quadraticCurveTo(cx, cy, x, y) {
    const [x0, y0] = this._cur || [cx, cy];
    this.bezierCurveTo(x0 + 2 / 3 * (cx - x0), y0 + 2 / 3 * (cy - y0), x + 2 / 3 * (cx - x), y + 2 / 3 * (cy - y), x, y);
  }
  closePath() { this._path.push(['Z']); if (this._start) this._cur = [...this._start]; }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  roundRect(x, y, w, h) { this.rect(x, y, w, h); }
  /** An arc, as Bézier pieces of at most 90° (exact enough, and right under any transform). */
  arc(x, y, r, a0, a1, ccw = false) {
    let sweep = a1 - a0;
    if (!ccw && sweep < 0) sweep = (sweep % (2 * Math.PI)) + 2 * Math.PI;
    if (ccw && sweep > 0) sweep = (sweep % (2 * Math.PI)) - 2 * Math.PI;
    if (!ccw && a1 - a0 >= 2 * Math.PI) sweep = 2 * Math.PI;
    if (ccw && a0 - a1 >= 2 * Math.PI) sweep = -2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2) - 1e-9));
    const step = sweep / n, k = 4 / 3 * Math.tan(step / 4);
    let a = a0;
    const p = t => [x + r * Math.cos(t), y + r * Math.sin(t)];
    const [sx, sy] = p(a);
    if (this._cur) this.lineTo(sx, sy); else this.moveTo(sx, sy);
    for (let i = 0; i < n; i++) {
      const b = a + step;
      const [ax, ay] = p(a), [bx, by] = p(b);
      this.bezierCurveTo(ax - k * r * Math.sin(a), ay + k * r * Math.cos(a), bx + k * r * Math.sin(b), by - k * r * Math.cos(b), bx, by);
      a = b;
    }
  }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) {
    this.save(); this.translate(x, y); this.rotate(rot || 0); this.scale(rx, ry);
    this._cur = null;                       // (a new piece of the path: close enough for the shapes drawn here)
    this.arc(0, 0, 1, a0, a1, ccw);
    this.restore();
    this._cur = [x + rx * Math.cos(a1), y + ry * Math.sin(a1)];
  }
  clip() {} clearRect() {} drawImage() {} putImageData() {}
  createLinearGradient() { return { addColorStop() {} }; }
  createRadialGradient() { return { addColorStop() {} }; }
  createPattern() { return null; }
  isPointInPath() { return false; }
  isPointInStroke() { return false; }

  _colour(css) {
    const c = parseColour(css);
    if (!c) return null;
    if (!this.colours.has(c.hex)) this.colours.set(c.hex, `qpp${this.colours.size}`);
    return { name: this.colours.get(c.hex), alpha: c.alpha * this._s.globalAlpha };
  }
  _pathText() {
    let s = '';
    for (const seg of this._path) {
      if (seg[0] === 'M') s += ` (${num(seg[1])},${num(seg[2])})`;
      else if (seg[0] === 'L') s += ` -- (${num(seg[1])},${num(seg[2])})`;
      else if (seg[0] === 'C') s += ` .. controls (${num(seg[1])},${num(seg[2])}) and (${num(seg[3])},${num(seg[4])}) .. (${num(seg[5])},${num(seg[6])})`;
      else if (seg[0] === 'Z') s += ' -- cycle';
    }
    return s.trim();
  }
  fill() {
    if (!this._path.length) return;
    const c = this._colour(this._s.fillStyle);
    if (!c) return;
    this.out.push(`\\fill[${c.name}${c.alpha < 1 ? `, fill opacity=${num(c.alpha)}` : ''}] ${this._pathText()};`);
  }
  stroke() {
    if (!this._path.length) return;
    const c = this._colour(this._s.strokeStyle);
    if (!c) return;
    const w = this._s.lineWidth * scaleOf(this._s.m);
    const opts = [c.name, `line width=${num(w)}\\qppu`];
    if (c.alpha < 1) opts.push(`draw opacity=${num(c.alpha)}`);
    if (this._s.dash.length) opts.push(`dash pattern=${this._s.dash.map((d, i) => `${i % 2 ? 'off' : 'on'} ${num(d * scaleOf(this._s.m))}\\qppu`).join(' ')}`);
    if (this._s.lineCap === 'round') opts.push('line cap=round');
    if (this._s.lineJoin === 'round') opts.push('line join=round');
    this.out.push(`\\draw[${opts.join(', ')}] ${this._pathText()};`);
  }
  fillRect(x, y, w, h) { const keep = this._path; this.beginPath(); this.rect(x, y, w, h); this.fill(); this._path = keep; }
  strokeRect(x, y, w, h) { const keep = this._path; this.beginPath(); this.rect(x, y, w, h); this.stroke(); this._path = keep; }

  /* ---- text ---- */
  _fontPx() { const m = /(\d+(?:\.\d+)?)px/.exec(this._s.font); return m ? parseFloat(m[1]) : 10; }
  measureText(t) { const px = this._fontPx(); return { width: String(t).length * px * 0.56, actualBoundingBoxAscent: px * 0.75, actualBoundingBoxDescent: px * 0.25 }; }
  fillText(text, x, y) {
    if (text === undefined || text === null || text === '') return;
    const c = this._colour(this._s.fillStyle) || { name: 'black', alpha: 1 };
    const [X, Y] = this._pt(x, y);
    const size = this._fontPx() * scaleOf(this._s.m);
    const h = { left: 'west', start: 'west', right: 'east', end: 'east', center: '' }[this._s.textAlign] ?? 'west';
    const v = { top: 'north', hanging: 'north', middle: '', alphabetic: 'base', bottom: 'south', ideographic: 'base' }[this._s.textBaseline] ?? 'base';
    const anchor = v === 'base' ? (h ? `base ${h}` : 'base') : [v, h].filter(Boolean).join(' ') || 'center';
    const bold = /bold|[6-9]00/.test(this._s.font);
    const body = textToLatex(text);
    const opts = [`anchor=${anchor}`, 'inner sep=0pt', `text=${c.name}`,
      `font=\\fontsize{${num(size)}\\qppu}{${num(size * 1.2)}\\qppu}\\selectfont${bold ? '\\bfseries\\boldmath' : ''}`];
    if (c.alpha < 1) opts.push(`text opacity=${num(c.alpha)}`);
    this.out.push(`\\node[${opts.join(', ')}] at (${num(X)},${num(Y)}) {${body}};`);
  }
  strokeText() {}

  /**
   * The TikZ picture.
   * @param {{ width: string, naturalWidth: number, background?: string|null }} o
   *   width: a TeX length such as '\\columnwidth' or '\\textwidth' (or '240pt');
   *   naturalWidth: the drawing's width in canvas pixels (what `width` is made to be)
   */
  toTikz({ width = '\\columnwidth', naturalWidth = 400, background = null, naturalHeight = 0 } = {}) {
    const lines = [];
    const unit = 1 / Math.max(1, naturalWidth);
    lines.push('% Exported from the Quantum Pictural Playground. Needs \\usepackage{tikz} (and xcolor).');
    lines.push('\\begingroup');
    lines.push('\\ifdefined\\qppu\\else\\newlength{\\qppu}\\fi');
    // a length like 241pt is worked out here (a factor written before it would run into its digits)
    const pt = /^([\d.]+)pt$/.exec(width);
    lines.push(`\\setlength{\\qppu}{${pt ? `${(parseFloat(pt[1]) * unit).toPrecision(6)}pt` : `${unit.toPrecision(6)}${width}`}}`);
    for (const [hex, name] of this.colours) lines.push(`\\definecolor{${name}}{HTML}{${hex}}`);
    lines.push('\\begin{tikzpicture}[x=\\qppu, y=-\\qppu]');
    if (background) {
      const c = parseColour(background);
      if (c) lines.push(`\\fill[fill={rgb,255:red,${parseInt(c.hex.slice(0, 2), 16)};green,${parseInt(c.hex.slice(2, 4), 16)};blue,${parseInt(c.hex.slice(4), 16)}}] (0,0) rectangle (${num(naturalWidth)},${num(naturalHeight)});`);
    }
    lines.push(...this.out.map(l => '  ' + l));
    lines.push('\\end{tikzpicture}');
    lines.push('\\endgroup');
    return lines.join('\n');
  }
}


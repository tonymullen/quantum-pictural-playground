/**
 * DiagramNode — A node in a quantum pictorial diagram.
 *
 * Components follow the "Quantum Picturalism" paper (Coecke, 0908.1787):
 *   - Z Spider (green)   — observable / copying / phase spider
 *   - X Spider (red)     — complementary observable spider
 *   - Hadamard (yellow)  — color-change gate (box)
 *   - Morphism Box       — generic labeled process f : A⊗n → A⊗m
 *   - Cup (∪ / η)        — Bell-state, U-turn wire (0 inputs, 2 outputs)
 *   - Cap (∩ / ε)        — Bell-effect, inverted U-turn (2 inputs, 0 outputs)
 *   - Swap (σ)           — wire crossing (2 inputs, 2 outputs)
 *   - State (triangle)   — named state ψ : I → A ⊗ … (0 inputs, 1 or more outputs: PQP draws a
 *                          state of several systems as one wide triangle, Def. 4.2)
 *   - Effect (triangle)  — named effect : A ⊗ … → I (1 or more inputs, 0 outputs)
 *   - Scalar             — I → I (0 inputs, 0 outputs, labeled)
 *   - Wire               — a plain wire segment (identity), 1 → 1
 */

import Ink from './Ink.js';
import { palette, onPalette, textOn } from '../../core/Palette.js';
import { portOffsets, unorient } from '../../core/FlowDirection.js';
import Phase from '../../core/Phase.js';

/**
 * A phase's color: the Amplitude Viewer's hue for e^{iθ} (θ in radians), so a
 * spider's phase arc and a circle of the same phase match.
 */
export const phaseColor = theta => `hsl(${(((theta * 180 / Math.PI) % 360 + 360) % 360).toFixed(0)}, 80%, 55%)`;

/**
 * The world point at distance d from (x, y) in the screen direction θ
 * (anticlockwise from screen-right, as on the complex plane), whatever view
 * orientation the canvas applies (ctx.__orient, or `o`).
 */
export function screenPolar(o, x, y, theta, d) {
  const v = o ? unorient(o, d * Math.cos(theta), -d * Math.sin(theta)) : { x: d * Math.cos(theta), y: -d * Math.sin(theta) };
  return { x: x + v.x, y: y + v.y };
}

/**
 * Draw text at world point (x, y) so it reads upright on screen, whatever
 * view orientation the canvas applies (DiagramCanvas sets ctx.__orient).
 */
export function uprightText(ctx, text, x, y) {
  const o = ctx.__orient;
  if (!o || (o.a === 1 && o.d === 1)) { ctx.fillText(text, x, y); return; }
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(o.a, o.c, o.b, o.d, 0, 0);   // undo the orientation (inverse = transpose)
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

let _nodeId = 0;

/** The width of a cup or cap whose legs are not both wired yet (wired, it fits its legs). */
export const BEND_WIDTH = 40;

/** Node types with an orientation (see DiagramNode.flip). */
export const ORIENTABLE = new Set(['morphism', 'state', 'effect']);
/** Node types that can be doubled (drawn thick: PQP's double(f) = f̄ ⊗ f). */
export const DOUBLEABLE = new Set(['z-spider', 'x-spider', 'hadamard', 'morphism', 'state', 'effect',
  'cup', 'cap', 'swap', 'identity', 'scalar']);

export const NODE_TYPES = {
  Z_SPIDER:  { key: 'z-spider',  label: 'Z Spider',  color: '#6a9955', shape: 'circle',   defIn: 1, defOut: 1, variableArity: true },
  X_SPIDER:  { key: 'x-spider',  label: 'X Spider',  color: '#ce4a4a', shape: 'circle',   defIn: 1, defOut: 1, variableArity: true },
  HADAMARD:  { key: 'hadamard',  label: 'Hadamard',  color: '#cca700', shape: 'box',      defIn: 1, defOut: 1 },
  MORPHISM:  { key: 'morphism',  label: 'Morphism',  color: '#5b7eaa', shape: 'morphbox', defIn: 1, defOut: 1, variableArity: true, defLabel: 'f' },
  CUP:       { key: 'cup',       label: 'Cup (η)',    color: '#b0b0b0', shape: 'cup',      defIn: 0, defOut: 2 },
  CAP:       { key: 'cap',       label: 'Cap (ε)',    color: '#b0b0b0', shape: 'cap',      defIn: 2, defOut: 0 },
  SWAP:      { key: 'swap',      label: 'Swap (σ)',   color: '#b0b0b0', shape: 'swap',     defIn: 2, defOut: 2 },
  STATE:     { key: 'state',     label: 'State (ψ)',  color: '#4fc1ff', shape: 'triangle-down', defIn: 0, defOut: 1, defLabel: 'ψ', variableArity: 'out' },
  EFFECT:    { key: 'effect',    label: 'Effect',     color: '#c586c0', shape: 'triangle-up',   defIn: 1, defOut: 0, defLabel: 'φ', variableArity: 'in' },
  SCALAR:    { key: 'scalar',    label: 'Scalar',     color: '#c586c0', shape: 'scalar',   defIn: 0, defOut: 0, defLabel: 's' },
  IDENTITY:  { key: 'identity',  label: 'Wire',       color: '#b0b0b0', shape: 'wire',     defIn: 1, defOut: 1 },
  // The doubled (CPM / cq) picture of PQP: a white dot is the classical spider
  // (copy, delete, compare) — its legs may be thin (classical) or thick (quantum),
  // which also gives measure (thick in, thin out) and encode (thin in, thick out).
  DOT:       { key: 'dot',       label: 'White dot (classical spider)', color: '#f4f4f4', shape: 'dot', defIn: 1, defOut: 1, variableArity: true },
  DISCARD:   { key: 'discard',   label: 'Discard (⏚)', color: '#e0e0e0', shape: 'ground', defIn: 1, defOut: 0 },
  // PQS (10.8): an H-box with phase α is (1/√2) Σ e^{iα·j₁…jₘk₁…kₙ} |k⟩⟨j|, every entry 1 but the all-ones
  // one; with no label its phase is π (10.10), so a two-legged one is the Hadamard (10.11). In the palette
  // only (toolbar: false), so the toolbar keeps its row of PQP pieces.
  H_BOX:     { key: 'h-box',     label: 'H-box (PQS)', color: '#e3c44a', shape: 'hbox', defIn: 1, defOut: 1, variableArity: true, toolbar: false },
};

/** Z, X, Hadamard and H-box colors follow the palette (core/Palette.js), now and after every switch. */
function applyPalette(p) {
  NODE_TYPES.Z_SPIDER.color = p.z; NODE_TYPES.X_SPIDER.color = p.x;
  NODE_TYPES.HADAMARD.color = p.h; NODE_TYPES.H_BOX.color = p.hbox;
}
applyPalette(palette());
onPalette(applyPalette);

export default class DiagramNode {
  constructor(type, x, y) {
    this.id = `node-${_nodeId++}`;
    this.type = type;
    this.x = x;
    this.y = y;
    this.label = type.defLabel || '';  // text label (phase for spiders, name for morphisms/states)
    this.inputs = type.defIn;
    this.outputs = type.defOut;
    this.selected = false;
    this.radius = this._defaultRadius();
    this.tensor = null;        // Tensor instance: a concrete matrix (else the label is a symbol)
    // Orientation (PQP's asymmetric shapes): v = reflected top↔bottom (adjoint †),
    // h = reflected left↔right (conjugate); both = rotated 180° (transpose ᵀ).
    this.flip = { v: false, h: false };
    // The doubled picture: thick = doubled (quantum, f̂ = f̄ ⊗ f). A thick box,
    // state or effect may instead be a general process (process = true), whose
    // legs (like a white dot's) can each be thin or thick: legThick.in/out[i].
    this.thick = false;
    this.process = false;
    this.definition = null;    // a folded box: what was folded into it (Fold.js)
    this.legThick = { in: [], out: [] };
    this.portXOffsets = null;  // number[] | null: explicit x offset of port k (in & out),
                               // e.g. a circuit box whose ports sit on their qubits' wires
                               // (a cup/cap: set by DiagramDocument.fitBends)
  }

  /* ---- Cup/cap shape: its width follows its legs (DiagramDocument.fitBends) ---- */

  isBend() { return this.type.shape === 'cup' || this.type.shape === 'cap'; }

  /** Distance between a cup's (cap's) two ports: its legs' when both are wired, else BEND_WIDTH. */
  bendWidth() {
    const o = this.portXOffsets;
    return o && o.length === 2 ? Math.abs(o[1] - o[0]) : BEND_WIDTH;
  }

  /** How far the curve bows past the port line (≈ 0.75 · (2r + 2)). */
  bendDepth() { return 0.75 * (2 * this.radius + 2); }

  /** The y of the two ports (outputs of a cup, inputs of a cap). */
  bendPortY() { return this.type.shape === 'cup' ? this.getOutputPort(0).y : this.getInputPort(0).y; }

  /** The cubic's control y: a cubic with both controls at c bows 3/4 of the way to c. */
  bendControlY() {
    const sgn = this.type.shape === 'cup' ? 1 : -1;
    return this.bendPortY() + sgn * this.bendDepth() / 0.75;
  }

  _defaultRadius() {
    const s = this.type.shape;
    if (s === 'box' || s === 'morphbox') return 20;
    if (s === 'cup' || s === 'cap') return 24;
    if (s === 'swap') return 20;
    if (s === 'triangle-down' || s === 'triangle-up') return 18;
    if (s === 'scalar') return 14;
    if (s === 'hbox') return 11;
    if (s === 'dot') return 8;
    if (s === 'ground') return 12;
    if (s === 'wire') return 14;
    return 20; // spiders
  }

  containsPoint(px, py) {
    const r = this.radius + 4; // small tolerance
    const dx = Math.abs(px - this.x), dy = Math.abs(py - this.y), pyy = py;
    const s = this.type.shape;
    if (s === 'box') return dx <= r && dy <= r;
    if (s === 'hbox') return dx <= this._hboxHalfWidth() + 4 && dy <= r;
    if (s === 'morphbox') return dx <= this._boxWidth() / 2 + this._slantExtra() + 4 && dy <= r;
    if (s === 'wire') return dx <= 7 && dy <= r;
    if (s === 'cup' || s === 'cap') {
      const py = this.bendPortY(), ey = py + (s === 'cup' ? 1 : -1) * this.bendDepth();
      return dx <= Math.max(r, this.bendWidth() / 2) + 6
        && pyy >= Math.min(py, ey) - 6 && pyy <= Math.max(py, ey) + 6;
    }
    if (s === 'swap') return dx <= r && dy <= r;
    if (s === 'triangle-down' || s === 'triangle-up') return dx <= this._triHalfWidth() + 4 && dy <= r;
    return dx * dx + dy * dy <= r * r; // circles & scalar
  }

  /** Boxes, states and effects have an orientation (f, fᵀ, f†, f̄); spiders etc. are symmetric. */
  isOrientable() { return ORIENTABLE.has(this.type.key); }

  /** The node's label, upright on screen. */
  drawLabel(ctx) {
    if (!this.label) return;
    const s = this.type.shape;
    ctx.save();
    ctx.fillStyle = s === 'hbox' ? '#1e1e1e' : '#fff'; ctx.font = s === 'hbox' ? 'bold 11px sans-serif' : '12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ly = s === 'triangle-down' ? this.y - 4 : s === 'triangle-up' ? this.y + 4 : this.y;
    uprightText(ctx, this.label, this.x, ly);
    ctx.restore();
  }

  /** The node's extent in world units, as drawn: { x0, y0, x1, y1 }. */
  bounds() {
    const s = this.type.shape, r = this.radius;
    if (s === 'morphbox') {
      const hw = this._boxWidth() / 2, e = this._slantExtra(), left = this.flip && this.flip.h;
      return { x0: this.x - hw - (left ? e : 0), y0: this.y - r, x1: this.x + hw + (left ? 0 : e), y1: this.y + r };
    }
    if (s === 'cup' || s === 'cap') {
      const py = this.bendPortY(), ey = py + (s === 'cup' ? 1 : -1) * this.bendDepth(), hw = Math.max(r, this.bendWidth() / 2);
      return { x0: this.x - hw, y0: Math.min(py, ey), x1: this.x + hw, y1: Math.max(py, ey) };
    }
    if (s === 'wire') return { x0: this.x - 7, y0: this.y - r, x1: this.x + 7, y1: this.y + r };
    if (s === 'hbox') { const hw = this._hboxHalfWidth(); return { x0: this.x - hw, y0: this.y - r, x1: this.x + hw, y1: this.y + r }; }
    if (s === 'triangle-down' || s === 'triangle-up') { const hw = this._triHalfWidth(); return { x0: this.x - hw, y0: this.y - r, x1: this.x + hw, y1: this.y + r }; }
    return { x0: this.x - r, y0: this.y - r, x1: this.x + r, y1: this.y + r };
  }

  /** Width of a morphism box: wide enough for all its ports. */
  /**
   * How much further a box's slanted side reaches out than its straight one, so
   * that its narrow end still spans every leg there. Legs are spaced evenly
   * about the middle, and without this the outermost leg on the narrow end
   * (more than one leg) would hang past the corner, looking unattached. Only the
   * slanted side moves: the legs and the straight side stay where they are.
   */
  _slantExtra() {
    if (this.type.shape !== 'morphbox') return 0;
    const r = this.radius, w = this._boxWidth(), sl = Math.min(r * 2 * 0.6, w * 0.4);
    const fv = this.flip && this.flip.v ? -1 : 1, fh = this.flip && this.flip.h ? -1 : 1;
    let reach = -Infinity;     // the furthest a leg on the narrow end lies toward the slanted side
    for (const [dir, n] of [['in', this.inputs], ['out', this.outputs]]) {
      for (let i = 0; i < n; i++) {
        const p = this._portPos(dir, i), dy = (p.y - this.y) * fv;
        if (dy >= r) reach = Math.max(reach, fh * (p.x - this.x));    // the narrow end is at +y, before flips
      }
    }
    return Number.isFinite(reach) ? Math.max(0, reach + 5 - (w / 2 - sl)) : 0;   // 5: the leg's dot (3) and a little
  }

  _boxWidth() {
    if (this.portXOffsets && this.portXOffsets.length) {
      const o = this.portXOffsets;
      return Math.max(36, 2 * Math.max(...o.map(Math.abs)) + 30);
    }
    // PQP boxes are wider than tall
    return Math.max(this.radius * 2.6, (Math.max(this.inputs, this.outputs) - 1) * 24 + 30);
  }

  /** Spiders (Z, X, and the white classical dot): their legs are interchangeable. */
  /**
   * A Z or X spider's phase in radians, in (−π, π], when it is a concrete
   * nonzero one; null for phase 0, a symbolic phase (α) and other nodes.
   */
  phaseAngle() {
    if (this.type.key !== 'z-spider' && this.type.key !== 'x-spider') return null;
    const p = Phase.parse(this.label);
    if (!p) return null;
    const m = p.mod2();
    if (m.isZero()) return null;
    return m.num > m.den ? m.toRadians() - 2 * Math.PI : m.toRadians();
  }

  /** The radius (world units) of the phase arc round a spider's rim. */
  phaseArcRadius() { return this.radius + (this.thick ? 4.5 : 3.5); }

  /**
   * The phase arc: from screen-right round to the phase (anticlockwise; a
   * negative phase clockwise, so −π/2 mirrors π/2), just outside
   * the rim, in the phase's color (the Amplitude Viewer's dial). Phase 0 has
   * none, so a plain spider is still phase 0. ctx.__phaseArcs === false hides it.
   */
  drawPhaseArc(ctx) {
    const theta = this.phaseAngle();
    if (theta === null || ctx.__phaseArcs === false) return;
    const R = this.phaseArcRadius(), steps = Math.max(4, Math.ceil(Math.abs(theta) / (Math.PI / 24)));
    ctx.save();
    ctx.beginPath();
    for (let k = 0; k <= steps; k++) {
      const p = screenPolar(ctx.__orient, this.x, this.y, theta * k / steps, R);
      if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    ctx.strokeStyle = Ink.bg; ctx.lineWidth = 5; ctx.stroke();        // a keyline, so the arc reads over wires
    ctx.strokeStyle = phaseColor(theta); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  isSpider() { return this.type.key === 'z-spider' || this.type.key === 'x-spider' || this.type.key === 'dot'; }

  /** Is this port thick (a quantum system in the doubled picture)? */
  portIsThick(dir, i) {
    const k = this.type.key;
    if (k === 'discard') return dir === 'in';
    if (k === 'dot' || this.isMixed()) {
      const v = this.legThick && this.legThick[dir] ? this.legThick[dir][i] : undefined;
      return v === undefined || v === null ? k !== 'dot' : !!v;   // dots default thin, processes thick
    }
    return !!this.thick;
  }

  /** A general process (thick box/state/effect) — its legs can be thin or thick. */
  isMixed() { return !!(this.thick && this.process && ORIENTABLE.has(this.type.key)); }

  /** Can each leg be chosen thin or thick? (white dots, general processes) */
  hasLegTypes() { return this.type.key === 'dot' || this.isMixed(); }

  isDoubleable() { return DOUBLEABLE.has(this.type.key); }

  /** Does any port carry a thick wire? */
  hasThick() {
    for (let i = 0; i < this.inputs; i++) if (this.portIsThick('in', i)) return true;
    for (let i = 0; i < this.outputs; i++) if (this.portIsThick('out', i)) return true;
    return false;
  }

  /** Drawn with side legs when wired to another flexible node: spiders, and
   *  Hadamard boxes (H is symmetric, so e.g. the H on a CZ's leg sits in line). */
  isFlexible() { return this.isSpider() || this.type.key === 'hadamard' || this.type.key === 'h-box'; }

  /** An H-box is a small square, wide enough for its phase label (PQS draws the label inside). */
  _hboxHalfWidth() { return this.label ? Math.max(this.radius, 4 + 3.6 * String(this.label).length) : this.radius; }

  /**
   * Port positions. Ports carrying a wire to another spider are "side legs":
   * they sit on the node's edge facing the other spider (angles set by
   * DiagramDocument.refreshLegs()). All other ports follow FlowDirection:
   * inputs spread along the bottom, outputs along the top.
   */
  getInputPort(index) { return this._portPos('in', index); }
  getOutputPort(index) { return this._portPos('out', index); }
  /** Where port `index` on side `dir` ('in' | 'out') is. */
  port(dir, index) { return this._portPos(dir, index); }

  _portPos(dir, index) {
    const side = this._side ? this._side[dir] : null;
    if (side && side.has(index)) {
      const a = side.get(index), r = this.radius + 2;
      return { x: this.x + r * Math.cos(a), y: this.y + r * Math.sin(a) };
    }
    const count = dir === 'in' ? this.inputs : this.outputs;
    const { inputYOffset: iy, outputYOffset: oy } = portOffsets(this.radius);
    if (this.portXOffsets && this.portXOffsets.length === count) {
      return { x: this.x + this.portXOffsets[index], y: this.y + (dir === 'in' ? iy : oy) };
    }
    let rank = index, n = count;
    if (side && side.size) {
      rank = 0;
      for (let i = 0; i < index; i++) if (!side.has(i)) rank++;
      n = count - side.size;
    }
    const spacing = this.isBend() ? BEND_WIDTH : 24;   // a lone cup or cap is a little wider than a box's legs
    const startX = this.x - ((n - 1) * spacing) / 2;
    const { inputYOffset, outputYOffset } = portOffsets(this.radius);
    return { x: startX + rank * spacing, y: this.y + (dir === 'in' ? inputYOffset : outputYOffset) };
  }

  /** @param {{ label?: boolean }} [opts] — label: false leaves the label off (drawn separately, e.g. upright on a turning box) */
  draw(ctx, { label = true } = {}) {
    ctx.save();
    const r = this.radius, s = this.type.shape;
    if (this.selected) {
      // a halo that follows the node's own outline (under the node, so only its outer half shows)
      ctx.strokeStyle = 'rgba(79,193,255,0.6)'; ctx.lineWidth = (this.thick ? 4 : 2) + 10;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
      this._outlinePath(ctx); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    }
    ctx.fillStyle = this.type.color; ctx.strokeStyle = Ink.line;
    ctx.lineWidth = this.thick ? 4 : 2; ctx.setLineDash([]);   // PQP: doubled things are drawn thick

    if (s === 'circle') {
      ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      this.drawPhaseArc(ctx);
    } else if (s === 'hbox') {
      const hw = this._hboxHalfWidth();
      ctx.beginPath(); ctx.rect(this.x - hw, this.y - r, hw * 2, r * 2); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
    } else if (s === 'box') {
      ctx.beginPath(); ctx.rect(this.x-r, this.y-r, r*2, r*2); ctx.fill(); ctx.stroke();
      if (!this.label) { ctx.fillStyle=textOn(this.type.color); ctx.font='bold 14px sans-serif';
        ctx.textAlign='center'; ctx.textBaseline='middle'; uprightText(ctx,'H',this.x,this.y); }
    } else if (s === 'morphbox') {
      // PQP box: slanted right side, wider at the top (outputs); reflected per orientation
      this._polygon(ctx, this._shapePoints());
      if (this.definition) {
        // a folded box (Fold.js): a dashed outline inside, so it is not mistaken for an abstract box
        const pts = this._shapePoints().map(([x, y]) => ({ x: this.x + x * 0.82, y: this.y + y * 0.7 }));
        ctx.save(); ctx.setLineDash([3, 2]); ctx.strokeStyle = Ink.mark; ctx.lineWidth = 1;
        ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke();
        ctx.restore();
      }
    } else if (s==='cup') { this._drawCup(ctx,r);
    } else if (s==='cap') { this._drawCap(ctx,r);
    } else if (s==='swap') { this._drawSwap(ctx,r);
    } else if (s === 'triangle-down' || s === 'triangle-up') {
      // PQP state/effect: a triangle with one corner clipped. Canonical state: flat
      // top, clipped top-left; its canonical effect is that reflected top↔bottom.
      // (An effect that is a flipped state uses the state's canonical shape.)
      this._polygon(ctx, this._shapePoints());
    } else if (s==='wire') {
      const a = this.getInputPort(0), b = this.getOutputPort(0);
      ctx.strokeStyle = this.type.color; ctx.lineWidth = this.thick ? 5 : 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    } else if (s === 'dot') {
      ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fillStyle = Ink.dot; ctx.fill();
      ctx.strokeStyle = Ink.bg; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = Ink.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(this.x, this.y, r + 1.2, 0, Math.PI * 2); ctx.stroke();
    } else if (s === 'ground') {
      // PQP discard: a thick stub from the input, capped by three shrinking bars
      const a = this.getInputPort(0);
      ctx.strokeStyle = Ink.line; ctx.lineWidth = 5; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(this.x, this.y + 2); ctx.stroke();
      ctx.lineWidth = 2.5;
      [[r, 2], [r * 0.62, -3.5], [r * 0.28, -9]].forEach(([hw, dy]) => {
        ctx.beginPath(); ctx.moveTo(this.x - hw, this.y + dy); ctx.lineTo(this.x + hw, this.y + dy); ctx.stroke();
      });
    } else if (s==='scalar') {
      ctx.beginPath(); ctx.arc(this.x,this.y,r,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(this.x,this.y,r-4,0,Math.PI*2);
      ctx.strokeStyle='#fff'; ctx.lineWidth=1; ctx.stroke();
    }
    if (label) this.drawLabel(ctx);
    // Port dots (cups/caps/swaps draw their own)
    if (s!=='cup'&&s!=='cap'&&s!=='swap') {
      ctx.fillStyle=Ink.line;
      for(let i=0;i<this.inputs;i++){const p=this.getInputPort(i);
        ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}
      for(let i=0;i<this.outputs;i++){const p=this.getOutputPort(i);
        ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}
    }
    ctx.restore();
  }

  /** Fill and stroke a polygon given in node-local coordinates, applying the orientation. */
  /** Corner points (relative, before flips) of a box, state or effect. */
  _shapePoints() {
    const r = this.radius, s = this.type.shape;
    if (s === 'morphbox') {
      // PQP box: slanted right side, wider at the top (outputs); reflected per orientation
      const w = this._boxWidth(), h = r * 2, sl = Math.min(h * 0.6, w * 0.4), e = this._slantExtra();
      return [[-w / 2, -h / 2], [w / 2 + e, -h / 2], [w / 2 + e - sl, h / 2], [-w / 2, h / 2]];
    }
    // PQP state/effect: a triangle with one corner clipped. Canonical state: flat
    // top, clipped top-left; its canonical effect is that reflected top↔bottom.
    const canonicalState = (s === 'triangle-down') !== !!(this.flip && this.flip.v);
    const w = this._triHalfWidth();
    const st = [[-w, -r], [w, -r], [0, r], [-w, -r + 0.7 * r]];
    return canonicalState ? st : st.map(([x, y]) => [x, -y]);
  }

  /** Half the width of a state or effect: one leg keeps the usual size; more legs widen it to fit them. */
  _triHalfWidth() {
    const legs = Math.max(1, this.inputs + this.outputs);
    return Math.max(this.radius, 12 * legs + 2);
  }

  /** The node's outline as the current path (for the selection halo). */
  _outlinePath(ctx) {
    const r = this.radius, s = this.type.shape;
    ctx.beginPath();
    if (s === 'morphbox' || s === 'triangle-down' || s === 'triangle-up') {
      const fv = this.flip && this.flip.v ? -1 : 1, fh = this.flip && this.flip.h ? -1 : 1;
      this._shapePoints().forEach(([x, y], i) => {
        const px = this.x + fh * x, py = this.y + fv * y;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
    } else if (s === 'box') {
      ctx.rect(this.x - r, this.y - r, 2 * r, 2 * r);
    } else if (s === 'hbox') {
      const hw = this._hboxHalfWidth(); ctx.rect(this.x - hw, this.y - r, 2 * hw, 2 * r);
    } else if (s === 'cup' || s === 'cap') {
      const [p0, p1] = s === 'cup' ? [this.getOutputPort(0), this.getOutputPort(1)] : [this.getInputPort(0), this.getInputPort(1)];
      const cy = this.bendControlY();
      ctx.moveTo(p0.x, p0.y); ctx.bezierCurveTo(p0.x, cy, p1.x, cy, p1.x, p1.y);
    } else if (s === 'wire') {
      const a = this.getInputPort(0), b = this.getOutputPort(0);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    } else if (s === 'swap') {
      const a0 = this.getInputPort(0), a1 = this.getInputPort(1), b0 = this.getOutputPort(0), b1 = this.getOutputPort(1);
      ctx.moveTo(a0.x, a0.y); ctx.lineTo(b1.x, b1.y); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b0.x, b0.y);
    } else if (s === 'ground') {
      const a = this.getInputPort(0);
      ctx.moveTo(a.x, a.y); ctx.lineTo(this.x, this.y + 2);
      ctx.moveTo(this.x - r, this.y + 2); ctx.lineTo(this.x + r, this.y + 2);
    } else {
      ctx.arc(this.x, this.y, s === 'dot' ? r + 1.2 : r, 0, Math.PI * 2);   // spiders, dots, scalars
    }
  }

  _polygon(ctx, pts) {
    const fv = this.flip && this.flip.v ? -1 : 1, fh = this.flip && this.flip.h ? -1 : 1;
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const px = this.x + fh * x, py = this.y + fv * y;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  _drawCup(ctx, r) {
    // Cup (∪): outputs at top in bottom-to-top flow
    const sp=24, lx=this.x-sp/2, rx=this.x+sp/2;
    const outP0 = this.getOutputPort(0), outP1 = this.getOutputPort(1);
    const curveY = this.bendControlY(); // curve bows downward
    ctx.strokeStyle='#b0b0b0'; ctx.lineWidth=this.thick?5:2;
    ctx.beginPath(); ctx.moveTo(outP0.x, outP0.y);
    ctx.bezierCurveTo(outP0.x, curveY, outP1.x, curveY, outP1.x, outP1.y);
    ctx.stroke();
    ctx.fillStyle=Ink.line;
    ctx.beginPath(); ctx.arc(outP0.x,outP0.y,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(outP1.x,outP1.y,3,0,Math.PI*2); ctx.fill();
  }

  _drawCap(ctx, r) {
    // Cap (∩): inputs at bottom in bottom-to-top flow
    const sp=24, lx=this.x-sp/2, rx=this.x+sp/2;
    const inP0 = this.getInputPort(0), inP1 = this.getInputPort(1);
    const curveY = this.bendControlY(); // curve bows upward
    ctx.strokeStyle='#b0b0b0'; ctx.lineWidth=this.thick?5:2;
    ctx.beginPath(); ctx.moveTo(inP0.x, inP0.y);
    ctx.bezierCurveTo(inP0.x, curveY, inP1.x, curveY, inP1.x, inP1.y);
    ctx.stroke();
    ctx.fillStyle=Ink.line;
    ctx.beginPath(); ctx.arc(inP0.x,inP0.y,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(inP1.x,inP1.y,3,0,Math.PI*2); ctx.fill();
  }

  _drawSwap(ctx, r) {
    const sp=24, lx=this.x-sp/2, rx=this.x+sp/2;
    const outP0 = this.getOutputPort(0), inP0 = this.getInputPort(0);
    const top = Math.min(outP0.y, inP0.y), bot = Math.max(outP0.y, inP0.y);
    ctx.strokeStyle='#b0b0b0'; ctx.lineWidth=this.thick?5:2;
    ctx.beginPath(); ctx.moveTo(lx,top); ctx.lineTo(rx,bot); ctx.stroke();
    ctx.strokeStyle=Ink.bg; ctx.lineWidth=this.thick?10:6;
    ctx.beginPath(); ctx.moveTo(rx,top); ctx.lineTo(this.x,this.y); ctx.stroke();
    ctx.strokeStyle='#b0b0b0'; ctx.lineWidth=this.thick?5:2;
    ctx.beginPath(); ctx.moveTo(rx,top); ctx.lineTo(lx,bot); ctx.stroke();
    ctx.fillStyle=Ink.line;
    ctx.beginPath(); ctx.arc(lx,top,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(rx,top,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(lx,bot,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(rx,bot,3,0,Math.PI*2); ctx.fill();
  }
}

/**
 * SphereView — a sphere drawn in a true (orthographic) projection that you turn by dragging (double-click: back to
 * the usual view), and what the Playground draws on it: Bloch vectors and the Q-sphere.
 *
 * In an orthographic view a sphere's outline is always a circle, so lengths inside the ball can be read off from
 * any angle. What is behind the center is drawn dimmer.
 *
 * Several canvases can share one view object (the Numbers Editor's balls for each qubit, the Amplitude Viewer's
 * panels): turning one turns them all, so they are always seen from the same side.
 *
 *   HOME_VIEW                               z up, x toward the viewer (a little to the left), y to the right
 *   sphereCanvas({ size, view, paint, onTurn, hit, title })  → { canvas, draw }
 *       paint(ctx, P, geom) draws; P(p) → { px, py, d } (d > 0: in front); geom = { S, R, cx, cy }.
 *       onTurn(): the view changed (redraw every canvas sharing it); hit(x, y) → a tooltip for the point, or ''
 *   projector(view, geom)                   P, for drawing without a canvas of our own (exports)
 *   drawFrame(ctx, P, geom, { axes, rings, theme })   the outline, the equator (or latitude rings), the axes
 *   drawBlochVector(ctx, P, geom, { x, y, z }, { theme, small })
 *   drawQSphere(ctx, P, geom, { layout, amps, mixed, theme, labels }) → the dots, for hit-testing
 */
import C from '../core/Complex.js';
import { phaseColour, blochColour, MIXED_GREY } from '../core/PhaseColour.js';

export const HOME_VIEW = { az: 25 * Math.PI / 180, el: 18 * Math.PI / 180 };

/** The screen's colors (exports pass their own theme: { rim, faint, text, bg }). */
export const SCREEN = { rim: '#7a7a7a', back: '#3e3e3e', axis: '#5a5a5a', faint: '#6e6e6e', text: '#a8a8a8', bg: '#1e1e1e' };
const themeOf = t => (t ? { rim: t.rim, back: t.track || t.rim, axis: t.faint, faint: t.faint, text: t.text, bg: t.bg || '#ffffff' } : SCREEN);

export function projector(view, { R, cx, cy }) {
  const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
  // camera: w toward the viewer, u to the right, v up
  const u = [-sa, ca, 0], v = [-se * ca, -se * sa, ce], w = [ce * ca, ce * sa, se];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return p => ({ px: cx + R * dot(p, u), py: cy - R * dot(p, v), d: dot(p, w) });
}

export function sphereCanvas({ size = 220, view, paint, onTurn, hit, title = 'Drag to turn · double-click for the usual view' }) {
  const S = size, dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  const geom = { S, R: S * 0.36, cx: S / 2, cy: S / 2 + 2 };
  const cv = document.createElement('canvas');
  cv.width = S * dpr; cv.height = S * dpr; cv.style.width = S + 'px'; cv.style.height = S + 'px';
  cv.className = 'sphere-canvas';
  cv.title = title;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const draw = () => { ctx.clearRect(0, 0, S, S); paint(ctx, projector(view, geom), geom); };
  draw();
  const turned = () => (onTurn ? onTurn() : draw());
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) {
      if (hit) { const r = cv.getBoundingClientRect(); cv.title = hit(e.clientX - r.left, e.clientY - r.top) || title; }
      return;
    }
    view.az = drag.az - (e.clientX - drag.x) * 0.012;
    view.el = Math.max(-1.45, Math.min(1.45, drag.el + (e.clientY - drag.y) * 0.012));
    turned();
  });
  const end = () => { drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', () => { Object.assign(view, HOME_VIEW); turned(); });
  return { canvas: cv, draw };
}

/** A circle of the sphere (a function of t ∈ [0, 2π) → point), front half brighter, dashed. */
function circleOn(ctx, P, at, front, back) {
  for (const isFront of [false, true]) {
    ctx.strokeStyle = isFront ? front : back; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath();
    let pen = false;
    for (let k = 0; k <= 96; k++) {
      const p = P(at(2 * Math.PI * k / 96));
      if ((p.d >= 0) !== isFront) { pen = false; continue; }
      pen ? ctx.lineTo(p.px, p.py) : ctx.moveTo(p.px, p.py); pen = true;
    }
    ctx.stroke(); ctx.setLineDash([]);
  }
}

/**
 * The outline, latitude circles (polar angles, default just the equator) and axes ([{ v, label }], drawn both
 * ways from the center and labeled at v).
 */
export function drawFrame(ctx, P, { R, cx, cy }, { axes = [], rings = [Math.PI / 2], theme } = {}) {
  const t = themeOf(theme);
  for (const th of rings) circleOn(ctx, P, a => [Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th)], t.faint, t.back);
  for (const { v, label, oneWay } of axes) {
    for (const s of oneWay ? [1] : [1, -1]) {
      const a = P(v.map(c => c * s)), o = P([0, 0, 0]);
      ctx.strokeStyle = a.d < -1e-9 ? t.back : t.axis; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(o.px, o.py); ctx.lineTo(a.px, a.py); ctx.stroke();
    }
    if (label) {
      const l = P(v.map(c => c * 1.2)), back = P(v).d < -1e-9;
      ctx.fillStyle = back ? t.faint : t.text; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, l.px, l.py);
    }
  }
  ctx.strokeStyle = t.rim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
}

/** The Bloch ball's axes, labeled by the states at their ends. */
export const BLOCH_AXES = [{ v: [0, 0, 1], label: '|0⟩', oneWay: true }, { v: [0, 0, -1], label: '|1⟩', oneWay: true },
  { v: [1, 0, 0], label: '|+⟩' }, { v: [0, 1, 0], label: '|+i⟩' }];

/**
 * A Bloch vector (x, y, z), colored by its length |r| (blochColour). The dashed circle through its tip is the sphere
 * of radius |r|, so the length can be read off from any angle; a dashed drop line to the equator separates height
 * from direction; a vector pointing away from you has a hollow tip.
 */
export function drawBlochVector(ctx, P, { R, cx, cy }, { x, y, z }, { theme, small = false } = {}) {
  const t = themeOf(theme);
  const r = Math.min(1, Math.hypot(x, y, z)), col = blochColour(r);
  const line = (a, b, style, width = 1, dash = []) => {
    const A = P(a), B = P(b);
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(B.px, B.py); ctx.stroke(); ctx.setLineDash([]);
  };
  if (r > 0.02 && r < 0.995) {
    ctx.strokeStyle = col; ctx.globalAlpha = 0.55; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.arc(cx, cy, R * r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  const tip = [x, y, z], foot = [x, y, 0];
  if (Math.abs(z) > 0.02 && Math.hypot(x, y) > 0.02) {
    line(tip, foot, t.text, 1, [2, 2]);
    line([0, 0, 0], foot, t.faint, 1, [2, 2]);
    const F = P(foot); ctx.fillStyle = t.text; ctx.beginPath(); ctx.arc(F.px, F.py, 2, 0, Math.PI * 2); ctx.fill();
  }
  const T = P(tip), O = P([0, 0, 0]), away = T.d < -1e-6, dot = small ? 3.5 : 4.5;
  ctx.globalAlpha = away ? 0.75 : 1;
  ctx.strokeStyle = col; ctx.lineWidth = small ? 2 : 2.5;
  ctx.beginPath(); ctx.moveTo(O.px, O.py); ctx.lineTo(T.px, T.py); ctx.stroke();
  ctx.beginPath(); ctx.arc(T.px, T.py, dot, 0, Math.PI * 2);
  if (away) { ctx.fillStyle = t.bg; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
  else { ctx.fillStyle = col; ctx.fill(); }
  ctx.globalAlpha = 1;
  if (r <= 0.02) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, dot, 0, Math.PI * 2); ctx.fill(); }
}

/**
 * The Q-sphere: a dot per basis state at its place (qsphereLayout), its area the probability (as the Amplitude
 * Viewer's circles) and its color the phase (phaseColour; gray when there is no phase, a mixed state), with a line
 * from the center. A basis state with amplitude 0 is a faint ring, so the places can still be seen. Labels go by
 * the dots when there are few enough to read. Returns the dots drawn, for hit-testing.
 */
export function drawQSphere(ctx, P, geom, { layout, amps, mixed = false, theme, labels = 'auto', light = 55 } = {}) {
  const { R, cx, cy } = geom, t = themeOf(theme);
  const n = layout.length ? layout[0].bits.length : 0;
  const rings = [];
  for (let w = 1; w < n; w++) rings.push(Math.PI * w / n);
  drawFrame(ctx, P, geom, { axes: [{ v: [0, 0, 1] }], rings, theme });
  const rMax = R * (n <= 2 ? 0.2 : n <= 4 ? 0.16 : 0.12);
  const items = layout.map(e => ({ ...e, z: amps[e.index], m: Math.sqrt(C.abs2(amps[e.index])), s: P(e.p) })).sort((a, b) => a.s.d - b.s.d);
  const nonzero = items.filter(i => i.m > 1e-6).length;
  const showLabel = i => labels === true || (labels === 'auto' && (n <= 3 || (i.m > 1e-6 && nonzero <= 16)));
  const dots = [];
  for (const it of items) {
    const { px, py, d } = it.s, behind = d < -1e-9;
    if (it.m > 1e-6) {
      const col = mixed ? MIXED_GREY : phaseColour(it.z, light), rr = Math.max(2.5, rMax * it.m);
      ctx.globalAlpha = behind ? 0.45 : 1;
      ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.bg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, rr + 0.75, 0, Math.PI * 2); ctx.stroke();
      dots.push({ px, py, r: rr, index: it.index });
    } else {
      ctx.globalAlpha = behind ? 0.35 : 0.7;
      ctx.strokeStyle = t.faint; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.stroke();
      dots.push({ px, py, r: 3, index: it.index });
    }
    if (showLabel(it)) {
      const dx = px - cx, dy = py - cy, dn = Math.hypot(dx, dy);
      const off = (it.m > 1e-6 ? Math.max(2.5, rMax * it.m) : 2.2) + 9;
      const lx = dn > 1 ? px + dx / dn * off : px + off, ly = dn > 1 ? py + dy / dn * off : py - off;
      ctx.fillStyle = it.m > 1e-6 ? t.text : t.faint; ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(/^\|/.test(it.label) ? it.label : `|${it.label}⟩`, lx, ly);
    }
    ctx.globalAlpha = 1;
  }
  return dots;
}

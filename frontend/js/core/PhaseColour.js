/**
 * PhaseColour — what the Playground's colors mean, wherever it draws numbers.
 *
 * Phase: the hue of a complex number's phase, the same everywhere — red 0, green π/2, cyan π, violet 3π/2 (hue =
 * the phase in degrees). The Numbers Editor's color map, the Amplitude Viewer's circles, list and Q-sphere, and
 * their exports all use it. Gray (MIXED_GREY) means no phase at all: a mixed state, or a part of a state entangled
 * with the rest, has probabilities but no amplitudes.
 *
 * Purity: a Bloch vector's color is its length |r|, from red 0 (maximally mixed) through yellow ½ to green 1 (pure).
 * It is a scale of its own, used only for Bloch vectors, and always drawn with its key beside it.
 *
 *   phaseColour(z, light = 55)   a phase's color at full strength (exports use light 50, a little darker for paper)
 *   blochColour(r)               a Bloch vector's color by its length
 *   drawPhaseWheel(ctx, cx, cy, R, { ink, light })   the phase colors on the complex unit circle, 1, i, −1, −i
 *                                marked: a key for pictures with no clock hands (the Amplitude Viewer's Q-sphere and
 *                                list, and their exports). Plain canvas calls, so it also draws as TikZ.
 */
import { phaseDegrees } from './NiceNumbers.js';

export const MIXED_GREY = '#8a8a8a';

export const phaseColour = (z, light = 55) => `hsl(${phaseDegrees(z).toFixed(0)}, 80%, ${light}%)`;

/** A Bloch vector's color by its length: red 0 → yellow ½ → green 1 (hue 0° → 60° → 120°). */
export function blochColour(r) {
  const t = Math.max(0, Math.min(1, r));
  return `hsl(${Math.round(120 * t)}, 80%, ${Math.round(52 - 6 * Math.abs(t - 0.5))}%)`;
}

/** A color wheel of radius R centered at (cx, cy): a ring of the phase colors, 0 to the right, anticlockwise. */
export function drawPhaseWheel(ctx, cx, cy, R, { ink = '#9a9a9a', light = 55 } = {}) {
  const w = R * 0.36, r0 = R - w, N = 48;
  for (let k = 0; k < N; k++) {
    const a0 = 2 * Math.PI * k / N, a1 = 2 * Math.PI * (k + 1.04) / N, mid = (a0 + a1) / 2;
    ctx.fillStyle = phaseColour([Math.cos(mid), Math.sin(mid)], light);
    ctx.beginPath();
    ctx.moveTo(cx + R * Math.cos(a0), cy - R * Math.sin(a0));
    ctx.arc(cx, cy, R, -a0, -a1, true);                     // the canvas's y points down: anticlockwise on screen
    ctx.lineTo(cx + r0 * Math.cos(a1), cy - r0 * Math.sin(a1));
    ctx.arc(cx, cy, r0, -a1, -a0, false);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, R / 22);
  ctx.beginPath(); ctx.moveTo(cx - r0 + 3, cy); ctx.lineTo(cx + r0 - 3, cy); ctx.moveTo(cx, cy - r0 + 3); ctx.lineTo(cx, cy + r0 - 3); ctx.stroke();
  ctx.fillStyle = ink; ctx.font = `${Math.round(R * 0.42)}px monospace`; ctx.textBaseline = 'middle';
  const gap = R * 0.22;
  ctx.textAlign = 'left'; ctx.fillText('1', cx + R + gap, cy);
  ctx.textAlign = 'right'; ctx.fillText('−1', cx - R - gap, cy);
  ctx.textAlign = 'center'; ctx.fillText('i', cx, cy - R - gap * 1.6); ctx.fillText('−i', cx, cy + R + gap * 1.6);
}

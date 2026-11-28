/**
 * Ink — the neutral colours diagrams are drawn in: light on the dark
 * canvas, dark when exported onto white (Export, `withInk`). The coloured
 * fills (spiders, boxes) are the same either way.
 */
export const DARK_INK = { line: '#e0e0e0', wire: '#b0b0b0', bg: '#1e1e1e', dot: '#f4f4f4', mark: 'rgba(255,255,255,0.75)' };
export const LIGHT_INK = { line: '#222222', wire: '#333333', bg: '#ffffff', dot: '#ffffff', mark: 'rgba(0,0,0,0.6)' };

const Ink = { ...DARK_INK };
export default Ink;

/** Draw with another ink (e.g. LIGHT_INK for a white page), then put it back. */
export function withInk(ink, fn) {
  const was = { ...Ink };
  Object.assign(Ink, ink);
  try { return fn(); } finally { Object.assign(Ink, was); }
}

/**
 * Ink — the neutral colors diagrams are drawn in: light on the dark
 * canvas, dark when exported onto white (Export, `withInk`). The colored
 * fills (spiders, boxes) are the same either way.
 */
import { DARK_INK, LIGHT_INK } from '../../../core/js/export/Themes.js';   // (the export themes' inks)

export { DARK_INK, LIGHT_INK };

const Ink = { ...DARK_INK };
export default Ink;

/** Draw with another ink (e.g. LIGHT_INK for a white page), then put it back. */
export function withInk(ink, fn) {
  const was = { ...Ink };
  Object.assign(Ink, ink);
  try { return fn(); } finally { Object.assign(Ink, was); }
}

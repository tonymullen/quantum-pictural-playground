/**
 * Palette — the colours of Z spiders, X spiders and Hadamards, everywhere the Playground draws them: diagrams, the
 * textbook's figures, circuit gates, the Code Editor's lattice and exported pictures.
 *
 *   classic  green Z, red X, yellow H (PQS's colours; the default)
 *   cvd      blue Z, vermillion X, light yellow H: Okabe and Ito's colour-blind-safe set, which stays
 *            distinguishable with red–green colour blindness (the X and H also differ in lightness)
 *
 * The choice is kept in this browser (localStorage 'qpp.palette'), so the textbook follows the app.
 *
 *   palette()            → { key, name, z, x, h, hbox }
 *   setPalette(key)      switch, store, and tell every listener
 *   onPalette(fn)        fn(palette) after each switch
 *   textOn(colour)       '#fff' or a dark ink, whichever reads on that fill
 */
export const PALETTES = {
  classic: { key: 'classic', name: 'Green and red (PQS)', z: '#6a9955', x: '#ce4a4a', h: '#cca700', hbox: '#e3c44a', zFired: 'rgba(130, 200, 100, 0.85)', xFired: 'rgba(240, 90, 90, 0.85)' },
  cvd: { key: 'cvd', name: 'Blue and vermillion (colour-blind safe)', z: '#2b88cc', x: '#d55e00', h: '#f0e442', hbox: '#f0e442', zFired: 'rgba(86, 180, 233, 0.9)', xFired: 'rgba(240, 130, 50, 0.9)' },
};
const KEY = 'qpp.palette';
const listeners = new Set();

function stored() {
  try { const k = globalThis.localStorage && globalThis.localStorage.getItem(KEY); return PALETTES[k] ? k : 'classic'; } catch { return 'classic'; }
}
let current = stored();

export const palette = () => PALETTES[current];

/** The CSS variables the stylesheets use for gates and lattice tiles. */
function applyCSS(p) {
  const root = typeof document !== 'undefined' && document.documentElement;
  if (!root) return;
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };
  root.style.setProperty('--z-col', p.z);
  root.style.setProperty('--x-col', p.x);
  root.style.setProperty('--h-col', p.h);
  root.style.setProperty('--h-ink', textOn(p.h));
  root.style.setProperty('--z-tile', rgba(p.z, 0.55));
  root.style.setProperty('--x-tile', rgba(p.x, 0.55));
  root.style.setProperty('--z-fired', p.zFired); root.style.setProperty('--x-fired', p.xFired);
}
applyCSS(palette());

export function setPalette(key) {
  if (!PALETTES[key] || key === current) return;
  current = key;
  try { globalThis.localStorage && globalThis.localStorage.setItem(KEY, key); } catch { /* no storage: this page only */ }
  applyCSS(palette());
  for (const fn of listeners) fn(palette());
}

export function onPalette(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** White text on a dark fill, dark text on a light one (relative luminance). */
export function textOn(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  if (Number.isNaN(n)) return '#fff';
  const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.45 ? '#1e1e1e' : '#fff';
}

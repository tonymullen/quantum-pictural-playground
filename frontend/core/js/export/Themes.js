/**
 * Themes — the backgrounds a picture can be exported on, and the neutral colors it is drawn in on each:
 * bg (null: transparent), text, faint (labels), track (an empty bar), rim, and ink (line drawings: lines,
 * wires, the background behind them, dots, marks). Colored fills stay the same on every theme.
 */
export const DARK_INK = { line: '#e0e0e0', wire: '#b0b0b0', bg: '#1e1e1e', dot: '#f4f4f4', mark: 'rgba(255,255,255,0.75)' };
export const LIGHT_INK = { line: '#222222', wire: '#333333', bg: '#ffffff', dot: '#ffffff', mark: 'rgba(0,0,0,0.6)' };

export const THEMES = {
  white: { key: 'white', bg: '#ffffff', ink: LIGHT_INK, text: '#1a1a1a', faint: '#777777', track: '#e6e6e6', rim: '#555555' },
  transparent: { key: 'transparent', bg: null, ink: LIGHT_INK, text: '#1a1a1a', faint: '#777777', track: '#e6e6e6', rim: '#555555' },
  dark: { key: 'dark', bg: '#1e1e1e', ink: DARK_INK, text: '#e8e8e8', faint: '#9a9a9a', track: '#2a2a2a', rim: '#9a9a9a' },
};

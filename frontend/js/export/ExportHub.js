/**
 * ExportHub — the one thing being exported. An editor's Export button calls
 * requestExport(source) (a source from Sources.js); the app opens an Export
 * Options editor (or uses the one open), which shows it.
 */
let current = null;
const listeners = new Set();

export function requestExport(source) {
  current = source;
  for (const fn of listeners) fn(source);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('qpp:export', { detail: { source } }));
}
export const currentExport = () => current;
export const onExport = fn => listeners.add(fn);
export const offExport = fn => listeners.delete(fn);

/** A small "⤓ Export" button for an editor's bar. */
export function exportButton(getSource, { className = '', title = 'Export this — PNG, JPEG, PDF or LaTeX (opens the Export Options editor)', text = '⤓ Export' } = {}) {
  const b = document.createElement('button');
  b.className = `qpp-export-btn ${className}`.trim();
  b.textContent = text; b.title = title;
  b.addEventListener('click', e => {
    e.stopPropagation();
    const s = getSource();
    if (s) { requestExport(s); return; }
    // nothing to export (e.g. no state to show): say so on the button for a moment
    b.textContent = 'Nothing to export'; b.disabled = true;
    setTimeout(() => { b.textContent = text; b.disabled = false; }, 1600);
  });
  return b;
}

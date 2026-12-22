/**
 * MiniMarkup — the small, safe text format of exercise statements stored in
 * workbooks (a workbook may come from anyone, so no raw HTML is allowed).
 *
 *   A blank line starts a new paragraph.
 *   Lines starting "- " make a bulleted list.
 *   **bold**   *italic*   `code`   $\langle \pi | \psi \rangle$ (KaTeX, if loaded)
 *
 * Everything else is escaped, so the result can be put into innerHTML.
 */
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function inline(text) {
  // Split out $…$ first so that * and ` inside formulas are left alone
  return text.split(/(\$[^$]+\$)/g).map(part => {
    if (/^\$[^$]+\$$/.test(part)) {
      const tex = part.slice(1, -1);
      const katex = globalThis.katex;
      if (katex) {
        try { return katex.renderToString(tex, { throwOnError: false, output: 'html' }); } catch { /* fall through */ }
      }
      return `<code>${esc(tex)}</code>`;
    }
    return esc(part)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }).join('');
}

/** @param {string} text  @returns {string} safe HTML */
export function renderMiniMarkup(text) {
  if (typeof text !== 'string' || !text.trim()) return '';
  const isItem = l => /^\s*- /.test(l);
  return text.trim().split(/\n\s*\n/).map(block => {
    // runs of list lines are lists, the lines between them paragraphs (a list may follow a line of text directly)
    const out = [];
    for (const l of block.split('\n')) {
      const last = out[out.length - 1];
      if (last && last.list === isItem(l)) last.lines.push(l); else out.push({ list: isItem(l), lines: [l] });
    }
    return out.map(run => (run.list
      ? '<ul>' + run.lines.map(l => `<li>${inline(l.replace(/^\s*- /, ''))}</li>`).join('') + '</ul>'
      : `<p>${inline(run.lines.join(' '))}</p>`)).join('');
  }).join('');
}

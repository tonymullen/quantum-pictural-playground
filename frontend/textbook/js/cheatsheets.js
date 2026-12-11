/**
 * Cheatsheets — the rules of the Playground's Rule Reference, one table per family, written into the page from
 * the RuleBook itself (js/core/RuleBook.js), so the sheet always says what the app does. The counterpart of
 * PQS Chapter 8.
 */
import { RULES, FAMILIES, strictAllows } from '../../js/core/RuleBook.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const holds = r => (r.kind === 'inference' ? 'from an equation' : strictAllows(r) ? 'every theory'
  : r.strictWhen ? `every theory, for ${r.strictWhen.replace(/^always.*/, 'phase-free spiders')}` : 'linear maps');

const host = document.getElementById('cheat-rules');
if (host) {
  const parts = [];
  for (const [key, title] of FAMILIES) {
    const rs = RULES.filter(r => r.family === key);
    if (!rs.length) continue;
    parts.push(`<h2 id="rules-${key}" data-nav="${esc(title.split(':')[0])}">${esc(title)}</h2>`,
      '<div class="table-scroll"><table class="cheat">',
      '<thead><tr><th>Rule</th><th>What it says</th><th>Where</th><th>Holds in</th></tr></thead><tbody>',
      ...rs.map(r => `<tr><td class="cheat-name">${esc(r.name)}${r.pqs ? `<span class="cheat-pqs">PQS (${esc(r.pqs)})</span>` : ''}</td>`
        + `<td>${esc(r.statement)}</td><td class="cheat-ref">${esc(r.ref)}</td><td class="cheat-theory">${esc(holds(r))}</td></tr>`),
      '</tbody></table></div>');
  }
  host.innerHTML = parts.join('\n');
}

/**
 * ShareDialog — the link that shares the open workbook (ShareLink.js): shown
 * selected, with Copy. The whole workbook is in the link, so it needs no
 * server; whoever opens it gets their own copy.
 *
 *   openShareDialog(url, { name })
 */
import App from '../App.js';
import { LONG_LINK } from '../workbooks/ShareLink.js';

export function openShareDialog(url, { name = 'this workbook' } = {}) {
  document.querySelector('.share-backdrop')?.remove();
  const back = document.createElement('div');
  back.className = 'login-backdrop share-backdrop';
  const box = document.createElement('div');
  box.className = 'login-dialog share-dialog';
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  box.appendChild(h('h2', '', `Share “${name}”`));
  const field = h('textarea', 'share-url');
  field.readOnly = true; field.spellcheck = false; field.value = url; field.rows = 3;
  box.appendChild(field);
  const long = url.length > LONG_LINK;
  box.appendChild(h('p', 'login-note', `Anyone who opens this link gets their own copy of the workbook: ${App.shareNote}. `
    + 'Their changes don’t come back to you, and yours don’t reach them. The workbook is inside the link itself, so no account or server is needed.'));
  box.appendChild(h('p', 'login-note' + (long ? ' share-long' : ''), long
    ? `This link is long (${url.length.toLocaleString()} characters): some chat apps and mail programs cut long links short. If it doesn’t open for the other person, send it as a file or a message attachment instead.`
    : `${url.length.toLocaleString()} characters.`));
  const status = h('p', 'login-note share-status', '');
  box.appendChild(status);
  const buttons = h('div', 'login-buttons');
  const closeBtn = h('button', 'wb-btn', 'Close'); closeBtn.type = 'button';
  const copyBtn = h('button', 'wb-btn login-submit', 'Copy link'); copyBtn.type = 'button';
  buttons.append(closeBtn, copyBtn);
  box.appendChild(buttons);
  back.appendChild(box);
  document.body.appendChild(back);
  field.focus(); field.select();

  const close = () => { back.remove(); window.removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  window.addEventListener('keydown', onKey, true);
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
  closeBtn.addEventListener('click', close);
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); status.textContent = 'Copied — paste it anywhere.'; copyBtn.textContent = 'Copied ✓'; }
    catch { field.focus(); field.select(); status.textContent = 'Press ⌘C (Ctrl+C) to copy the selected link.'; }
  });
  return { close, element: back };
}

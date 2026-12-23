/**
 * Toast — a brief message over a panel, gone after a moment (styled by .app-toast, core/css/app.css).
 */
export function toast(host, msg, ms = 1800) {
  const el = document.createElement('div');
  el.className = 'app-toast';
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

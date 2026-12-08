/**
 * Toast — a brief message over a panel, gone after a moment (styled by .circuit-toast).
 */
export function toast(host, msg, ms = 1800) {
  const el = document.createElement('div');
  el.className = 'circuit-toast';
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

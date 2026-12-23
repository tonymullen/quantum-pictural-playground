/**
 * Splash — a welcome card over a fresh, empty workbook (after Blender's
 * splash screen). It is only a greeting: moving the mouse, pressing a key or
 * clicking makes it fade away, and the empty workbook underneath is ready.
 * With onNew it offers "Start a new, empty workbook" (the landing workbook has
 * a circuit and its diagram); then moving over the card leaves it up, so the
 * link can be reached.
 *
 * Asked for again (the app bar's title: { onDemand: true }) it comes up over
 * whatever is open and stays until a click, a tap or a key; that click goes
 * no further, so it never edits what is underneath. Over a workbook that is
 * not a new, empty one, it also offers a new, empty workbook (onNew).
 *
 *   showSplash({ signedIn, hasServer, onDemand, onNew })
 */
import App from '../App.js';
/** The app's picture for the card (App.splash.art), also used by the login dialog. */
export const art = () => App.splash.art || '';

export function showSplash({ signedIn = false, hasServer = false, onDemand = false, onNew = null } = {}) {
  if (document.querySelector('.splash')) return;
  const el = document.createElement('div');
  el.className = (onDemand ? 'splash splash-on-demand' : 'splash') + (onNew ? ' splash-offers-new' : '');
  el.innerHTML = `
    <div class="splash-card" role="dialog" aria-label="Welcome">
      <div class="splash-art">${art()}</div>
      <div class="splash-text">
        <h1>${App.splash.title || App.name}</h1>
        <p class="splash-tag">${App.splash.tagline || ''}</p>
        ${onNew ? '<p class="splash-new"><a href="#" class="splash-new-link">Start a new, empty workbook</a></p>' : ''}
      </div>
    </div>`;
  document.body.appendChild(el);

  if (onDemand) {
    let gone = false;
    const close = e => {
      if (gone) return;
      if (e.target && e.target.closest && e.target.closest('.splash-new-link')) return;   // the link does its own closing
      if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      gone = true;
      if (e.type !== 'keydown' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); }
      window.removeEventListener('keydown', close, true);
      el.classList.add('splash-out');
      setTimeout(() => el.remove(), 300);
    };
    el.addEventListener('pointerdown', close);
    const link = el.querySelector('.splash-new-link');
    if (link) link.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      close({ type: 'pointerdown', target: el, preventDefault() {}, stopPropagation() {} });
      onNew();
    });
    el.addEventListener('click', e => e.stopPropagation());
    window.addEventListener('keydown', close, true);
    return;
  }

  // Dismiss on the first real movement (not the jitter of the page appearing), a key or a click
  const shownAt = performance.now();
  let start = null;
  const link = el.querySelector('.splash-new-link');
  const onCard = e => onNew && e.target && e.target.closest && e.target.closest('.splash-card');
  const dismiss = e => {
    if (e && (e.type === 'mousedown' || e.type === 'touchstart') && link && link.contains(e.target)) return;   // the link does its own closing
    window.removeEventListener('mousemove', onMove, true);
    window.removeEventListener('keydown', dismiss, true);
    window.removeEventListener('mousedown', dismiss, true);
    window.removeEventListener('touchstart', dismiss, true);
    el.classList.add('splash-out');
    setTimeout(() => el.remove(), 300);
  };
  const onMove = e => {
    if (performance.now() - shownAt < 300) return;
    if (onCard(e)) { start = null; return; }          // reaching for the link
    if (!start) { start = { x: e.clientX, y: e.clientY }; return; }
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) dismiss();
  };
  window.addEventListener('mousemove', onMove, true);
  window.addEventListener('keydown', dismiss, true);
  window.addEventListener('mousedown', dismiss, true);
  window.addEventListener('touchstart', dismiss, true);
  if (link) link.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); dismiss(); onNew(); });
}

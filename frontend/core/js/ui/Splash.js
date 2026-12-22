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
export const DIAGRAM = `
<svg viewBox="0 0 220 150" width="220" height="150" aria-hidden="true">
  <g fill="none" stroke="#b0b0b0" stroke-width="2">
    <path d="M40 120 V24"/><path d="M110 120 V75"/>
    <path d="M40 120 C40 145 110 145 110 120"/>
    <path d="M160 128 V22"/><path d="M110 75 V44"/>
    <path d="M110 75 H160" stroke-width="1.6"/>
  </g>
  <!-- the app's shapes (DiagramNode): a PQP box, its left edge vertical and its right edge slanted (wider at the top) -->
  <polygon points="20,42 60,42 50,62 20,62" fill="#5b7eaa" stroke="#e0e0e0" stroke-width="1.5"/>
  <text x="38" y="57" fill="#fff" font-size="13" font-family="serif" font-style="italic" text-anchor="middle">f</text>
  <circle cx="110" cy="75" r="11" fill="#6a9955" stroke="#e0e0e0" stroke-width="1.5"/>
  <circle cx="160" cy="75" r="11" fill="#ce4a4a" stroke="#e0e0e0" stroke-width="1.5"/>
  <rect x="149" y="98" width="22" height="22" fill="#cca700" stroke="#e0e0e0" stroke-width="1.5"/>
  <text x="160" y="114" fill="#1e1e1e" font-size="12" font-weight="bold" font-family="sans-serif" text-anchor="middle">H</text>
  <!-- an effect at the top of its wire and a state at the bottom: PQP's triangles with one corner clipped -->
  <polygon points="100,44 120,44 110,24 100,37" fill="#c586c0" stroke="#e0e0e0" stroke-width="1.5"/>
  <polygon points="150,128 170,128 160,148 150,135" fill="#4fc1ff" stroke="#e0e0e0" stroke-width="1.5"/>
</svg>`;

export function showSplash({ signedIn = false, hasServer = false, onDemand = false, onNew = null } = {}) {
  if (document.querySelector('.splash')) return;
  const el = document.createElement('div');
  el.className = (onDemand ? 'splash splash-on-demand' : 'splash') + (onNew ? ' splash-offers-new' : '');
  el.innerHTML = `
    <div class="splash-card" role="dialog" aria-label="Welcome">
      <div class="splash-art">${DIAGRAM}</div>
      <div class="splash-text">
        <h1>Quantum Pictural Playground</h1>
        <p class="splash-tag">Draw and analyze quantum processes as diagrams
        after Coecke &amp; Kissinger’s <i>Picturing Quantum Processes</i>
        and Kissinger &amp; van de Wetering’s <i>Picturing Quantum Software</i>.</p>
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

/**
 * TapTips — on a touch screen, the explanations that a mouse sees by hovering.
 *
 * Many parts of the app explain themselves in a tooltip (a `title`
 * attribute, or an SVG <title>): a property in the Numbers Editor, an
 * amplitude circle, a rule's badge, a hint. A finger never hovers, so on a
 * touch screen a tap on such a part shows its tooltip in a small bubble
 * beside it, for a few seconds or until the next tap.
 *
 * Only parts that do nothing else when tapped: buttons, menus, inputs,
 * links and canvases keep their tap for what they do.
 *
 *   installTapTips()   (only where the main pointer is coarse)
 */
const SKIP = 'button, select, input, textarea, a, label, canvas, [contenteditable], .katex';
let bubble = null, timer = null;

function textOf(el) {
  for (let e = el; e && e !== document.body; e = e.parentElement || e.parentNode) {
    if (e.nodeType !== 1) continue;
    if (e.closest && e.closest(SKIP)) return null;            // its tap does something else
    const t = e.getAttribute && e.getAttribute('title');
    if (t) return t;
    const svgTitle = e.querySelector && e.namespaceURI === 'http://www.w3.org/2000/svg' && e.querySelector(':scope > title');
    if (svgTitle && svgTitle.textContent) return svgTitle.textContent;
  }
  return null;
}

function hide() { clearTimeout(timer); if (bubble) bubble.hidden = true; }

function show(text, x, y) {
  if (!bubble) {
    bubble = document.createElement('div');
    bubble.className = 'tap-tip';
    bubble.setAttribute('role', 'tooltip');
    document.body.appendChild(bubble);
  }
  bubble.textContent = text;
  bubble.hidden = false;
  const w = Math.min(320, window.innerWidth - 16);
  bubble.style.maxWidth = w + 'px';
  const r = bubble.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.innerWidth - r.width - 8, x - r.width / 2));
  const top = y + 18 + r.height > window.innerHeight ? y - r.height - 14 : y + 18;
  bubble.style.left = left + 'px'; bubble.style.top = Math.max(8, top) + 'px';
  clearTimeout(timer);
  timer = setTimeout(hide, 4500);
}

export function installTapTips() {
  if (typeof matchMedia !== 'function' || !matchMedia('(pointer: coarse)').matches) return false;
  document.addEventListener('pointerdown', e => { if (bubble && !bubble.hidden && !bubble.contains(e.target)) hide(); }, true);
  document.addEventListener('click', e => {
    if (e.pointerType && e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    const text = textOf(e.target);
    if (text) show(text, e.clientX, e.clientY);
  }, true);
  window.addEventListener('scroll', hide, true);
  return true;
}

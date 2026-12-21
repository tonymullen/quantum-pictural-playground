/**
 * ScrollKeeper — keep an editor's scroll position when it redraws or is resized.
 *
 * Editors redraw by clearing their content and building it again, and the
 * browser puts a scrolled area back at the top when its content goes. Under
 * `root`, this remembers, for each scrolled element:
 *   want    where the user scrolled to (only the user's own scrolling changes it)
 *   at      where the view is now
 *   anchor  what is at the top of the view, and how far down it is
 * and, when the content changes or the element is resized, it puts the view
 * back: on the anchor when it is still there (a resize reflows the content
 * under it), else at `want`, as near as the content allows.
 *
 * Until the redraw has laid out, a spacer holds the view where it was, so
 * nothing jumps; when the view must move (the content got shorter, or long
 * enough again to go back to `want`), it glides there. Wheeling or touching
 * stops a glide.
 *
 *   keepScroll(root) → stop(), with stop.reattached(): call it when `root` was taken out of the
 *   page and put back (the layout rebuilds itself when a divider moves): that puts every view
 *   back at the top, with no change inside `root` to show it
 */
const SPACER = 'scroll-keeper-spacer';
const GLIDE_MS = 320;
const ease = t => 1 - Math.pow(1 - t, 3);          // ease-out cubic

export function keepScroll(root) {
  const mem = new WeakMap();                       // element → { want, at, left, anchor, offset }
  const tracked = new Set();
  const state = new WeakMap();                     // element → { spacer, raf, anim }

  const st = el => { let s = state.get(el); if (!s) { s = {}; state.set(el, s); } return s; };
  const busy = el => { const s = st(el); return !!(s.anim || s.raf); };
  const spacerOf = el => {
    const s = st(el);
    if (!s.spacer) {
      s.spacer = document.createElement('div');
      s.spacer.className = SPACER;
      s.spacer.setAttribute('aria-hidden', 'true');
      s.spacer.style.cssText = 'flex:none;width:1px;height:0;pointer-events:none;visibility:hidden;margin:0;padding:0;border:0';
    }
    return s.spacer;
  };
  const dropSpacer = el => { const s = st(el); if (s.spacer && s.spacer.parentNode) s.spacer.remove(); };
  const maxTop = el => Math.max(0, el.scrollHeight - el.clientHeight);
  /** Make `top` reachable (a spacer at the end, as tall as needed) and go there. */
  const holdAt = (el, top) => {
    const sp = spacerOf(el);
    sp.style.height = '0px';
    if (sp.parentNode !== el || sp !== el.lastChild) el.appendChild(sp);
    const short = top - maxTop(el);
    sp.style.height = short > 0 ? `${Math.ceil(short)}px` : '0px';
    el.scrollTop = top;
  };

  /** The element at the top of the view: the first one reaching below the top, taken as deep as it is
      at most half the view tall (a big block's first line rather than the block). */
  const anchorOf = el => {
    const top = el.getBoundingClientRect().top;
    let node = el, best = null;
    for (let depth = 0; depth < 12; depth++) {
      let next = null;
      for (const c of node.children) {
        if (c.classList.contains(SPACER)) continue;
        const r = c.getBoundingClientRect();
        if (r.height === 0 && r.width === 0) continue;
        if (r.bottom > top + 1) { next = c; break; }
      }
      if (!next) break;
      best = next;
      if (next.getBoundingClientRect().height <= el.clientHeight / 2 || !next.children.length) break;
      node = next;
    }
    return best ? { anchor: best, offset: best.getBoundingClientRect().top - top } : { anchor: null, offset: 0 };
  };
  /** Where the view should be for its anchor to sit where it was (null: the anchor is gone). */
  const anchoredTop = (el, m) => {
    if (!m.anchor || !m.anchor.isConnected || !el.contains(m.anchor)) return null;
    return el.scrollTop + (m.anchor.getBoundingClientRect().top - el.getBoundingClientRect().top) - m.offset;
  };

  const stop = el => {
    const s = st(el);
    if (s.anim) { cancelAnimationFrame(s.anim); s.anim = 0; }
    if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
  };

  /**
   * The content changed (or the size): hold the view where it was, and settle once it has laid out.
   * Only a move the content or the layout forced counts: the view pushed back to the end of shorter
   * content (a redraw clears it first), or any move with a resize. Any other change of place since the last scroll event is the user's own scrolling
   * (a hover redraws bits of the panel while they scroll): it is taken as theirs, not undone.
   */
  const restore = (el, resized = false, cleared = false) => {
    const m = mem.get(el);
    if (!m) return;
    const s = st(el);
    if (s.anim) { cancelAnimationFrame(s.anim); s.anim = 0; }   // m.at is where the glide had got to (the view itself may have been reset)
    const moved = Math.abs(el.scrollTop - m.at) >= 1;
    // (or put back at the top while the content was cleared, before it was built again)
    // (a resize is never the user scrolling: whatever moved the view then, the layout did)
    const forced = moved && (resized || (el.scrollTop < m.at && (el.scrollTop >= maxTop(el) - 1 || (cleared && el.scrollTop < 1))));
    if (moved && !forced && !s.raf) {
      mem.set(el, { want: el.scrollTop, at: el.scrollTop, left: el.scrollLeft, ...anchorOf(el) });
      return;
    }
    const holding = s.spacer && s.spacer.parentNode === el;
    if (forced) {
      const a = resized ? anchoredTop(el, m) : null;
      if (a !== null) { holdAt(el, Math.max(0, a)); m.at = el.scrollTop; }   // the same content in view, now
      else holdAt(el, m.at);
    }
    else if (holding && s.spacer !== el.lastChild) el.appendChild(s.spacer);   // keep it last
    // nothing to settle: the view is where the user put it, and the content didn't push it
    if (!forced && !resized && !holding && Math.abs(m.want - m.at) < 1) return;
    if (s.raf) return;
    // two frames: let anything laid out after the redraw (resize observers, fonts) land first
    s.raf = requestAnimationFrame(() => { s.raf = requestAnimationFrame(() => { s.raf = 0; settle(el); }); });
  };

  /** Where the view belongs now — on its anchor, else at `want` as near as the content allows — and glide there. */
  const settle = el => {
    if (!el.isConnected) return;
    const m = mem.get(el), sp = spacerOf(el);
    sp.style.height = '0px';
    const max = maxTop(el);
    const a = anchoredTop(el, m);
    if (a !== null) m.want = Math.max(0, a);         // the same content in view, wherever it reflowed to
    const target = Math.max(0, Math.min(m.want, max));
    el.scrollLeft = m.left;
    // on its anchor, and reachable: go there at once (the content stays still; a glide would show it moving)
    if (a !== null && a <= max + 0.5) { dropSpacer(el); el.scrollTop = target; m.at = target; return; }
    if (Math.abs(target - m.at) < 1) { dropSpacer(el); el.scrollTop = target; m.at = target; return; }
    holdAt(el, m.at);
    const from = m.at, t0 = performance.now(), s = st(el);
    const step = now => {
      const k = Math.min(1, (now - t0) / GLIDE_MS);
      el.scrollTop = from + (target - from) * ease(k);
      m.at = el.scrollTop;
      if (k < 1) { s.anim = requestAnimationFrame(step); return; }
      s.anim = 0; dropSpacer(el); el.scrollTop = target; m.at = el.scrollTop;
    };
    s.anim = requestAnimationFrame(step);
  };

  const onScroll = e => {
    const el = e.target;
    if (!(el instanceof Element) || busy(el)) return;   // our own moves aren't the user's
    const m = mem.get(el);
    if (m && Math.abs(el.scrollTop - m.at) < 1 && Math.abs(el.scrollLeft - m.left) < 1) return;   // the echo of a move of ours
    mem.set(el, { want: el.scrollTop, at: el.scrollTop, left: el.scrollLeft, ...anchorOf(el) });
    if (!tracked.has(el)) { tracked.add(el); ro.observe(el); }
  };
  // the user takes over: stop gliding, and keep wherever they go
  const onUser = e => {
    for (let el = e.target; el && el !== root.parentNode; el = el.parentNode) {
      if (!(el instanceof Element) || !tracked.has(el) || !busy(el)) continue;
      stop(el); dropSpacer(el);
      const m = mem.get(el); m.at = el.scrollTop;
    }
  };
  // a resize reflows the content: keep the anchor where it was
  const ro = new ResizeObserver(entries => {
    for (const { target: el } of entries) if (el.isConnected && mem.has(el)) restore(el, true);
  });
  root.addEventListener('scroll', onScroll, { capture: true, passive: true });
  root.addEventListener('wheel', onUser, { capture: true, passive: true });
  root.addEventListener('touchstart', onUser, { capture: true, passive: true });

  const ours = n => n.nodeType === 1 && n.classList.contains(SPACER);
  const mo = new MutationObserver(records => {
    if (records.every(r => [...r.addedNodes, ...r.removedNodes].every(ours))) return;   // only our spacer moved
    for (const el of tracked) {
      if (!el.isConnected) { tracked.delete(el); ro.unobserve(el); continue; }
      restore(el, false, records.some(r => r.removedNodes.length && el.contains(r.target) && [...r.removedNodes].some(n => !ours(n))));
    }
  });
  mo.observe(root, { childList: true, subtree: true });

  const stopAll = () => {
    mo.disconnect(); ro.disconnect();
    root.removeEventListener('scroll', onScroll, { capture: true });
    root.removeEventListener('wheel', onUser, { capture: true });
    root.removeEventListener('touchstart', onUser, { capture: true });
  };
  // taken out of the page and put back: every view was reset, like a resize (the layout moved it)
  stopAll.reattached = () => {
    for (const el of tracked) {
      if (!el.isConnected) { tracked.delete(el); ro.unobserve(el); continue; }
      restore(el, true);
    }
  };
  return stopAll;
}

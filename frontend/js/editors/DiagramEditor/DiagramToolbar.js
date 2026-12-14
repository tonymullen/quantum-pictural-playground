/**
 * DiagramToolbar — Node quick-add buttons, palette toggle, delete-selected.
 * There are no tool modes: wiring is done by dragging port handles.
 */
import { NODE_TYPES } from './DiagramNode.js';

export default class DiagramToolbar {
  constructor(containerEl, callbacks) {
    this.el = document.createElement('div');
    this.el.className = 'diagram-toolbar';
    this.callbacks = callbacks;

    // Node group — quick-add buttons with shape-specific icons
    const nodeGroup = this._group();
    for (const t of Object.values(NODE_TYPES)) {
      if (t.toolbar === false) continue;     // palette-only pieces (the H-box)
      const btn = document.createElement('button');
      btn.className = 'diagram-tool-btn';
      btn.title = `Add ${t.label}`;
      btn.innerHTML = this._swatchHTML(t);
      btn.addEventListener('click', () => callbacks.addNode(t));
      btn.dataset.edits = '';
      nodeGroup.appendChild(btn);
    }
    this.el.appendChild(nodeGroup);

    // Utility group
    const utilGroup = this._group();
    const paletteBtn = document.createElement('button');
    paletteBtn.className = 'diagram-tool-btn';
    paletteBtn.title = 'Toggle Palette';
    paletteBtn.textContent = '☰';
    paletteBtn.dataset.edits = '';
    paletteBtn.addEventListener('click', () => callbacks.togglePalette());
    utilGroup.appendChild(paletteBtn);

    const mk = (text, title, fn) => {
      const b = document.createElement('button');
      b.className = 'diagram-tool-btn'; b.textContent = text; b.title = title;
      b.addEventListener('click', fn); utilGroup.appendChild(b); return b;
    };
    const edits = b => { if (b) b.dataset.edits = ''; return b; };
    if (callbacks.pullTaut) edits(mk('⟿', 'Pull taut (T): straighten the wires — snakes and crossings go, boxes slide round bends (a preview first). Select some cups, caps or wires first to pull only those taut', () => callbacks.pullTaut()));
    if (callbacks.insertSnake) edits(mk('∿', 'Insert snake (Y): put a cap and a cup into the selected wire — the yanking equation (4.8) backwards', () => callbacks.insertSnake()));
    if (callbacks.readCircuit) mk('⇢▤', 'Read as a circuit: a cup becomes a Bell pair, a cap a post-selected Bell measurement, time running up the drawing. Opens it in a Circuit Editor, where you choose the reading: as drawn, pulled taut, or measured and corrected', () => callbacks.readCircuit());
    if (callbacks.copy) mk('⧉', 'Copy the selected nodes (Cmd+C) — paste into any diagram', () => callbacks.copy());
    if (callbacks.paste) edits(mk('📋', 'Paste (Cmd+V). With a matching selection, replaces it; Shift-click or Shift+Cmd+V pastes beside', e => callbacks.paste(e)));
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'diagram-tool-btn';
    deleteBtn.title = 'Delete selected (Del)';
    deleteBtn.textContent = '🗑';
    deleteBtn.dataset.edits = '';
    deleteBtn.addEventListener('click', () => callbacks.deleteSelected());
    utilGroup.appendChild(deleteBtn);

    this.el.appendChild(utilGroup);

    // On a touch screen (css/touch.css shows .touch-only): what the keyboard does elsewhere
    if (callbacks.undo) {
      const touch = this._group(); touch.classList.add('touch-only');
      const tb = (text, title, fn) => { const b = document.createElement('button'); b.className = 'diagram-tool-btn touch-only'; b.textContent = text; b.title = title; b.addEventListener('click', fn); touch.appendChild(b); return b; };
      tb('↶', 'Undo', () => callbacks.undo());
      tb('↷', 'Redo', () => callbacks.redo());
      const more = tb('⊕', 'Select more: while on, a tap adds to the selection (or takes away), like Shift-click', () => {
        more.classList.toggle('active', callbacks.selectMore());
      });
      this.selectMoreBtn = more;
      tb('▣', 'Select everything', () => callbacks.selectAll());
      tb('⤢', 'Frame: fit the selection (or everything) in view', () => callbacks.frame());
      this.el.appendChild(touch);
    }
    this._editTitles = new Map([...this.el.querySelectorAll('[data-edits]')].map(b => [b, b.title]));
    containerEl.appendChild(this.el);
  }

  _group() {
    const g = document.createElement('div');
    g.className = 'tool-group';
    return g;
  }

  _swatchHTML(t) {
    // Z, X and H follow the palette through CSS variables (core/Palette.js), so a switch recolours the swatches at once
    const c = { 'z-spider': `var(--z-col, ${t.color})`, 'x-spider': `var(--x-col, ${t.color})`, hadamard: `var(--h-col, ${t.color})` }[t.key] || t.color, s = t.shape;
    const base = 'display:inline-block;';
    if (s === 'circle')
      return `<span style="${base}width:14px;height:14px;border-radius:50%;background:${c};"></span>`;
    if (s === 'box')
      return `<span style="${base}width:14px;height:14px;border-radius:2px;background:${c};"></span>`;
    if (s === 'morphbox')   // PQP box: slanted right side
      return `<span style="${base}width:20px;height:12px;background:${c};clip-path:polygon(0 0,100% 0,68% 100%,0 100%);"></span>`;
    if (s === 'cup')
      return `<span style="${base}width:16px;height:10px;border-bottom:2px solid ${c};border-left:2px solid ${c};border-right:2px solid ${c};border-radius:0 0 8px 8px;"></span>`;
    if (s === 'cap')
      return `<span style="${base}width:16px;height:10px;border-top:2px solid ${c};border-left:2px solid ${c};border-right:2px solid ${c};border-radius:8px 8px 0 0;"></span>`;
    if (s === 'swap')
      return `<span style="${base}font-size:16px;line-height:1;color:${c};">╳</span>`;
    if (s === 'triangle-down')   // PQP state: clipped top-left corner
      return `<span style="${base}width:14px;height:13px;background:${c};clip-path:polygon(0 0,100% 0,50% 100%,0 35%);"></span>`;
    if (s === 'triangle-up')     // PQP effect: clipped bottom-left corner
      return `<span style="${base}width:14px;height:13px;background:${c};clip-path:polygon(0 100%,100% 100%,50% 0,0 65%);"></span>`;
    if (s === 'dot')
      return `<span style="${base}width:10px;height:10px;border-radius:50%;background:#f4f4f4;border:1.5px solid #1e1e1e;box-shadow:0 0 0 1px #e0e0e0;"></span>`;
    if (s === 'ground')
      return `<span style="${base}font-size:15px;line-height:1;color:${c};">⏚</span>`;
    if (s === 'wire')
      return `<span style="${base}width:2px;height:16px;background:${c};"></span>`;
    if (s === 'scalar')
      return `<span style="${base}width:10px;height:10px;border-radius:50%;background:${c};border:2px solid #fff;"></span>`;
    return `<span style="${base}width:14px;height:14px;background:${c};"></span>`;
  }

  /** A view-only diagram (generated from a circuit): the buttons that edit are off. */
  setReadOnly(on, why = 'this diagram is generated from its circuit') {
    for (const [b, title] of this._editTitles) {
      b.disabled = on;
      b.title = on ? `${title} — off: ${why}` : title;
    }
  }
}

/**
 * TensorArray — a box's numbers as the array they are (PQS ch. 2): one axis
 * per leg, each of length 2 (a qubit wire's index is 0 or 1).
 *
 * Counting legs and counting entries are two different "dimensions": a ket has
 * one leg (0 in, 1 out), so it is an array with one axis; that axis has
 * length 2, so the ket is a vector in ℂ². A box with n legs holds 2ⁿ numbers.
 *
 *   legsOf(ir)                 the open legs, outputs then inputs, each with its
 *                              diagram port (when it comes from a diagram) and color
 *   entryAt(T, nOut, nIn, idx) the entry at a multi-index (one 0/1 per leg):
 *                              row from the output legs, column from the input legs
 *   tensorArrayEl({ T, legs, view, onHover })
 *                              the array (nested grids, an axis per leg) or the
 *                              same numbers flattened to a vector/matrix, every
 *                              index digit in its leg's color
 */
import { niceComplex } from '../../core/NiceNumbers.js';

/** One color per leg, in boundary order (outputs, then inputs). */
export const LEG_COLORS = ['#f0a030', '#c586c0', '#4ec9b0', '#e06c75', '#9cdcfe', '#d7ba7d', '#b5cea8', '#ff8c5a'];
/** Arrays up to this many legs are drawn (2⁶ = 64 entries). */
export const MAX_LEGS = 6;

/**
 * The open legs of a graph: outputs left to right, then inputs left to right
 * (the order of the rows' and columns' digits). `port` is the diagram port
 * the leg is ({ nodeId, dir, port }), when the graph comes from a diagram.
 */
export function legsOf(ir) {
  const leg = (b, dir, k) => {
    const n = ir.nodes.get(b.nodeId), pv = n && n.provenance;
    return { dir, k, name: `${dir} ${k + 1}`,
      port: pv && pv.editorType === 'diagram' ? { nodeId: pv.elementId, dir, port: b.portIndex } : null };
  };
  const legs = [...ir.outputBoundary.map((b, k) => leg(b, 'out', k)), ...ir.inputBoundary.map((b, k) => leg(b, 'in', k))];
  return legs.map((l, i) => ({ ...l, color: LEG_COLORS[i % LEG_COLORS.length] }));
}

/** Row and column of a multi-index: the output legs' digits make the row, the input legs' the column (first leg first). */
export function rowCol(nOut, nIn, idx) {
  const num = bits => bits.reduce((v, b) => 2 * v + b, 0);
  return { row: num(idx.slice(0, nOut)), col: num(idx.slice(nOut, nOut + nIn)) };
}

export const entryAt = (T, nOut, nIn, idx) => { const { row, col } = rowCol(nOut, nIn, idx); return T.get(row, col); };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** Index digits, each in its leg's color: |0 1⟩ for outputs, ⟨1| for inputs. */
function digitsEl(idx, legs, from, to, wrap) {
  const s = el('span', 'tensor-digits');
  if (wrap) s.append(wrap[0]);
  for (let k = from; k < to; k++) { const d = el('span', 'tensor-digit', String(idx[k])); d.style.color = legs[k].color; d.dataset.leg = k; s.append(d); }
  if (wrap) s.append(wrap[1]);
  return s;
}

/**
 * @param {{ T: import('../../core/Tensor.js').default, legs: object[], view: 'array'|'flat',
 *           onHover?: (idx: number[]|null, leg?: number) => void }} o
 * @returns {HTMLElement}
 */
export function tensorArrayEl({ T, legs, view, onHover = () => {} }) {
  const nOut = legs.filter(l => l.dir === 'out').length, nIn = legs.length - nOut, N = legs.length;
  const box = el('div', 'tensor-array');
  const cell = idx => {
    const z = entryAt(T, nOut, nIn, idx);
    const c = el('div', 'tensor-cell');
    if (Math.abs(z[0]) < 1e-12 && Math.abs(z[1]) < 1e-12) c.classList.add('zero');
    if (N) {
      const tag = el('div', 'tensor-cell-index');
      tag.append(digitsEl(idx, legs, 0, nOut), nOut && nIn ? el('span', 'tensor-sep', '·') : '', digitsEl(idx, legs, nOut, N));
      c.append(tag);
    }
    c.append(el('div', 'tensor-cell-value', niceComplex(z)));
    c.dataset.idx = idx.join('');
    c.addEventListener('mouseenter', () => { mark(idx); onHover(idx); });
    return c;
  };
  // which cells and index tags light up for a multi-index (or a leg)
  const mark = (idx, leg = null) => {
    box.querySelectorAll('.tensor-cell').forEach(c => c.classList.toggle('hot', !!idx && c.dataset.idx === idx.join('')));
    box.querySelectorAll('[data-axis]').forEach(t => t.classList.toggle('hot', leg !== null && +t.dataset.axis === leg));
  };
  box.addEventListener('mouseleave', () => { mark(null); onHover(null); });
  box._mark = mark;

  if (view === 'flat') {
    // the same numbers as the Numbers View's vector or matrix: the output legs' digits make the row, the input legs' the column
    const R = 1 << nOut, Cn = 1 << nIn;
    const bits = (v, n) => Array.from({ length: n }, (_, k) => (v >> (n - 1 - k)) & 1);
    const grid = el('div', 'tensor-flat');
    grid.style.gridTemplateColumns = `auto repeat(${Cn}, auto)`;
    grid.append(el('div'));
    for (let c = 0; c < Cn; c++) { const h = el('div', 'tensor-flat-head'); if (nIn) h.append(digitsEl([...bits(0, nOut), ...bits(c, nIn)], legs, nOut, N, ['⟨', '|'])); grid.append(h); }
    for (let r = 0; r < R; r++) {
      const h = el('div', 'tensor-flat-head row'); if (nOut) h.append(digitsEl([...bits(r, nOut), ...bits(0, nIn)], legs, 0, nOut, ['|', '⟩'])); grid.append(h);
      for (let c = 0; c < Cn; c++) grid.append(cell([...bits(r, nOut), ...bits(c, nIn)]));
    }
    box.append(grid);
    return box;
  }

  // The array: nested grids, the last leg innermost and across, the one before it down, and so on
  // outwards (a single output leg goes down, like a ket's column). Each block carries its index on that axis.
  const across = level => (N === 1 ? legs[0].dir === 'in' : (N - 1 - level) % 2 === 0);
  const build = (level, idx) => {
    if (level === N) return cell(idx);
    const a = across(level), depth = Math.floor((N - 1 - level) / 2);
    const g = el('div', `tensor-axis ${a ? 'across' : 'down'}`);
    g.style.gap = `${4 + 8 * depth}px`;
    for (const v of [0, 1]) {
      const part = el('div', `tensor-part ${a ? 'across' : 'down'}`);
      const tag = el('div', 'tensor-axis-tag', String(v));
      tag.style.color = legs[level].color; tag.style.borderColor = legs[level].color;
      tag.dataset.axis = level; tag.title = `${legs[level].name}: index ${v}`;
      tag.addEventListener('mouseenter', () => { mark(null, level); onHover(null, level); });
      part.append(tag, build(level + 1, [...idx, v]));
      g.append(part);
    }
    return g;
  };
  box.append(build(0, []));
  return box;
}

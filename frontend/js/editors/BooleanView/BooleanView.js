/**
 * BooleanView — a classical circuit as Picturing Quantum Software reads it.
 *
 * Linked to a circuit (or the gates selected in it), when its gates are X
 * (with any controls: NOT, CNOT, Toffoli), swaps and diagonal phase gates,
 * it shows U|x⟩ = e^{iφ(x)}|f(x)⟩ (js/core/BooleanCircuit.js):
 *   · the parity matrix A, with f(x) = A x ⊕ b written out, when f is affine
 *     (PQS §4.1); and a button that builds a CNOT circuit with that parity
 *     matrix, by Gaussian elimination (PQS §4.1.3)
 *   · the phase polynomial φ(x), a sum of parities of the inputs (PQS §7.1)
 *   · the truth table x ↦ f(x), with each phase (PQS §10.3)
 *   · when every input is fixed to |0⟩ or |+⟩ and the gates are CNOTs, the
 *     phase-free state it makes as a subspace S of 𝔽₂ⁿ: a basis of S (the Z-X
 *     normal form), its elements, and a basis of S⊥ as parity checks (the X-Z
 *     normal form), with a button that draws the Z-X normal form (PQS §4.3)
 * Any other gate (H, a rotation, a measurement) is named, and nothing is shown.
 */
import DocumentStore from '../DocumentStore.js';
import { fillDocSelect } from '../../ui/DocPicker.js';
import CircuitDocument, { subCircuit } from '../CircuitEditor/CircuitDocument.js';
import { analyse, synthesise, parityText, subspaceOf, andForm, andFormOfTable, oracleOf } from '../../core/BooleanCircuit.js';
import DiagramDocument from '../DiagramEditor/DiagramDocument.js';
import DiagramNode, { NODE_TYPES } from '../DiagramEditor/DiagramNode.js';
import DiagramWire from '../DiagramEditor/DiagramWire.js';
import Phase from '../../core/Phase.js';

const MAX_TABLE = 6;          // truth tables are written out up to 6 qubits (64 rows)
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = k => String(k).split('').map(d => SUBS[d]).join('');
/** A phase in (−π, π], for reading. */
const signed = ph => (ph.num / ph.den > 1 ? ph.sub(new Phase(2)) : ph);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function tex(latex, cls) {
  const e = el('div', cls);
  if (typeof katex !== 'undefined') katex.render(latex, e, { throwOnError: false, displayMode: true });
  else e.textContent = latex;
  return e;
}

/**
 * Draw the Z-X normal form of the subspace spanned by `basis` into diagram d (PQS Def. 4.3.1):
 * an X spider on each of the n outputs, and a Z spider for each basis vector, joined to the
 * X spiders where the vector has a 1. Up to a number, it is the sum of |x⟩ over the span (Thm 4.3.2).
 */
export function zxNormalForm(d, basis, n) {
  const node = (type, x, y, i, o) => { const m = new DiagramNode(type, x, y); m.inputs = i; m.outputs = o; d.nodes.set(m.id, m); return m; };
  const xs = Array.from({ length: n }, (_, q) => node(NODE_TYPES.X_SPIDER, 100 + 90 * q, 200, basis.filter(v => v[q]).length, 1));
  xs.forEach(x => { const o = node(NODE_TYPES.IDENTITY, x.x, 110, 1, 1); d.wires.push(new DiagramWire(x.id, 0, o.id, 0)); });
  const used = xs.map(() => 0), mid = 100 + 45 * (n - 1);
  basis.forEach((v, p) => {
    const z = node(NODE_TYPES.Z_SPIDER, mid + (p - (basis.length - 1) / 2) * 90, 340, 0, v.filter(Boolean).length);
    let k = 0;
    v.forEach((b, q) => { if (b) d.wires.push(new DiagramWire(z.id, k++, xs[q].id, used[q]++)); });
  });
  return d;
}

export default class BooleanView {
  static get typeName() { return 'Boolean View'; }
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.el = el('div', 'boolean-view');
    containerEl.appendChild(this.el);
    const bar = el('div', 'boolean-bar');
    this.selectEl = el('select', 'editor-type-select');
    this.selectEl.addEventListener('change', () => this._link(this.selectEl.value || null));
    this.selNoteEl = el('span', 'boolean-dim');
    this.wholeBtn = el('button', 'boolean-btn', 'Whole circuit');
    this.wholeBtn.title = 'Show the whole circuit rather than the selected gates';
    this.wholeBtn.hidden = true;
    this.wholeBtn.addEventListener('click', () => { this.whole = !this.whole; this.render(); });
    bar.append(el('span', 'boolean-dim', 'Linked to:'), this.selectEl, this.selNoteEl, this.wholeBtn);
    this.bodyEl = el('div', 'boolean-body');
    this.el.append(bar, this.bodyEl);

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this._onSelection = e => {
      if (!this.doc || e.detail.docId !== this.doc.id) return;
      const cells = e.detail.cells || [];
      this.cells = cells.length ? cells : null;
      this.whole = false;
      this._scheduleRender();
    };
    window.addEventListener('qpp:selection', this._onSelection);
    this.doc = null; this.cells = null; this.whole = false;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null }; }

  _refreshSelect() { fillDocSelect(this.selectEl, this.doc ? this.doc.id : '', { kinds: ['circuit'] }); }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDocChange);
    const d = id ? DocumentStore.get(id) : null;
    this.doc = d && d.kind === 'circuit' ? d : null;
    this.cells = null; this.whole = false;
    if (this.doc) this.doc.onChange(this._onDocChange);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this.render();
  }

  _scheduleRender() {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this.render());
  }

  /** The circuit to read: the selected gates, or the whole circuit; with the qubits' own numbers. */
  _subject() {
    if (this.cells && !this.whole) {
      const s = subCircuit(this.doc, this.cells);
      if (s) return { circ: s.circuit, qubits: s.qubits, what: `Selection: ${s.gates} gate${s.gates === 1 ? '' : 's'}${s.grew ? ' (and the rest of their steps)' : ''}` };
    }
    return { circ: this.doc, qubits: Array.from({ length: this.doc.nQubits }, (_, q) => q), what: '' };
  }

  render() {
    this.bodyEl.innerHTML = '';
    if (!this.doc) { this._note('Link a circuit to see it as a classical (Boolean) map'); this.selNoteEl.textContent = ''; this.wholeBtn.hidden = true; return; }
    const { circ, qubits, what } = this._subject();
    this.selNoteEl.textContent = what;
    this.wholeBtn.hidden = !this.cells;
    this.wholeBtn.textContent = this.cells && this.whole ? 'Selection' : 'Whole circuit';
    const a = analyse(circ);
    const n = a.n, xs = qubits.map(q => `x${sub(q)}`), ys = qubits.map(q => `y${sub(q)}`);
    if (a.why) {
      this._note(`Not a classical circuit: ${a.why}. The Boolean View reads circuits of X gates (with any controls: NOT, CNOT, Toffoli), swaps and diagonal phase gates (Z, S, T, Z(θ), with any controls) — those that send each basis state to one basis state, with a phase.`);
      return;
    }
    const head = el('div', 'boolean-head');
    head.append(el('span', '', `A classical circuit on ${n} qubit${n === 1 ? '' : 's'}: U|x⟩ = e^(iφ(x)) |f(x)⟩`), el('span', 'boolean-dim', 'inputs and outputs left out: the map its gates make'));
    this.bodyEl.appendChild(head);
    const hasPhase = a.symbolic || (a.table ? a.table.some(r => r.phase && !r.phase.isZero()) : !!(a.phase && (a.phase.terms.length || !a.phase.constant.isZero())));

    if (a.affine) {
      const { A, b, isCNOT } = a.affine;
      if (isCNOT && !hasPhase) this._badge('a CNOT circuit: f(x) = A x, linear over 𝔽₂');
      else if (!hasPhase) this._badge('affine: f(x) = A x ⊕ b (X gates make the ⊕ b)');
      this._section('Parity matrix A', 'PQS §4.1 · row i: which inputs output i is the parity of');
      this._parityTable(A, b, xs, ys);
      const lines = A.map((row, i) => `${ys[i]} = ${parityText(row.reduce((m, v, j) => m | (v << j), 0), xs)}${b[i] ? ' ⊕ 1' : ''}`);
      this.bodyEl.appendChild(el('div', 'boolean-formulas', lines.join('\n')));
      const btn = el('button', 'boolean-btn', 'Synthesise as CNOTs');
      btn.title = 'A new circuit of CNOTs (and X gates) with this parity matrix, by Gaussian elimination over 𝔽₂ (PQS §4.1.3, Algorithm 1)' + (hasPhase ? ' — the parity part only: the phases are left out' : '');
      btn.addEventListener('click', () => this._synthesise(A, b));
      const row = el('div', 'boolean-actions'); row.append(btn);
      if (hasPhase) row.append(el('span', 'boolean-dim', 'the parity part only: the phase gates are left out'));
      this.bodyEl.appendChild(row);
    } else {
      this._note('f is not affine (it has a Toffoli or a controlled swap), so it has no parity matrix: it is read from its truth table below.');
    }

    if (a.affine && hasPhase) {
      this._section('Phase polynomial φ(x)', 'PQS §7.1 · a sum of parities of the inputs; a controlled phase uses x·y = ½(x + y − x⊕y)');
      if (a.symbolic || !a.phase) this._note('A phase gate has a symbolic phase, so φ is not written out — give it a value (π/4, …)');
      else {
        const v = j => `x_{${qubits[j]}}`;
        const parts = a.phase.terms.map(t => {
          const on = qubits.map((_, j) => j).filter(j => (t.mask >> j) & 1);
          const p = on.length === 1 ? v(on[0]) : `(${on.map(v).join(' \\oplus ')})`;
          const ph = signed(t.phase);
          return { neg: ph.num < 0, s: `${new Phase(Math.abs(ph.num), ph.den).toLatex()}\\,${p}` };
        });
        const c = signed(a.phase.constant);
        if (!c.isZero()) parts.unshift({ neg: c.num < 0, s: new Phase(Math.abs(c.num), c.den).toLatex() });
        const latex = parts.length ? parts.map((t, i) => (t.neg ? '- ' : i ? '+ ' : '') + t.s).join(' ') : '0';
        this.bodyEl.appendChild(tex(`\\varphi(x) = ${latex}`, 'boolean-tex'));
        if (!c.isZero()) this.bodyEl.appendChild(el('div', 'boolean-dim', `the constant ${c.toString()} is a global phase`));
      }
    }

    // the same phase function with ANDs in place of XORs (PQS §10.1.3) — also for a circuit with Toffolis
    if (hasPhase && !a.symbolic) {
      const af = a.table ? andFormOfTable(a.table) : (a.affine && a.phase ? { constant: a.phase.constant.mod2(), terms: andForm(a.phase.terms) } : null);
      if (af) {
        this._section('Phase function as ANDs', 'PQS §10.1.3 · φ(x) as a sum of products of the inputs, using x⊕y = x + y − 2xy · each term is a multiply-controlled phase');
        const v = j => `x_{${qubits[j]}}`;
        const parts = af.terms.map(t => {
          const on = qubits.map((_, j) => j).filter(j => (t.mask >> j) & 1);
          const ph = signed(t.phase);
          return { neg: ph.num < 0, s: `${new Phase(Math.abs(ph.num), ph.den).toLatex()}\\,${on.map(v).join('')}` };
        });
        const c = signed(af.constant);
        if (!c.isZero()) parts.unshift({ neg: c.num < 0, s: new Phase(Math.abs(c.num), c.den).toLatex() });
        const latex = parts.length ? parts.map((t, i) => (t.neg ? '- ' : i ? '+ ' : '') + t.s).join(' ') : '0';
        this.bodyEl.appendChild(tex(`\\varphi(x) = ${latex}`, 'boolean-tex'));
      }
    }

    // a classical oracle |x, y⟩ ↦ |x, y ⊕ f(x)⟩ (PQS Def. 10.3.2), when f is not affine (an affine one has its parity matrix above)
    const orc = !a.affine && !hasPhase ? oracleOf(a.table, n) : null;
    if (orc) {
      this._section('Classical oracle', `PQS §10.3 · |x, y⟩ ↦ |x, y ⊕ f(x)⟩ · x = ${orc.xs.map(j => xs[j]).join(' ')}, left alone · f as an XOR of ANDs (its algebraic normal form)`);
      const v = j => `x_{${qubits[j]}}`;
      const mono = m => m ? qubits.map((_, j) => j).filter(j => (m >> j) & 1).map(v).join('') : '1';
      const lines = orc.targets.map(t => `y_{${qubits[t.q]}} \\mapsto y_{${qubits[t.q]}} \\oplus ${t.anf.map(mono).join(' \\oplus ')}`);
      this.bodyEl.appendChild(tex(lines.join(',\\quad '), 'boolean-tex'));
    }

    // the state it makes, when every input is fixed (the whole circuit only: a selection's inputs are open)
    const sp = circ === this.doc ? subspaceOf(circ, a) : null;
    if (sp) {
      this._section('As a subspace', 'PQS §4.3 · a phase-free state is, up to a number, the sum of |x⟩ over a subspace S of 𝔽₂ⁿ (Thm 4.3.2) · bits q0 first');
      if (sp.why) this._note(`The inputs are fixed, so this is a state, but not a phase-free one: ${sp.why}.`);
      else {
        const vec = v => v.join('');
        const lines = [`S = Span{${sp.basis.map(vec).join(', ') || '∅'}}   (dimension ${sp.basis.length}, ${2 ** sp.basis.length} element${sp.basis.length ? 's' : ''})`];
        if (sp.elements) lines.push(`  = {${sp.elements.join(', ')}}`);
        lines.push(`Z-X normal form: ${sp.basis.length} Z spider${sp.basis.length === 1 ? '' : 's'}, one per basis vector of S (Def. 4.3.1)`);
        lines.push(`S⊥ = Span{${sp.perp.map(vec).join(', ') || '∅'}}: the X-Z normal form (Def. 4.3.7), whose parity checks are`);
        for (const w of sp.perp) lines.push(`  ${parityText(w.reduce((m, v, j) => m | (v << j), 0), xs)} = 0`);
        if (!sp.perp.length) lines.push('  none: S is all of 𝔽₂ⁿ');
        this.bodyEl.appendChild(el('div', 'boolean-formulas', lines.join('\n')));
        const btn = el('button', 'boolean-btn', 'Draw the Z-X normal form');
        btn.title = 'A new diagram: a Z spider for each basis vector of S, joined to the X spider on each output where the vector has a 1 (PQS Def. 4.3.1) — equal to the state up to a number';
        btn.addEventListener('click', () => this._drawNormalForm(sp.basis, n));
        const row = el('div', 'boolean-actions'); row.append(btn); this.bodyEl.appendChild(row);
      }
    }

    this._section('Truth table', `PQS §10.3 · x ↦ f(x)${hasPhase ? ', and the phase φ(x)' : ''} · bits ${xs.join(' ')}`);
    if (!a.table || n > MAX_TABLE) this._note(`${n} qubits: ${1 << n} rows — written out up to ${MAX_TABLE} qubits`);
    else this._truthTable(a.table, n, hasPhase);
  }

  _note(text) { this.bodyEl.appendChild(el('div', 'boolean-note', text)); }
  _badge(text) { this.bodyEl.appendChild(el('div', 'boolean-badge', text)); }
  _section(title, sub) { const s = el('div', 'boolean-section'); s.append(el('span', '', title), el('span', 'boolean-dim', sub)); this.bodyEl.appendChild(s); }

  _parityTable(A, b, xs, ys) {
    const t = el('table', 'boolean-table');
    const hr = el('tr'); hr.appendChild(el('th'));
    xs.forEach(x => hr.appendChild(el('th', '', x)));
    if (b.some(Boolean)) hr.appendChild(el('th', 'boolean-b', '⊕'));
    t.appendChild(hr);
    A.forEach((row, i) => {
      const tr = el('tr'); tr.appendChild(el('th', '', ys[i]));
      row.forEach(v => tr.appendChild(el('td', v ? 'one' : 'zero', String(v))));
      if (b.some(Boolean)) tr.appendChild(el('td', `boolean-b ${b[i] ? 'one' : 'zero'}`, String(b[i])));
      t.appendChild(tr);
    });
    const w = el('div', 'boolean-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
  }

  _truthTable(table, n, hasPhase) {
    const bits = v => Array.from({ length: n }, (_, q) => (v >> q) & 1).join('');   // x₀ first, as the wires go down
    const t = el('table', 'boolean-table boolean-truth');
    const hr = el('tr'); ['x', 'f(x)'].forEach(h => hr.appendChild(el('th', '', h)));
    if (hasPhase) hr.appendChild(el('th', '', 'phase φ(x)'));
    t.appendChild(hr);
    const rows = [...table].sort((u, v) => (bits(u.x) < bits(v.x) ? -1 : 1));
    for (const r of rows) {
      const tr = el('tr', r.y !== r.x ? 'moved' : '');
      tr.append(el('td', 'mono', bits(r.x)), el('td', 'mono', bits(r.y)));
      if (hasPhase) tr.appendChild(el('td', 'mono', r.phase ? signed(r.phase).toString() : '?'));
      t.appendChild(tr);
    }
    const w = el('div', 'boolean-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
  }

  /** A new circuit of CNOTs (and X gates) with this parity matrix, opened beside this panel. */
  _synthesise(A, b) {
    const s = synthesise(A, b);
    if (s.why) { this._note(s.why); return; }
    const c = DocumentStore.add(CircuitDocument.fresh(`${this.doc.name} · from its parity matrix`, A.length));
    c._edit(() => { c.columns = s.columns; });
    c._undoStack = [];
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
  }

  /** The Z-X normal form of S, as a new diagram opened beside this panel. */
  _drawNormalForm(basis, n) {
    const d = DocumentStore.add(new DiagramDocument(`${this.doc.name} · Z-X normal form`));
    zxNormalForm(d, basis, n);
    d.commit();
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Diagram Editor', docId: d.id, owner: this } }));
  }

  onResize() {}
  destroy() {
    window.removeEventListener('qpp:selection', this._onSelection);
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

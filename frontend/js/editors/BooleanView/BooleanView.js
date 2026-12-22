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
 *   · when every phase is a multiple of π/4, the gadgets as PQS §11.2–11.3 reads
 *     them (js/core/SpiderNest.js): the T-count as written, whether they are
 *     3-even (a Clifford: a spider nest) or strongly 3-even (the identity), the
 *     indicator polynomial and its degree, and Reed–Muller decoding: the fewest
 *     π/4 gadgets equal to these up to a Clifford, with a button that builds it
 * Any other gate (H, a rotation, a measurement) is named, and nothing is shown.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { fillDocSelect } from '../../../core/js/ui/DocPicker.js';
import CircuitDocument, { subCircuit } from '../CircuitEditor/CircuitDocument.js';
import { analyse, synthesise, parityText, subspaceOf, andForm, andFormOfTable, oracleOf } from '../../core/BooleanCircuit.js';
import DiagramDocument from '../DiagramEditor/DiagramDocument.js';
import DiagramNode, { NODE_TYPES } from '../DiagramEditor/DiagramNode.js';
import DiagramWire from '../DiagramEditor/DiagramWire.js';
import Phase from '../../core/Phase.js';
import { gadgetsOf, threeEven, stronglyThreeEven, indicatorANF, decode, reduce, MAX_DECODE } from '../../core/SpiderNest.js';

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
      const btn = el('button', 'boolean-btn', 'Synthesize as CNOTs');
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

    // π/4 gadgets as spider nests (PQS §11.2–11.3)
    if (a.affine && a.phase && !a.symbolic) this._spiderNests(a, n, xs, circ === this.doc);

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
  /** The phase polynomial's π/4 gadgets: 3-even, strongly 3-even, the indicator polynomial, Reed–Muller decoding. */
  _spiderNests(a, n, xs, whole) {
    const g = gadgetsOf(a.phase.terms);
    if (!g || !g.odd.length) return;
    this._section('π/4 gadgets and spider nests', 'PQS §11.2–11.3 · one π/4 phase gadget per parity with an odd multiple of π/4: each costs a T');
    const k = g.odd.length, lines = [];
    lines.push(`${k} gadget${k === 1 ? '' : 's'}, so a T-count of ${k} as written: ${g.odd.map(m => parityText(m, xs)).join(',  ')}`);
    const te = threeEven(g.odd, n), ste = stronglyThreeEven(g.counts, n);
    if (ste.ok) lines.push('strongly 3-even (each gadget counted as often as π/4 goes into its phase): the phases are the identity (Prop. 11.2.3)');
    else if (te.ok) lines.push('3-even: together the gadgets are a Clifford — a spider nest (Cor. 11.2.4, Thm 11.2.10)');
    else {
      const w = te.where.map(i => xs[i]), why = w.length === 1 ? `${w[0]} is in an odd number of them` : `an odd number of them contain all of ${w.join(', ')}`;
      lines.push(`not 3-even (${why}), so not a Clifford (Thm 11.2.10)`);
    }
    const f = indicatorANF(g.odd, n), y = q => `y${sub(q)}`;
    const mono = m => (m ? [...Array(n).keys()].filter(q => (m >> q) & 1).map(y).join('') : '1');
    lines.push(`indicator polynomial f(y) = ${f.monomials.length ? f.monomials.map(mono).join(' ⊕ ') : '0'}${f.degree >= 0 ? `   (degree ${f.degree}; a spider nest has degree at most n − 4 = ${n - 4}, Lemma 11.2.9)` : ''}`);
    this.bodyEl.appendChild(el('div', 'boolean-formulas', lines.join('\n')));
    if (n < 4) { this._note('No spider nest fits on fewer than four qubits, so up to a Clifford these gadgets cannot be fewer (§11.3.1).'); return; }
    const dec = decode(g.odd, n);
    if (!dec) { this._note(`Reed–Muller decoding is tried exhaustively up to ${MAX_DECODE} qubits.`); return; }
    if (dec.weight >= k) { this._note(`Reed–Muller decoding (§11.3.1): no degree-${n - 4} polynomial g makes f ⊕ g smaller, so ${k} is the fewest π/4 gadgets, up to a Clifford.`); return; }
    this._note(`Reed–Muller decoding (§11.3.1): adding the spider nest g that is closest to f leaves f ⊕ g, ${dec.weight} gadget${dec.weight === 1 ? '' : 's'} instead of ${k}: ${dec.masks.map(m => parityText(m, xs)).join(',  ')}. The rest is a Clifford.`);
    if (!whole) { this._note('Select the whole circuit to build it.'); return; }
    const btn = el('button', 'boolean-btn', `Build it with ${dec.weight} T gate${dec.weight === 1 ? '' : 's'}`);
    btn.title = 'A new circuit: the gadgets of f ⊕ g (each a CNOT ladder and a T), the diagonal Clifford that makes up the difference (S gates and CZs), and the parity matrix — the same map up to a global phase';
    btn.addEventListener('click', () => {
      const r = reduce(g.counts, dec.masks, a.affine.A, a.affine.b, n);
      if (r.why) { this._note(r.why); return; }
      const c = DocumentStore.add(CircuitDocument.fresh(`${this.doc.name} · ${dec.weight} T gates`, n));
      c.tensorOrder = this.doc.tensorOrder;
      c._edit(() => { c.columns = r.columns; });
      c._undoStack = [];
      window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
    });
    const row = el('div', 'boolean-actions'); row.append(btn); this.bodyEl.appendChild(row);
  }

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

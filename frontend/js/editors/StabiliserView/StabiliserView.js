/**
 * StabiliserView — a Clifford circuit as Picturing Quantum Software reads it
 * (ch. 6; js/core/Stabiliser.js).
 *
 * Linked to a circuit (or the gates selected in it):
 *   · with every input fixed (|0⟩, |1⟩, |+⟩, |−⟩, |±i⟩): the stabilisers of the
 *     state it makes, as the tableau gives them and row-reduced (PQS §6.1, §6.3)
 *   · otherwise: its tableau, where it sends each X_q and Z_q, U X_q U† and
 *     U Z_q U† (PQS §6.4); and a Pauli string pushed through it, U P U†
 *   · folded away, “As bit strings”: Paulis as PQS's (z⃗ | x⃗) and the circuit
 *     as its symplectic matrix over 𝔽₂, checked to be symplectic (PQS §6.4.3–6.4.4)
 * A gate that is not Clifford (T, a rotation, a Toffoli, a measurement) is named,
 * and a unitary that is not Clifford is checked for level 3 of the Clifford
 * hierarchy: does it send every Pauli to a Clifford (PQS §6.5)?
 */
import DocumentStore from '../DocumentStore.js';
import { fillDocSelect } from '../../ui/DocPicker.js';
import { subCircuit } from '../CircuitEditor/CircuitDocument.js';
import { tableauOf, stabilisersOf, push, parsePauli, pauliText, bitText, symplecticOf, isSymplectic, levelThree } from '../../core/Stabiliser.js';

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = k => String(k).split('').map(d => SUBS[d]).join('');

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export default class StabiliserView {
  static get typeName() { return 'Stabiliser View'; }
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.el = el('div', 'stabiliser-view');
    containerEl.appendChild(this.el);
    const bar = el('div', 'stabiliser-bar');
    this.selectEl = el('select', 'editor-type-select');
    this.selectEl.addEventListener('change', () => this._link(this.selectEl.value || null));
    this.selNoteEl = el('span', 'stabiliser-dim');
    this.wholeBtn = el('button', 'stabiliser-btn', 'Whole circuit');
    this.wholeBtn.hidden = true;
    this.wholeBtn.addEventListener('click', () => { this.whole = !this.whole; this.render(); });
    bar.append(el('span', 'stabiliser-dim', 'Linked to:'), this.selectEl, this.selNoteEl, this.wholeBtn);
    this.bodyEl = el('div', 'stabiliser-body');
    this.el.append(bar, this.bodyEl);
    this.pauli = st.pauli || '';
    this.bitsOpen = !!st.bits;

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this._onSelection = e => {
      if (!this.doc || e.detail.docId !== this.doc.id) return;
      const cells = e.detail.cells || [];
      this.cells = cells.length ? cells : null; this.whole = false;
      this._scheduleRender();
    };
    window.addEventListener('qpp:selection', this._onSelection);
    this.doc = null; this.cells = null; this.whole = false;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null, pauli: this.pauli, ...(this.bitsOpen ? { bits: true } : {}) }; }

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

  _scheduleRender() { cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => this.render()); }

  render() {
    this.bodyEl.innerHTML = '';
    if (!this.doc) { this._note('Link a circuit to see its stabilisers'); this.wholeBtn.hidden = true; this.selNoteEl.textContent = ''; return; }
    let circ = this.doc, qubits = Array.from({ length: circ.nQubits }, (_, q) => q), what = '';
    const selected = this.cells && !this.whole ? subCircuit(this.doc, this.cells) : null;
    if (selected) { circ = selected.circuit; qubits = selected.qubits; what = `Selection: ${selected.gates} gate${selected.gates === 1 ? '' : 's'}`; }
    this.selNoteEl.textContent = what;
    this.wholeBtn.hidden = !this.cells;
    this.wholeBtn.textContent = this.cells && this.whole ? 'Selection' : 'Whole circuit';
    const tab = tableauOf(circ);
    if (tab.why) {
      this._note(`Not a Clifford circuit: ${tab.why}. The Stabiliser View reads circuits of H, S, S†, Paulis, CNOT, CZ, CY and swaps (with anti-controls).`);
      const h = levelThree(circ);
      if (h.why) return;
      this._section('Clifford hierarchy', 'PQS §6.5 · level 1 the Paulis, level 2 the Cliffords; level k sends every Pauli into level k − 1');
      const w = h.witness && `${h.witness[0]}${sub(qubits[Number(h.witness.slice(1))])}`;
      this._note(h.level3
        ? `It is in level 3: conjugating any Pauli string by it gives a Clifford. So it can be applied by gate teleportation with a Clifford correction.`
        : `It is not in level 3: conjugating ${w} by it does not give a Clifford.`);
      return;
    }
    const order = el('div', 'stabiliser-dim', `Pauli strings are written qubit by qubit: ${qubits.map(q => `q${q}`).join(' ')}`);

    // a state: every input fixed (and not a selection: that is a map)
    const st = selected ? { why: 'a selection' } : stabilisersOf(circ);
    if (!st.why) {
      this._head(`A stabiliser state on ${tab.n} qubit${tab.n === 1 ? '' : 's'}`, 'its inputs are fixed; outputs left out');
      this._section('Stabilisers', 'PQS §6.1 · U g U† for each input’s own (|0⟩: Z, |1⟩: −Z, |+⟩: X, |−⟩: −X, |±i⟩: ±Y); the state is the one they all fix');
      this._paulis(st.generators.map(pauliText));
      this._section('Row-reduced', 'the same group, by Gaussian elimination: X parts first, then Z');
      this._paulis(st.reduced.map(pauliText));
      this.bodyEl.appendChild(order);
      const box = this._bits('PQS §6.4.3 · each generator as (z | x) with its sign: Z bits first, then X bits; a Y has both');
      const d = el('div', 'stabiliser-paulis');
      for (const P of st.generators) { const r = el('div', 'mono'); r.textContent = `${pauliText(P).padEnd(tab.n + 3)}  ${bitText(P)}`; d.appendChild(r); }
      box.appendChild(d);
      return;
    }

    this._head(`A Clifford circuit on ${tab.n} qubit${tab.n === 1 ? '' : 's'}`, selected ? 'the selected gates, as a map'
      : st.magic !== undefined ? `q${st.magic} starts in |T⟩, not a stabiliser state: the gates, as a map` : 'an input is open: a map, not a state');
    this._section('Tableau', 'PQS §6.4 · where it sends each Pauli under conjugation, U P U†');
    const t = el('table', 'stabiliser-table');
    for (let j = 0; j < tab.n; j++) for (const [name, P] of [['X', tab.X[j]], ['Z', tab.Z[j]]]) {
      const tr = el('tr');
      tr.append(el('th', '', `${name}${sub(qubits[j])}`), el('td', 'arrow', '↦'), el('td', 'mono', pauliText(P)));
      t.appendChild(tr);
    }
    const w = el('div', 'stabiliser-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
    this.bodyEl.appendChild(order);

    // push a Pauli through
    this._section('Push a Pauli through', 'PQS §6.1.1 · type a Pauli string, such as XZI or −Y');
    const row = el('div', 'stabiliser-push');
    const input = el('input'); input.type = 'text'; input.spellcheck = false; input.value = this.pauli;
    input.placeholder = 'X'.repeat(tab.n).slice(0, tab.n); input.className = 'stabiliser-input';
    const outEl = el('span', 'mono');
    const show = () => {
      this.pauli = input.value;
      if (!input.value.trim()) { outEl.textContent = ''; return; }
      const P = parsePauli(input.value.replace(/−/g, '-'), tab.n);
      outEl.textContent = P ? `↦ ${pauliText(push(tab, P))}` : `a Pauli string of ${tab.n} letters I, X, Y, Z (a sign in front if you like)`;
      outEl.className = P ? 'mono' : 'stabiliser-dim';
    };
    input.addEventListener('input', show);
    row.append(input, outEl); this.bodyEl.appendChild(row);

    // the same, as bit strings and a symplectic matrix (folded away)
    const box = this._bits('PQS §6.4.3–6.4.4 · Paulis as (z | x), Z bits first; the circuit as a matrix of bits');
    const M = symplecticOf(tab);
    const labels = [...qubits.map(q => `Z${sub(q)}`), ...qubits.map(q => `X${sub(q)}`)];
    const mt = el('table', 'stabiliser-table stabiliser-matrix');
    const hr = el('tr'); hr.appendChild(el('th', '', 'Ŝ(U)'));
    for (const l of labels) hr.appendChild(el('th', 'col', l));
    mt.appendChild(hr);
    M.forEach((r, i) => { const tr = el('tr'); tr.appendChild(el('th', '', `${i < tab.n ? 'z' : 'x'}${sub(qubits[i % tab.n])}`)); for (const b of r) tr.appendChild(el('td', b ? 'mono one' : 'mono zero', String(b))); mt.appendChild(tr); });
    const mw = el('div', 'stabiliser-scroll'); mw.appendChild(mt); box.appendChild(mw);
    const sym = isSymplectic(M);
    box.appendChild(el('div', 'stabiliser-dim', `Column Z${sub(qubits[0])} is the bit string of where Z${sub(qubits[0])} goes, and so on. `
      + (sym ? 'It is symplectic, Mᵀ Ω M = Ω (PQS Def. 6.4.6): it keeps which Paulis commute. It forgets the signs, so it knows the circuit only up to a Pauli (Prop. 6.4.7).'
        : 'It is not symplectic, which should not happen for a Clifford circuit.')));
    const bitsEl = el('div', 'mono stabiliser-bitpush');
    box.appendChild(bitsEl);
    const showBits = () => {
      const P = input.value.trim() && parsePauli(input.value.replace(/−/g, '-'), tab.n);
      bitsEl.textContent = P ? `${bitText(P)} ↦ ${bitText(push(tab, P))}` : '';
    };
    input.addEventListener('input', showBits);
    show(); showBits();
  }

  /** A folded section, “As bit strings” (remembered with the workbook); its body. */
  _bits(note) {
    const det = el('details', 'stabiliser-bits');
    det.open = this.bitsOpen;
    det.addEventListener('toggle', () => { this.bitsOpen = det.open; });
    const sum = el('summary', 'stabiliser-section');
    sum.append(el('span', '', 'As bit strings'), el('span', 'stabiliser-dim', note));
    det.appendChild(sum);
    this.bodyEl.appendChild(det);
    return det;
  }

  _note(text) { this.bodyEl.appendChild(el('div', 'stabiliser-note', text)); }
  _head(text, side) { const h = el('div', 'stabiliser-head'); h.append(el('span', '', text), el('span', 'stabiliser-dim', side)); this.bodyEl.appendChild(h); }
  _section(title, sub2) { const s = el('div', 'stabiliser-section'); s.append(el('span', '', title), el('span', 'stabiliser-dim', sub2)); this.bodyEl.appendChild(s); }
  _paulis(list) { const d = el('div', 'stabiliser-paulis'); for (const p of list) d.appendChild(el('div', 'mono', p)); this.bodyEl.appendChild(d); }

  onResize() {}
  destroy() {
    window.removeEventListener('qpp:selection', this._onSelection);
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

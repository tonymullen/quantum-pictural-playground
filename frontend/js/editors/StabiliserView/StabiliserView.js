/**
 * StabiliserView — a Clifford circuit as Picturing Quantum Software reads it
 * (ch. 6; js/core/Stabiliser.js).
 *
 * Linked to a circuit (or the gates selected in it):
 *   · with every input fixed (|0⟩, |1⟩, |+⟩, |−⟩, |±i⟩): the stabilizers of the
 *     state it makes, as the tableau gives them and row-reduced (PQS §6.1, §6.3)
 *   · otherwise: its tableau, where it sends each X_q and Z_q, U X_q U† and
 *     U Z_q U† (PQS §6.4); and a Pauli string pushed through it, U P U†
 *     and what measuring every qubit gives: the exact probabilities (strong
 *     simulation) and, on request, sampled outcomes (weak simulation, PQS §5.4.2)
 *   · with some inputs fixed and the others open: the code it encodes (PQS §12.1.5) — the fixed
 *     inputs' stabilizers pushed through are its generators, X and Z on the open inputs its
 *     logical operators — as ⟦n,k,d⟧, and a button to open it in the Code Editor
 *   · folded away, “As bit strings”: Paulis as PQS's (z⃗ | x⃗) and the circuit
 *     as its symplectic matrix over 𝔽₂, checked to be symplectic (PQS §6.4.3–6.4.4)
 * A gate that is not Clifford (T, a rotation, a Toffoli, a measurement) is named,
 * and a unitary that is not Clifford is checked for level 3 of the Clifford
 * hierarchy: does it send every Pauli to a Clifford (PQS §6.5)?
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { fillDocSelect } from '../../../core/js/ui/DocPicker.js';
import { subCircuit } from '../CircuitEditor/CircuitDocument.js';
import { tableauOf, stabilisersOf, push, parsePauli, pauliText, bitText, symplecticOf, isSymplectic, levelThree, outcomesOf, sampleOutcomes, allOutcomes } from '../../core/Stabiliser.js';
import { readCode, distance } from '../../core/StabiliserCode.js';

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = k => String(k).split('').map(d => SUBS[d]).join('');

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export default class StabiliserView {
  static get typeName() { return 'Stabilizer View'; }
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
    this.shots = [10, 100, 1000].includes(st.shots) ? st.shots : 100;
    this.samples = null;           // the last draw: { key, counts }, not saved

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

  getState() { return { docId: this.doc ? this.doc.id : null, pauli: this.pauli, ...(this.bitsOpen ? { bits: true } : {}), ...(this.shots !== 100 ? { shots: this.shots } : {}) }; }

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
    if (!this.doc) { this._note('Link a circuit to see its stabilizers'); this.wholeBtn.hidden = true; this.selNoteEl.textContent = ''; return; }
    let circ = this.doc, qubits = Array.from({ length: circ.nQubits }, (_, q) => q), what = '';
    const selected = this.cells && !this.whole ? subCircuit(this.doc, this.cells) : null;
    if (selected) { circ = selected.circuit; qubits = selected.qubits; what = `Selection: ${selected.gates} gate${selected.gates === 1 ? '' : 's'}`; }
    this.selNoteEl.textContent = what;
    this.wholeBtn.hidden = !this.cells;
    this.wholeBtn.textContent = this.cells && this.whole ? 'Selection' : 'Whole circuit';
    const tab = tableauOf(circ);
    if (tab.why) {
      this._note(`Not a Clifford circuit: ${tab.why}. The Stabilizer View reads circuits of H, S, S†, Paulis, CNOT, CZ, CY and swaps (with anti-controls).`);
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
      this._head(`A stabilizer state on ${tab.n} qubit${tab.n === 1 ? '' : 's'}`, 'its inputs are fixed; outputs left out');
      this._section('Stabilizers', 'PQS §6.1 · U g U† for each input’s own (|0⟩: Z, |1⟩: −Z, |+⟩: X, |−⟩: −X, |±i⟩: ±Y); the state is the one they all fix');
      this._paulis(st.generators.map(pauliText));
      this._section('Row-reduced', 'the same group, by Gaussian elimination: X parts first, then Z');
      this._paulis(st.reduced.map(pauliText));
      this.bodyEl.appendChild(order);
      this._measure(st, qubits);
      const box = this._bits('PQS §6.4.3 · each generator as (z | x) with its sign: Z bits first, then X bits; a Y has both');
      const d = el('div', 'stabiliser-paulis');
      for (const P of st.generators) { const r = el('div', 'mono'); r.textContent = `${pauliText(P).padEnd(tab.n + 3)}  ${bitText(P)}`; d.appendChild(r); }
      box.appendChild(d);
      return;
    }

    this._head(`A Clifford circuit on ${tab.n} qubit${tab.n === 1 ? '' : 's'}`, selected ? 'the selected gates, as a map'
      : st.magic !== undefined ? `q${st.magic} starts in |T⟩, not a stabilizer state: the gates, as a map` : 'an input is open: a map, not a state');
    this._section('Tableau', 'PQS §6.4 · where it sends each Pauli under conjugation, U P U†');
    const t = el('table', 'stabiliser-table');
    for (let j = 0; j < tab.n; j++) for (const [name, P] of [['X', tab.X[j]], ['Z', tab.Z[j]]]) {
      const tr = el('tr');
      tr.append(el('th', '', `${name}${sub(qubits[j])}`), el('td', 'arrow', '↦'), el('td', 'mono', pauliText(P)));
      t.appendChild(tr);
    }
    const w = el('div', 'stabiliser-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
    this.bodyEl.appendChild(order);
    if (!selected && st.magic === undefined) this._asCode(circ, tab);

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
    const mt = el('table', 'stabilizer-table stabilizer-matrix');
    const hr = el('tr'); hr.appendChild(el('th', '', 'Ŝ(U)'));
    for (const l of labels) hr.appendChild(el('th', 'col', l));
    mt.appendChild(hr);
    M.forEach((r, i) => { const tr = el('tr'); tr.appendChild(el('th', '', `${i < tab.n ? 'z' : 'x'}${sub(qubits[i % tab.n])}`)); for (const b of r) tr.appendChild(el('td', b ? 'mono one' : 'mono zero', String(b))); mt.appendChild(tr); });
    const mw = el('div', 'stabiliser-scroll'); mw.appendChild(mt); box.appendChild(mw);
    const sym = isSymplectic(M);
    box.appendChild(el('div', 'stabiliser-dim', `Column Z${sub(qubits[0])} is the bit string of where Z${sub(qubits[0])} goes, and so on. `
      + (sym ? 'It is symplectic, Mᵀ Ω M = Ω (PQS Def. 6.4.6): it keeps which Paulis commute. It forgets the signs, so it knows the circuit only up to a Pauli (Prop. 6.4.7).'
        : 'It is not symplectic, which should not happen for a Clifford circuit.')));
    const bitsEl = el('div', 'mono stabilizer-bitpush');
    box.appendChild(bitsEl);
    const showBits = () => {
      const P = input.value.trim() && parsePauli(input.value.replace(/−/g, '-'), tab.n);
      bitsEl.textContent = P ? `${bitText(P)} ↦ ${bitText(push(tab, P))}` : '';
    };
    input.addEventListener('input', showBits);
    show(); showBits();
  }

  /**
   * Some inputs fixed, the others open: an encoder (PQS §12.1.5). Its code's generators are the fixed inputs'
   * own stabilizers pushed through; X and Z on each open input, pushed through, are the logical operators.
   */
  _asCode(circ, tab) {
    const n = tab.n, ins = circ.inputs || [];
    const OWN = { '0': 'Z', '1': '-Z', '+': 'X', '-': '-X', '+i': 'Y', '-i': '-Y' };
    const one = (q, letter) => { const neg = letter[0] === '-', L = letter.replace('-', ''); return parsePauli((neg ? '-' : '') + 'I'.repeat(q) + L + 'I'.repeat(n - q - 1), n); };
    const fixed = [...Array(n).keys()].filter(q => OWN[ins[q] || 'open']), open = [...Array(n).keys()].filter(q => (ins[q] || 'open') === 'open');
    if (!fixed.length || !open.length) return;
    const text = P => pauliText(P).replace(/^\+/, '');
    const gens = fixed.map(q => text(push(tab, one(q, OWN[ins[q]]))));
    const many = open.length > 1;
    const logicals = open.flatMap((q, i) => [`X${many ? i + 1 : ''} = ${text(push(tab, one(q, 'X')))}`, `Z${many ? i + 1 : ''} = ${text(push(tab, one(q, 'Z')))}`]);
    const r = readCode({ gens: gens.join('\n'), logicals: logicals.join('\n') });
    if (!r.code || !r.code.ok) return;
    const d = distance(r.code);
    this._section('As a code', 'PQS §12.1.5 · with some inputs fixed, the circuit is an encoder: the logical qubits come in on the open inputs');
    const row = el('div', 'stabiliser-push');
    const b = el('button', 'stabiliser-btn', 'Open in the Code Editor');
    b.addEventListener('click', () => window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Code Editor', state: { gens: gens.join('\n'), logicals: logicals.join('\n') }, owner: this } })));
    row.append(el('span', 'mono', `⟦${n},${r.code.k},${d.d ?? (d.atLeast ? `≥${d.atLeast}` : '?')}⟧`),
      el('span', 'stabiliser-dim', `its ${fixed.length} fixed input${fixed.length === 1 ? '' : 's'} give the generators, and X and Z on ${open.map(q => `q${q}`).join(', ')} the logical operators`), b);
    this.bodyEl.appendChild(row);
  }

  /**
   * Measuring every qubit (PQS §5.4.2). Strong simulation: the parities A x = b the
   * outcomes obey, all 2^r outcomes equally likely, and each qubit's marginal.
   * Weak simulation: draw outcomes as Prop. 5.4.10 does, counts beside the exact values.
   */
  _measure(st, qubits) {
    const out = outcomesOf(st), n = st.n, key = st.generators.map(pauliText).join();
    if (this.samples && this.samples.key !== key) this.samples = null;
    const frac = c => c === 1 ? '1' : `1/${c}`;
    this._section('Measuring every qubit', 'PQS §5.4.2 · strong simulation computes the probabilities; weak simulation samples outcomes');
    const xs = qubits.map(q => `x${sub(q)}`);
    const eqs = out.parities.map(({ a, b }) => `${a.map((v, q) => v ? xs[q] : null).filter(Boolean).join(' ⊕ ')} = ${b}`);
    const d = el('div', 'stabiliser-paulis');
    for (const e of eqs) d.appendChild(el('div', 'mono', e));
    this.bodyEl.appendChild(d);
    this.bodyEl.appendChild(el('div', 'stabiliser-dim', (eqs.length
      ? `Each stabilizer with no X part, ±Z on some qubits, fixes the parity of those bits: + even, − odd. ` : 'No stabilizer is made of Zs alone, so nothing constrains the outcome. ')
      + `The outcome x${sub(qubits[0])}…x${sub(qubits[n - 1])} is one of the ${out.count} bit string${out.count === 1 ? '' : 's'} that solve ${eqs.length ? 'these' : 'no equations'}, `
      + `each with probability ${frac(out.count)}.`));
    const half = out.marginal.map((m, q) => `P(x${sub(qubits[q])} = 1) = ${m === 0.5 ? '½' : m}`);
    this.bodyEl.appendChild(el('div', 'mono stabilizer-marginals', half.join('   ')));

    const row = el('div', 'stabiliser-push');
    const btn = el('button', 'stabiliser-btn', 'Sample outcomes');
    const pick = el('select', 'stabiliser-shots');
    for (const k of [10, 100, 1000]) { const o = el('option', '', `${k} shots`); o.value = k; pick.appendChild(o); }
    pick.value = String(this.shots);
    pick.addEventListener('change', () => { this.shots = Number(pick.value); });
    btn.addEventListener('click', () => {
      const counts = {};
      for (const x of sampleOutcomes(out, this.shots)) counts[x] = (counts[x] || 0) + 1;
      this.samples = { key, counts, shots: this.shots };
      this.render();
    });
    row.append(btn, pick);
    if (this.samples) {
      const clear = el('button', 'stabiliser-btn', 'Clear');
      clear.addEventListener('click', () => { this.samples = null; this.render(); });
      row.appendChild(clear);
    }
    this.bodyEl.appendChild(row);

    const all = allOutcomes(out);
    const S = this.samples;
    const list = all || (S ? Object.keys(S.counts).sort() : []);
    if (!list.length) { this.bodyEl.appendChild(el('div', 'stabiliser-dim', `Too many outcomes to list; sample some to see which come up.`)); return; }
    const t = el('table', 'stabilizer-table stabilizer-outcomes');
    const hr = el('tr');
    hr.append(el('th', 'col', 'outcome'), el('th', 'col', 'probability'));
    if (S) hr.append(el('th', 'col', `count of ${S.shots}`), el('th', 'col', 'frequency'));
    t.appendChild(hr);
    for (const x of list) {
      const tr = el('tr');
      tr.append(el('td', 'mono', `|${x}⟩`), el('td', 'mono', frac(out.count)));
      if (S) {
        const c = S.counts[x] || 0;
        const bar = el('td', 'freq');
        const fill = el('span', 'stabiliser-bar-fill'); fill.style.width = `${Math.round(120 * c / S.shots)}px`;
        bar.append(fill, el('span', 'mono', (c / S.shots).toFixed(S.shots >= 1000 ? 3 : 2)));
        tr.append(el('td', 'mono', String(c)), bar);
      }
      t.appendChild(tr);
    }
    const w = el('div', 'stabiliser-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
    if (!all) this.bodyEl.appendChild(el('div', 'stabiliser-dim', `Only the outcomes that came up are listed: there are ${out.count} in all.`));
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

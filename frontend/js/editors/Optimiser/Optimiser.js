/**
 * Optimizer — simplify a circuit as a ZX-diagram and extract a new one
 * (Picturing Quantum Software §3.4, ch. 5 and 11; js/core/ZXOptimise.js).
 *
 * Linked to a circuit, it reads the circuit's gates (Toffolis and controlled
 * phases decomposed into Clifford+T), makes them a graph-like ZX-diagram,
 * simplifies it — spider fusion; and, at the Clifford level, identity
 * removal, local complementation and pivoting — and extracts a circuit again.
 * It shows the gate counts before and after (T gates especially), what the
 * simplification did, and whether the new circuit is the same map as the old
 * (up to a global phase, which it drops). "Open as a new circuit" makes it a
 * circuit of the workbook, beside the original.
 *
 * For a one-qubit Clifford+T circuit it also runs exact synthesis (PQS
 * §11.1.1, Algorithm 5; js/core/ExactSynthesis.js): the matrix over 𝔻[ω] as
 * (1/δᵏ)·(a matrix over ℤ[ω]), each H·Tˡ that lowers the least denominator
 * exponent, and the circuit that comes out, with its T-count.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { fillDocSelect } from '../../../core/js/ui/DocPicker.js';
import CircuitDocument from '../CircuitEditor/CircuitDocument.js';
import { optimise, gatesToColumns } from '../../core/ZXOptimise.js';
import { circuitTensor } from '../../core/CircuitGates.js';
import Tensor from '../../core/Tensor.js';
import { matrixOf, synthesise as exactSynthesis, overDelta, zText } from '../../core/ExactSynthesis.js';

const MAX_CHECK = 8;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = k => (k === 1 ? '' : String(k).split('').map(d => SUP[d]).join(''));          // the two circuits are compared as matrices up to 8 qubits

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export default class Optimiser {
  static get typeName() { return 'Optimizer'; }
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.el = el('div', 'optimiser');
    containerEl.appendChild(this.el);
    const bar = el('div', 'optimiser-bar');
    this.selectEl = el('select', 'editor-type-select');
    this.selectEl.addEventListener('change', () => this._link(this.selectEl.value || null));
    this.levelEl = el('select', 'editor-type-select');
    for (const [v, t] of [['clifford', 'Clifford simplification'], ['fuse', 'Spider fusion only']]) {
      const o = el('option', '', t); o.value = v; this.levelEl.appendChild(o);
    }
    this.levelEl.title = 'Clifford simplification: spider fusion, identity removal, local complementation and pivoting (PQS §5.2). Spider fusion only: just merge neighboring spiders';
    this.level = st.level === 'fuse' ? 'fuse' : 'clifford';
    this.levelEl.value = this.level;
    this.levelEl.addEventListener('change', () => { this.level = this.levelEl.value; this.render(); });
    bar.append(el('span', 'optimiser-dim', 'Linked to:'), this.selectEl, el('span', 'optimiser-dim', 'Simplify by'), this.levelEl);
    this.bodyEl = el('div', 'optimiser-body');
    this.el.append(bar, this.bodyEl);

    this._onStore = () => this._refreshSelect();
    DocumentStore.onListChange(this._onStore);
    this._onDocChange = () => this._scheduleRender();
    this.doc = null;
    const start = (st.docId && DocumentStore.get(st.docId)) || DocumentStore.list('circuit')[0];
    this._refreshSelect();
    this._link(start ? start.id : null);
  }

  getState() { return { docId: this.doc ? this.doc.id : null, level: this.level }; }

  _refreshSelect() { fillDocSelect(this.selectEl, this.doc ? this.doc.id : '', { kinds: ['circuit'] }); }

  _link(id) {
    if (this.doc) this.doc.offChange(this._onDocChange);
    const d = id ? DocumentStore.get(id) : null;
    this.doc = d && d.kind === 'circuit' ? d : null;
    if (this.doc) this.doc.onChange(this._onDocChange);
    this.selectEl.value = this.doc ? this.doc.id : '';
    this.render();
  }

  _scheduleRender() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.render(), 120);    // a long circuit is not re-optimized on every keystroke
  }

  render() {
    this.bodyEl.innerHTML = '';
    if (!this.doc) { this._note('Link a circuit to optimize it'); return; }
    const circ = this.doc, n = circ.nQubits;
    if (!circ.columns.some(col => col.some(Boolean))) { this._note('The circuit has no gates yet'); return; }
    let res;
    try { res = optimise(circ, { level: this.level }); } catch (e) { this._note(`Could not optimize it: ${e.message}`); return; }
    if (res.why) { this._note(`Not optimized: ${res.why}. The optimizer reads unitary circuits of H, Pauli, S, T and phase gates (Z(θ), X(θ), Ry(θ) with θ a multiple of π), CNOTs, CZs, controlled phases, Toffolis and swaps.`); return; }
    this.result = res;

    const head = el('div', 'optimiser-head');
    head.append(el('span', '', `${this.doc.name}: simplified as a ZX-diagram, and extracted again`),
      el('span', 'optimiser-dim', 'inputs and outputs kept; the global phase is dropped'));
    this.bodyEl.appendChild(head);

    // the counts, before and after
    const t = el('table', 'optimiser-table');
    const hr = el('tr'); ['', 'gates', 'two-qubit', 'T', 'non-Clifford', 'H'].forEach(h => hr.appendChild(el('th', '', h)));
    t.appendChild(hr);
    const row = (label, c, ref) => {
      const tr = el('tr'); tr.appendChild(el('th', '', label));
      for (const k of ['total', 'twoQubit', 't', 'nonClifford', 'h']) {
        const cls = ref ? (c[k] < ref[k] ? 'down' : c[k] > ref[k] ? 'up' : '') : '';
        tr.appendChild(el('td', cls, String(c[k])));
      }
      t.appendChild(tr);
    };
    row('before', res.before); row('after', res.after, res.before);
    const w = el('div', 'optimiser-scroll'); w.appendChild(t); this.bodyEl.appendChild(w);
    this.bodyEl.appendChild(el('div', 'optimiser-dim', 'before: the circuit as read — a Toffoli as seven T gates and CNOTs, a controlled phase as two CNOTs and three phases'));

    // what the simplification did
    const s = res.stats, did = [];
    if (s.fused) did.push(`${s.fused} spider fusion${s.fused === 1 ? '' : 's'}`);
    if (s.identities) did.push(`${s.identities} identit${s.identities === 1 ? 'y' : 'ies'} removed`);
    if (s.lcomp) did.push(`${s.lcomp} local complementation${s.lcomp === 1 ? '' : 's'}`);
    if (s.pivot) did.push(`${s.pivot} pivot${s.pivot === 1 ? '' : 's'}`);
    this._section('Simplification', 'PQS §5.2');
    this._note(`${did.length ? did.join(', ') : 'nothing to simplify'}; ${res.spiders} spider${res.spiders === 1 ? '' : 's'} left, and a circuit extracted from them (PQS §3.4): phases as Z(α) gates, Hadamard edges as CZs, Gaussian elimination over 𝔽₂ as CNOTs.`);

    // is it the same map?
    const out = { ...circ, inputs: Array(n).fill('open'), outputs: Array(n).fill('open') };
    const columns = gatesToColumns(res.gates, n);
    if (n <= MAX_CHECK) {
      const A = circuitTensor({ ...out, columns: circ.columns }), B = circuitTensor({ ...out, columns });
      const same = A && B && Tensor.equalUpToPhase(A, B, 1e-8).equal;
      this.bodyEl.appendChild(el('div', same ? 'optimiser-badge' : 'optimizer-badge bad',
        same ? 'the same map as the original, up to a global phase' : 'NOT the same map as the original — please report this circuit'));
    } else this._note(`Not compared as matrices: more than ${MAX_CHECK} qubits.`);

    const btn = el('button', 'optimiser-btn', 'Open as a new circuit');
    btn.title = 'Add the optimized circuit to the workbook, with the original’s inputs and outputs, and open it in a Circuit Editor';
    btn.addEventListener('click', () => this._open(columns));
    const actions = el('div', 'optimiser-actions'); actions.appendChild(btn);
    this.bodyEl.appendChild(actions);
    if (n === 1) this._exact(circ, res);
  }

  /** Exact synthesis of a one-qubit Clifford+T circuit (PQS §11.1.1, Algorithm 5). */
  _exact(circ, res) {
    this._section('Exact synthesis', 'PQS §11.1.1, Algorithm 5 · one qubit, entries in 𝔻[ω], ω = e^(iπ/4), δ = 1 + ω');
    const m = matrixOf(circ);
    if (m.why) { this._note(`Not over 𝔻[ω]: ${m.why}.`); return; }
    const r = exactSynthesis(m.U);
    if (r.why) { this._note(r.why); return; }
    const { k, M } = overDelta(m.U), cells = M.map(row => row.map(zText));
    const w = Math.max(...cells.flat().map(c => c.length));
    const pad = c => c.padEnd(w);
    const pre = k ? `1/δ${sup(k)} · ` : '';
    const lines = [`U = ${pre}( ${pad(cells[0][0])}   ${pad(cells[0][1])} )`, `${' '.repeat(4 + pre.length)}( ${pad(cells[1][0])}   ${pad(cells[1][1])} )`];
    lines.push('', `first column: least denominator exponent ${r.start}`);
    for (const s of r.steps) lines.push(`  H·T${s.l ? sup(s.l) : '⁰'}  →  lde ${s.lde}`);
    if (r.flip) lines.push('  X: the first column is now ωʲ|0⟩');
    if (r.fix) lines.push(`  T${sup(r.fix)}: the second column’s phase evened up`);
    lines.push(`so G_s ⋯ G_1 U = ω${r.phase ? sup(r.phase) : '⁰'} I, and U is G_1† ⋯ G_s† up to a global phase:`);
    const label = { Sdg: 'S†', Tdg: 'T†' };
    lines.push(`  ${r.gates.length ? r.gates.map(g => label[g.gate] || g.gate).join(' ') : '(no gates)'}   —   T-count ${r.tCount}`);
    this.bodyEl.appendChild(el('div', 'optimiser-formulas', lines.join('\n')));
    const columns = r.gates.map(g => [g]);
    const A = circuitTensor({ ...circ, inputs: ['open'], outputs: ['open'] }), B = circuitTensor({ nQubits: 1, inputs: ['open'], outputs: ['open'], columns });
    const same = A && B && Tensor.equalUpToPhase(A, B, 1e-9).equal;
    this.bodyEl.appendChild(el('div', same ? 'optimiser-badge' : 'optimizer-badge bad',
      same ? `the same map, up to a global phase · T-count ${r.tCount} (the ZX route above: ${res.after.t})` : 'NOT the same map — please report this circuit'));
    const btn = el('button', 'optimiser-btn', 'Open the synthesized circuit');
    btn.title = 'Add the circuit Algorithm 5 gives to the workbook and open it in a Circuit Editor';
    btn.addEventListener('click', () => this._open(columns, 'synthesised'));
    const actions = el('div', 'optimiser-actions'); actions.appendChild(btn); this.bodyEl.appendChild(actions);
  }

  _note(text) { this.bodyEl.appendChild(el('div', 'optimiser-note', text)); }
  _section(title, sub) { const s = el('div', 'optimiser-section'); s.append(el('span', '', title), el('span', 'optimiser-dim', sub)); this.bodyEl.appendChild(s); }

  /** The optimized circuit as a document of the workbook, opened beside this panel. */
  _open(columns, what = 'optimised') {
    const src = this.doc, n = src.nQubits;
    const c = DocumentStore.add(CircuitDocument.fresh(`${src.name} · ${what}`, n));
    c.tensorOrder = src.tensorOrder;
    c._edit(() => { c.columns = columns; });
    (src.inputs || []).forEach((s, q) => c.setInput(q, s));
    (src.outputs || []).forEach((s, q) => c.setOutput(q, s));
    c._undoStack = [];
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
  }

  onResize() {}
  destroy() {
    DocumentStore.offListChange(this._onStore);
    if (this.doc) this.doc.offChange(this._onDocChange);
    clearTimeout(this._timer);
    this.el.remove();
  }
}

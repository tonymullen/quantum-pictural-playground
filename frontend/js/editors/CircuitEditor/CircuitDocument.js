/**
 * CircuitDocument — Data model for a quantum circuit (Quirk-style).
 *
 *   nQubits   number of wires; qubit 0 is the leftmost tensor factor
 *   inputs[q]  'open' | '0' | '1' | '+' | '-' | '+i' | '-i' | 'T'
 *              (|±i⟩ = (|0⟩ ± i|1⟩)/√2, Y's eigenstates; |T⟩ = (|0⟩ + e^{iπ/4}|1⟩)/√2, the
 *              magic state of PQS §3.3.1, normalized)
 *   outputs[q] 'open' | '0' | '1' | '+' | '-' | 'discard'   (fixed = post-selected effect; ⏚)
 *   columns[t][q]  Cell | null,  Cell = { gate, param? }
 *       gate ∈ CircuitGates.GATES ids ('H','X','Y','Z','S','Sdg','T','Tdg','P','XP','RY','BOX')
 *              or 'ctrl' (•), 'actrl' (∘), 'swap' (×), 'measure' (after it the wire is classical),
 *              'id' (the identity: a placeholder that does nothing)
 *       param: phase string for 'P' / 'XP', e.g. "π/8" or a symbol "α"; the angle for 'RY' (also radians, "0.927");
 *              the name for 'BOX' (a named box: "U", "f†", …)
 *
 *   bookmarks  step boundaries [0 … columns.length] marked π_n: the state after
 *              the first n steps (0: the inputs). A bookmark keeps its place
 *              among the steps as steps are inserted or removed.
 *   shownBookmark  the bookmark whose state the views show (null: the whole circuit)
 *   groups     [{ id, start, end, q0, q1, label, collapsed }]: consecutive
 *              steps start…end, on qubits q0…q1, drawn as one labeled gate
 *              when collapsed. Only the drawing: the circuit means the same.
 *              Groups do not overlap; a group keeps its steps as steps come
 *              and go. Beside a group (on its steps, off its qubits):
 *                · a control on every one of its steps controls the group —
 *                  each of its gates (controlGroup)
 *                · any other cell runs alongside it (placeBesideGroup)
 *
 *   registers  [{ id, q0, q1, label }]: adjacent wires q0…q1 named as one register,
 *              drawn as a labeled box round them (its readout: the probability of each
 *              value). Registers do not overlap. Only the drawing and the readout.
 *   slices     [{ id, start, end, label }]: consecutive steps start…end highlighted
 *              as one layer; selecting one shows its matrix, step by step, in the
 *              Numbers Editor. A slice keeps its steps as steps come and go.
 *
 *   fromDiagram  the id of the diagram this circuit is a reading of (DiagramCircuitLink), or null;
 *   reading      how it is read: 'drawn' | 'taut' | 'correct' (DiagramToCircuit.READINGS)
 *
 * Same document interface as DiagramDocument: onChange/offChange, undo/redo,
 * toIR(), generateDirac(). All edits go through methods that record an undo
 * step and notify listeners. Empty columns are removed automatically.
 */
import circuitToIR from '../../core/CircuitToIR.js';
import circuitToDirac from '../../core/CircuitToDirac.js';
import diagramToIR from '../../core/DiagramToIR.js';
import { GATES, CONTROL, ANTI_CONTROL, SWAP, MEASURE, IDENTITY, isMixedCircuit } from '../../core/CircuitGates.js';
import DiagramDocument from '../DiagramEditor/DiagramDocument.js';
import irToDiagram from './IRToDiagram.js';
import { processToDirac } from '../../core/ProcessDirac.js';

let _circId = 0;
const STATES = ['open', '0', '1', '+', '-', '+i', '-i', 'T'];
const OUTPUTS = ['open', '0', '1', '+', '-', 'discard'];
/** Every gate id a cell can hold (gates, controls, swap, measure). */
export const CELL_IDS = new Set([...Object.keys(GATES), CONTROL, ANTI_CONTROL, SWAP, MEASURE, IDENTITY]);
export const MAX_QUBITS = 8;

/**
 * Gates made of gates: a group that knows what it is (group.macro = { kind, n })
 * can be rebuilt at another size. Its steps are ordinary gates, so everything
 * that reads a circuit already understands it.
 *   qft   the quantum Fourier transform: H, controlled phases P(π/2^d), then swaps
 *         to reverse the qubits — |x⟩ ↦ (1/√N) Σ_y e^{2πi xy/N} |y⟩, the first
 *         qubit (in the circuit's ⊗ order) the most significant
 *   iqft  its inverse, QFT†: the same steps backwards, the phases negated
 */
export const MACROS = {
  qft: { label: 'QFT', title: 'Quantum Fourier transform' },
  iqft: { label: 'QFT†', title: 'Inverse quantum Fourier transform (QFT†)' },
};

/**
 * The steps of a QFT (or QFT†) on k qubits, as columns of k cells. Position i
 * is the i-th most significant qubit.
 */
export function macroSteps(kind, k) {
  const cols = [];
  const col = () => Array(k).fill(null);
  for (let j = 0; j < k; j++) {
    const h = col(); h[j] = { gate: 'H' }; cols.push(h);
    for (let m = j + 1; m < k; m++) { const c = col(); c[m] = { gate: CONTROL }; c[j] = { gate: 'P', param: `π/${2 ** (m - j)}` }; cols.push(c); }
  }
  for (let j = 0; j < Math.floor(k / 2); j++) { const c = col(); c[j] = { gate: SWAP }; c[k - 1 - j] = { gate: SWAP }; cols.push(c); }
  if (kind === 'qft') return cols;
  // the inverse: backwards, each phase negated (H and swaps are their own inverses)
  return cols.reverse().map(c => c.map(x => (x && x.gate === 'P' ? { ...x, param: `-${x.param}` } : x)));
}

export default class CircuitDocument {
  constructor(name, nQubits = 2) {
    this.id = `circ-${_circId++}`;
    this.kind = 'circuit';
    this.name = name || `Circuit ${_circId}`;
    this.nQubits = nQubits;
    this.inputs = Array(nQubits).fill('open');
    this.outputs = Array(nQubits).fill('open');
    this.columns = [];
    this.bookmarks = [];
    this.shownBookmark = null;
    this.groups = [];
    this.registers = [];
    this.slices = [];
    this.tensorOrder = 'big-endian';   // see IR.TENSOR_ORDERS
    this.controlStyle = 'box';         // how its diagram draws gates with several controls: 'box' or 'hbox' (PQS §10.2)
    this.fromDiagram = null;           // a reading of this diagram (DiagramCircuitLink): it is read again when the diagram changes
    this.reading = 'drawn';
    this._undoStack = [];
    this._redoStack = [];
    this._maxUndo = 100;
    this._listeners = new Set();
  }

  /* ---- Observer ---- */
  onChange(fn) { this._listeners.add(fn); }
  offChange(fn) { this._listeners.delete(fn); }
  /** what: 'view' when only which bookmark is shown changed (the circuit itself did not). */
  _notify(what) { for (const fn of this._listeners) fn(this, what); }

  /* ---- Common document interface ---- */
  toIR() {
    if (!this.isMixed()) return circuitToIR(this);
    // A circuit that measures is a quantum process: its meaning is the doubled diagram it draws
    const d = this.doubledDiagram();
    const g = diagramToIR(d);
    g.diagnostics.push(...d._circuitDiagnostics);    // e.g. a gate on a classical wire
    return g;
  }

  /** Does it measure or discard (a quantum process, drawn in the doubled picture)? */
  isMixed() { return isMixedCircuit(this); }

  /** The doubled PQP diagram of this circuit (a fresh, unregistered document). */
  doubledDiagram() {
    const d = new DiagramDocument(`${this.name} · diagram`);
    d.tensorOrder = this.tensorOrder;
    const ir = circuitToIR({ ...this.toJSON(), id: this.id, tensorOrder: 'big-endian' });
    const { nodes, wires } = irToDiagram(ir);
    d.replaceContents(nodes, wires);
    d._circuitDiagnostics = ir.diagnostics;
    return d;
  }
  generateDirac() {
    if (this.isMixed()) return processToDirac(this.doubledDiagram());   // both notations
    return { ...circuitToDirac(this), ir: null, tensor: null };
  }

  /* ---- Reading ---- */
  cell(t, q) { return (this.columns[t] && this.columns[t][q]) || null; }

  /**
   * The circuit up to bookmark π_at: its first `at` steps, the same inputs,
   * every output open (so with fixed inputs it is the state π_at). A
   * throwaway document: not registered, it uses up no id.
   */
  stateAt(at) {
    const n = Math.max(0, Math.min(at, this.columns.length));
    const c = CircuitDocument.fromJSON({ ...this.toJSON(), columns: this.toJSON().columns.slice(0, n),
      outputs: Array(this.nQubits).fill('open'), bookmarks: [], shownBookmark: null, groups: [] });
    _circId--;
    c.id = `${this.id}-at-${n}`;
    return c;
  }

  /**
   * Steps start…end as a circuit of their own on every wire, each end open (a throwaway,
   * like stateAt): a slice's matrix.
   */
  stepsCircuit(start, end) {
    const j = this.toJSON();
    const c = CircuitDocument.fromJSON({ ...j, columns: j.columns.slice(start, end + 1), inputs: Array(this.nQubits).fill('open'),
      outputs: Array(this.nQubits).fill('open'), bookmarks: [], shownBookmark: null, groups: [], registers: [], slices: [] });
    _circId--;
    c.id = `${this.id}-steps-${start}-${end}`;
    return c;
  }

  /* ---- Bookmarks ---- */

  /** Bookmark the boundary `at` (after step at; 0 = the inputs) and show it. */
  addBookmark(at) {
    at = Math.max(0, Math.min(at, this.columns.length));
    if (!this.bookmarks.includes(at)) this._edit(() => { this.bookmarks = [...this.bookmarks, at].sort((a, b) => a - b); });
    this.showBookmark(at);
    return at;
  }

  /** Move a bookmark to another boundary (onto another one: they merge). */
  moveBookmark(from, to) {
    to = Math.max(0, Math.min(to, this.columns.length));
    if (!this.bookmarks.includes(from) || from === to) return from;
    const shown = this.shownBookmark === from;
    this._edit(() => {
      this.bookmarks = [...new Set(this.bookmarks.map(b => (b === from ? to : b)))].sort((a, b) => a - b);
      if (shown || this.shownBookmark === to) this.shownBookmark = to;
    });
    return to;
  }

  removeBookmark(at) {
    if (!this.bookmarks.includes(at)) return;
    this._edit(() => {
      this.bookmarks = this.bookmarks.filter(b => b !== at);
      if (this.shownBookmark === at) this.shownBookmark = null;
    });
  }

  /* ---- Groups ---- */

  /** The group a step is in, or null. */
  groupAt(t) { return this.groups.find(g => g.start <= t && t <= g.end) || null; }
  group(id) { return this.groups.find(g => g.id === id) || null; }

  /**
   * Group steps start…end into one gate, collapsed (one undo step). Groups it
   * overlaps are taken into it. @returns the group
   */
  groupSteps(start, end, label) {
    start = Math.max(0, start); end = Math.min(this.columns.length - 1, end);
    if (end < start) return null;
    const hit = this.groups.filter(g => g.end >= start && g.start <= end);
    for (const g of hit) { start = Math.min(start, g.start); end = Math.max(end, g.end); }
    let n = 1;
    while (this.groups.some(g => g.label === `G${n}`)) n++;
    const qs = [];
    for (let t = start; t <= end; t++) this.columns[t].forEach((c, q) => { if (c) qs.push(q); });
    for (const h of hit) qs.push(h.q0, h.q1);
    if (!qs.length) return null;
    const g = { id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, start, end,
      q0: Math.min(...qs), q1: Math.max(...qs),
      label: label || (hit.length === 1 ? hit[0].label : `G${n}`), collapsed: true };
    this._edit(() => { this.groups = [...this.groups.filter(x => !hit.includes(x)), g].sort((a, b) => a.start - b.start); });
    return this.group(g.id);
  }

  ungroup(id) {
    if (!this.group(id)) return;
    this._edit(() => { this.groups = this.groups.filter(g => g.id !== id); });
  }

  renameGroup(id, label) {
    const g = this.group(id);
    if (!g || !label || label === g.label) return;
    this._edit(() => { this.groups = this.groups.map(x => (x.id === id ? { ...x, label } : x)); });
  }

  /** Collapse or expand a group: only the drawing, so not an undo step. */
  setCollapsed(id, collapsed) {
    const g = this.group(id);
    if (!g || g.collapsed === !!collapsed) return;
    this.groups = this.groups.map(x => (x.id === id ? { ...x, collapsed: !!collapsed } : x));
    this._notify('view');
  }

  /** The qubits a group covers: [q0, q1]. */
  groupQubits(g) { return [g.q0, g.q1]; }

  /**
   * The controls on a group: a control (or anti-control) on a qubit off the
   * group's, on every one of its steps. [{ q, anti }]
   */
  groupControls(g) {
    const out = [];
    for (let q = 0; q < this.nQubits; q++) {
      if (q >= g.q0 && q <= g.q1) continue;
      const kinds = new Set();
      for (let t = g.start; t <= g.end; t++) { const c = this.columns[t] && this.columns[t][q]; kinds.add(c ? c.gate : null); }
      if (kinds.size === 1 && (kinds.has(CONTROL) || kinds.has(ANTI_CONTROL))) out.push({ q, anti: kinds.has(ANTI_CONTROL) });
    }
    return out;
  }

  /** The cells beside a group (on its steps, off its qubits) that are not its controls. [{t, q}] */
  groupBeside(g) {
    const ctl = new Set(this.groupControls(g).map(c => c.q)), out = [];
    for (let t = g.start; t <= g.end; t++) (this.columns[t] || []).forEach((c, q) => {
      if (c && (q < g.q0 || q > g.q1) && !ctl.has(q)) out.push({ t, q });
    });
    return out;
  }

  /** A group's own cells and its controls, [{t, q}, …] (not the cells beside it). */
  groupCells(g) {
    const ctl = new Set(this.groupControls(g).map(c => c.q)), out = [];
    for (let t = g.start; t <= g.end; t++) (this.columns[t] || []).forEach((c, q) => {
      if (c && ((q >= g.q0 && q <= g.q1) || ctl.has(q))) out.push({ t, q });
    });
    return out;
  }

  /** Why a control on qubit q could not control group g, or null. */
  _cannotControl(g, q) {
    if (q >= g.q0 && q <= g.q1) return 'That qubit is in the group: expand it to put gates in it';
    for (let t = g.start; t <= g.end; t++) {
      const col = this.columns[t];
      if (col[q]) return `Qubit ${q} already has a gate in the group's steps`;
      if (col.some(c => c && c.gate === MEASURE)) return 'The group measures, and a measurement cannot be controlled';
    }
    if (this.groupBeside(g).length) return 'The gates beside the group would be controlled too: move them out of its steps first';
    return null;
  }

  /**
   * Put a cell beside a group, on qubit q (one undo step), moving it from
   * `from` {t, q} if given. A control or anti-control controls the group:
   * it goes on every one of its steps. Any other gate goes on a step of the
   * group with no control or swap (so it is not controlled by accident).
   * Throws, saying why, when it cannot.
   * @returns {{t:number, q:number}[]} the cells placed
   */
  placeBesideGroup(id, q, cell, from = null) {
    const g = this.group(id);
    if (!g) throw new Error('No such group');
    this._checkQubit(q);
    const isCtl = cell.gate === CONTROL || cell.gate === ANTI_CONTROL;
    if (q >= g.q0 && q <= g.q1) throw new Error('That qubit is in the group: expand it to put gates in it');
    const fromCell = from && this.cell(from.t, from.q);
    const placed = [];
    if (isCtl) {
      const why = this._cannotControl(g, q);
      if (why && !(fromCell && from.q === q && from.t >= g.start && from.t <= g.end)) throw new Error(why);
      this._edit(() => {
        if (fromCell) this.columns[from.t][from.q] = null;
        for (let t = g.start; t <= g.end; t++) { const c = { gate: cell.gate }; this.columns[t][q] = c; placed.push(c); }
      });
    } else {
      const linked = col => col.some(c => c && (c.gate === CONTROL || c.gate === ANTI_CONTROL || c.gate === SWAP));
      let at = -1;
      for (let t = g.start; t <= g.end && at < 0; t++) {
        const col = this.columns[t];
        if ((!col[q] || (fromCell && from.t === t && from.q === q)) && !linked(col)) at = t;
      }
      if (at < 0) throw new Error(this.groupControls(g).length
        ? 'The group is controlled, so a gate beside it would be too: put it before or after the group'
        : `No room beside the group on qubit ${q}: every step of it is taken there, or has a control or swap`);
      const c = { ...cell };
      this._edit(() => {
        if (fromCell) this.columns[from.t][from.q] = null;
        this.columns[at][q] = c; placed.push(c);
      });
    }
    return placed.map(c => this._find(c)).filter(Boolean);
  }

  /** Take a group's control off qubit q (one undo step). */
  uncontrolGroup(id, q) {
    const g = this.group(id);
    if (!g || !this.groupControls(g).some(c => c.q === q)) return;
    this._edit(() => { for (let t = g.start; t <= g.end; t++) this.columns[t][q] = null; });
  }

  /** Move a group's control from qubit `from` to qubit `to` (one undo step). */
  moveGroupControl(id, from, to) {
    const g = this.group(id);
    const c = g && this.groupControls(g).find(x => x.q === from);
    if (!c || from === to) return;
    this._checkQubit(to);
    if (to >= g.q0 && to <= g.q1) throw new Error('That qubit is in the group');
    for (let t = g.start; t <= g.end; t++) if (this.columns[t][to]) throw new Error(`Qubit ${to} already has a gate in the group's steps`);
    this._edit(() => { for (let t = g.start; t <= g.end; t++) { this.columns[t][to] = this.columns[t][from]; this.columns[t][from] = null; } });
  }

  /** Show a bookmark's state in the views (null: the whole circuit). Not an undo step. */
  showBookmark(at) {
    const v = at !== null && at !== undefined && this.bookmarks.includes(at) ? at : null;
    if (v === this.shownBookmark) return;
    this.shownBookmark = v;
    this._notify('view');
  }

  /* ---- Editing (each call is one undo step) ---- */

  /** Put a cell at (step t, qubit q); null clears it. t may be columns.length (a new last step). */
  setCell(t, q, cell) {
    this._checkQubit(q);
    if (cell && !CELL_IDS.has(cell.gate)) throw new Error(`Unknown gate "${cell.gate}"`);
    const placed = cell ? { ...cell } : null;
    this._edit(() => {
      while (this.columns.length <= t) this.columns.push(Array(this.nQubits).fill(null));
      this.columns[t][q] = placed;
    });
    return placed ? this._find(placed) : null;
  }

  /**
   * Insert a new step before t holding one cell (one undo step).
   * @returns {{t:number, q:number}} where the cell ended up
   */
  insertCell(t, q, cell) {
    this._checkQubit(q);
    if (!CELL_IDS.has(cell.gate)) throw new Error(`Unknown gate "${cell.gate}"`);
    const placed = { ...cell };
    this._edit(() => {
      t = Math.max(0, Math.min(t, this.columns.length));
      const col = Array(this.nQubits).fill(null);
      col[q] = placed;
      this.columns.splice(t, 0, col);
    });
    return this._find(placed);
  }

  /**
   * Move a cell (one undo step). `to.insert` puts it in a new step before
   * to.t; otherwise it replaces whatever is at (to.t, to.q).
   * @returns {{t:number, q:number}|null} where the cell ended up
   */
  moveCell(from, to) {
    const cell = this.cell(from.t, from.q);
    if (!cell) return null;
    this._checkQubit(to.q);
    const placed = { ...cell };
    this._edit(() => {
      this.columns[from.t][from.q] = null;
      if (to.insert) {
        const col = Array(this.nQubits).fill(null);
        col[to.q] = placed;
        this.columns.splice(Math.max(0, Math.min(to.t, this.columns.length)), 0, col);
      } else {
        while (this.columns.length <= to.t) this.columns.push(Array(this.nQubits).fill(null));
        this.columns[to.t][to.q] = placed;
      }
    });
    return this._find(placed);
  }

  /** Position of a cell object (by identity), after empty steps were removed. */
  _find(cell) {
    for (let t = 0; t < this.columns.length; t++) {
      const q = this.columns[t].indexOf(cell);
      if (q >= 0) return { t, q };
    }
    return null;
  }

  /** Insert an empty step before t (useful before setCell to place a gate between steps). */
  /**
   * Paste a fragment from copyCells as new steps before step `at`, its top
   * row on qubit `top` (one undo step). One that would hang off the bottom
   * is moved up to fit; qubits are added only when the circuit has fewer
   * than it needs. @returns {{t:number, q:number}[]} where the pasted cells are
   */
  pasteCells(frag, at, top) {
    if (!frag || !frag.steps.length) return [];
    if (frag.height > MAX_QUBITS) throw new Error(`It needs ${frag.height} qubits (at most ${MAX_QUBITS})`);
    top = Math.max(0, Math.min(top, Math.max(this.nQubits, frag.height) - frag.height));
    const placed = [];
    this._edit(() => {
      while (this.nQubits < top + frag.height) {
        this.nQubits++; this.inputs.push('open'); this.outputs.push('open');
        for (const col of this.columns) col.push(null);
      }
      const cols = frag.steps.map(st => {
        const col = Array(this.nQubits).fill(null);
        for (const { dq, cell } of st) { const c = { ...cell }; col[top + dq] = c; placed.push(c); }
        return col;
      });
      this.columns.splice(Math.max(0, Math.min(at, this.columns.length)), 0, ...cols);
      this._pasted = cols;
    });
    // its groups, on the pasted steps — unless it went inside a group already there
    const cols = this._pasted; this._pasted = null;
    let added = 0;
    for (const fg of frag.groups || []) {
      const s = this.columns.indexOf(cols[fg.s0]), e = this.columns.indexOf(cols[fg.s1]);
      if (s < 0 || e < s || this.groups.some(o => o.end >= s && o.start <= e)) continue;
      let n = 1;
      while (this.groups.some(g => g.label === `G${n}`)) n++;
      const label = !fg.macro && this.groups.some(g => g.label === fg.label) ? `${fg.label}′` : fg.label;   // (two QFTs are both QFT)
      this.groups.push({ id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, start: s, end: e,
        q0: top + fg.dq0, q1: top + fg.dq1, label: label || `G${n}`, collapsed: fg.collapsed, ...(fg.macro ? { macro: { ...fg.macro } } : {}) });
      added++;
    }
    if (added) { this.groups.sort((a, b) => a.start - b.start); this._notify(); }
    return placed.map(c => this._find(c)).filter(Boolean);
  }

  /**
   * Move a group (one undo step): its steps to before step `at` (null: they
   * stay), and its gates and controls dq qubits down (up if negative). What
   * is beside it stays put. Throws, saying why, when it cannot.
   * @returns {boolean} whether anything moved
   */
  moveGroup(id, at = null, dq = 0) {
    const g = this.group(id);
    if (!g) throw new Error('No such group');
    const len = g.end - g.start + 1;
    if (at !== null && at >= g.start && at <= g.end + 1) at = null;            // onto itself: no move in time
    if (at !== null) {
      at = Math.max(0, Math.min(at, this.columns.length));
      const other = this.groups.find(o => o !== g && o.start < at && at <= o.end);
      if (other) throw new Error(`Put it before or after the group “${other.label}”, not inside it`);
    }
    const rows = new Set([...Array.from({ length: g.q1 - g.q0 + 1 }, (_, k) => g.q0 + k), ...this.groupControls(g).map(c => c.q)]);
    if (dq) {
      for (const q of rows) if (q + dq < 0 || q + dq >= this.nQubits) throw new Error('There are not enough qubits there');
      for (let t = g.start; t <= g.end; t++) {
        const col = this.columns[t];
        for (const q of rows) if (col[q] && !rows.has(q + dq) && col[q + dq]) throw new Error(`Qubit ${q + dq} already has a gate in the group's steps`);
      }
    }
    if (at === null && !dq) return false;
    this._edit(() => {
      if (dq) {
        for (let t = g.start; t <= g.end; t++) {
          const col = this.columns[t], moving = [...rows].map(q => [q, col[q]]);
          for (const [q] of moving) col[q] = null;
          for (const [q, c] of moving) if (c) col[q + dq] = c;
        }
        g.q0 += dq; g.q1 += dq;
      }
      if (at !== null) {
        const cols = this.columns.splice(g.start, len);
        this.columns.splice(at > g.start ? at - len : at, 0, ...cols);
      }
    });
    return true;
  }

  /** Clear several cells [{t, q}, …] in one undo step. */
  clearCells(cells) {
    const live = cells.filter(({ t, q }) => this.cell(t, q));
    if (!live.length) return;
    this._edit(() => { for (const { t, q } of live) this.columns[t][q] = null; });
  }

  /** Add a qubit (wire) at position q (default: last). */
  addQubit(q = this.nQubits) {
    if (this.nQubits >= MAX_QUBITS) throw new Error(`At most ${MAX_QUBITS} qubits`);
    this._edit(() => {
      this.nQubits++;
      this.inputs.splice(q, 0, 'open');
      this.outputs.splice(q, 0, 'open');
      for (const col of this.columns) col.splice(q, 0, null);
      for (const g of this.groups) { if (g.q0 >= q) g.q0++; if (g.q1 >= q) g.q1++; }
      // a wire added inside a register joins it
      this.registers = this.registers.map(r => ({ ...r, q0: r.q0 >= q ? r.q0 + 1 : r.q0, q1: r.q1 >= q ? r.q1 + 1 : r.q1 }));
    });
  }

  removeQubit(q) {
    this._checkQubit(q);
    this._edit(() => {
      this.nQubits--;
      this.inputs.splice(q, 1);
      this.outputs.splice(q, 1);
      for (const col of this.columns) col.splice(q, 1);
      for (const g of this.groups) { if (g.q0 > q) g.q0--; if (g.q1 >= q) g.q1--; }
      this.registers = this.registers.map(r => ({ ...r, q0: r.q0 > q ? r.q0 - 1 : r.q0, q1: r.q1 >= q ? r.q1 - 1 : r.q1 }));
    });
  }

  /* ---- Registers ---- */

  /** Name wires q0…q1 as a register (they must not be in another one). @returns the register */
  addRegister(q0, q1, label) {
    [q0, q1] = [Math.min(q0, q1), Math.max(q0, q1)];
    this._checkQubit(q0); this._checkQubit(q1);
    if (this.registers.some(r => r.q0 <= q1 && q0 <= r.q1)) throw new Error('Those wires are already in a register: remove it first');
    const used = new Set(this.registers.map(r => r.label));
    const name = label || 'abcdefghijklmnopqrstuvwxyz'.split('').find(c => !used.has(c)) || `r${this.registers.length + 1}`;
    const r = { id: `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, q0, q1, label: name };
    this._edit(() => { this.registers = [...this.registers, r].sort((a, b) => a.q0 - b.q0); });
    return r;
  }
  register(id) { return this.registers.find(r => r.id === id) || null; }
  registerOf(q) { return this.registers.find(r => r.q0 <= q && q <= r.q1) || null; }
  renameRegister(id, label) { if (this.register(id) && label) this._edit(() => { this.registers = this.registers.map(r => (r.id === id ? { ...r, label } : r)); }); }
  removeRegister(id) { if (this.register(id)) this._edit(() => { this.registers = this.registers.filter(r => r.id !== id); }); }

  /* ---- Slices (highlighted layers of steps) ---- */

  /** Highlight steps start…end as a slice. @returns the slice */
  addSlice(start, end = start, label) {
    [start, end] = [Math.min(start, end), Math.max(start, end)];
    if (start < 0 || end >= this.columns.length) throw new Error('A slice covers steps of the circuit');
    const used = new Set(this.slices.map(x => x.label));
    let k = 1; while (used.has(`L${k}`)) k++;
    const x = { id: `slice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, start, end, label: label || `L${k}` };
    this._edit(() => { this.slices = [...this.slices, x].sort((a, b) => a.start - b.start); });
    return x;
  }
  slice(id) { return this.slices.find(x => x.id === id) || null; }
  /** Move or resize a slice to steps start…end. */
  setSliceSteps(id, start, end) {
    [start, end] = [Math.max(0, Math.min(start, end)), Math.min(this.columns.length - 1, Math.max(start, end))];
    const x = this.slice(id);
    if (!x || (x.start === start && x.end === end)) return;
    this._edit(() => { this.slices = this.slices.map(y => (y.id === id ? { ...y, start, end } : y)).sort((a, b) => a.start - b.start); });
  }
  renameSlice(id, label) { if (this.slice(id) && label) this._edit(() => { this.slices = this.slices.map(x => (x.id === id ? { ...x, label } : x)); }); }
  removeSlice(id) { if (this.slice(id)) this._edit(() => { this.slices = this.slices.filter(x => x.id !== id); }); }

  setInput(q, state) { this._checkState(state); this._checkQubit(q); this._edit(() => { this.inputs[q] = state; }); }
  setOutput(q, state) {
    if (!OUTPUTS.includes(state)) throw new Error(`Output must be one of ${OUTPUTS.join(', ')}`);
    this._checkQubit(q); this._edit(() => { this.outputs[q] = state; });
  }

  rename(name) { this._edit(() => { this.name = name; }); }

  /** 'big-endian' (N&C: qubit 0 first factor) or 'little-endian' (Qiskit/Quirk). */
  setTensorOrder(order) {
    if (order !== 'big-endian' && order !== 'little-endian') throw new Error(`Unknown tensor order ${order}`);
    this._edit(() => {
      this.tensorOrder = order;
      // a QFT's most significant qubit is the first in ⊗ order: rebuild them for the new order
      const macros = this.groups.filter(g => g.macro);
      if (macros.length) { this.groups = this.groups.map(g => ({ ...g })); for (const g of this.groups.filter(x => x.macro)) this._rebuildMacro(g, g.macro.n); }
    });
  }

  /** How the diagram draws controlled phase gates the CNOT/CZ form does not cover: 'box' (one box with the
   *  matrix, the default) or 'hbox' (Z spiders on an H-box, PQS (10.14)). The circuit itself does not change. */
  setControlStyle(style) {
    if (style !== 'box' && style !== 'hbox') throw new Error(`Unknown control style ${style}`);
    if (style === this.controlStyle) return;
    this._edit(() => { this.controlStyle = style; });
  }

  /* ---- Gates made of gates (QFT, QFT†) ---- */

  /** Full-width columns for a macro on qubits q0 … q0+k−1, in this circuit's ⊗ order. */
  _macroColumns(kind, q0, k) {
    const little = this.tensorOrder === 'little-endian';
    return macroSteps(kind, k).map(c => {
      const full = Array(this.nQubits).fill(null);
      c.forEach((x, i) => { if (x) full[q0 + (little ? k - 1 - i : i)] = { ...x }; });
      return full;
    });
  }

  /**
   * Insert a QFT or QFT† on k qubits from q0, as new steps before step t: a
   * collapsed group labeled QFT / QFT† that can be resized (one undo step).
   * Adds qubits if it needs more. @returns the group
   */
  insertMacro(kind, t, q0, k) {
    if (!MACROS[kind]) throw new Error(`Unknown gate ${kind}`);
    k = Math.max(1, Math.round(k));
    if (q0 < 0 || q0 + k > MAX_QUBITS) throw new Error(`At most ${MAX_QUBITS} qubits`);
    t = Math.max(0, Math.min(t, this.columns.length));
    const inside = this.groups.find(g => g.start < t && t <= g.end);
    if (inside) throw new Error(`Put it before or after the group “${inside.label}”, not inside it`);
    let cols;
    this._edit(() => {
      while (this.nQubits < q0 + k) { this.nQubits++; this.inputs.push('open'); this.outputs.push('open'); for (const c of this.columns) c.push(null); }
      cols = this._macroColumns(kind, q0, k);
      this.columns.splice(t, 0, ...cols);
    });
    const s = this.columns.indexOf(cols[0]), e = this.columns.indexOf(cols[cols.length - 1]);
    const g = { id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, start: s, end: e, q0, q1: q0 + k - 1,
      label: MACROS[kind].label, collapsed: true, macro: { kind, n: k } };
    this.groups.push(g);
    this.groups.sort((a, b) => a.start - b.start);
    this._notify();
    return this.group(g.id);
  }

  /** Why the QFT group g cannot be k qubits, or null. */
  _cannotResize(g, k) {
    if (!g || !g.macro) return 'That group is not a QFT';
    if (k < 1) return 'It needs at least one qubit';
    if (g.q0 + k > MAX_QUBITS) return `At most ${MAX_QUBITS} qubits`;
    if (this.groupBeside(g).length) return 'Move the gates beside it out of its steps first';
    const ctl = this.groupControls(g).find(c => c.q >= g.q0 && c.q < g.q0 + k);
    if (ctl) return `Qubit ${ctl.q} controls it: it cannot grow over that qubit`;
    return null;
  }

  /** Rebuild a macro group's steps at size k (inside an _edit; this.groups already copied). @returns the change in steps */
  _rebuildMacro(g, k) {
    const ctl = this.groupControls(g);
    while (this.nQubits < g.q0 + k) { this.nQubits++; this.inputs.push('open'); this.outputs.push('open'); for (const c of this.columns) c.push(null); }
    const cols = this._macroColumns(g.macro.kind, g.q0, k);
    for (const c of cols) for (const { q, anti } of ctl) c[q] = { gate: anti ? ANTI_CONTROL : CONTROL };   // its controls stay on every step
    const old = g.end - g.start + 1, delta = cols.length - old;
    this.columns.splice(g.start, old, ...cols);
    for (const o of this.groups) if (o !== g && o.start > g.end) { o.start += delta; o.end += delta; }
    g.end = g.start + cols.length - 1; g.q1 = g.q0 + k - 1; g.macro = { ...g.macro, n: k };
    return delta;
  }

  /** Make the QFT (or QFT†) group `id` k qubits wide (one undo step); throws, saying why, if it cannot. */
  resizeMacro(id, k) {
    k = Math.round(k);
    const g = this.group(id), why = this._cannotResize(g, k);
    if (why) throw new Error(why);
    if (k === g.macro.n) return this.group(id);
    this._edit(() => {
      this.groups = this.groups.map(x => ({ ...x }));
      this._rebuildMacro(this.groups.find(x => x.id === id), k);
    });
    return this.group(id);
  }

  /**
   * The ⊗ order a circuit made in the editor (＋ New) starts with: PQP's
   * (and Nielsen & Chuang's), top wire first, as in PQP equation (5.29).
   * A saved circuit keeps its own order.
   */
  static NEW_ORDER = 'big-endian';

  /** A new, empty circuit as the editor makes one (in NEW_ORDER). */
  static fresh(name, nQubits = 2) {
    const c = new CircuitDocument(name, nQubits);
    c.tensorOrder = CircuitDocument.NEW_ORDER;
    return c;
  }

  /** A new circuit from toJSON() data. */
  static fromJSON(data) {
    const c = new CircuitDocument(data.name, data.nQubits);
    c._restore(data);
    return c;
  }

  /* ---- Undo / Redo ---- */
  toJSON() {
    return { name: this.name, nQubits: this.nQubits, tensorOrder: this.tensorOrder, ...(this.controlStyle === 'hbox' ? { controlStyle: 'hbox' } : {}), inputs: [...this.inputs],
      outputs: [...this.outputs], columns: this.columns.map(c => c.map(x => (x ? { ...x } : null))),
      bookmarks: [...this.bookmarks], shownBookmark: this.shownBookmark, groups: this.groups.map(g => ({ ...g })),
      ...(this.registers.length ? { registers: this.registers.map(r => ({ ...r })) } : {}),
      ...(this.slices.length ? { slices: this.slices.map(x => ({ ...x })) } : {}),
      ...(this.fromDiagram ? { fromDiagram: this.fromDiagram, reading: this.reading } : {}) };
  }
  _restore(data) {
    this.name = data.name; this.nQubits = data.nQubits;
    this.tensorOrder = data.tensorOrder || 'big-endian';
    this.controlStyle = data.controlStyle === 'hbox' ? 'hbox' : 'box';
    this.fromDiagram = data.fromDiagram || null;
    this.reading = data.reading || 'drawn';
    this.inputs = [...data.inputs]; this.outputs = [...data.outputs];
    this.columns = data.columns.map(c => c.map(x => (x ? { ...x } : null)));
    this.bookmarks = (data.bookmarks || []).filter(b => Number.isInteger(b) && b >= 0 && b <= this.columns.length);
    this.shownBookmark = this.bookmarks.includes(data.shownBookmark) ? data.shownBookmark : null;
    this.groups = (data.groups || []).filter(g => g && Number.isInteger(g.start) && Number.isInteger(g.end)
      && g.start >= 0 && g.start <= g.end && g.end < this.columns.length).map(g => {
      const r = { ...g, collapsed: !!g.collapsed };
      if (!Number.isInteger(r.q0) || !Number.isInteger(r.q1)) {        // from before groups had qubits
        const qs = [];
        for (let t = r.start; t <= r.end; t++) this.columns[t].forEach((c, q) => { if (c) qs.push(q); });
        r.q0 = qs.length ? Math.min(...qs) : 0; r.q1 = qs.length ? Math.max(...qs) : 0;
      }
      return r;
    });
    this.registers = (data.registers || []).filter(r => r && Number.isInteger(r.q0) && Number.isInteger(r.q1)
      && r.q0 >= 0 && r.q0 <= r.q1 && r.q1 < this.nQubits).map(r => ({ ...r, label: String(r.label || '') }));
    this.slices = (data.slices || []).filter(x => x && Number.isInteger(x.start) && Number.isInteger(x.end)
      && x.start >= 0 && x.start <= x.end && x.end < this.columns.length).map(x => ({ ...x, label: String(x.label || '') }));
  }
  pushUndo() {
    this._undoStack.push(JSON.stringify(this.toJSON()));
    if (this._undoStack.length > this._maxUndo) this._undoStack.shift();
    this._redoStack = [];
  }
  undo() {
    if (!this._undoStack.length) return false;
    this._redoStack.push(JSON.stringify(this.toJSON()));
    const folded = new Map(this.groups.map(g => [g.id, g.collapsed]));
    this._restore(JSON.parse(this._undoStack.pop()));
    for (const g of this.groups) if (folded.has(g.id)) g.collapsed = folded.get(g.id);   // collapsing is not an edit
    this._notify();
    return true;
  }
  redo() {
    if (!this._redoStack.length) return false;
    this._undoStack.push(JSON.stringify(this.toJSON()));
    const folded = new Map(this.groups.map(g => [g.id, g.collapsed]));
    this._restore(JSON.parse(this._redoStack.pop()));
    for (const g of this.groups) if (folded.has(g.id)) g.collapsed = folded.get(g.id);   // collapsing is not an edit
    this._notify();
    return true;
  }

  /* ---- Internals ---- */
  _edit(fn) {
    this.pushUndo();
    // a bookmark stays just after the step it follows (π_0 stays at the inputs)
    const anchor = b => (b > 0 ? this.columns[b - 1] : null);
    const before = this.bookmarks.map(b => ({ b, after: anchor(b), shown: this.shownBookmark === b }));
    const cols0 = this.columns;
    const groups0 = this.groups;
    const spans = groups0.map(g => cols0.slice(g.start, g.end + 1));
    const slices0 = this.slices, sliceSpans = slices0.map(x => cols0.slice(x.start, x.end + 1));
    fn();
    const kept = this.bookmarks;                       // fn may have set bookmarks itself
    // Drop empty steps (except one just inserted on purpose)
    this.columns = this.columns.filter(c => c.some(Boolean));
    const at = (b, after) => {
      if (b === 0) return 0;
      const i = this.columns.indexOf(after);
      if (i >= 0) return i + 1;
      // its step went: it follows the nearest earlier step still there
      for (let k = cols0.indexOf(after) - 1; k >= 0; k--) { const j = this.columns.indexOf(cols0[k]); if (j >= 0) return j + 1; }
      return 0;
    };
    const untouched = kept.length === before.length && kept.every((b, i) => b === before[i].b);
    if (untouched) {
      const shown = before.find(x => x.shown);
      this.bookmarks = [...new Set(before.map(x => at(x.b, x.after)))].sort((a, b) => a - b);
      if (shown) this.shownBookmark = at(shown.b, shown.after);
    } else {
      // bookmarks set by fn: just keep them on the circuit
      this.bookmarks = [...new Set(kept.map(b => Math.min(b, this.columns.length)))].sort((a, b) => a - b);
    }
    if (!this.bookmarks.includes(this.shownBookmark)) this.shownBookmark = null;
    // a group keeps its steps: from the first of them still there to the last
    if (this.groups === groups0) {
      this.groups = groups0.map((g, i) => {
        const idx = spans[i].map(c => this.columns.indexOf(c)).filter(k => k >= 0);
        return idx.length ? { ...g, start: Math.min(...idx), end: Math.max(...idx) } : null;
      }).filter(Boolean);
    } else this.groups = this.groups.filter(g => g.end < this.columns.length);
    // a group with nothing left on its own qubits is gone (what was beside it stays)
    this.groups = this.groups.filter(g => g.q1 >= g.q0 && g.q0 >= 0 && g.q1 < this.nQubits
      && this.columns.slice(g.start, g.end + 1).some(col => col.some((c, q) => c && q >= g.q0 && q <= g.q1)));
    // a slice keeps its steps too
    if (this.slices === slices0) {
      this.slices = slices0.map((x, i) => {
        const idx = sliceSpans[i].map(c => this.columns.indexOf(c)).filter(k => k >= 0);
        return idx.length ? { ...x, start: Math.min(...idx), end: Math.max(...idx) } : null;
      }).filter(Boolean);
    } else this.slices = this.slices.filter(x => x.start <= x.end && x.end < this.columns.length);
    this.registers = this.registers.filter(r => r.q0 <= r.q1 && r.q0 >= 0 && r.q1 < this.nQubits);
    this._notify();
  }
  _checkQubit(q) {
    if (!Number.isInteger(q) || q < 0 || q >= this.nQubits) throw new Error(`No qubit ${q}`);
  }
  _checkState(s) {
    if (!STATES.includes(s)) throw new Error(`State must be one of ${STATES.join(', ')}`);
  }
}

/**
 * The part of a circuit made of some of its cells [{t, q}, …]: a new,
 * unregistered circuit on just the qubits they touch (in order), its steps
 * the steps they are in, every wire end open. A control, anti-control or
 * swap makes its whole step one gate, so a selected cell in such a step
 * brings the rest of the step with it (a CNOT's target brings its control).
 * @returns {{ circuit: CircuitDocument, qubits: number[], steps: number[], gates: number, grew: boolean }|null}
 */
export function subCircuit(doc, cells) {
  const { pick, grew } = pickCells(doc, cells);
  if (!pick.size) return null;
  const steps = [...pick.keys()].sort((a, b) => a - b);
  const qubits = [...new Set(steps.flatMap(t => [...pick.get(t)]))].sort((a, b) => a - b);
  const sub = new CircuitDocument(`${doc.name} · selection`, qubits.length);
  _circId--;                               // a throwaway: it does not use up a document id
  sub.id = `${doc.id}-selection`;
  sub.tensorOrder = doc.tensorOrder;
  sub.columns = steps.map(t => qubits.map(q => (pick.get(t).has(q) ? { ...doc.columns[t][q] } : null)));
  const gates = steps.reduce((n, t) => n + pick.get(t).size, 0);
  return { circuit: sub, qubits, steps, gates, grew };
}

/**
 * The cells to take for a selection: t → Set of q, the selected cells plus,
 * in a step with a control or swap (one gate), the rest of that step.
 */
function pickCells(doc, cells) {
  const pick = new Map();
  let grew = false;
  for (const { t, q } of cells) {
    const col = doc.columns[t];
    if (!col || !col[q]) continue;
    if (!pick.has(t)) pick.set(t, new Set());
    pick.get(t).add(q);
  }
  for (const [t, qs] of pick) {
    const col = doc.columns[t];
    const linked = col.some(c => c && (c.gate === CONTROL || c.gate === ANTI_CONTROL || c.gate === SWAP));
    if (!linked) continue;
    col.forEach((c, q) => { if (c && c.gate !== MEASURE && c.gate !== IDENTITY && !qs.has(q)) { qs.add(q); grew = true; } });
  }
  return { pick, grew };
}

/**
 * Copy some cells [{t, q}, …] as a fragment to paste: its steps in order (the
 * selected steps, closed up), each a list of { dq, cell } with dq counted
 * from the topmost qubit used; `top` is that qubit in the source circuit.
 * A control or swap brings the rest of its step, as in subCircuit.
 * @returns {{ steps: {dq:number, cell:object}[][], height: number, top: number, count: number }|null}
 */
export function copyCells(doc, cells) {
  const { pick } = pickCells(doc, cells);
  if (!pick.size) return null;
  const ts = [...pick.keys()].sort((a, b) => a - b);
  const top = Math.min(...ts.flatMap(t => [...pick.get(t)]));
  const bottom = Math.max(...ts.flatMap(t => [...pick.get(t)]));
  const steps = ts.map(t => [...pick.get(t)].sort((a, b) => a - b).map(q => ({ dq: q - top, cell: { ...doc.columns[t][q] } })));
  // a group comes too when all of its steps do (as steps of the fragment, rows from its top)
  const groups = doc.groups.filter(g => { for (let t = g.start; t <= g.end; t++) if (!pick.has(t)) return false; return true; })
    .map(g => ({ s0: ts.indexOf(g.start), s1: ts.indexOf(g.end), dq0: g.q0 - top, dq1: g.q1 - top, label: g.label, collapsed: g.collapsed, macro: g.macro ? { ...g.macro } : undefined }))
    .filter(g => g.dq0 >= 0 && g.dq1 <= bottom - top);
  return { steps, height: bottom - top + 1, top, count: steps.reduce((n, st) => n + st.length, 0), groups };
}
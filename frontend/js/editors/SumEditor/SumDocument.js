/**
 * SumDocument — a weighted sum of circuits and diagrams (kind 'sum'): what
 * the Mix & Superpose Editor edits. Users see it as a mix or a superposition.
 *
 *   { kind: 'sum', name, mode: 'mix' | 'superpose',
 *     terms: [{ ref: <document id>, weight: '1/2', auto? }, …],   auto: not typed in (kept uniform)
 *     params: { p: 0.3 },          values for symbolic weights ('p', '1-p')
 *     record: false }              mix only: keep a classical wire naming the term
 *
 * The mode is the meaning, and it is always chosen, never read off the
 * weights (½, ½ makes sense either way):
 *   superpose  add the pictures as they are:  Σ cᵢ Dᵢ   (vectors / linear maps)
 *   mix        double each term, then add:    Σ pᵢ D̂ᵢ  (density matrices / channels)
 * The difference is whether the sum happens before or after doubling: a
 * superposition has the cross terms (coherences) cᵢc̄ⱼ|ψᵢ⟩⟨ψⱼ|, a mixture
 * has none. Terms already in the doubled picture (circuits that measure,
 * diagrams with thick wires) add the same way in both modes.
 *
 * Terms are live references: editing a circuit changes every sum that uses
 * it. A term whose document was deleted reads "missing" (it is kept, so
 * undoing the deletion elsewhere — or reopening — brings it back).
 *
 *   check()         → { ok, pure, kinds, modeMatters, problems, hints, total, … }
 *   evaluate()      → { tensor, kinds } | { tensor: null, reason }
 *                     (kinds null: a plain vector / linear map; else the
 *                     doubled picture in DensityMatrix's pair order)
 *   generateDirac() → { latex, familiar, pqp, info, … }
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { evaluateDiagram } from '../../core/ProcessDirac.js';
import { parseScalarLabel } from '../../core/ScalarLabel.js';
import Tensor from '../../core/Tensor.js';
import C from '../../core/Complex.js';

let _sumId = 0;
const TOL = 1e-9;
export const SUM_MODES = ['mix', 'superpose'];

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

/** Symbols in a weight, other than i, e, π (which are numbers). */
export function weightSymbols(label) {
  const out = new Set();
  for (const m of String(label || '').matchAll(/[\p{L}][\p{L}\d']*/gu)) {
    // "iπ", "2p": split runs of letters that are themselves numbers
    let s = m[0];
    while (s.length) {
      if (s[0] === 'i' || s[0] === 'e' || s[0] === 'π') { s = s.slice(1); continue; }
      const sym = s.match(/^[\p{L}][\d']*/u)[0];
      out.add(sym);
      s = s.slice(sym.length);
    }
  }
  return [...out];
}

/**
 * A weight as a complex number, with params substituted.
 * @returns {{ value: [number, number] } | { missing: string[] } | { bad: true }}
 */
export function weightValue(label, params = {}) {
  const text = String(label ?? '').trim();
  if (!text) return { bad: true };
  const syms = weightSymbols(text);
  const missing = syms.filter(s => typeof params[s] !== 'number' || !isFinite(params[s]));
  if (missing.length) return { missing };
  let t = text;
  for (const s of [...syms].sort((a, b) => b.length - a.length)) {
    const esc = s.replace(/[.*+?^${}()|[\]\\']/g, '\\$&');
    t = t.replace(new RegExp(`(?<![\\p{L}\\d])${esc}(?![\\p{L}\\d'])`, 'gu'), `(${params[s]})`);
  }
  const v = parseScalarLabel(t);
  return v ? { value: v } : { bad: true };
}

/** A pure term's matrix in the doubled picture: entry (pairs) = conj(T[a,a′]) · T[b,b′] (f̂ = f̄ ⊗ f). */
export function liftPure(T, nOut, nIn) {
  const L = Tensor.zeros(1 << (2 * nOut), 1 << (2 * nIn));
  const split = (idx, n) => {          // pair digits (base 4, first wire most significant) → (a, b) bit strings
    let a = 0, b = 0;
    for (let w = n - 1, rest = idx; w >= 0; w--, rest >>= 2) {
      const d = rest & 3, shift = n - 1 - w;
      a |= (d >> 1) << shift; b |= (d & 1) << shift;
    }
    return [a, b];
  };
  for (let r = 0; r < L.rows; r++) {
    const [ra, rb] = split(r, nOut);
    for (let c = 0; c < L.cols; c++) {
      const [ca, cb] = split(c, nIn);
      L.set(r, c, C.mul(C.conj(T.get(ra, ca)), T.get(rb, cb)));
    }
  }
  return L;
}

/** Reverse the wire order of a tensor (big-endian ↔ little-endian), wire by wire with each wire's radix. */
export function reverseWires(T, radixOut, radixIn) {
  const rev = (idx, radix) => {
    const digits = [];
    for (let w = radix.length - 1; w >= 0; w--) { digits[w] = idx % radix[w]; idx = Math.floor(idx / radix[w]); }
    let out = 0;
    for (let w = radix.length - 1; w >= 0; w--) out = out * radix[w] + digits[w];
    return out;
  };
  const R = Tensor.zeros(T.rows, T.cols);
  for (let r = 0; r < T.rows; r++) for (let c = 0; c < T.cols; c++) R.set(rev(r, radixOut), rev(c, radixIn), T.get(r, c));
  return R;
}

/** Uniform weights: 1/n in a mix, 1/√n in a superposition (1 for a single term). */
export const uniformWeight = (mode, n) => (n <= 1 ? '1' : mode === 'mix' ? `1/${n}` : `1/√${n}`);

const radixOf = (kinds, pure) => kinds.map(k => (pure ? 2 : k === 'q' ? 4 : 2));
const sameKinds = (a, b) => a.in.join() === b.in.join() && a.out.join() === b.out.join();
export const kindsText = k => {
  const part = list => {
    const q = list.filter(x => x === 'q').length, c = list.length - q;
    return [q ? `${q} qubit${q === 1 ? '' : 's'}` : null, c ? `${c} classical bit${c === 1 ? '' : 's'}` : null].filter(Boolean).join(' + ') || 'nothing';
  };
  if (!k.in.length && !k.out.length) return 'a number (no wires left)';
  return k.in.length ? `${part(k.in)} in → ${part(k.out)} out` : part(k.out);
};

const EFFECT_NAMES = { discard: '⏚ (discarded)', 0: '⟨0| (post-selected)', 1: '⟨1| (post-selected)', '+': '⟨+| (post-selected)', '-': '⟨−| (post-selected)' };
/**
 * Why two terms have different outputs, in words: a circuit whose wire ends in ⏚ or
 * an effect has no output there ("q0 ends in ⏚") — the usual cause.
 */
function widthHint(a, b) {
  const [few, many] = a.type.out.length < b.type.out.length ? [a, b] : [b, a];
  const n = t => t.type.out.length;
  const outs = k => (k === 0 ? 'no outputs' : `${k} output${k === 1 ? '' : 's'}`);
  const c = few.doc && few.doc.kind === 'circuit' ? few.doc : null;
  const ended = c ? c.outputs.map((o, q) => (o === 'open' ? null : `q${q} ends in ${EFFECT_NAMES[o] || o}`)).filter(Boolean) : [];
  if (ended.length && c.nQubits >= n(many)) {        // opening its ended wires could match
    const left = n(few) === 0 ? 'so nothing is left: it is a number, not a state' : `so it has ${outs(n(few))} left`;
    return `“${few.name}”: ${ended.join(', ')}, ${left}; “${many.name}” has ${outs(n(many))}. To keep a qubit, set its output to open in the Circuit Editor.`;
  }
  if (c) return `“${few.name}” has ${c.nQubits} wire${c.nQubits === 1 ? '' : 's'} (${outs(n(few))}${ended.length ? `: ${ended.join(', ')}` : ''}) and “${many.name}” has ${outs(n(many))}: every term must have the same outputs (＋ Qubit adds a wire).`;
  return `“${few.name}” has ${outs(n(few))} and “${many.name}” has ${outs(n(many))}: every term must have the same outputs.`;
}
const fmt = x => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : String(+x.toFixed(4)));

/* ------------------------------------------------------------------ */
/* The document                                                        */
/* ------------------------------------------------------------------ */

export default class SumDocument {
  constructor(name) {
    this.id = `sum-${_sumId++}`;
    this.kind = 'sum';
    this.name = name || SumDocument.defaultName('mix');
    this.mode = 'mix';
    /** @type {{ ref: string, weight: string }[]} */
    this.terms = [];
    this.params = {};
    this.record = false;
    this._listeners = new Set();
    this._undoStack = []; this._redoStack = [];
    this._watched = new Map();           // doc id → that doc (whose onChange we listen to)
    this._onTerm = (doc, what) => { if (what !== 'view') this._notify(); };
    this._onList = () => { this._watch(); this._notify(); };
    DocumentStore.onListChange(this._onList);
  }

  /* ---- Observer ---- */
  onChange(fn) { this._listeners.add(fn); }
  offChange(fn) { this._listeners.delete(fn); }
  _notify() { for (const fn of this._listeners) fn(this); }

  /** Stop following the terms' documents (the store calls this when the sum is removed). */
  dispose() {
    for (const d of this._watched.values()) d.offChange(this._onTerm);
    this._watched.clear();
    DocumentStore.offListChange(this._onList);
  }

  /** Listen to exactly the documents the terms name (and that exist). */
  _watch() {
    const want = new Map();
    for (const t of this.terms) { const d = DocumentStore.get(t.ref); if (d && d !== this && d.onChange) want.set(d.id, d); }
    for (const [id, d] of this._watched) if (want.get(id) !== d) { d.offChange(this._onTerm); this._watched.delete(id); }
    for (const [id, d] of want) if (!this._watched.has(id)) { d.onChange(this._onTerm); this._watched.set(id, d); }
  }

  /* ---- Editing (every change is one undo step) ---- */
  _snapshot() { return JSON.stringify({ name: this.name, mode: this.mode, terms: this.terms, params: this.params, record: this.record }); }
  _restore(s) { const d = JSON.parse(s); this.name = d.name; this.mode = d.mode; this.terms = d.terms; this.params = d.params; this.record = d.record; this._watch(); this._notify(); }
  _edit(fn) {
    const before = this._preview || this._snapshot();
    this._preview = null;
    fn();
    if (this._snapshot() === before) return;
    this._undoStack.push(before); if (this._undoStack.length > 50) this._undoStack.shift();
    this._redoStack = [];
    this._watch(); this._notify();
  }
  undo() { if (!this._undoStack.length) return; this._redoStack.push(this._snapshot()); this._restore(this._undoStack.pop()); }
  redo() { if (!this._redoStack.length) return; this._undoStack.push(this._snapshot()); this._restore(this._redoStack.pop()); }
  canUndo() { return this._undoStack.length > 0; }
  canRedo() { return this._redoStack.length > 0; }

  rename(name) { this.name = name; this._notify(); }
  setMode(mode) {
    if (!SUM_MODES.includes(mode)) throw new Error(`Unknown mode "${mode}"`);
    this._edit(() => {
      // a name still the default follows the mode: "Mix 2" ↔ "Superposition 2"
      const m = this.name.match(/^(Mix|Superposition) (\d+)$/);
      if (m && mode !== this.mode) this.name = `${mode === 'mix' ? 'Mix' : 'Superposition'} ${m[2]}`;
      this.mode = mode; if (mode !== 'mix') this.record = false;
      this._keepUniform();            // untouched weights: ½, ½ ↔ 1/√2, 1/√2
    });
    if (DocumentStore.get(this.id) === this) DocumentStore.notifyListChange();
  }
  setRecord(on) { this._edit(() => { this.record = !!on && this.mode === 'mix'; }); }
  /**
   * Add a term. With no weight given, its weight is automatic: while no
   * weight has been typed in, the weights stay uniform — 1/n each in a mix,
   * 1/√n in a superposition — as terms come and go and the mode changes.
   * Once one has been edited, a new term gets 1/n (1/√n) and the rest stay.
   */
  addTerm(ref, weight) {
    const d = DocumentStore.get(ref);
    if (d && !['circuit', 'diagram'].includes(d.kind)) throw new Error('Only circuits and diagrams can be mixed or superposed');
    this._edit(() => {
      const t = weight === undefined ? { ref, weight: uniformWeight(this.mode, this.terms.length + 1), auto: true } : { ref, weight: String(weight) };
      this.terms = [...this.terms, t];
      this._keepUniform();
    });
  }
  removeTerm(i) { this._edit(() => { this.terms = this.terms.filter((_, k) => k !== i); this._keepUniform(); }); }
  /** Are the weights all automatic (none typed in)? */
  isUniformAuto() { return this.terms.length > 0 && this.terms.every(t => t.auto); }
  /** While every weight is automatic, make them uniform for the mode and the number of terms. */
  _keepUniform() {
    if (!this.isUniformAuto()) return;
    const w = uniformWeight(this.mode, this.terms.length);
    this.terms = this.terms.map(t => ({ ...t, weight: w }));
  }
  setTermRef(i, ref) { this._edit(() => { this.terms = this.terms.map((t, k) => (k === i ? { ...t, ref } : t)); }); }
  /** Type a weight in: from now on it is the user's, not automatic. */
  setWeight(i, weight) {
    this._edit(() => { this.terms = this.terms.map((t, k) => { if (k !== i) return t; const { auto, ...rest } = t; void auto; return { ...rest, weight: String(weight) }; }); });
  }
  moveTerm(i, j) {
    if (j < 0 || j >= this.terms.length) return;
    this._edit(() => { const ts = [...this.terms]; const [t] = ts.splice(i, 1); ts.splice(j, 0, t); this.terms = ts; });
  }
  /** A symbol's value (a slider); null removes it. */
  setParam(name, value) {
    this._edit(() => {
      const p = { ...this.params };
      if (value === null || value === undefined) delete p[name]; else p[name] = Number(value);
      this.params = p;
    });
  }
  /** A symbol's value while a slider is dragged: no undo step until setParam (on release). */
  previewParam(name, value) {
    if (!this._preview) this._preview = this._snapshot();
    this.params = { ...this.params, [name]: Number(value) };
    this._notify();
  }
  /** The symbols the weights use (each wants a value in params). */
  symbols() { return [...new Set(this.terms.flatMap(t => weightSymbols(t.weight)))]; }

  /** "Mix 3" / "Superposition 3": the first number no open mix or superposition uses. */
  static defaultName(mode) {
    const used = new Set(DocumentStore.list('sum').map(s => (s.name.match(/^(?:Mix|Superposition) (\d+)$/) || [])[1]).filter(Boolean).map(Number));
    let n = 1; while (used.has(n)) n++;
    return `${mode === 'superpose' ? 'Superposition' : 'Mix'} ${n}`;
  }

  /* ---- Serialization ---- */
  toJSON() {
    return { name: this.name, mode: this.mode, terms: this.terms.map(t => ({ ...t })), params: { ...this.params }, record: this.record };
  }
  /** mapId: saved document id → the id it has now (opening a workbook). */
  static fromJSON(data, mapId = id => id) {
    const s = new SumDocument(data.name);
    s.mode = SUM_MODES.includes(data.mode) ? data.mode : 'mix';
    s.terms = (data.terms || []).map(t => ({ ref: mapId(t.ref), weight: String(t.weight ?? '1'), ...(t.auto ? { auto: true } : {}) }));
    s.params = { ...(data.params || {}) };
    s.record = !!data.record && s.mode === 'mix';
    s._watch();
    return s;
  }

  /* ---- Reading ---- */

  /**
   * The same terms the other way, with the same probability for each term:
   * a mix with pᵢ ↔ a superposition with √pᵢ (and back: pᵢ = |cᵢ|²).
   * The two differ only in the cross terms. null when the mode doesn't
   * matter (every term already doubled) or the sum isn't well formed.
   * @returns {{ mode, weights: string[], dirac, tensor, kinds, check } | null}
   */
  compare() {
    const res = this.check();
    if (!res.ok || !res.modeMatters) return null;
    const other = this.mode === 'mix' ? 'superpose' : 'mix';
    const weights = this.terms.map((t, i) => {
      if (other === 'superpose') return /^[\w.]+$/u.test(t.weight) ? `√${t.weight}` : `√(${t.weight})`;
      return fmt(C.abs2(res.weights[i]));
    });
    const twin = new SumDocument(`${this.name} (${other})`);
    try {
      twin.mode = other; twin.params = { ...this.params };
      twin.terms = this.terms.map((t, i) => ({ ref: t.ref, weight: weights[i] }));
      const ev = twin.evaluate();
      if (!ev.tensor) return null;
      return { mode: other, weights, dirac: twin.generateDirac(), tensor: ev.tensor, kinds: ev.kinds, check: ev.check };
    } finally { twin.dispose(); }
  }

  /** The ⊗ order the sum is in: its first term's. */
  get tensorOrder() {
    const d = this.terms.length ? DocumentStore.get(this.terms[0].ref) : null;
    return (d && d.tensorOrder) || 'big-endian';
  }

  /** One term's document and meaning: { doc, name, tensor, kinds (null = pure), order, nOut, nIn } or { problem }. */
  _term(t, i) {
    const label = `Term ${i + 1}`;
    const doc = DocumentStore.get(t.ref);
    if (!doc) return { problem: `${label}: its circuit or diagram is missing (deleted?)` };
    if (doc === this || doc.kind === 'sum') return { problem: `${label}: a mix or superposition cannot contain another (yet)`, doc };
    let ir, r;
    try { ir = doc.toIR(); r = evaluateDiagram(ir); } catch (e) { return { problem: `${label} (“${doc.name}”): ${e.message}`, doc }; }
    const err = (ir.diagnostics || []).find(d => d.severity === 'error');
    if (err) return { problem: `${label} (“${doc.name}”): ${err.message}`, doc };
    if (!r.tensor) return { problem: `${label} (“${doc.name}”): ${r.symbolic ? 'it has boxes with no numbers, so it cannot be added up' : r.reason || 'no numbers'}`, doc };
    const doubled = !!(ir.doubled && ir.boundaryKinds);
    const T = r.tensor;
    const nOut = doubled ? ir.boundaryKinds.out.length : Math.round(Math.log2(T.rows));
    const nIn = doubled ? ir.boundaryKinds.in.length : Math.round(Math.log2(T.cols));
    const kinds = doubled ? ir.boundaryKinds : null;
    return { doc, name: doc.name, tensor: T, kinds, nOut, nIn, order: doc.tensorOrder || 'big-endian',
      type: kinds || { in: Array(nIn).fill('q'), out: Array(nOut).fill('q') } };
  }

  /**
   * Is the sum well formed, and what does it say about its weights?
   * problems stop evaluation; hints are advice (they never change the mode).
   */
  check() {
    const problems = [], hints = [];
    const res = { ok: false, problems, hints, pure: false, kinds: null, modeMatters: true, total: null, order: 'big-endian', terms: [], weights: [] };
    if (!this.terms.length) { problems.push(`Add circuits or diagrams to ${this.mode === 'mix' ? 'mix' : 'superpose'}`); return res; }
    const terms = this.terms.map((t, i) => this._term(t, i));
    res.terms = terms;
    for (const t of terms) if (t.problem) problems.push(t.problem);

    // weights
    const missing = new Set();
    const weights = this.terms.map((t, i) => {
      const w = weightValue(t.weight, this.params);
      if (w.missing) { w.missing.forEach(m => missing.add(m)); return null; }
      if (w.bad) { problems.push(`Term ${i + 1}: “${t.weight}” is not a number`); return null; }
      return w.value;
    });
    if (missing.size) problems.push(`Give ${[...missing].join(', ')} a value`);
    res.weights = weights;

    const good = terms.filter(t => !t.problem);
    if (good.length === terms.length && good.length) {
      // every term the same type: same wires in and out, each quantum or classical alike
      const first = good[0];
      for (let i = 1; i < good.length; i++) {
        if (sameKinds(good[i].type, first.type)) continue;
        problems.push(`Term ${i + 1} (“${good[i].name}”) is ${kindsText(good[i].type)}, but term 1 (“${first.name}”) is ${kindsText(first.type)}: only things of the same type can be added`);
        // the usual cause: a circuit whose inputs are left open is a process (a gate), not a state
        const open = [good[i], first].find(t => t.type.in.length) , state = [good[i], first].find(t => !t.type.in.length);
        if (open && state) {
          const how = open.doc && open.doc.kind === 'circuit' ? 'set its input states in the Circuit Editor (|0⟩, |+⟩, …)' : 'put states on its open inputs';
          hints.push({ kind: 'open-inputs', text: `“${open.name}” has open inputs, so it is a process, not a state. To mix it with states, ${how}.` });
        } else if (good[i].type.out.length !== first.type.out.length) {
          hints.push({ kind: 'width', text: widthHint(good[i], first) });
        }
      }
      res.order = first.order;
      const anyDoubled = good.some(t => t.kinds), allDoubled = good.every(t => t.kinds);
      res.modeMatters = !allDoubled;
      if (this.mode === 'superpose' && anyDoubled && !allDoubled)
        problems.push('Only pure pictures can be superposed: a circuit that measures (or a diagram with thick wires) is already a process on density matrices. Mix them instead');
      res.pure = this.mode === 'superpose' && !anyDoubled;
    }
    if (!problems.length) res.ok = true;

    // what the weights suggest (only when they are all numbers)
    if (weights.every(Boolean) && weights.length) {
      const re = weights.map(w => w[0]), isReal = weights.every(w => Math.abs(w[1]) < TOL);
      const sum = weights.reduce((s, w) => C.add(s, w), C.ZERO);
      const sumSq = weights.reduce((s, w) => s + C.abs2(w), 0);
      res.total = sum;
      if (this.mode === 'mix') {
        const bad = weights.findIndex(w => Math.abs(w[1]) > TOL || w[0] < -TOL);
        if (bad >= 0) {
          problems.push(`Term ${bad + 1}: a probability is a number from 0 to 1, not ${this.terms[bad].weight}`);
          res.ok = false;
          if (res.modeMatters) hints.push({ kind: 'superpose', text: 'Negative or complex weights are amplitudes: they make sense in a superposition' });
        } else {
          const p = re.reduce((s, x) => s + x, 0);
          if (p > 1 + TOL) { problems.push(`The probabilities add up to ${fmt(p)}, more than 1`); res.ok = false; }
          else if (p < 1 - TOL) hints.push({ kind: 'subnormalised', text: `The probabilities add up to ${fmt(p)}: a sub-normalized state (it happens with probability ${fmt(p)}, as after post-selection)` });
          if (Math.abs(p - 1) > TOL && Math.abs(sumSq - 1) < TOL && res.modeMatters)
            hints.push({ kind: 'superpose', text: 'These weights look like amplitudes (their squares add up to 1). Superpose?' });
        }
      } else if (res.modeMatters) {
        const p = re.reduce((s, x) => s + x, 0);
        if (isReal && re.every(x => x >= -TOL) && Math.abs(p - 1) < TOL && weights.length > 1)
          hints.push({ kind: 'mix', text: 'These weights are probabilities too: a mix with them is a different state (no cross terms)' });
      } else if (this.mode === 'superpose') {
        hints.push({ kind: 'same', text: 'Every term is already in the doubled picture, so superposing and mixing add the same things' });
      }
    }
    res.kinds = res.ok ? this._resultKinds(res) : null;
    return res;
  }

  _resultKinds(res) {
    if (res.pure) return null;
    const t = res.terms[0].type;
    const extra = this.record ? Array(this._recordBits()).fill('c') : [];
    return { in: [...t.in], out: [...t.out, ...extra] };
  }

  /** Classical bits for the record: enough to name every term (term i ↦ |i⟩). */
  _recordBits() { return Math.max(1, Math.ceil(Math.log2(Math.max(2, this.terms.length)))); }

  /** The sum, added up. */
  evaluate() {
    const res = this.check();
    if (!res.ok) return { tensor: null, kinds: null, reason: res.problems[0] || 'Nothing to combine yet', check: res };
    const order = res.order;
    const parts = res.terms.map(t => {
      let T = t.tensor, kinds = t.kinds;
      // bring every term into the first term's ⊗ order
      if (t.order !== order && (t.nOut > 1 || t.nIn > 1)) {
        T = reverseWires(T, radixOf(kinds ? kinds.out : Array(t.nOut).fill('q'), !kinds), radixOf(kinds ? kinds.in : Array(t.nIn).fill('q'), !kinds));
      }
      if (!res.pure && !kinds) T = liftPure(T, t.nOut, t.nIn);
      return T;
    });
    let total = null;
    parts.forEach((T, i) => {
      let S = Tensor.scale(res.weights[i], T);
      if (this.record) S = Tensor.kron(S, Tensor.ket(i, this._recordBits()));
      total = total ? Tensor.add(total, S) : S;
    });
    return { tensor: total, kinds: res.kinds, check: res };
  }

  /** The sum in Dirac notation: familiar (ρ, kets, Kraus) and PQP (Σ pᵢ D̂ᵢ). */
  generateDirac() {
    const res = this.check();
    const none = { latex: '', info: res.problems[0] || 'Nothing to combine yet', category: 'D', reason: 'Not combined', tensor: null, ir: null };
    if (!res.ok) return none;
    const ev = this.evaluate();
    const wl = this.terms.map(t => weightLatex(t.weight));
    const coef = (i, body) => {
      const w = wl[i];
      return w === '1' ? body : w === '-1' ? `-${body}` : `${wrap(w)}\\,${body}`;
    };
    const join = parts => parts.join(' + ').replace(/\+ -/g, '- ');
    const famParts = [], pqpParts = [];
    res.terms.forEach((t, i) => {
      let L = '';
      try { const g = t.doc.generateDirac(); L = (g.familiar && g.familiar.latex) || g.latex || ''; } catch { L = ''; }
      if (!L) L = `\\mathrm{${latexText(t.name)}}`;
      const name = `\\mathrm{${latexText(t.name)}}`;
      if (res.pure) {
        famParts.push(coef(i, wrap(L)));
        pqpParts.push(coef(i, name));
        return;
      }
      if (!t.kinds) {
        // a pure term, doubled: |ψ⟩⟨ψ| for a state, ρ ↦ KρK† for a map
        if (t.nIn === 0) famParts.push(coef(i, ketBra(L)));
        else famParts.push(coef(i, `${wrap(L)}\\,\\rho\\,${wrap(L)}^\\dagger`));
      } else famParts.push(coef(i, wrap(L)));
      pqpParts.push(coef(i, `\\widehat{${name}}`));
      if (this.record) {
        const bits = this._recordBits(), lab = i.toString(2).padStart(bits, '0');
        famParts[famParts.length - 1] += ` \\otimes |${lab}\\rangle\\langle ${lab}|`;
        pqpParts[pqpParts.length - 1] += ` \\otimes ${lab}`;
      }
    });
    const isMap = res.terms[0].nIn > 0;
    const familiar = res.pure || !isMap || res.terms.every(t => t.kinds) ? join(famParts) : `\\rho \\mapsto ${join(famParts)}`;
    const pqp = join(pqpParts);
    const info = this.mode === 'mix'
      ? `A mixture: ${res.terms.map((t, i) => `“${t.name}” with probability ${this.terms[i].weight}`).join(', ')}${this.record ? ' — and a classical record of which one' : ', forgetting which one'}`
      : `A superposition: the pictures added as they are (${res.terms.length} term${res.terms.length === 1 ? '' : 's'})`;
    return {
      latex: familiar,
      familiar: { latex: familiar, info: res.pure ? 'Kets and linear maps, added' : 'Density matrices (ρ), added' },
      pqp: { latex: pqp, info: res.pure ? 'Σ cᵢ Dᵢ' : 'Σ pᵢ D̂ᵢ: each term in the doubled picture' },
      info, category: 'A', reason: this.mode === 'mix' ? 'Mixture' : 'Superposition',
      tensor: ev.tensor, kinds: ev.kinds, ir: null,
    };
  }
}

/* ---- LaTeX helpers ---- */

function latexText(s) { return String(s).replace(/([#$%&_{}])/g, '\\$1').replace(/ /g, '\\ '); }   // a space would vanish in \mathrm

/** The top-level positions of a character (outside (), {}, [] — and outside kets and bras). */
function topLevel(L, chars) {
  const hide = L.replace(/\|[^|]*?\\rangle/g, m => 'K'.repeat(m.length)).replace(/\\langle[^|]*?\|/g, m => 'K'.repeat(m.length));
  const at = [];
  let depth = 0;
  for (let k = 0; k < hide.length; k++) {
    const ch = hide[k];
    if (ch === '(' || ch === '{' || ch === '[') depth++;
    else if (ch === ')' || ch === '}' || ch === ']') depth--;
    else if (depth === 0 && chars.includes(ch)) at.push(k);
  }
  return at;
}

/** "1/2" → \tfrac{1}{2}, "1/√2" → \tfrac{1}{\sqrt{2}}, "√(1/2)" → \sqrt{\tfrac{1}{2}}, "1-p" → 1-p. */
export function weightLatex(w) {
  const s = String(w).trim().replace(/\s+/g, '');
  const L = x => {
    if (!x) return '';
    const neg = x[0] === '-' && topLevel(x.slice(1), '+-').length === 0 ? '-' : '';
    const body = neg ? x.slice(1) : x;
    if (/^\(.*\)$/.test(body) && topLevel(body.slice(1, -1), ')').length === 0 && matched(body)) return neg + `\\left(${L(body.slice(1, -1))}\\right)`;
    const sq = body.match(/^√\((.*)\)$/);
    if (sq && matched(body.slice(1))) return neg + `\\sqrt{${L(sq[1])}}`;
    if (!topLevel(body, '+-').filter(k => k > 0).length) {
      const star = topLevel(body, '*·×');
      if (star.length) {
        const parts = []; let from = 0;
        for (const k of [...star, body.length]) { parts.push(L(body.slice(from, k))); from = k + 1; }
        return neg + parts.join('\\,');
      }
      const slash = topLevel(body, '/');
      const bare = x => (/^\(.*\)$/.test(x) && matched(x) ? x.slice(1, -1) : x);
      if (slash.length === 1) return neg + `\\tfrac{${L(bare(body.slice(0, slash[0])))}}{${L(bare(body.slice(slash[0] + 1)))}}`;
    }
    return neg + body.replace(/\^\(([^()]*)\)/g, (_, a) => `^{${a}}`)
      .replace(/√\(([^()]*)\)/g, (_, a) => `\\sqrt{${L(a)}}`).replace(/√([\dA-Za-z.]+)/g, '\\sqrt{$1}')
      .replace(/π/g, '\\pi ');
  };
  return L(s);
}

/** Is a string "( … )" one bracket pair (not "(a)(b)")? */
function matched(x) {
  let depth = 0;
  for (let k = 0; k < x.length; k++) {
    if (x[k] === '(') depth++;
    else if (x[k] === ')') { depth--; if (depth === 0 && k < x.length - 1) return false; }
  }
  return depth === 0;
}

/** Wrap a LaTeX term in parentheses if it has a top-level + or − (not inside a ket like |+⟩). */
function wrap(L) {
  return topLevel(L, '+-').some(k => k > 0) ? `\\left(${L}\\right)` : L;
}

/** |x⟩ → |x⟩⟨x|; anything else → (L)(L)†. */
function ketBra(L) {
  const m = L.match(/^\|([^|]*)\\rangle$/) || L.match(/^\\ket\{([^{}]*)\}$/);
  if (m) return `|${m[1]}\\rangle\\langle ${m[1]}|`;
  // operators then a ket, A B |x⟩: its bra is ⟨x| B† A† (the operators reversed, each daggered)
  const k = L.match(/^((?:\\?[A-Za-z]+(?:_\{?[A-Za-z0-9]+\}?)?(?:\^\{?\\dagger\}?)?\s*)+)\|([^|]*)\\rangle$/);
  if (k) {
    const ops = k[1].trim().split(/\s+/);
    const dag = op => (/\^\{?\\dagger\}?$/.test(op) ? op.replace(/\^\{?\\dagger\}?$/, '') : `${op}^\\dagger`);
    return `${ops.join(' ')}\\,|${k[2]}\\rangle\\langle ${k[2]}|\\,${ops.slice().reverse().map(dag).join(' ')}`;
  }
  // anything else: (ψ)(ψ)†, each copy bracketed so the two can't run together
  return `\\left(${L}\\right)\\left(${L}\\right)^\\dagger`;
}

/**
 * ProofDocument — A diagrammatic proof.
 *
 * A proof is one or more *lines*. A line is a chain D₁ R₂ D₂ R₃ D₃ … where
 * each Dᵢ is a diagram owned by the proof (a copy, never a live link) and
 * each Rᵢ is '=' (exactly equal), '≈' (equal up to a nonzero scalar) or, in a
 * witness, '≠'. It proves D₁ R Dₙ. A line may instead follow from another
 * line or another proof by an inference rule (part.from: no zero-divisors,
 * the adjoint of both sides, another proof renamed) — then its two diagrams
 * are worked out, not drawn.
 *
 *   steps[i] = { diagram, relation, note (the rule, as text), ops (what the
 *                Playground did to the step before: replayed by ProofLogic),
 *                source: {id, name}|null }
 *   parts[k] = { label, steps, lockEnds, from?, case? }      steps ≡ parts[active].steps
 *
 * Besides its lines, a proof has
 *   form        'equation' | 'contradiction' | 'cases' | 'witness'
 *   strict      every step must be a rule of every process theory, applied with
 *               the Playground and checked picture for picture (no numbers)
 *   hypotheses  equations it is given or supposes: H₁: lhs = rhs (usable as rules);
 *               one with `by` follows from the others by a cited result
 *               ("from H₁, by PQP Prop. 6.80"), as a textbook proof would say
 *   premises    equations that cannot hold (a contradiction ends in one of these)
 *   cases       { variable, values }: one line per value (proof by cases)
 *   forAll      basis variables (i, j, …): each step is checked for every value (0 and 1).
 *               A state's or effect's label uses them as basis labels (|i⟩); a spider's
 *               phase as a measurement outcome, aπ (PQS's a ∈ {0, 1}: aπ, aπ/2, aπ + α, …)
 *   assumptions what it assumes about its symbols ({ U: 'unitary', λ: 'nonzero' })
 *
 * Step diagrams (and the hypotheses' and premises' sides) are registered in
 * the DocumentStore (so they can also be opened in a Diagram Editor panel)
 * and carry ownerProof = this proof's id. A proof can be an exercise's goal:
 * goal = { minSteps, relation } — the first line's first and last steps are
 * given and locked, and the student fills in the rest.
 *
 * The proof notifies its listeners when its structure changes or when any
 * step diagram changes. Structural edits are undoable; edits inside a step
 * diagram use that diagram's own undo.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import DiagramDocument from '../DiagramEditor/DiagramDocument.js';
import { checkStep } from '../../core/ProofCheck.js';
import { phaseWith, assignments } from '../../core/OutcomePhases.js';
export { phaseWith };
import contractIR from '../../core/ContractIR.js';
import { samePicture } from '../../core/Picture.js';
import { ruleById, ruleNamed, strictAllows } from '../../core/RuleBook.js';
import { verifyOps, deriveEnds, matchesPremise, SUB } from './ProofLogic.js';
import { parseScalarLabel } from '../../core/ScalarLabel.js';

let _proofId = 0;

/** Properties a proof may assume about a symbol (see ProofCheck). */
export const ASSUMPTIONS = {
  unitary: 'unitary',
  isometry: 'an isometry (normalized, for a state)',
  causal: 'causal (discarding the outputs = discarding the inputs)',
  nonzero: 'not zero (a number)',
};

/** The shapes of proof (ProofDocument.form). */
export const FORMS = {
  equation: 'Equation: a chain of steps from one side to the other',
  contradiction: 'Contradiction: suppose something, and reach an equation that cannot hold',
  cases: 'Cases: one line for each value of a variable',
  witness: 'Witness: concrete diagrams that show a claim (an example, or a counterexample)',
};

/** Relabel basis variables in a copy of a diagram: a state or effect labeled with them gets their values ("ij" → "01"). */
function instantiate(doc, assign) {
  const vars = Object.keys(assign);
  if (!vars.length) return doc;
  const c = doc.cloneKeepingIds();
  c.ownerProof = doc.ownerProof;
  for (const n of c.nodes.values()) {
    if (!n.label) continue;
    if (PHASED.has(n.type.key)) { n.label = phaseWith(n.label, assign); continue; }
    if (!(n.type.key === 'state' || n.type.key === 'effect')) continue;
    if ([...n.label].every(ch => vars.includes(ch) || /[01+\-−]/.test(ch))) n.label = [...n.label].map(ch => (ch in assign ? assign[ch] : ch)).join('');
  }
  return c;
}

/** Nodes whose label is a phase. */
const PHASED = new Set(['z-spider', 'x-spider', 'h-box']);

/**
 * Is step b the same picture as step a, only drawn differently? The same
 * pieces (Wire pieces aside), each the same way up, and checked equal. In
 * PQP only connectivity matters, so moving pieces about is not a rule;
 * anything that changes the pieces or turns one over (a slide, a fusion,
 * yanking a snake) is.
 */
export function samePictureStep(a, b, result) {
  if (!a || !b || !result || result.status !== 'ok' || b.relation !== '=' || (result.relation && result.relation !== '=')) return false;
  const sig = d => [...d.diagram.nodes.values()].filter(n => n.type.key !== 'identity')
    .map(n => [n.type.key, n.label || '', n.flip ? `${!!n.flip.v}${!!n.flip.h}` : '', !!n.thick, n.inputs, n.outputs].join('|')).sort().join(';');
  return sig(a) === sig(b);
}

export default class ProofDocument {
  constructor(name) {
    this.id = `proof-${_proofId++}`;
    this.kind = 'proof';
    this.name = name || `Proof ${_proofId}`;
    /** Its lines; `steps` is the open line's steps. */
    this.parts = [{ label: '', steps: [], lockEnds: false }];
    this.active = 0;
    /** What the proof assumes about its symbols, e.g. { Φ: 'causal', U: 'unitary' } (PQP: "for causal Φ"). */
    this.assumptions = {};
    /** An exercise goal: { minSteps } — the first line's first and last steps are given and locked. */
    this.goal = null;
    this.form = 'equation';
    this.strict = false;
    this.hypotheses = [];      // [{ id: 'H1', lhs, rhs, relation, given, by? }]
    this.premises = [];        // [{ id: 'P1', name, text, lhs, rhs }]
    this.cases = null;         // { variable, values }
    this.forAll = [];          // basis variables, e.g. ['i', 'j']
    this.claim = null;         // a witness's claim: { property: 'notEqual' | 'orthonormalNotBasis' }
    this._listeners = new Set();
    this._undoStack = [];
    this._redoStack = [];
    this._onStepChange = () => this._notify();
  }

  get steps() { return this.parts[this.active].steps; }
  set steps(v) { this.parts[this.active].steps = v; }
  /** The open line. */
  get part() { return this.parts[this.active]; }

  onChange(fn) { this._listeners.add(fn); }
  offChange(fn) { this._listeners.delete(fn); }
  _notify() { for (const fn of this._listeners) fn(this); }

  /* ---- Serialization (workbooks) ---- */

  /** Plain data: steps refer to their diagrams by id (saved alongside). */
  toJSON() {
    const step = s => {
      const o = { diagram: s.diagram.id, relation: s.relation, note: s.note, source: s.source };
      if (s.ops && s.ops.length) o.ops = s.ops;
      return o;
    };
    const out = { name: this.name, assumptions: { ...this.assumptions }, steps: this.parts[0].steps.map(step) };
    if (this.goal) out.goal = { ...this.goal };
    const plain = this.parts.length === 1 && !this.parts[0].label && this.form === 'equation' && !this.strict
      && !this.hypotheses.length && !this.premises.length && !this.forAll.length && !this.cases && !this.claim;
    if (!plain) {
      out.form = this.form;
      if (this.strict) out.strict = true;
      out.parts = this.parts.map(p => {
        const q = { label: p.label || '', steps: p.steps.map(step), lockEnds: !!p.lockEnds };
        if (p.from) q.from = { ...p.from };
        if (p.case !== undefined) q.case = p.case;
        return q;
      });
      if (this.hypotheses.length) out.hypotheses = this.hypotheses.map(h => ({ id: h.id, lhs: h.lhs.id, rhs: h.rhs.id, relation: h.relation || '=', given: !!h.given, ...(h.by ? { by: h.by } : {}) }));
      if (this.premises.length) out.premises = this.premises.map(q => ({ id: q.id, name: q.name, text: q.text || '', lhs: q.lhs.id, rhs: q.rhs.id, given: !!q.given }));
      if (this.cases) out.cases = { ...this.cases, values: [...this.cases.values] };
      if (this.forAll.length) out.forAll = [...this.forAll];
      if (this.claim) out.claim = { ...this.claim };
      if (this.active) out.active = this.active;
    }
    return out;
  }

  /** Rebuild a proof whose step diagrams are already restored (diagramById: saved id → document). */
  static fromJSON(data, diagramById, mapId = id => id) {
    const p = new ProofDocument(data.name);
    p.assumptions = { ...(data.assumptions || {}) };
    if (data.goal) p.goal = { minSteps: 1, ...data.goal };
    const adopt = id => {
      const diagram = diagramById.get(id);
      if (!diagram) throw new Error(`Proof "${data.name}" refers to a missing diagram`);
      diagram.ownerProof = p.id;
      diagram.onChange(p._onStepChange);
      return diagram;
    };
    const step = st => ({ diagram: adopt(st.diagram), relation: st.relation || '≈', note: st.note || '', ops: st.ops ? JSON.parse(JSON.stringify(st.ops)) : [],
      source: st.source ? { id: mapId(st.source.id), name: st.source.name } : null });
    if (Array.isArray(data.parts)) {
      p.parts = data.parts.map(q => {
        const part = { label: q.label || '', steps: q.steps.map(step), lockEnds: !!q.lockEnds };
        if (q.from) part.from = { ...q.from };
        if (q.case !== undefined) part.case = q.case;
        return part;
      });
    } else p.parts = [{ label: '', steps: data.steps.map(step), lockEnds: !!data.goal }];
    p.form = data.form || 'equation';
    p.strict = !!data.strict;
    p.hypotheses = (data.hypotheses || []).map(h => ({ id: h.id, lhs: adopt(h.lhs), rhs: adopt(h.rhs), relation: h.relation || '=', given: !!h.given, ...(h.by ? { by: h.by } : {}) }));
    p.premises = (data.premises || []).map(q => ({ id: q.id, name: q.name, text: q.text || '', lhs: adopt(q.lhs), rhs: adopt(q.rhs), given: !!q.given }));
    p.cases = data.cases ? { variable: data.cases.variable, values: [...data.cases.values] } : null;
    p.forAll = [...(data.forAll || [])];
    p.claim = data.claim ? { ...data.claim } : null;
    p.active = Math.max(0, Math.min(data.active || 0, p.parts.length - 1));
    return p;
  }

  /* ---- Steps ---- */

  /** Is step i given by the exercise (so it cannot be changed, moved or deleted)? */
  isLocked(i, k = this.active) {
    const part = this.parts[k];
    if (!part) return false;
    if (part.from) return true;                                // a derived line is worked out, not drawn
    return this._endsLocked(k) && (i === 0 || i === part.steps.length - 1);
  }

  /** Are line k's first and last steps given (an exercise's claim, or a case)? */
  _endsLocked(k = this.active) {
    const part = this.parts[k];
    return !!part && (!!part.lockEnds || (k === 0 && !!this.goal && this.form !== 'contradiction' && this.form !== 'witness'));
  }

  /** Where a new step may go: in a line with given ends, strictly between them. */
  _clampNew(at) {
    if (!this._endsLocked() || this.steps.length < 2) return at;
    return Math.max(1, Math.min(at, this.steps.length - 1));
  }

  /** Add an empty step at index `at` (default: end). Returns its index. */
  addEmptyStep(at = this.steps.length) {
    return this._addStep(new DiagramDocument('step'), at, null);
  }

  /** Copy step i as a new step right after it (the usual way to make the next step). */
  duplicateStep(i) {
    const src = this.steps[i];
    return this._addStep(DiagramDocument.copyOf(src.diagram), i + 1, null);
  }

  /** Copy any diagram document in as a new step (remembering where it came from). */
  insertDiagram(doc, at = this.steps.length) {
    return this._addStep(DiagramDocument.copyOf(doc), at, { id: doc.id, name: doc.name });
  }

  /* ---- Deliberate transfers (steps are copies; nothing is ever shared) ---- */

  /** The diagram step i was copied from, if it still exists. */
  sourceOf(i) {
    const st = this.steps[i];
    return (st && st.source && DocumentStore.get(st.source.id)) || null;
  }

  /** Can step i be written back to its source? (Not if the source is generated from a circuit.) */
  canApplyToSource(i) {
    const src = this.sourceOf(i);
    return !!src && !src.derivedFrom;
  }

  /** source → step: replace step i with a fresh copy of its source (undoable in the step). */
  updateFromSource(i) {
    const src = this.sourceOf(i);
    if (!src || this.isLocked(i)) return false;
    this.steps[i].diagram.replaceWithCopyOf(src);
    return true;
  }

  /** step → source: overwrite the source diagram with step i (undoable in the source). */
  applyToSource(i) {
    if (!this.canApplyToSource(i)) return false;
    this.sourceOf(i).replaceWithCopyOf(this.steps[i].diagram);
    return true;
  }

  /** step → new diagram: a standalone copy of step i (becomes the step's new source). */
  saveAsNewDiagram(i, name) {
    const st = this.steps[i];
    const d = DiagramDocument.copyOf(st.diagram, name || `${this.name} D${i + 1}`);
    DocumentStore.add(d);
    this._edit(() => { st.source = { id: d.id, name: d.name }; });
    return d;
  }

  removeStep(i) {
    if (this.isLocked(i)) return false;
    this._edit(() => {
      const [st] = this.steps.splice(i, 1);
      this._release(st);
    });
  }

  moveStep(from, to) {
    if (this.isLocked(from) || (this._endsLocked() && (to <= 0 || to >= this.steps.length - 1))) return false;
    this._edit(() => {
      const [st] = this.steps.splice(from, 1);
      this.steps.splice(Math.max(0, Math.min(to, this.steps.length)), 0, st);
    });
  }

  setRelation(i, relation) {
    if (relation !== '=' && relation !== '≈' && relation !== '≠') throw new Error(`Relation must be =, ≈ or ≠`);
    this._edit(() => { this.steps[i].relation = relation; });
  }

  setNote(i, note) { this._edit(() => { this.steps[i].note = note; }); }

  /** Record what the Playground did to make step i from step i−1 (a rewrite, a slide, …). */
  addOp(i, op) {
    if (i < 1 || !this.steps[i]) return;
    this._edit(() => { const st = this.steps[i]; st.ops = [...(st.ops || []), op]; });
  }
  setOps(i, ops) { if (this.steps[i]) this._edit(() => { this.steps[i].ops = ops; }); }

  /* ---- Lines, hypotheses, premises, cases ---- */

  /** Open line k. */
  openPart(k) { if (this.parts[k] && k !== this.active) { this.active = k; this._notify(); } }

  /** A new line: empty (a chain to draw), or following from another line or proof (from). Returns its index. */
  addPart({ label = '', from = null, steps = null } = {}) {
    let k = -1;
    this._edit(() => {
      const part = { label, steps: [], lockEnds: false };
      if (from) part.from = { ...from };
      this.parts.push(part);
      k = this.parts.length - 1;
      this.active = k;
      if (from) this._refreshDerived(k);
      else if (steps) for (const d of steps) this._pushStep(part, d, null);
      else this._pushStep(part, new DiagramDocument('step'), null);
    });
    return k;
  }

  removePart(k) {
    if (k === 0 || !this.parts[k] || this.parts[k].case !== undefined) return false;
    this._edit(() => {
      for (const st of this.parts[k].steps) this._release(st);
      this.parts.splice(k, 1);
      this.active = Math.min(this.active, this.parts.length - 1);
    });
    return true;
  }

  /** A derived line's two diagrams, worked out again from what it follows from. */
  _refreshDerived(k) {
    const part = this.parts[k];
    const r = deriveEnds(part, this, DocumentStore);
    for (const st of part.steps) this._release(st);
    part.steps = [];
    part.why = r.why || '';
    if (r.why) return;
    this._pushStep(part, DiagramDocument.copyOf(r.lhs), null);
    this._pushStep(part, DiagramDocument.copyOf(r.rhs), null);
    part.steps[1].relation = r.relation || '=';
    const rule = ruleById(part.from.rule);
    part.steps[1].note = rule ? rule.name : part.from.rule;
  }
  refreshDerived(k) { this._edit(() => this._refreshDerived(k)); }

  /**
   * Add a hypothesis lhs = rhs (copies of the two diagrams). Returns its id.
   * by: where it comes from, when it is not supposed but follows from the
   * others by a cited result ("from H₁, by PQP Prop. 6.80").
   */
  addHypothesis(lhs, rhs, { relation = '=', given = false, by = null } = {}) {
    const id = this._nextId('H', this.hypotheses);
    this._edit(() => {
      const own = (d, side) => { const c = DiagramDocument.copyOf(d, `${this.name} ${id} ${side}`); c.ownerProof = this.id; DocumentStore.add(c); c.onChange(this._onStepChange); return c; };
      this.hypotheses.push({ id, lhs: own(lhs, 'left'), rhs: own(rhs, 'right'), relation, given, ...(by ? { by } : {}) });
    });
    return id;
  }

  removeHypothesis(id) {
    const h = this.hypotheses.find(x => x.id === id);
    if (!h || h.given) return false;
    this._edit(() => {
      for (const d of [h.lhs, h.rhs]) { d.offChange(this._onStepChange); DocumentStore.remove(d.id); }
      this.hypotheses = this.hypotheses.filter(x => x !== h);
    });
    return true;
  }

  /** Add a premise: an equation that cannot hold (a contradiction may end in it). */
  addPremise(name, lhs, rhs, text = '', { given = false } = {}) {
    const id = this._nextId('P', this.premises);
    this._edit(() => {
      const own = (d, side) => { const c = DiagramDocument.copyOf(d, `${this.name} ${id} ${side}`); c.ownerProof = this.id; DocumentStore.add(c); c.onChange(this._onStepChange); return c; };
      this.premises.push({ id, name, text, lhs: own(lhs, 'left'), rhs: own(rhs, 'right'), given });
    });
    return id;
  }

  /** Rename a premise, or change why it cannot hold (not one an exercise gives). */
  setPremise(id, { name, text } = {}) {
    const q = this.premises.find(x => x.id === id);
    if (!q || q.given) return false;
    this._edit(() => { if (name !== undefined) q.name = name; if (text !== undefined) q.text = text; });
    return true;
  }

  removePremise(id) {
    const q = this.premises.find(x => x.id === id);
    if (!q || q.given) return false;
    this._edit(() => {
      for (const d of [q.lhs, q.rhs]) { d.offChange(this._onStepChange); DocumentStore.remove(d.id); }
      this.premises = this.premises.filter(x => x !== q);
    });
    return true;
  }

  /** The next free id H1, H2 … (or P1 …): not reused after one is removed while steps may still name it. */
  _nextId(prefix, list) {
    let k = list.length + 1;
    while (list.some(x => x.id === `${prefix}${k}`)) k++;
    return `${prefix}${k}`;
  }

  setForm(form) { if (FORMS[form] && form !== this.form) this._edit(() => { this.form = form; }); }
  setStrict(on) { if (!!on !== this.strict) this._edit(() => { this.strict = !!on; }); }
  setForAll(vars) { this._edit(() => { this.forAll = [...new Set(vars.filter(v => /^[a-z]$/.test(v)))]; }); }

  /**
   * Split into cases on a basis variable: one line per value, each starting
   * from the first line's first diagram and ending at its last, with the
   * variable put to that value. The first line stays as the claim.
   */
  splitCases(variable, values = ['0', '1']) {
    if (!/^[a-z]$/.test(variable)) throw new Error('A case variable is one letter (i, j, …)');
    const base = this.parts[0];
    if (base.steps.length < 2) throw new Error('First give the claim: its first and last diagrams');
    this._edit(() => {
      this.parts = this.parts.filter(p => p.case === undefined);
      this.cases = { variable, values: [...values] };
      this.form = 'cases';
      for (const v of values) {
        const part = { label: `${variable} = ${v}`, steps: [], lockEnds: true, case: v };
        const ends = [base.steps[0].diagram, base.steps[base.steps.length - 1].diagram].map(d => instantiate(d, { [variable]: v }));
        this._pushStep(part, DiagramDocument.copyOf(ends[0]), null);
        this._pushStep(part, DiagramDocument.copyOf(ends[1]), null);
        part.steps[1].relation = base.steps[base.steps.length - 1].relation;
        this.parts.push(part);
      }
      this.active = this.parts.length - values.length;
    });
  }

  /** Assume something about a symbol ('unitary', 'isometry', 'causal'), or null to drop it. */
  setAssumption(label, prop) {
    if (prop && !ASSUMPTIONS[prop]) throw new Error(`Unknown assumption ${prop}`);
    this._edit(() => {
      const a = { ...this.assumptions };
      if (prop) a[label] = prop; else delete a[label];
      this.assumptions = a;
    });
  }

  /** The symbols that appear in the proof's diagrams (boxes, states, effects, processes). */
  symbols() {
    const out = new Set();
    for (const st of this.parts.flatMap(p => p.steps))
      for (const n of st.diagram.nodes.values())
        if ((n.isOrientable() || n.type.key === 'scalar') && n.label && !/^[01+\-−]+$/.test(n.label) && !/^[-−]?[\d./√ i()]+$/.test(n.label)
          && !(n.type.key === 'scalar' && parseScalarLabel(n.label))     // a number, as the checker reads it (1/2·e^(iπ/4), …)
          && !(st.diagram.sumIndices || []).includes(n.label) && !this.forAll.includes(n.label)) out.add(n.label);
    return [...out].sort();
  }

  rename(name) { this._edit(() => { this.name = name; DocumentStore.notifyListChange(); }); }

  /* ---- Checking ---- */

  /**
   * Check step i of line k against step i−1:
   *   · a witness's ≠ — both concrete, and different numbers;
   *   · a step made by the Playground's tools (its ops) — replayed and
   *     compared picture for picture; a step that uses a hypothesis is
   *     always checked this way (numbers mean nothing under a false
   *     supposition);
   *   · in a strict proof — that, or the same picture; never numbers;
   *   · otherwise — with numbers, for every value of the proof's basis
   *     variables (random values for its symbols).
   */
  checkStep(i, k = this.active) {
    const steps = this.parts[k].steps;
    const st = steps[i], a = steps[i - 1].diagram, b = st.diagram;
    if (a.tensorOrder !== b.tensorOrder) return { status: 'fail', symbols: [], hint: 'The two diagrams use different ⊗ orders' };
    if (this.parts[k].from) return { status: 'ok', symbols: [], hint: 'Worked out from what this line follows from' };
    if (st.relation === '≠') return this._checkDifferent(a, b);
    const ops = st.ops || [];
    const usesHyp = ops.some(o => o.op === 'hyp');
    if (ops.length) {
      const v = verifyOps(a, b, ops, this);
      if (!v.ok && (this.strict || usesHyp)) return { status: 'fail', symbols: [], hint: v.hint };
      if (v.ok && (this.strict || usesHyp)) {
        if (this.strict) {
          const bad = [...v.uses].filter(id => !(v.general && v.general.has(id))).map(ruleById).filter(r => r && !strictAllows(r));
          if (bad.length) return { status: 'fail', symbols: [], hint: `${bad.map(r => r.name).join(', ')} holds for linear maps, not in every process theory — a strict proof cannot use it` };
        }
        const approx = [...v.uses].includes('approx');
        if (st.relation === '=' && approx) return { status: 'fail', symbols: [], hint: 'This step changes a number: it is ≈, not =' };
        return { status: 'ok', symbols: [], hint: `Follows by ${[...v.uses].map(id => (ruleById(id) || { name: id }).name).join(', ')} (checked picture for picture)`, byRule: true };
      }
    }
    if (this.strict) {
      if (samePicture(a, b) && st.relation === '=') return { status: 'ok', symbols: [], hint: 'The same picture: only connectivity matters', byRule: true };
      const named = ruleNamed(st.note);
      if (named && !strictAllows(named)) return { status: 'fail', symbols: [], hint: `${named.name} holds for linear maps, not in every process theory — a strict proof cannot use it` };
      return { status: 'fail', symbols: [], hint: 'In a strict proof each step is one rule applied with the Playground (select pieces and pick a rewrite, slide, pull taut, unfold, or use a hypothesis), or only redraws the step before' };
    }
    const vars = this.forAll.filter(v => [a, b].some(d => [...d.nodes.values()].some(n => (n.label || '').includes(v))));
    if (!vars.length) return checkStep(a.toIR(), b.toIR(), st.relation, { assumptions: this.assumptions });
    let last = null;
    for (const asg of assignments(vars)) {
      const r = checkStep(instantiate(a, asg).toIR(), instantiate(b, asg).toIR(), st.relation, { assumptions: this.assumptions });
      if (r.status !== 'ok') return { ...r, hint: `For ${Object.entries(asg).map(([x, y]) => `${x} = ${y}`).join(', ')}: ${r.hint}` };
      last = r;
    }
    return { ...last, hint: `${last.hint} — for every value of ${vars.join(', ')} (${2 ** vars.length} cases)` };
  }

  /** A counterexample step D ≠ D′: both concrete (no symbols), and not equal. */
  _checkDifferent(a, b) {
    const r = checkStep(a.toIR(), b.toIR(), '=', { assumptions: this.assumptions });
    if (r.symbols && r.symbols.length) return { status: 'fail', symbols: r.symbols, hint: `A counterexample must be concrete: give ${r.symbols.join(', ')} numbers (a matrix, or a label like 0, 1, +)` };
    if (r.status === 'ok') return { status: 'fail', symbols: [], hint: 'These two are equal, so they are not a counterexample' };
    if (r.status === 'unavailable') return r;
    return { status: 'ok', symbols: [], hint: 'Different: worked out exactly' };
  }

  /**
   * Line k: D₁ = Dₙ if every step is '=', D₁ ≈ Dₙ if any is '≈'.
   * @returns {{ status: 'ok'|'fail'|'unavailable'|'empty', relation, results: object[], firstBad: number }}
   */
  checkAll(k = this.active) {
    const part = this.parts[k];
    const steps = part.steps;
    if (part.from && part.why) return { status: 'fail', relation: '=', results: [null], firstBad: 0, why: part.why };
    const results = [null];
    for (let i = 1; i < steps.length; i++) results.push(this.checkStep(i, k));
    const rels = steps.slice(1).map(s => s.relation);
    const relation = rels.includes('≠') ? '≠' : rels.includes('≈') ? '≈' : '=';
    if (steps.length < 2) return { status: 'empty', relation, results, firstBad: -1 };
    const firstBad = results.findIndex((r, i) => i > 0 && r.status !== 'ok');
    const status = firstBad < 0 ? 'ok' : results[firstBad].status === 'fail' ? 'fail' : 'unavailable';
    return { status, relation, results, firstBad };
  }

  /** What line k proves: its first and last diagrams, the relation, and whether every step checks. */
  partEnds(k) {
    const part = this.parts[k];
    if (!part || part.steps.length < 2) return null;
    const c = this.checkAll(k);
    return { lhs: part.steps[0].diagram, rhs: part.steps[part.steps.length - 1].diagram, relation: c.relation, valid: c.status === 'ok', check: c };
  }

  /** What the proof as a whole shows: its claim (the first line's ends), once it is proved. */
  claimEnds() {
    const ends = this.partEnds(0);
    if (!ends) return null;
    const st = this.goalStatus();
    return { ...ends, valid: st ? st.solved : ends.valid };
  }

  /** The line (other than the first) that proves the first line's claim, if any. */
  _lineProvingClaim(want) {
    const base = this.parts[0];
    if (base.steps.length < 2) return -1;
    const L = base.steps[0].diagram, R = base.steps[base.steps.length - 1].diagram;
    for (let k = 1; k < this.parts.length; k++) {
      if (this.parts[k].case !== undefined) continue;
      const e = this.partEnds(k);
      if (!e || !e.valid || (want === '=' && e.relation !== '=')) continue;
      if ((samePicture(e.lhs, L) && samePicture(e.rhs, R)) || (samePicture(e.lhs, R) && samePicture(e.rhs, L))) return k;
    }
    return -1;
  }

  /**
   * An exercise's progress (a proof with a goal). By form:
   *   equation       the first line is proved — its steps, or another line
   *                  that ends in the same two diagrams
   *   contradiction  some line proves an equation that cannot hold: one of
   *                  the premises, or two different numbers
   *   cases          every case's line is proved
   *   witness        the witness checks
   * @returns {{ solved: boolean, message: string, check: object }|null} null if the proof has no goal
   */
  goalStatus(check = this.checkAll(0)) {
    if (!this.goal) return null;
    if (this.form === 'contradiction') return this._contradictionStatus();
    if (this.form === 'cases' && this.cases) return this._casesStatus();
    if (this.form === 'witness') return this._witnessStatus(check);
    const via = this._lineProvingClaim(this.goal.relation);
    if (via > 0) return { solved: true, check, message: `✓ Solved — line ${via + 1} proves the claim` };
    return this._chainStatus(0, check);
  }

  /** Is line k (an exercise's chain) done: every step checks, enough steps, the right relation, rules named? */
  _chainStatus(k, check = this.checkAll(k)) {
    const steps = this.parts[k].steps;
    const n = steps.length, between = n - 2, need = (this.goal && this.goal.minSteps) || 1;
    const claim = `D${SUB(1)} ${check.relation} D${SUB(n)}`;
    const where = this.parts.length > 1 ? ` (${this.parts[k].label || `line ${k + 1}`})` : '';
    if (check.status !== 'ok') {
      const i = check.firstBad;
      return { solved: false, check, message: i > 0
        ? `Not yet${where}: step D${SUB(i)} → D${SUB(i + 1)} does not check — ${check.results[i].hint}`
        : `Not yet${where}: add steps between the given first and last diagrams` };
    }
    if (between < need) {
      return { solved: false, check, message: `The claim ${claim} is true${where} — now prove it: add ${need === 1 ? 'at least one step' : `at least ${need} steps`} between D${SUB(1)} and D${SUB(n)}, each made by one rule — select pieces and pick a rewrite, or ＋ Step to change a copy by hand` };
    }
    if (this.goal && this.goal.relation === '=' && check.relation !== '=') {
      const loose = steps.slice(1).map((st, j) => (st.relation === '≈' ? j + 2 : null)).filter(Boolean);
      return { solved: false, check, message: `Every step checks, but the claim is D${SUB(1)} = D${SUB(n)} and ${loose.map(j => `D${SUB(j - 1)} → D${SUB(j)}`).join(', ')} only claims ≈. Can you show = there?` };
    }
    // a step that only redraws the diagram before it (the same pieces, the same way up, and =) needs no rule; a step made by a rule names it
    const unlabelled = steps.slice(1).map((st, j) => (st.note.trim() || (check.results[j + 1] && check.results[j + 1].byRule)
      || samePictureStep(steps[j], st, check.results[j + 1]) ? null : j + 2)).filter(Boolean);
    if (unlabelled.length) {
      return { solved: false, check, message: `Every step checks. Last thing${where}: say which rule each step uses (the “rule…” box before ${unlabelled.map(j => `D${SUB(j)}`).join(', ')})` };
    }
    return { solved: true, check, message: `✓ Solved — ${claim}${where}, every step checks and names its rule` };
  }

  _contradictionStatus() {
    for (let k = 0; k < this.parts.length; k++) {
      const e = this.partEnds(k);
      if (!e || !e.valid || e.relation !== '=') continue;
      const st = this._chainStatus(k, e.check);
      if (!st.solved && !this.parts[k].from) continue;
      for (const q of this.premises) {
        if (matchesPremise(e.lhs, e.rhs, q)) return { solved: true, check: e.check, message: `✓ Solved — line ${k + 1} proves ${q.name}, which cannot hold: so the supposition is false` };
      }
      // two different numbers (no symbols): 0 = 1, say
      const r = checkStep(e.lhs.toIR(), e.rhs.toIR(), '=');
      if (r.status === 'fail' && !(r.symbols || []).length) return { solved: true, check: e.check, message: `✓ Solved — line ${k + 1} proves an equation between two different numbers: so the supposition is false` };
    }
    const supposed = this.hypotheses.filter(h => !h.by), derived = this.hypotheses.filter(h => h.by);
    const sup = (supposed.length ? supposed.map(h => h.id).join(', ') : 'a supposition') + (derived.length ? ` (and ${derived.map(h => h.id).join(', ')}, which follow${derived.length === 1 ? 's' : ''} from it)` : '');
    return { solved: false, check: this.checkAll(0), message: `Not yet: from ${sup}, reach an equation that cannot hold${this.premises.length ? ` (${this.premises.map(q => q.name).join('; ')})` : ''} — every step a rule, named` };
  }

  _casesStatus() {
    const cases = this.parts.map((p, k) => [p, k]).filter(([p]) => p.case !== undefined);
    if (!cases.length) return { solved: false, check: this.checkAll(0), message: `Split into cases on ${this.cases.variable} first` };
    const open = [];
    for (const [p, k] of cases) {
      const st = this._chainStatus(k);
      if (!st.solved) open.push({ p, st });
    }
    if (open.length) return { solved: false, check: open[0].st.check, message: open[0].st.message + (open.length > 1 ? ` (and ${open.length - 1} more case${open.length > 2 ? 's' : ''})` : '') };
    return { solved: true, check: this.checkAll(0), message: `✓ Solved — every case (${this.cases.variable} = ${this.cases.values.join(', ')}) proves the claim` };
  }

  _witnessStatus(check) {
    const steps = this.parts[0].steps;
    const prop = this.claim && this.claim.property;
    if (prop === 'orthonormalNotBasis') {
      const r = orthonormalNotBasis(steps.map(s => s.diagram));
      return { solved: r.ok, check, message: r.ok ? `✓ Solved — ${r.message}` : `Not yet: ${r.message}` };
    }
    if (check.status !== 'ok') return { solved: false, check, message: check.firstBad > 0 ? `Not yet: ${check.results[check.firstBad].hint}` : 'Not yet: give the two diagrams' };
    if (check.relation !== '≠') return { solved: false, check, message: 'Not yet: a counterexample claims ≠ between two concrete diagrams' };
    return { solved: true, check, message: '✓ Solved — a concrete counterexample: the two sides differ' };
  }

  /* ---- Undo / redo of the structure ---- */

  undo() {
    if (!this._undoStack.length) return false;
    this._redoStack.push(this._snapshot());
    this._restore(this._undoStack.pop());
    return true;
  }

  redo() {
    if (!this._redoStack.length) return false;
    this._undoStack.push(this._snapshot());
    this._restore(this._redoStack.pop());
    return true;
  }

  /* ---- Internals ---- */

  _addStep(diagram, at, source) {
    at = this._clampNew(Math.max(0, Math.min(at, this.steps.length)));
    this._edit(() => this._pushStep(this.part, diagram, source, at));
    return at;
  }

  /** Put a diagram into a line as step `at` (default: last), registered and owned by the proof. */
  _pushStep(part, diagram, source, at = part.steps.length) {
    diagram.ownerProof = this.id;
    diagram.name = `${this.name} step`;
    DocumentStore.add(diagram);
    diagram.onChange(this._onStepChange);
    // a new step claims ≈ (the safe claim), except in a goal that asks for = (or a strict proof): there it starts as =
    const relation = (this.goal && this.goal.relation === '=') || this.strict ? '=' : '≈';
    part.steps.splice(at, 0, { diagram, relation, note: '', ops: [], source });
  }

  _release(st) {
    st.diagram.offChange(this._onStepChange);
    DocumentStore.remove(st.diagram.id);
  }

  _snapshot() {
    return { name: this.name, assumptions: { ...this.assumptions }, active: this.active, form: this.form, strict: this.strict,
      parts: this.parts.map(p => ({ ...p, steps: p.steps.map(s => ({ ...s })) })),
      hypotheses: this.hypotheses.map(h => ({ ...h })), premises: this.premises.map(q => ({ ...q })),
      cases: this.cases ? { ...this.cases } : null, forAll: [...this.forAll] };
  }

  _allDiagrams(parts = this.parts, hyps = this.hypotheses, prems = this.premises) {
    return [...parts.flatMap(p => p.steps.map(s => s.diagram)), ...hyps.flatMap(h => [h.lhs, h.rhs]), ...prems.flatMap(q => [q.lhs, q.rhs])];
  }

  _restore(snap) {
    const keep = new Set(this._allDiagrams(snap.parts, snap.hypotheses, snap.premises));
    const had = new Set(this._allDiagrams());
    for (const d of had) if (!keep.has(d)) { d.offChange(this._onStepChange); DocumentStore.remove(d.id); }
    for (const d of keep) if (!had.has(d)) { DocumentStore.add(d); d.onChange(this._onStepChange); }
    this.name = snap.name;
    this.assumptions = { ...(snap.assumptions || {}) };
    this.parts = snap.parts.map(p => ({ ...p, steps: p.steps.map(s => ({ ...s })) }));
    this.active = Math.min(snap.active || 0, this.parts.length - 1);
    this.form = snap.form; this.strict = snap.strict;
    this.hypotheses = snap.hypotheses.map(h => ({ ...h }));
    this.premises = snap.premises.map(q => ({ ...q }));
    this.cases = snap.cases; this.forAll = [...snap.forAll];
    DocumentStore.notifyListChange();
    this._notify();
  }

  _edit(fn) {
    this._undoStack.push(this._snapshot());
    if (this._undoStack.length > 100) this._undoStack.shift();
    this._redoStack = [];
    fn();
    this._notify();
  }
}

/**
 * A witness that some states are an orthonormal set but not a basis (PQP
 * Def. 5.5): each diagram one concrete state on the same wires, each of
 * norm 1, each pair orthogonal, and fewer of them than the dimension.
 */
function orthonormalNotBasis(docs) {
  const vecs = [];
  for (const d of docs) {
    const ir = d.toIR();
    if (!ir.isValid) return { ok: false, message: 'a diagram has errors' };
    if (ir.inputBoundary.length) return { ok: false, message: 'each diagram should be a state (no inputs)' };
    const r = checkStep(ir, ir, '=');
    if ((r.symbols || []).length) return { ok: false, message: `the states must be concrete: give ${r.symbols.join(', ')} numbers` };
    const t = contractIR(ir).tensor;
    if (!t) return { ok: false, message: 'a state could not be worked out' };
    vecs.push(t);
  }
  if (!vecs.length) return { ok: false, message: 'give the states of your set, one diagram each' };
  const dim = vecs[0].rows;
  if (vecs.some(v => v.rows !== dim)) return { ok: false, message: 'the states should all be on the same wires' };
  const dot = (u, v) => { let re = 0, im = 0; for (let i = 0; i < u.rows; i++) { const [a, b] = u.get(i, 0), [c, e] = v.get(i, 0); re += a * c + b * e; im += a * e - b * c; } return [re, im]; };
  for (let i = 0; i < vecs.length; i++) {
    const [n] = dot(vecs[i], vecs[i]);
    if (Math.abs(n - 1) > 1e-9) return { ok: false, message: `state ${i + 1} is not normalized (⟨ψ|ψ⟩ = ${n.toFixed(3)})` };
    for (let j = 0; j < i; j++) { const [re, im] = dot(vecs[j], vecs[i]); if (Math.hypot(re, im) > 1e-9) return { ok: false, message: `states ${j + 1} and ${i + 1} are not orthogonal` }; }
  }
  if (vecs.length >= dim) return { ok: false, message: `${vecs.length} orthonormal states on ${Math.log2(dim)} wire${dim > 2 ? 's' : ''} are a basis (the dimension is ${dim}): leave some out` };
  return { ok: true, message: `${vecs.length} orthonormal state${vecs.length === 1 ? '' : 's'}, fewer than the dimension ${dim}: an orthonormal set that is not a basis` };
}

/**
 * demo-kit — helpers for building Demo workbooks from code (used by
 * build-demos.mjs and the textbook chapters in textbook/).
 *
 * Everything here uses the app's own document model, so a workbook built
 * with it is exactly what the app would save.
 */
import '../js/QppSetup.js';                 // the app's document kinds and settings (core/js/App.js)
import DocumentStore from '../core/js/editors/DocumentStore.js';
import DiagramDocument from '../js/editors/DiagramEditor/DiagramDocument.js';
import DiagramNode, { NODE_TYPES as NT } from '../js/editors/DiagramEditor/DiagramNode.js';
import DiagramWire from '../js/editors/DiagramEditor/DiagramWire.js';
import CircuitDocument, { CELL_IDS } from '../js/editors/CircuitEditor/CircuitDocument.js';
import ProofDocument from '../js/editors/EquationEditor/ProofDocument.js';
import { derivedDiagram } from '../js/editors/CircuitEditor/CircuitDiagramLink.js';
import Tensor from '../js/core/Tensor.js';
import { latexToUnicode } from '../js/core/LatexSymbols.js';
import { pullTautChecked } from '../js/editors/DiagramEditor/PullTaut.js';
import { rulesFor, applyRewrite, setProofLookup } from '../js/editors/DiagramEditor/Rewrites.js';

// Rewrites in a proof step look up its proof (its assumptions, its “for all” outcome variables), as the Proof Editor arranges in the app
setProofLookup(id => DocumentStore.get(id));

/* ---------------- Helpers ---------------- */

export const add = (doc, type, x, y, { i, o, label, tensor } = {}) => {
  const n = new DiagramNode(type, x, y);
  if (i !== undefined) n.inputs = i;
  if (o !== undefined) n.outputs = o;
  if (label !== undefined) n.label = latexToUnicode(label);   // stored as Unicode, as the inspector stores it
  if (tensor) n.tensor = tensor;
  doc.nodes.set(n.id, n);
  return n;
};
export const wire = (doc, a, ap, b, bp) => doc.wires.push(new DiagramWire(a.id, ap, b.id, bp));
export const scalar = (doc, value, label, x = 340, y = 520) =>
  add(doc, NT.SCALAR, x, y, { label, tensor: new Tensor(1, 1, [[value, 0]]) });
export const R2 = Math.SQRT1_2;

/* Little pieces the chapters draw with */
/** A doubled (thick) node: PQP's f̂ = f̄ ⊗ f. */
export const T = (d, type, x, y, o = {}) => { const n = add(d, type, x, y, o); n.thick = true; return n; };
/** A white dot whose legs are each quantum ('q', thick) or classical ('c', thin). */
export const dot = (d, x, y, ins, outs) => {
  const n = add(d, NT.DOT, x, y, { i: ins.length, o: outs.length });
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};
/** ⏚ */
export const disc = (d, x, y) => add(d, NT.DISCARD, x, y);
/** A plain wire piece (an input or output leg). */
export const inWire = (d, x, y) => add(d, NT.IDENTITY, x, y);
/** A number. */
export const num = (d, label, x, y) => add(d, NT.SCALAR, x, y, { label });
/** A matrix from rows of numbers or [re, im] pairs. */
export const mat = rows => Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));

export function circuit(name, n, cells, inputs) {
  const c = DocumentStore.add(new CircuitDocument(name, n));
  // All the cells in one edit: the editor drops empty steps after every edit, so cells placed one by one
  // after a gap (steps 1, 2 with step 0 empty) would slide into different steps from each other.
  for (const [, q, gate] of cells) {
    if (!CELL_IDS.has(gate)) throw new Error(`circuit "${name}": unknown gate "${gate}"`);
    if (q < 0 || q >= n) throw new Error(`circuit "${name}": no qubit ${q}`);
  }
  c._edit(() => {
    for (const [t, q, gate, param] of cells) {
      while (c.columns.length <= t) c.columns.push(Array(n).fill(null));
      c.columns[t][q] = param ? { gate, param } : { gate };
    }
  });
  (inputs || []).forEach((s, q) => c.setInput(q, s));
  derivedDiagram(c);
  return c;
}

/**
 * A proof from a list of steps: { build(doc) | from: diagram, relation, note }.
 * It must check, unless mayFail (an exercise's deliberately wrong claim).
 */
export function proof(name, steps, assumptions = {}, { mayFail = false } = {}) {
  const p = DocumentStore.add(new ProofDocument(name));
  p.assumptions = { ...assumptions };
  steps.forEach((st, k) => {
    if (st.from) p.insertDiagram(st.from);
    else { p.addEmptyStep(); st.build(p.steps[k].diagram); }
    if (k > 0) { p.steps[k].relation = st.relation || '='; p.steps[k].note = st.note || ''; }
  });
  p._undoStack = [];
  const r = p.checkAll();
  if (r.status !== 'ok' && r.status !== 'empty' && !mayFail) {
    throw new Error(`Demo proof "${name}" does not check at step ${r.firstBad}: ${r.results[r.firstBad].hint}`);
  }
  return p;
}

/**
 * A proof made the way a student makes one in the Proof Editor: each step is
 * the step before, copied, with one of the Playground's rewrites applied
 * (recorded as its ops, so the step says what made it).
 *   start: a diagram document (copied in) or a builder d => …
 *   moves: [{ rule, pick: d => nodes the rewrite is applied to, note? }]
 */
export function rewriteProof(name, start, moves, assumptions = {}) {
  const p = DocumentStore.add(new ProofDocument(name));
  p.assumptions = { ...assumptions };
  if (typeof start === 'function') { p.addEmptyStep(); start(p.steps[0].diagram); } else p.insertDiagram(start);
  for (const mv of moves) {
    const at = p.duplicateStep(p.steps.length - 1), d = p.steps[at].diagram, keys = [...d.nodes.keys()];
    const ids = mv.pick(d).map(n => n.id);
    const rule = rulesFor(d, ids).find(r => r.id === mv.rule);
    if (!rule) throw new Error(`Demo proof "${name}": ${mv.rule} does not apply at step ${at + 1}`);
    const res = applyRewrite(d, rule);
    if (!res.ok) throw new Error(`Demo proof "${name}": ${mv.rule} at step ${at + 1}: ${res.why}`);
    p.steps[at].relation = res.relation;
    p.steps[at].ops = [{ op: 'rewrite', rule: mv.rule, sel: ids.map(id => keys.indexOf(id)) }];
    p.steps[at].note = mv.note || (rule.name[0].toLowerCase() + rule.name.slice(1) + (res.scalar ? ` (× ${res.scalar})` : ''));
    for (const n of d.nodes.values()) n.selected = false;
    d._undoStack = [];
  }
  p._undoStack = [];
  const r = p.checkAll();
  if (r.status !== 'ok') throw new Error(`Demo proof "${name}" does not check at step ${r.firstBad}: ${r.results[r.firstBad].hint}`);
  return p;
}

export const leaf = (editorType, state) => ({ type: 'leaf', editorType, state });
export const split = (direction, ratio, a, b) => ({ type: 'split', direction, ratio, children: [a, b] });


/**
 * An exercise's goal proof: the given first step and the goal (last step),
 * locked; the student fills in the steps between (ProofDocument.goal).
 * The claim itself must check, so every goal set is one that can be proved.
 */
export function goalProof(name, given, goal, { relation = '=', minSteps = 1, assumptions = {} } = {}) {
  const p = proof(name, [given, { ...goal, relation, note: '' }], assumptions);
  p.goal = { minSteps, relation };
  p.steps[1].note = '';
  return p;
}

/**
 * An exercise's proof beyond a chain of equations (ProofDocument): its form,
 * strictness, hypotheses, premises and claim. given / goal: builders of the
 * claim's two diagrams (goal omitted for a contradiction or a witness, whose
 * first line the student draws). hypotheses: [[lhs, rhs, by?], …] builders (by: the cited result one follows from);
 * premises: [{ name, text, lhs, rhs }]. An equation's claim must hold for
 * linear maps when it has no hypotheses (so every goal set can be proved).
 */
export function richProof(name, { form = 'equation', strict = false, given = null, goal = null, relation = '=', minSteps = 1,
  assumptions = {}, hypotheses = [], premises = [], forAll = [], claim = null } = {}) {
  const p = DocumentStore.add(new ProofDocument(name));
  p.assumptions = { ...assumptions };
  p.form = form; p.strict = strict; p.forAll = [...forAll]; p.claim = claim ? { ...claim } : null;
  const mk = b => { const d = new DiagramDocument('part'); b(d); return d; };
  for (const [l, r, by] of hypotheses) p.addHypothesis(mk(l), mk(r), { given: true, by: by || null });   // by: a cited result it follows from
  for (const q of premises) p.addPremise(q.name, mk(q.lhs), mk(q.rhs), q.text || '', { given: true });
  if (given) p.insertDiagram(mk(given));
  if (goal) { p.insertDiagram(mk(goal)); p.steps[1].relation = relation; p.steps[1].note = ''; }
  if (!given && !goal) p.addEmptyStep();
  for (const st of p.steps) st.source = null;
  p.goal = { minSteps, relation };
  if (form === 'equation' && !hypotheses.length && given && goal) {
    const r = p.checkAll();
    const ok = p.strict ? (() => { p.strict = false; const x = p.checkAll(); p.strict = true; return x; })() : r;
    if (ok.status !== 'ok') throw new Error(`Exercise proof "${name}": its claim does not hold — ${ok.results[1] && ok.results[1].hint}`);
  }
  p._undoStack = [];
  return p;
}

/** A copy of a diagram's contents into a step being built (d.nodes/wires replaced). */
export const copyInto = src => d => { const c = DiagramDocument.copyOf(src); d.nodes = c.nodes; d.wires = c.wires; };

/** A standalone diagram in the workbook (shown in Diagram Editor panels, insertable in proofs). */
export function diagram(name, build) {
  const d = DocumentStore.create('diagram', name);
  build(d);
  d._undoStack = [];
  return d;
}

/** The usual exercise layout: the Exercise Area on the left, the work on the right. */
export const withExercise = (work, ratio = 0.27) => split('horizontal', ratio, leaf('Exercise Area', {}), work);

export { DocumentStore, DiagramDocument, DiagramNode, NT, DiagramWire, CircuitDocument, ProofDocument, derivedDiagram, Tensor, pullTautChecked };

/**
 * ExerciseAuthoring — what an instructor needs to write an exercise of their
 * own (the Exercise Area's authoring form uses it; ClassesPanel assigns it).
 *
 * A draft is a workbook's `exercise` with draft: true:
 *
 *   { draft: true, title, level, statement, done, ungraded: [text],
 *     checks: [check],                       // as ExerciseGrader reads them
 *     starter: { documents, layout, savedAt } | null,
 *                                            // the workbook as students should get it
 *     assigned: [{ id, classId, className, number }] }
 *                                            // where it has been assigned (to update it there)
 *
 * The workbook itself goes on holding the author's own work, typically the
 * model answer, so the checks can be tried on both: on the answer they should
 * pass, on the starter they should not. Assigning sends the starter only
 * (assignmentWorkbook), with each goal proof's goal written into it.
 *
 * A draft has no id, so nothing about it is recorded as progress and it does
 * not save itself; the server gives the assigned copy its id (a-…).
 */
import DiagramDocument from '../editors/DiagramEditor/DiagramDocument.js';
import CircuitDocument from '../editors/CircuitEditor/CircuitDocument.js';
import ProofDocument from '../editors/EquationEditor/ProofDocument.js';
import diagramToDirac from './DiagramToDirac.js';
import SyncController from './SyncController.js';

/** Pieces that are wiring, not content (a check on "the pieces used" ignores them). */
const STRUCTURAL = new Set(['cup', 'cap', 'swap', 'identity']);

/**
 * The check kinds the authoring form offers, in its menu's order: what each
 * one asks, and the label a new one gets (the author can change it).
 */
export const CHECK_KINDS = {
  diagram: { menu: 'A diagram is a given value', label: c => `“${c.doc || '…'}” is right` },
  goal: { menu: 'A proof gets from its first step to its last', label: c => `The proof “${c.proof || '…'}” is solved` },
  proof: { menu: 'A proof checks (every step)', label: c => `Every step of “${c.proof || '…'}” checks` },
  formula: { menu: 'A Dirac formula is written for a diagram', label: c => `A formula for “${c.doc || '…'}” is written` },
  matrix: { menu: 'A diagram’s matrix has properties', label: c => `“${c.doc || '…'}” has the properties asked for` },
  circuit: { menu: 'A circuit has gates in it', label: c => `The circuit “${c.doc || '…'}” has gates in it` },
  newProof: { menu: 'A new proof of the student’s own', label: () => 'A proof of your own that checks' },
  choice: { menu: 'A multiple-choice question', label: c => `Question: ${(c.question || '…').replace(/\s+/g, ' ').slice(0, 48)}${(c.question || '').length > 48 ? '…' : ''}` },
};

/** Matrix properties the 'matrix' check can ask for (ExerciseGrader / LinAlg names). */
export const MATRIX_PROPERTIES = { unitary: 'unitary', isometry: 'an isometry', selfAdjoint: 'self-adjoint', positive: 'positive', projector: 'a projector' };

/** A new draft for the open workbook. */
export function newDraft(title = '') {
  return { draft: true, title, level: 1, statement: '', done: '', ungraded: [], checks: [], starter: null, assigned: [] };
}

/**
 * The author's own version of an existing exercise (e.g. a textbook one):
 * the same statement and checks, as a draft of theirs. The open workbook
 * becomes its starter.
 */
export function draftFrom(ex, starter = null) {
  const { id, number, book, chapter, className, answers, ...rest } = JSON.parse(JSON.stringify(ex));   // eslint-disable-line no-unused-vars
  return { ...newDraft(), ...rest, title: rest.title || '', draft: true, starter, assigned: [] };
}

/** A new check of `kind`, with sensible first values for the documents there are. */
export function newCheck(kind, docs) {
  const first = k => (docs.find(d => d.kind === k) || {}).name || '';
  const anyDiagram = (docs.find(d => d.kind === 'diagram' || d.kind === 'circuit') || {}).name || '';
  let c;
  switch (kind) {
    case 'diagram': c = { kind, doc: anyDiagram, equals: '' }; break;
    case 'goal': c = { kind, proof: first('proof'), minSteps: 1 }; break;
    case 'proof': c = { kind, proof: first('proof'), status: 'ok', notes: true }; break;
    case 'formula': c = { kind, doc: anyDiagram }; break;
    case 'matrix': c = { kind, doc: anyDiagram, is: [] }; break;
    case 'circuit': c = { kind, doc: first('circuit'), minColumns: 1 }; break;
    case 'newProof': c = { kind, exclude: docs.filter(d => d.kind === 'proof').map(d => d.name), symbolic: false }; break;
    case 'choice': c = { kind, id: `q${Math.random().toString(36).slice(2, 8)}`, question: '', options: ['', ''], answer: 0, explain: '' }; break;
    default: throw new Error(`Unknown check ${kind}`);
  }
  return { ...c, label: CHECK_KINDS[kind].label(c) };
}

/** Does a check still have the label it was given automatically (so it can follow its fields)? */
export const hasDefaultLabel = (c, before) => !c.label || (!!CHECK_KINDS[c.kind] && c.label === CHECK_KINDS[c.kind].label(before || c));   // kinds the authoring tool does not make (pattern, code, …) keep their label

/** The checks, with a document renamed from `from` to `to` wherever they name it. */
export function renameInChecks(checks, from, to) {
  return (checks || []).map(c => {
    const out = { ...c };
    for (const k of ['doc', 'proof', 'last', 'of', 'notEqual', 'sameAs', 'unitary']) if (out[k] === from) out[k] = to;
    if (out.kronOf) out.kronOf = out.kronOf.map(n => (n === from ? to : n));
    if (out.exclude) out.exclude = out.exclude.map(n => (n === from ? to : n));
    if (hasDefaultLabel(c)) out.label = CHECK_KINDS[c.kind] ? CHECK_KINDS[c.kind].label(out) : out.label;
    return out;
  });
}

/**
 * The exact Dirac formula of a diagram or circuit as it is now, for a
 * 'diagram' check's `equals`.
 * @returns {{ latex: string }|{ error: string }}
 */
export function captureFormula(doc) {
  if (!doc) return { error: 'Choose a diagram first' };
  if (doc.nodes && !doc.nodes.size) return { error: `“${doc.name}” is empty: draw the answer in it first` };
  let r;
  try { r = typeof doc.generateDirac === 'function' ? doc.generateDirac() : diagramToDirac(doc); } catch (e) { return { error: e.message }; }
  const candidates = r.familiar ? [r.familiar.latex, r.pqp && r.pqp.latex] : [r.latex];
  for (const latex of candidates.filter(Boolean)) if (SyncController.check(doc, latex).exact) return { latex };
  return { error: r.reason || r.info || `No exact formula for “${doc.name}” (it may be too large, or have errors)` };
}

/** The labels on a diagram's pieces, by type (structural ones left out), for a check's `nodes`. */
export function captureNodes(doc) {
  const out = {};
  if (!doc || !doc.nodes) return null;
  for (const n of doc.nodes.values()) {
    if (STRUCTURAL.has(n.type.key)) continue;
    (out[n.type.key] ||= []).push(n.label || '');
  }
  for (const k of Object.keys(out)) out[k].sort();
  return out;
}

/** "2 morphisms f, g · 1 state ψ" — a 'nodes' spec, for people. */
export function nodesText(nodes) {
  return Object.entries(nodes || {}).map(([type, labels]) =>
    `${labels.length} ${type}${labels.length === 1 ? '' : 's'}${labels.some(Boolean) ? ' ' + labels.filter(Boolean).join(', ') : ''}`).join(' · ');
}

/** The workbook's documents (JSON), with each goal check's goal set on its proof. */
function withGoals(documents, checks) {
  const goals = new Map((checks || []).filter(c => c.kind === 'goal' && c.proof)
    .map(c => [c.proof, { minSteps: Math.max(1, c.minSteps || 1), ...(c.relation ? { relation: c.relation } : {}) }]));
  return documents.map(d => (d.kind === 'proof' && goals.has(d.data.name) ? { ...d, data: { ...d.data, goal: goals.get(d.data.name) } } : d));
}

/** Set each goal check's goal on the live proof of that name (so the author can try it). */
export function applyGoals(proofs, checks) {
  for (const c of checks || []) {
    if (c.kind !== 'goal') continue;
    const p = proofs.find(x => x.name === c.proof);
    if (!p) continue;
    const goal = { minSteps: Math.max(1, c.minSteps || 1), ...(c.relation ? { relation: c.relation } : {}) };
    if (JSON.stringify(p.goal) !== JSON.stringify(goal)) { p.goal = goal; p._notify(); }
  }
}

/**
 * The workbook a class gets: the starter's documents and panels (or, with no
 * starter saved, the workbook as it is), goals set, and the exercise without
 * the author's own fields. The server stamps its id and number.
 * @param {object} wb — the author's workbook (Session.capture())
 */
export function assignmentWorkbook(wb) {
  const ex = wb.exercise;
  if (!ex) throw new Error('This workbook is not an exercise');
  const { draft, starter, assigned, ...exercise } = ex;   // eslint-disable-line no-unused-vars
  const base = starter ? { documents: starter.documents, layout: starter.layout } : { documents: wb.documents, layout: wb.layout };
  return { ...wb, documents: withGoals(base.documents, ex.checks), layout: withExerciseArea(base.layout), exercise };
}

/** A layout with an Exercise Area in it (students read the task there): one is added on the left if it has none. */
export function withExerciseArea(layout) {
  const has = n => !!n && (n.type === 'split' ? n.children.some(has) : n.editorType === 'Exercise Area');
  if (!layout || has(layout)) return layout;
  return { type: 'split', direction: 'horizontal', ratio: 0.27, children: [{ type: 'leaf', editorType: 'Exercise Area', state: {} }, layout] };
}

/**
 * The starter as a stand-alone set of documents the grader can read
 * (`list(kind)`), without opening it: the author's workbook stays as it is.
 */
export function starterStore(ex) {
  if (!ex || !ex.starter) return null;
  const docs = withGoals(ex.starter.documents, ex.checks);
  const out = [];
  const diagrams = new Map();
  for (const d of docs) if (d.kind === 'circuit') out.push(CircuitDocument.fromJSON(d.data));
  for (const d of docs) if (d.kind === 'diagram') { const doc = DiagramDocument.fromJSON({ ...d.data, ownerProof: null }); diagrams.set(d.id, doc); if (!d.data.ownerProof && !d.data.derivedFrom) out.push(doc); }
  for (const d of docs) if (d.kind === 'proof') out.push(ProofDocument.fromJSON(d.data, diagrams));
  return { list: kind => (kind ? out.filter(d => d.kind === kind) : out.slice()) };
}

/** "2 diagrams · 1 proof" for a starter. */
export function starterSummary(starter) {
  if (!starter) return '';
  const n = k => starter.documents.filter(d => d.kind === k && !(k === 'diagram' && (d.data.ownerProof || d.data.derivedFrom))).length;
  const part = (k, one) => { const c = n(k); return c ? `${c} ${one}${c === 1 ? '' : 's'}` : null; };
  return [part('circuit', 'circuit'), part('diagram', 'diagram'), part('proof', 'proof')].filter(Boolean).join(' · ') || 'empty';
}

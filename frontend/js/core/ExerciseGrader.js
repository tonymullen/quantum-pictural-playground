/**
 * ExerciseGrader — check a textbook exercise's work when the student presses
 * Submit in the Exercise Area.
 *
 * An exercise lists the parts a computer can check (`checks`) and, separately,
 * the parts it cannot (`ungraded`: explanations, proofs on paper). Each check
 * is one of:
 *
 *   { kind: 'diagram', doc?, equals, nodes?, label }
 *       The diagram named `doc` (or, without `doc`, some diagram) is exactly
 *       the Dirac formula `equals`. `nodes` ({ state: ['0'], effect: ['0'] })
 *       also fixes the labels on nodes of those types, so a diagram that
 *       merely has the same value does not count.
 *   { kind: 'formula', doc, tensor?, orderMatters?, label }
 *       A formula the student wrote (in a Dirac Formula Editor linked to the
 *       document, or saved in any editor's list) is exactly the document.
 *       tensor: true / false asks for one written with / without ⊗.
 *       orderMatters (circuits): it must also NOT be the same circuit read in
 *       the other ⊗ order, so a formula that verifies either way (a symmetric
 *       state like the Bell state) does not count.
 *   { kind: 'proof', proof, status, relation?, minSteps?, first?, last?, notes?, label }
 *       The proof's overall check is `status` ('ok' or 'fail'); with
 *       relation '=' every step claims =; `first` is a formula the first step
 *       must still equal; `last` names a diagram the last step must be; with
 *       notes every step after the first has a rule note.
 *   { kind: 'goal', proof, label }       a goal proof is solved
 *   { kind: 'circuit', doc, minColumns?, order?, label }   enough columns; the ⊗ order set to `order`
 *   { kind: 'newProof', exclude, symbolic, label }
 *       A proof of the student's own (not one of `exclude`) that checks, with
 *       ≥ 2 steps: symbolic → every box, state, effect and number is a symbol;
 *       otherwise → at least one concrete piece (a basis state, H, a spider, a
 *       number).
 *
 * Feedback says what is missing, never what the answer is.
 */
import diagramToIR from './DiagramToIR.js';
import SyncController from './SyncController.js';
import { checkStep, diagramSymbols } from './ProofCheck.js';

const toIR = doc => (typeof doc.toIR === 'function' ? doc.toIR() : diagramToIR(doc));
const STRUCTURAL = new Set(['cup', 'cap', 'swap', 'identity']);
const hasTensor = latex => /\\otimes|⊗/.test(latex);

/**
 * @param {object[]} checks — the exercise's checks
 * @param {{ store: object, formulas: {docId: string|null, text: string}[] }} ctx
 *   store: the DocumentStore; formulas: what the student has written in Dirac editors
 * @returns {{ results: {label: string, ok: boolean, detail: string}[], passed: number, total: number }}
 */
export function gradeExercise(checks, ctx) {
  const results = (checks || []).map(c => {
    let r;
    try { r = GRADERS[c.kind] ? GRADERS[c.kind](c, ctx) : { ok: false, detail: `Unknown check ${c.kind}` }; }
    catch (e) { r = { ok: false, detail: `Could not check this: ${e.message}` }; }
    return { label: c.label, ok: !!r.ok, detail: r.detail || '' };
  });
  return { results, passed: results.filter(r => r.ok).length, total: results.length };
}

const byName = (store, kind, name) => store.list(kind).find(d => d.name === name) || null;

/** Labels on the nodes of each type in `spec` match it exactly (as multisets). */
function nodesMatch(doc, spec) {
  if (!spec) return true;
  for (const [type, labels] of Object.entries(spec)) {
    const have = [...doc.nodes.values()].filter(n => n.type.key === type).map(n => n.label).sort();
    if (JSON.stringify(have) !== JSON.stringify([...labels].sort())) return false;
  }
  return true;
}

const GRADERS = {
  diagram(c, { store }) {
    const docs = c.doc ? [byName(store, 'diagram', c.doc)].filter(Boolean) : store.list('diagram');
    if (c.doc && !docs.length) return { detail: `There is no diagram called “${c.doc}” any more` };
    let near = null;
    for (const d of docs) {
      if (!d.nodes.size) continue;
      const r = SyncController.check(d, c.equals);
      if (r.exact && nodesMatch(d, c.nodes)) return { ok: true, detail: c.doc ? '' : `“${d.name}”` };
      if (r.exact) near = d;   // the right value, built from other pieces
    }
    if (c.doc && !docs[0].nodes.size) return { detail: `“${c.doc}” is still empty` };
    if (near) return { detail: `“${near.name}” has the right value, but not from the states and effects asked for` };
    return { detail: c.doc ? `“${c.doc}” is not this yet` : 'No diagram is this yet' };
  },

  formula(c, { store, formulas }) {
    const doc = byName(store, 'diagram', c.doc) || byName(store, 'circuit', c.doc);
    if (!doc) return { detail: `There is no diagram called “${c.doc}” any more` };
    const texts = [...new Set(formulas.filter(f => f.text && (f.docId === doc.id || f.docId === null)).map(f => f.text.trim()))];
    const wanted = texts.filter(t => c.tensor === undefined || hasTensor(t) === c.tensor);
    // the same circuit in the other ⊗ order (a copy: the student's circuit is not touched)
    const flipped = c.orderMatters && doc.kind === 'circuit'
      ? doc.constructor.fromJSON({ ...doc.toJSON(), tensorOrder: doc.tensorOrder === 'little-endian' ? 'big-endian' : 'little-endian' }) : null;
    let either = false;
    for (const t of wanted) {
      if (!SyncController.check(doc, t).exact) continue;
      if (flipped && SyncController.check(flipped, t).exact) { either = true; continue; }
      return { ok: true, detail: '' };
    }
    if (either) return { detail: `Your formula for “${c.doc}” verifies in both ⊗ orders, so it cannot tell them apart yet — change the circuit so that the order makes a difference` };
    const how = c.tensor === true ? ' written with ⊗' : c.tensor === false ? ' written without ⊗' : '';
    if (!wanted.length) return { detail: `No formula${how} for “${c.doc}” yet: write one in the Dirac Formula Editor (choose “${c.doc}” in its menu), or keep it with ＋ Save Formula` };
    return { detail: `None of your formulas${how} for “${c.doc}” is equal to it yet — press Verify to see why` };
  },

  proof(c, { store }) {
    const p = byName(store, 'proof', c.proof);
    if (!p) return { detail: `There is no proof called “${c.proof}” any more` };
    const n = p.steps.length;
    if (n < (c.minSteps || 2)) return { detail: `The proof needs ${c.minSteps || 2} steps or more` };
    if (c.first) {
      const r = SyncController.check(p.steps[0].diagram, c.first);
      if (!r.exact) return { detail: 'The first step has changed: the proof should still start from the given diagram' };
    }
    if (c.last) {
      const target = byName(store, 'diagram', c.last);
      if (!target) return { detail: `There is no diagram called “${c.last}” any more` };
      const same = checkStep(toIR(p.steps[n - 1].diagram), toIR(target), '=');
      if (same.status !== 'ok') return { detail: `The last step should be “${c.last}” (Insert diagram…)` };
    }
    const all = p.checkAll();
    if (c.status === 'ok' && all.status !== 'ok') return { detail: 'Not every step checks yet' };
    if (c.status === 'fail' && all.status !== 'fail') return { detail: 'This proof was expected not to check' };
    if (c.relation === '=' && p.steps.slice(1).some(s => s.relation !== '=')) return { detail: 'Every step should claim =, not ≈' };
    if (c.notes) {
      const missing = p.steps.slice(1).findIndex(s => !s.note.trim());
      if (missing >= 0) return { detail: 'Write something in the rule… box of every step' };
    }
    return { ok: true, detail: '' };
  },

  goal(c, { store }) {
    const p = byName(store, 'proof', c.proof);
    if (!p) return { detail: `There is no proof called “${c.proof}” any more` };
    const st = p.goalStatus();
    return st && st.solved ? { ok: true, detail: '' } : { detail: st ? st.message : 'This proof has no goal' };
  },

  circuit(c, { store }) {
    const d = byName(store, 'circuit', c.doc);
    if (!d) return { detail: `There is no circuit called “${c.doc}” any more` };
    if (c.minColumns && d.columns.length < c.minColumns)
      return { detail: `The circuit has ${d.columns.length} column${d.columns.length === 1 ? '' : 's'}; add a gate in a new one` };
    if (c.order && d.tensorOrder !== c.order)
      return { detail: `Set the circuit's ⊗ order to ${c.order === 'little-endian' ? 'Top wire last (Qiskit)' : 'Top wire first (N&C)'}` };
    return { ok: true, detail: '' };
  },

  newProof(c, { store }) {
    const exclude = new Set(c.exclude || []);
    const mine = store.list('proof').filter(p => !exclude.has(p.name));
    if (!mine.length) return { detail: 'Make a proof of your own with ＋ New in the Diagram Equation Editor' };
    const kindOk = p => p.steps.every(st => {
      const ir = toIR(st.diagram);
      const syms = new Set(diagramSymbols(ir));
      const concrete = [...st.diagram.nodes.values()].some(n => !STRUCTURAL.has(n.type.key) && !syms.has(n.label));
      return c.symbolic ? !concrete : true;
    }) && (c.symbolic || p.steps.some(st => {
      const syms = new Set(diagramSymbols(toIR(st.diagram)));
      return [...st.diagram.nodes.values()].some(n => !STRUCTURAL.has(n.type.key) && !syms.has(n.label));
    }));
    const right = mine.filter(p => p.steps.length >= 2 && kindOk(p));
    if (right.some(p => p.checkAll().status === 'ok')) return { ok: true, detail: '' };
    if (right.length) return { detail: 'You have a proof of this kind, but not every step checks yet' };
    return { detail: c.symbolic
      ? 'None of your proofs uses only symbols (boxes, states and effects named like f, ψ) and plain wires'
      : 'None of your proofs uses a concrete piece (a state labelled 0 or +, an H box, a number)' };
  },
};

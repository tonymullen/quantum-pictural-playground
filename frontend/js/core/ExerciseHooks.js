/**
 * ExerciseHooks — what the core's Exercise Area needs from the Quantum Pictural Playground (App.gradingContext,
 * App.authoring; core/js/App.js):
 *
 *   gradingContext(layoutSpec)  what the quantum checks read beyond the documents: the formulas written in Dirac
 *                               Formula Editors, the patterns in Pattern Editors, the codes in Code Editors
 *   authoring                   the teachers' authoring form (ExerciseAuthor), and how a textbook exercise becomes
 *                               a draft of one's own (its proofs' goals carried on the checks, and set again)
 */
import ExerciseAuthor from '../editors/ExercisePanel/ExerciseAuthor.js';
import { patternsInLayout, codesInLayout } from './ExerciseGrader.js';
import { applyGoals, renameInChecks } from './ExerciseAuthoring.js';

/**
 * What the student has written in Dirac Formula Editors: each editor's own expression (if they typed it, not
 * Generate) for its linked document, and every saved formula (each saved for the document it was written for).
 */
export function writtenFormulas(spec) {
  const out = [];
  const walk = n => {
    if (!n) return;
    if (n.type === 'split') { n.children.forEach(walk); return; }
    const st = n.state;
    if (n.editorType !== 'Dirac Formula Editor' || !st) return;
    if (st.authored && st.text) out.push({ docId: st.docId || null, text: st.text });
    for (const f of st.formulas || []) out.push(typeof f === 'string' ? { docId: null, text: f } : { docId: f.docId || null, text: f.text });
  };
  walk(spec);
  return out;
}

export const gradingContext = spec => ({ formulas: writtenFormulas(spec), patterns: patternsInLayout(spec), codes: codesInLayout(spec) });

export const authoring = {
  Author: ExerciseAuthor,
  /** A textbook goal keeps its step count and relation on the proof: the draft's goal checks carry them. */
  prepareDraft(ex, store) {
    const proofs = store.list('proof');
    const checks = (ex.checks || []).map(c => {
      const g = c.kind === 'goal' && (proofs.find(p => p.name === c.proof) || {}).goal;
      return g ? { ...c, minSteps: g.minSteps || 1, ...(g.relation ? { relation: g.relation } : {}) } : c;
    });
    return { ...ex, checks };
  },
  afterDraft(draft, store) { applyGoals(store.list('proof'), draft.checks); },
  renameInChecks,
};

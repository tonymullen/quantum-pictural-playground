/**
 * ProofLogic — checking the steps of a proof by the rules they use, not by
 * numbers.
 *
 * A step made with the Playground's tools records what was done to the step
 * before it: its ops, e.g. [{ op: 'rewrite', rule: 'fuse', sel: [2, 3] }]
 * (sel: node positions in the diagram as it was). Checking a step replays its
 * ops on a copy of the step before, and compares the result with the step
 * picture for picture (Picture.js). That is exact, it holds in every process
 * theory, and — unlike checking with random numbers — it is still right
 * when the step uses a hypothesis that is false (a proof by contradiction
 * supposes something false on purpose).
 *
 *   replayOps(prev, ops, proof)        → { doc, uses: Set<ruleId> } | { why }
 *   verifyOps(prev, next, ops, proof)  → { ok, hint, uses, general }   (general: rules used only in a form that holds in every theory with spiders)
 *   deriveEnds(part, proof, store)     → { lhs, rhs, relation } | { why }  (a line from a line or a proof)
 *   matchesPremise(lhs, rhs, premise)  → bindings | null
 *   relabel(doc, map)                  → a copy with symbols renamed (U → V†)
 */
import DiagramDocument from '../DiagramEditor/DiagramDocument.js';
import { rulesFor, applyRewrite, holdsInEveryTheory } from '../DiagramEditor/Rewrites.js';
import { copyFragment, pasteFragment, replaceRegion, fits } from '../DiagramEditor/Fragment.js';
import { unfoldBox, foldRegion, adjointFragment, isFolded } from '../DiagramEditor/Fold.js';
import { pullTautChecked } from '../DiagramEditor/PullTaut.js';
import { samePicture, matchPicture, pictureKey } from '../../core/Picture.js';

/** A number as subscript digits: 12 → ₁₂ (D₁₂, H₂, L₃). */
export const SUB = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');

/** A fragment as a diagram of its own (for comparing it with a hypothesis's side). */
export function docOfFragment(frag, tensorOrder = 'big-endian') {
  const d = new DiagramDocument('fragment');
  d.tensorOrder = tensorOrder;
  pasteFragment(d, frag, 0, 0);
  return d;
}

/** The whole of a diagram as a fragment (to put it in place of a region). */
export const fragmentOfDoc = doc => copyFragment(doc, [...doc.nodes.keys()]);

/** The equations a step may use by hypothesis: the proof's hypotheses and its earlier lines. */
export function equationsOf(proof, uptoPart = proof.active) {
  const out = [];
  for (const h of proof.hypotheses || []) out.push({ id: h.id, lhs: h.lhs, rhs: h.rhs, relation: h.relation || '=', kind: 'hyp' });
  (proof.parts || []).forEach((p, k) => {
    if (k >= uptoPart || p.case !== undefined) return;
    const ends = proof.partEnds ? proof.partEnds(k) : null;
    if (ends && ends.valid) out.push({ id: `L${k + 1}`, lhs: ends.lhs, rhs: ends.rhs, relation: ends.relation, kind: 'line' });
  });
  return out;
}

/**
 * Apply one side of an equation to a region of doc: the region must be that
 * side (the same picture, its legs in the same order), and it becomes the
 * other side. Edits doc. @returns {string|null} why it does not apply
 */
export function applyEquation(doc, ids, eq, dir) {
  const [from, to] = dir === '←' ? [eq.rhs, eq.lhs] : [eq.lhs, eq.rhs];
  if (!ids.length) return 'Select the pieces that are one side of it';
  const frag = copyFragment(doc, ids);
  if (!frag) return 'Select the pieces that are one side of it';
  const region = docOfFragment(frag, doc.tensorOrder);
  if (!samePicture(region, from.cloneKeepingIds ? withOrder(from, doc.tensorOrder) : from)) {
    return `The selection is not ${dir === '←' ? 'the right' : 'the left'} side of ${eq.id} (the same pieces, joined the same way, legs in the same order)`;
  }
  const into = fragmentOfDoc(to);
  if (!into) {
    // the other side is empty (the number 1): the region simply goes
    if (frag.inputs.length || frag.outputs.length) return `${eq.id}'s other side is empty, but the selection has legs`;
    for (const id of ids) doc.nodes.delete(id);
    doc.wires = doc.wires.filter(w => doc.nodes.has(w.fromNodeId) && doc.nodes.has(w.toNodeId));
    return null;
  }
  const ok = fits(doc, ids, into);
  if (!ok.ok) return ok.why || 'The other side does not have the same legs';
  replaceRegion(doc, ids, into);
  return null;
}

const withOrder = (d, order) => { if (d.tensorOrder === order) return d; const c = d.cloneKeepingIds(); c.tensorOrder = order; return c; };

/** Replay a step's ops on a copy of the step before it. */
export function replayOps(prev, ops, proof) {
  const doc = prev.cloneKeepingIds();
  doc.ownerProof = prev.ownerProof;            // (a rewrite that uses an assumption looks it up through the proof)
  const uses = new Set();
  const general = new Set(), special = new Set();   // rules used only in a form that holds in every theory with spiders / used otherwise
  for (const op of ops || []) {
    const keys = [...doc.nodes.keys()];
    const at = k => doc.nodes.get(keys[k]);
    try {
      if (op.op === 'rewrite') {
        const ids = (op.sel || []).map(k => keys[k]).filter(Boolean);
        const rule = rulesFor(doc, ids).find(r => r.id === op.rule);
        if (!rule) return { why: `the rewrite “${op.rule}” no longer applies to the pieces it was used on` };
        (holdsInEveryTheory(op.rule, rule.ctx) ? general : special).add(op.rule);
        const res = applyRewrite(doc, rule);
        if (!res.ok) return { why: res.why };
        uses.add(op.rule);
      } else if (op.op === 'slide') {
        const n = at(op.node), opts = n ? doc.slideOptions(n) : [];
        const o = opts[op.opt || 0];
        if (!o) return { why: 'the box no longer sits on a cup or cap leg' };
        doc.slide(n, o);
        uses.add(o.bend ? 'bend' : 'slide');
      } else if (op.op === 'taut') {
        const only = op.only ? new Set(op.only.map(k => keys[k]).filter(Boolean)) : null;
        const r = pullTautChecked(doc, only ? { only } : {});
        if (r && r.ok === false) return { why: r.why || 'it cannot be pulled taut' };
        uses.add('taut');
      } else if (op.op === 'unfold') {
        const n = at(op.node);
        if (!n || !isFolded(n)) return { why: 'the folded box is not there' };
        unfoldBox(doc, n);
        uses.add(n.flip && n.flip.v ? 'adjoint' : 'fold');
      } else if (op.op === 'fold') {
        const ids = (op.sel || []).map(k => keys[k]).filter(Boolean);
        foldRegion(doc, ids, op.label);
        uses.add('fold');
      } else if (op.op === 'flip') {
        // turning a folded box over (it then stands for the adjoint of what is in it) is not a step by itself
        const n = at(op.node);
        if (!n) return { why: 'the box is not there' };
        doc.flipNode(n, op.which || 'adj');
        uses.add('flip');
      } else if (op.op === 'hyp') {
        const eq = equationsOf(proof).find(e => e.id === op.eq);
        if (!eq) return { why: `there is no ${op.eq} any more` };
        if (op.key && op.key !== equationKey(eq)) return { why: `${op.eq} has changed since this step used it — undo this step and use ${op.eq} again`, changed: true };
        const ids = (op.sel || []).map(k => keys[k]).filter(Boolean);
        const why = applyEquation(doc, ids, eq, op.dir);
        if (why) return { why };
        uses.add(eq.kind === 'line' ? 'line' : 'hyp');
      } else return { why: `unknown step ${op.op}` };
    } catch (e) { return { why: e.message }; }
  }
  // a rule counts as general only if every use of it in the step was in that form
  return { doc, uses, general: new Set([...general].filter(id => !special.has(id))) };
}

/** Is `next` exactly `prev` with its ops applied? */
export function verifyOps(prev, next, ops, proof) {
  const r = replayOps(prev, ops, proof);
  if (r.why) return { ok: false, hint: `This step does not follow by its rule: ${r.why}`, uses: new Set() };
  if (!samePicture(r.doc, next)) {
    return { ok: false, uses: r.uses, hint: 'This step is not the step before with its rule applied (was it changed by hand afterwards?) — redo it with the tools, or undo the change' };
  }
  return { ok: true, uses: r.uses, general: r.general, hint: '' };
}

/** A copy of doc with symbols renamed: map { U: 'V†', f: 'g' } (a † or ᵀ after the name turns the box over). */
export function relabel(doc, map) {
  const c = doc.cloneKeepingIds();
  for (const n of c.nodes.values()) {
    if (!n.isOrientable || !n.isOrientable() || !(n.label in map)) continue;
    const m = /^(.*?)(†|ᵀ|\^T|\^\\dagger)?$/.exec(String(map[n.label]).trim());
    n.label = m[1];
    if (m[2]) c.flipNode(n, m[2] === '†' || m[2] === '^\\dagger' ? 'adj' : 'T');
  }
  return c;
}

/** The adjoint of a whole diagram: reflected top to bottom (4.28). */
export function adjointDoc(doc) {
  const frag = fragmentOfDoc(doc);
  const d = new DiagramDocument(doc.name);
  d.tensorOrder = doc.tensorOrder;
  if (frag) pasteFragment(d, adjointFragment(frag), 0, 0);
  return d;
}

/**
 * The ends of a line that follows from another line or proof (part.from):
 *   { rule: 'nozero', line: k, scalar: 'λ' }   λ·A = Z (Z with a 0 in it) ⇒ A = Z
 *   { rule: 'dagger-eq', line: k }             A = B ⇒ A† = B†
 *   { rule: 'cite', proof: name, rename: {…} } another proof's claim, renamed
 * @returns {{ lhs, rhs, relation }|{ why }}
 */
export function deriveEnds(part, proof, store) {
  const f = part.from;
  if (!f) return { why: 'not a derived line' };
  if (f.rule === 'cite') {
    const other = store && store.list('proof').find(p => p.name === f.proof);
    if (!other) return { why: `there is no proof called “${f.proof}”` };
    if (other === proof) return { why: 'a proof cannot cite itself' };
    const st = other.goal ? other.goalStatus() : null;
    const ends = other.claimEnds();
    if (!ends || !ends.valid || (st && !st.solved)) return { why: `“${f.proof}” is not proved yet` };
    const map = f.rename || {};
    // its assumptions, renamed, must be this proof's
    for (const [sym, prop] of Object.entries(other.assumptions || {})) {
      const to = String(map[sym] || sym).replace(/(†|ᵀ)$/, '');
      if (proof.assumptions[to] !== prop) return { why: `“${f.proof}” assumes ${sym} ${prop}, so this needs ${to} ${prop} (Assume it)` };
    }
    return { lhs: relabel(ends.lhs, map), rhs: relabel(ends.rhs, map), relation: ends.relation };
  }
  const src = proof.partEnds(f.line);
  if (!src || !src.valid) return { why: `line ${f.line + 1} is not proved yet` };
  if (f.rule === 'dagger-eq') return { lhs: adjointDoc(src.lhs), rhs: adjointDoc(src.rhs), relation: src.relation };
  if (f.rule === 'nozero') {
    const lam = f.scalar;
    if (!lam) return { why: 'choose the number λ to cancel' };
    if (proof.assumptions[lam] !== 'nonzero') return { why: `${lam} must be assumed non-zero (Assume: ${lam} nonzero)` };
    const zeroIn = d => [...d.nodes.values()].some(n => n.type.key === 'scalar' && n.label.trim() === '0');
    let [L, R] = [src.lhs, src.rhs];
    if (!zeroIn(R) && zeroIn(L)) [L, R] = [R, L];
    if (!zeroIn(R)) return { why: `line ${f.line + 1} is not “λ f = 0”: neither side has the number 0 in it` };
    const lamNode = [...L.nodes.values()].find(n => n.type.key === 'scalar' && n.label.trim() === lam);
    if (!lamNode) return { why: `the other side of line ${f.line + 1} has no number ${lam} beside it` };
    const A = L.cloneKeepingIds();
    A.nodes.delete(lamNode.id);
    return { lhs: A, rhs: R, relation: src.relation };
  }
  return { why: `unknown rule ${f.rule}` };
}

/** Two diagrams side by side as one (so two equations' sides are matched together, with one set of bindings). */
function sideBySide(a, b) {
  const d = new DiagramDocument('pair');
  d.tensorOrder = a.tensorOrder;
  const fa = fragmentOfDoc(a), fb = fragmentOfDoc(b);
  if (fa) pasteFragment(d, fa, 0, 0);
  if (fb) pasteFragment(d, fb, 10000, 0);
  return d;
}

/** Is lhs = rhs an instance of the premise (an equation that cannot hold)? @returns bindings | null */
export function matchesPremise(lhs, rhs, premise) {
  const target = sideBySide(lhs, rhs), flipped = sideBySide(rhs, lhs);
  const pat = sideBySide(withOrder(premise.lhs, lhs.tensorOrder), withOrder(premise.rhs, lhs.tensorOrder));
  const m = matchPicture(pat, target) || matchPicture(pat, flipped);
  return m ? m.bindings : null;
}

/** Step i's name, counting from 1: D₁, D₂, … */
export const stepName = i => `D${SUB(i + 1)}`;

/** What an equation says, as a key: a step that uses it records this, so a later edit to it is noticed. */
export const equationKey = eq => `${pictureKey(eq.lhs)} = ${pictureKey(eq.rhs)}`;

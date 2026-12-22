/**
 * ExerciseGrader — check a textbook exercise's work when the student presses
 * Submit in the Exercise Area.
 *
 * An exercise lists the parts a computer can check (`checks`) and, separately,
 * the parts it cannot (`ungraded`: explanations, proofs on paper). Each check
 * is one of:
 *
 *   { kind: 'diagram', doc?, equals, nodes?, gates?, only?, maxGates?, adjacent?, label }
 *       The diagram named `doc` (or, without `doc`, some diagram) is exactly
 *       the Dirac formula `equals`. `nodes` ({ state: ['0'], effect: ['0'] })
 *       also fixes the labels on nodes of those types, so a diagram that
 *       merely has the same value does not count. `gates` ({ X: 3 }), for a
 *       circuit: it holds at least that many of each gate, so the value must
 *       come from the gates asked for (a check that the untouched starter
 *       already passes can insist on them). A measured circuit can be checked
 *       against its outcome distribution: `equals` ½|00⟩ + ½|11⟩ (as in Ch. 12).
 *       For a circuit, `only` (gate ids, e.g. ['ctrl', 'X']), `maxGates` and
 *       `adjacent` (two-qubit gates on neighboring wires), `maxT` say what it may be
 *       built from (PQS ch. 4: CNOT circuits, on a line). upToPhase: true
 *       also accepts it times a global phase e^{iα} (PQS ch. 6), and upToScalar: true
 *       times any non-zero number (PQP's “equal up to a number”). sameAs (a document
 *       name) in place of `equals`: the same map as that document (without `doc`:
 *       some other circuit of the workbook is). With sameAs, `within: ε` (one-qubit
 *       gates) accepts any gate at most ε from it, min over phases of the operator-norm
 *       distance (PQS §11.1.2: approximate synthesis).
 *   { kind: 'formula', doc, tensor?, orderMatters?, uses?, label }
 *       A formula the student wrote (in a Dirac Formula Editor linked to the
 *       document, or saved in any editor's list) is exactly the document.
 *       tensor: true / false asks for one written with / without ⊗.
 *       uses: ['Tr', 'SWAP'] asks for one written with a partial trace
 *       \mathrm{Tr}_{k} and/or a named \mathrm{SWAP} (not, say, with cups and caps).
 *       orderMatters (circuits): it must also NOT be the same circuit read in
 *       the other ⊗ order, so a formula that verifies either way (a symmetric
 *       state like the Bell state) does not count.
 *   { kind: 'proof', proof, status, relation?, minSteps?, first?, last?, notes?, label }
 *       The proof's overall check is `status` ('ok' or 'fail'); with
 *       relation '=' every step claims =; `first` is a formula the first step
 *       must still equal; `last` names a diagram the last step must be; with
 *       notes every step after the first has a rule note (one that only redraws the step before needs none).
 *   { kind: 'goal', proof, stepHas?, stepHint?, notRules?, label }       a goal proof is solved
 *       stepHas ({ cup: 1 }): and one of the student's own steps (between the
 *       given first and last) has at least that many pieces of each type — so
 *       the proof was done a given way (e.g. through a snake). stepHint says,
 *       when none has, what the step should show. notRules (['gadget-walk']):
 *       and no step was made by one of these one-click rewrites (the exercise
 *       asks for the rule to be proved, so it may not be used).
 *   { kind: 'matrix', doc, of?, op?, kronOf?, is?, isNot?, diagNonNeg?, rank?, schmidtRank?, notEqual?, nodes?, label }
 *       (a diagram or a circuit; op also 'state': M with its input bent round by a cup)
 *       The diagram's matrix (it must have numbers, no symbols): `of` + `op`
 *       ('transpose' | 'adjoint' | 'conjugate') — it is that of the diagram
 *       `of`; `is` — every listed property holds (matrixKinds: selfAdjoint,
 *       positive, projector, isometry, unitary); `rank`; `schmidtRank` — a
 *       state of two wires with that many Schmidt coefficients; `notEqual` —
 *       it is not the diagram named there; `nodes` as for 'diagram'.
 *   { kind: 'circuit', doc, minColumns?, order?, label }   enough columns; the ⊗ order set to `order`
 *   { kind: 'newProof', exclude, symbolic, status?, label }   (status 'fail': its check must fail)
 *       A proof of the student's own (not one of `exclude`) that checks, with
 *       ≥ 2 steps: symbolic → every box, state, effect and number is a symbol;
 *       otherwise → at least one concrete piece (a basis state, H, a spider, a
 *       number).
 *   { kind: 'pattern', gflow?, maxRounds?, inputs?, outputs?, maxVertices?, unitary?, label }
 *       Some measurement pattern in a Pattern Editor of the workbook (PQS ch. 9):
 *       gflow true / false — it has a gflow, or has none; maxRounds — with a
 *       gflow, it is measured in at most that many rounds; inputs / outputs —
 *       that many of each; maxVertices — at most that many vertices; unitary —
 *       the name of a circuit or diagram whose map the pattern implements (its
 *       map, the branch where every outcome is 0, in any of the three planes,
 *       is that map up to a number). The patterns come in ctx.patterns.
 *   { kind: 'code', n?, k?, d?, css?, group?, ownLogicals?, tGate?, error?: { maxWeight?, decoder?, logical?, undetected? }, label }
 *       Some stabilizer code in a Code Editor of the workbook (PQS ch. 12): its generators
 *       commute and are independent; n, k, d — those parameters (d as the editor finds it);
 *       css — it is a CSS code (or not); group — the group its generators make is the one
 *       these Pauli strings make, signs and all; ownLogicals — logical operators were typed
 *       in, and they are right (Exercise 12.5); error — the editor's error E: at most
 *       maxWeight qubits, and with decoder 'least' or 'matching' (logical: true), correcting
 *       E as that decoder says leaves a logical error; undetected: E has syndrome 0 and is not a
 *       stabilizer. tGate — the editor's powers of T on the qubits make that logical gate
 *       ('CCZ', 'T†', …, as the editor names it). The codes come in ctx.codes.
 *   { kind: 'outcomes', doc, support?, count?, marginal?, only?, maxGates?, label }
 *       Measuring every qubit of the state the circuit `doc` makes (its inputs
 *       fixed; a Clifford circuit, so it is a stabilizer state, PQS §5.4.2)
 *       gives exactly the bit strings in `support` (q0 first), all equally
 *       likely as for any stabilizer state; `count` — that many outcomes;
 *       `marginal` — each qubit's probability of giving 1 (0, ½ or 1, or null
 *       for any). `only` / `maxGates` as for 'diagram'.
 *   { kind: 'choice', id, question, options: string[], answer: number|number[], explain?, why?: (string|null)[], label }
 *       A multiple-choice question, answered in the Exercise Area (answers are
 *       kept in the workbook: exercise.answers[id]). answer: the index of the
 *       right option, or an array of them for "tick all that apply". explain
 *       is shown once it is answered right; why[k] is a hint shown when option
 *       k is picked and is wrong. Unanswered never passes.
 *
 * Feedback says what is missing, never what the answer is.
 */
import diagramToIR from './DiagramToIR.js';
import SyncController from './SyncController.js';
import { checkStep, diagramSymbols } from './ProofCheck.js';
import { samePictureStep as samePicture } from '../editors/EquationEditor/ProofDocument.js';
import { evaluateDiagram } from './ProcessDirac.js';
import Tensor from './Tensor.js';
import Phase from './Phase.js';
import C from './Complex.js';
import { quatOf, dist as gateDistance } from './ApproxSynthesis.js';
import { matrixKinds, schmidtCoefficients, rank } from './LinAlg.js';
import { gflow, angleProblem, patternTensor } from './Pattern.js';
import { stabilisersOf, outcomesOf, allOutcomes } from './Stabiliser.js';
import { ruleById } from './RuleBook.js';
import { readCode, distance, inGroup, parseCode, parsePauliText, weight as pauliWeight, syndrome, decodeMinWeight, matchingDecode, outcome as codeOutcome, transversal as transversalOf, parseTPowers } from './StabiliserCode.js';

const toIR = doc => (typeof doc.toIR === 'function' ? doc.toIR() : diagramToIR(doc));
const STRUCTURAL = new Set(['cup', 'cap', 'swap', 'identity']);
const hasTensor = latex => /\\otimes|⊗/.test(latex);
/** What a formula check's `uses` can ask for: a partial trace Tr_k, a named SWAP. */
const USES = { Tr: /\\(?:mathrm|operatorname|text)\{(?:Tr|tr|trace)\}\s*_/, SWAP: /\\(?:mathrm|operatorname|text)\{SWAP\}|SWAP/ };

/**
 * @param {object[]} checks — the exercise's checks
 * @param {{ store: object, formulas: {docId: string|null, text: string}[], answers?: object }} ctx
 *   store: the DocumentStore; formulas: what the student has written in Dirac editors;
 *   answers: the multiple-choice answers, by question id; patterns: the Pattern
 *   Editors' patterns (patternsInLayout)
 * @returns {{ results: {label: string, ok: boolean, detail: string}[], passed: number, total: number }}
 */
export function gradeExercise(checks, ctx) {
  const results = (checks || []).map(c => {
    let r;
    try { r = GRADERS[c.kind] ? GRADERS[c.kind](c, ctx) : { ok: false, detail: `Unknown check ${c.kind}` }; }
    catch (e) { r = { ok: false, detail: `Could not check this: ${e.message}` }; }
    return { label: c.label, ok: !!r.ok, detail: r.detail || '', ...(c.id ? { id: c.id } : {}), kind: c.kind };
  });
  return { results, passed: results.filter(r => r.ok).length, total: results.length };
}

/** The patterns held by Pattern Editors in a layout tree (a workbook's, or the session's, serialized). */
export function patternsInLayout(tree) {
  const out = [];
  const walk = n => {
    if (!n) return;
    if (n.type === 'split') { (n.children || []).forEach(walk); return; }
    if (n.editorType === 'Pattern Editor' && n.state && n.state.pattern) out.push(n.state.pattern);
  };
  walk(tree);
  return out;
}

/** The codes held by Code Editors in a layout tree (their states). */
export function codesInLayout(tree) {
  const out = [];
  const walk = n => {
    if (!n) return;
    if (n.type === 'split') { (n.children || []).forEach(walk); return; }
    if (n.editorType === 'Code Editor' && n.state) out.push(n.state);
  };
  walk(tree);
  return out;
}

/** A unitary is B times a non-zero number (so the same map up to a global phase, for unitaries). */
function proportional(A, B) {
  if (!A || !B || A.rows !== B.rows || A.cols !== B.cols) return false;
  const k = A.d.findIndex(z => C.abs(z) > 1e-9);
  if (k < 0 || C.abs(B.d[k]) < 1e-12) return false;
  return Tensor.equal(B, Tensor.scale(C.div(B.d[k], A.d[k]), A), 1e-8);
}

/** The document names an exercise's checks refer to (renaming one would break them). */
export function namesUsedBy(checks) {
  const out = new Set();
  for (const c of checks || []) {
    for (const k of ['doc', 'proof', 'last', 'sameAs', 'unitary']) if (typeof c[k] === 'string') out.add(c[k]);
    for (const n of c.exclude || []) out.add(n);
  }
  return out;
}

const byName = (store, kind, name) => store.list(kind).find(d => d.name === name) || null;

/** A circuit holds at least `spec[gate]` cells of each gate (no spec, or not a circuit: true). */
function gatesMatch(doc, spec) {
  if (!spec || doc.kind !== 'circuit') return true;
  const count = g => doc.columns.reduce((k, col) => k + col.filter(cell => cell && cell.gate === g).length, 0);
  return Object.entries(spec).every(([g, n]) => count(g) >= n);
}

/**
 * What a circuit may be built from (a check's `only`, `maxGates`, `adjacent`):
 *   only      the gate ids its cells may use (e.g. ['ctrl', 'X'] — CNOTs and NOTs)
 *   maxGates  at most this many gates (a control is part of its gate, not one of its own)
 *   adjacent  every gate on two or more qubits acts on neighboring wires only
 *   maxControls  no gate has more controls than this (e.g. 2: Toffolis, but no bigger, PQS §10.4)
 *   maxToffolis  at most this many gates with two or more controls (PQS §10.3: an AND costs a Toffoli)
 *   controlledGates  the gates a control may act on (e.g. ['X']: CNOTs, but no controlled H)
 *   maxT      at most this many T gates: T, T†, and Z(θ) or X(θ) with θ an odd multiple of π/4 (PQS ch. 11)
 * @returns {string|null} what is wrong, or null
 */
const GATE_NAME = { ctrl: 'a control', actrl: 'an anti-control', swap: 'a swap', measure: 'a measurement' };
function circuitRule(doc, c) {
  // an identity (a placeholder) is no gate: leave it out
  const cols = doc.kind === 'circuit' ? doc.columns.map(col => col.map(x => (x && x.gate === 'id' ? null : x))) : [];
  if (doc.kind !== 'circuit' || !(c.only || c.maxGates || c.adjacent || c.maxControls != null || c.maxToffolis != null || c.controlledGates || c.maxT != null)) return null;
  const cells = cols.flatMap(col => col.map((cell, q) => cell && { ...cell, q })).filter(Boolean);
  if (c.only) {
    const bad = cells.find(x => !c.only.includes(x.gate));
    if (bad) return `it uses ${GATE_NAME[bad.gate] || `a ${bad.gate} gate`}, which this exercise does not allow`;
  }
  if (c.maxGates) {
    const n = cols.reduce((k, col) => k + col.filter(x => x && x.gate !== 'ctrl' && x.gate !== 'actrl').length - (col.filter(x => x && x.gate === 'swap').length === 2 ? 1 : 0), 0);
    if (n > c.maxGates) return `it has ${n} gates, and this can be done with ${c.maxGates}`;
  }
  if (c.controlledGates) {
    for (const [t, col] of cols.entries()) {
      if (!col.some(x => x && (x.gate === 'ctrl' || x.gate === 'actrl'))) continue;
      const bad = col.find(x => x && x.gate !== 'ctrl' && x.gate !== 'actrl' && !c.controlledGates.includes(x.gate));
      if (bad) return `step ${t + 1} has a controlled ${bad.gate}, and only a controlled ${c.controlledGates.join(' or ')} is allowed`;
    }
  }
  if (c.maxControls != null || c.maxToffolis != null) {
    let toffolis = 0;
    for (const [t, col] of cols.entries()) {
      const k = col.filter(x => x && (x.gate === 'ctrl' || x.gate === 'actrl')).length;
      if (c.maxControls != null && k > c.maxControls) return `step ${t + 1} has ${k} controls, and at most ${c.maxControls} are allowed`;
      if (k >= 2) toffolis += Math.max(1, col.filter(x => x && x.gate !== 'ctrl' && x.gate !== 'actrl').length - (col.filter(x => x && x.gate === 'swap').length === 2 ? 1 : 0));
    }
    if (c.maxToffolis != null && toffolis > c.maxToffolis) return `it has ${toffolis} gates with two or more controls, and this can be done with ${c.maxToffolis}`;
  }
  if (c.maxT != null) {
    const odd = x => { const p = Phase.parse(x.param ?? ''); return p && Number.isInteger((4 * p.num) / p.den) && ((4 * p.num) / p.den) % 2 !== 0; };
    const t = cells.filter(x => x.gate === 'T' || x.gate === 'Tdg' || ((x.gate === 'P' || x.gate === 'XP') && odd(x))).length;
    if (t > c.maxT) return `it has ${t} T gate${t === 1 ? '' : 's'}, and this can be done with ${c.maxT}`;
  }
  if (c.adjacent) {
    for (const [t, col] of cols.entries()) {
      // a step with no control and no swap is one-qubit gates side by side: each on its own wire, nothing to join
      if (!col.some(x => x && (x.gate === 'ctrl' || x.gate === 'actrl' || x.gate === 'swap'))) continue;
      const qs = col.map((x, q) => (x ? q : -1)).filter(q => q >= 0);
      if (qs.length > 1 && Math.max(...qs) - Math.min(...qs) > qs.length - 1) return `step ${t + 1} acts on wires that are not next to each other`;
      if (qs.length > 2) return `step ${t + 1} acts on more than two wires`;
    }
  }
  return null;
}

/** Labels on the nodes of each type in `spec` match it exactly (as multisets). */
function nodesMatch(doc, spec) {
  if (!spec || !doc.nodes) return true;
  const d = typeof doc.unfolded === 'function' ? doc.unfolded().doc : doc;     // what is in folded boxes counts
  for (const [type, labels] of Object.entries(spec)) {
    const have = [...d.nodes.values()].filter(n => n.type.key === type).map(n => n.label).sort();
    if (JSON.stringify(have) !== JSON.stringify([...labels].sort())) return false;
  }
  return true;
}

/** A diagram's matrix, or null (symbols, errors, or a doubled process). */
function numbersOf(doc) {
  try {
    const ir = toIR(doc);
    if (!ir.isValid || ir.doubled) return null;   // (a circuit's toIR gives its IR too)
    return evaluateDiagram(ir).tensor || null;
  } catch { return null; }
}
const OPS = {
  transpose: M => { const T = Tensor.zeros(M.cols, M.rows); for (let i = 0; i < M.rows; i++) for (let j = 0; j < M.cols; j++) T.set(j, i, M.get(i, j)); return T; },
  adjoint: M => Tensor.dagger(M),
  conjugate: M => new Tensor(M.rows, M.cols, M.d.map(C.conj)),
  /** (1 ⊗ M) ∘ cup: M's input bent round to the left (PQP (4.5)): amplitude of |i j⟩ is M[j][i]. */
  state: M => { const S = Tensor.zeros(M.rows * M.cols, 1); for (let i = 0; i < M.cols; i++) for (let j = 0; j < M.rows; j++) S.set(i * M.rows + j, 0, M.get(j, i)); return S; },
};
const PROP_NAMES = { selfAdjoint: 'self-adjoint', positive: 'positive', projector: 'a projector', isometry: 'an isometry', unitary: 'unitary' };

const GRADERS = {
  code(c, { codes = [] }) {
    if (!codes.length) return { detail: 'There is no Code Editor with a code in it yet' };
    let best = null;
    for (const st of codes) {
      const r = readCode(st), code = r.code;
      let wrong = null;
      if (!code) wrong = r.parsed.errors.length ? 'some generator cannot be read' : 'there are no generators';
      else if (!code.ok) wrong = 'its generators are not commuting and independent';
      else if (c.n != null && code.n !== c.n) wrong = `it is on ${code.n} qubits, and ${c.n} are wanted`;
      else if (c.k != null && code.k !== c.k) wrong = `it has ${code.k} logical qubit${code.k === 1 ? '' : 's'}, and ${c.k} ${c.k === 1 ? 'is' : 'are'} wanted`;
      else if (c.css != null && !!code.css !== c.css) wrong = c.css ? 'it is not a CSS code' : 'it is a CSS code';
      else if (c.group) {
        const want = parseCode(c.group.join('\n'));
        const ok = want.n === code.n && want.gens.every(P => inGroup(P, code.gens, code.n) === 1) && code.gens.every(P => inGroup(P, want.gens, code.n) === 1);
        if (!ok) wrong = 'its generators make a different stabilizer group';
      }
      if (!wrong && c.d != null) { const d = distance(code); if (d.d !== c.d) wrong = d.d ? `its distance is ${d.d}` : 'its distance could not be found'; }
      if (!wrong && c.ownLogicals) {
        if (r.Lsource !== 'given') wrong = 'no logical operators have been typed in';
        else if (!r.Lok) wrong = `the logical operators are not right: ${r.Lproblems[0] || 'some cannot be read'}`;
      }
      if (!wrong && c.error) {
        const pe = st.error ? parsePauliText(st.error, code.n) : null;
        if (!pe || pe.why || (pe.n != null && pe.n !== code.n)) wrong = 'there is no error E (or it cannot be read)';
        else {
          const E = pe.P;
          if (!E.x && !E.z) wrong = 'E is the identity';
          else if (c.error.maxWeight != null && pauliWeight(E) > c.error.maxWeight) wrong = `E acts on ${pauliWeight(E)} qubits, and at most ${c.error.maxWeight} are wanted`;
          else if (c.error.undetected && (syndrome(code, E).some(Boolean) || codeOutcome(code, r.Lok ? r.L : null, E, { x: 0, z: 0, e: 0 }).kind !== 'logical'))
            wrong = syndrome(code, E).some(Boolean) ? 'the code detects E: some generator anti-commutes with it' : 'E is a stabilizer, so it does no harm';
          else if (c.error.decoder) {
            const s = syndrome(code, E);
            const D = c.error.decoder === 'matching' ? matchingDecode(code, s) : decodeMinWeight(code, s);
            const o = D && D.Q ? codeOutcome(code, r.Lok ? r.L : null, E, D.Q) : null;
            if (!o) wrong = 'the decoder cannot correct this code';
            else if (c.error.logical && o.kind !== 'logical') wrong = 'the decoder still corrects E';
          }
        }
      }
      if (!wrong && c.tGate) {
        // no powers typed means T on every qubit, as the editor shows it
        const p = st.tPowers && st.tPowers.trim() ? parseTPowers(st.tPowers, code.n) : Array(code.n).fill(1);
        const T = p && r.Lok ? transversalOf(code, r.L, { tPowers: p }).T : null;
        if (!p) wrong = `the powers of T are not one for each of the ${code.n} qubits`;
        else if (!T || T.why || !T.keeps) wrong = 'those powers of T do not keep the code';
        else if (T.name !== c.tGate) wrong = 'those powers of T make another logical gate';
      }
      if (!wrong) return { ok: true };
      best = best || wrong;
    }
    return { detail: codes.length === 1 ? `Not yet: ${best}` : `None of the codes is right yet (one: ${best})` };
  },

  pattern(c, { store, patterns = [] }) {
    const ps = patterns.filter(p => p && p.vertices && p.vertices.length);
    if (!ps.length) return { detail: 'There is no measurement pattern yet' };
    let target = null;
    if (c.unitary) {
      const doc = byName(store, 'circuit', c.unitary) || byName(store, 'diagram', c.unitary);
      if (!doc) return { detail: `There is no circuit called “${c.unitary}” any more` };
      target = numbersOf(doc);
      if (!target) return { detail: `“${c.unitary}” has no matrix to compare with` };
    }
    let best = null;
    for (const p of ps) {
      const count = k => p.vertices.filter(v => v[k]).length;
      const f = gflow(p);
      let wrong = null;
      if (c.inputs != null && count('input') !== c.inputs) wrong = `it has ${count('input')} input${count('input') === 1 ? '' : 's'}, and ${c.inputs} are wanted`;
      else if (c.outputs != null && count('output') !== c.outputs) wrong = `it has ${count('output')} output${count('output') === 1 ? '' : 's'}, and ${c.outputs} are wanted`;
      else if (c.maxVertices != null && p.vertices.length > c.maxVertices) wrong = `it has ${p.vertices.length} vertices, and ${c.maxVertices} are enough`;
      else if (c.gflow === true && f.why) wrong = 'it has no gflow, so not every outcome can be corrected';
      else if (c.gflow === false && !f.why) wrong = 'it has a gflow';
      else if (c.maxRounds != null && !f.why && f.depth > c.maxRounds) wrong = `it is measured in ${f.depth} rounds, and ${c.maxRounds} are enough`;
      else if (target) {
        // its map: the branch where every outcome is 0, which with a gflow is what it computes (in any plane)
        const bad = f.why ? 'it has no gflow' : angleProblem(p);
        const U = bad ? null : patternTensor(p);
        if (!U) wrong = `its map cannot be found: ${bad || 'it is too big'}`;
        else if (!proportional(target, U)) wrong = `it does not implement “${c.unitary}”`;
      }
      if (!wrong) return { ok: true };
      best = best || wrong;
    }
    return { detail: ps.length === 1 ? `Not yet: ${best}` : `None of the patterns is right yet (one: ${best})` };
  },

  outcomes(c, { store }) {
    const doc = byName(store, 'circuit', c.doc);
    if (!doc) return { detail: `There is no circuit called “${c.doc}” any more` };
    const rule = circuitRule(doc, c);
    if (rule) return { detail: `Not yet: ${rule}` };
    const st = stabilisersOf(doc);
    if (st.why) return { detail: `Its outcomes cannot be read off: ${st.why}` };
    const out = outcomesOf(st);
    if (c.count != null && out.count !== c.count) return { detail: `Not yet: it gives ${out.count} outcome${out.count === 1 ? '' : 's'}, and ${c.count} are wanted` };
    if (c.support) {
      const have = allOutcomes(out, 1 << 12);
      if (!have) return { detail: 'Not yet: it gives far too many outcomes' };
      const want = new Set(c.support), extra = have.find(x => !want.has(x)), lacking = c.support.find(x => !have.includes(x));
      if (extra) return { detail: `Not yet: it can give ${extra}, which should never come up` };
      if (lacking) return { detail: `Not yet: it never gives ${lacking}` };
    }
    if (c.marginal) {
      const q = c.marginal.findIndex((m, k) => m != null && Math.abs(out.marginal[k] - m) > 1e-9);
      if (q >= 0) return { detail: `Not yet: qubit ${q} gives 1 with probability ${out.marginal[q]}` };
    }
    return { ok: true };
  },

  diagram(c, { store }) {
    // sameAs: the same map as another document of the workbook (with upToPhase, up to a global phase) — for a
    // target whose formula would be unwieldy, such as a Clifford+T matrix (PQS ch. 11)
    if (c.sameAs) {
      const t = byName(store, 'diagram', c.sameAs) || byName(store, 'circuit', c.sameAs);
      if (!t) return { detail: `There is no diagram called “${c.sameAs}” any more` };
      const named = c.doc ? byName(store, 'diagram', c.doc) || byName(store, 'circuit', c.doc) : null;
      if (c.doc && !named) return { detail: `There is no diagram called “${c.doc}” any more` };
      const docs = named ? [named] : store.list('circuit').filter(d => d !== t);     // (not diagrams: a circuit's own diagram is the same map)
      const B = numbersOf(t);
      if (!B) return { detail: `The matrix of “${t.name}” cannot be worked out` };
      let near = null;
      // within: close enough, up to a global phase (one-qubit gates)
      const gate2 = T => T.rows === 2 && T.cols === 2 ? [[T.d[0], T.d[1]], [T.d[2], T.d[3]]] : null;
      if (c.within != null && !gate2(B)) return { detail: `“${t.name}” is not a one-qubit gate` };
      let closest = null;
      for (const d of docs) {
        const A = numbersOf(d);
        if (!A) continue;
        if (c.within != null) {
          if (!gate2(A)) continue;
          const eps = gateDistance(quatOf(gate2(A)), quatOf(gate2(B)));
          if (eps > c.within) { if (!closest || eps < closest.eps) closest = { d, eps }; continue; }
          const wrong = circuitRule(d, c) || (gatesMatch(d, c.gates) ? null : 'it does not have the gates asked for');
          if (!wrong) return { ok: true, detail: named ? `ε = ${eps.toPrecision(2)}` : `“${d.name}”, ε = ${eps.toPrecision(2)}` };
          near = near || `“${d.name}” is close enough (ε = ${eps.toPrecision(2)}), but ${wrong}`;
          continue;
        }
        let same = A.rows === B.rows && A.cols === B.cols && Tensor.equal(A, B, 1e-8);
        if (!same && (c.upToPhase || c.upToScalar) && proportional(B, A)) {
          const k = A.d.findIndex(z => C.abs(z) > 1e-9);
          same = !!c.upToScalar || Math.abs(C.abs(A.d[k]) - C.abs(B.d[k])) < 1e-8;
        }
        if (!same) continue;
        const wrong = circuitRule(d, c) || (gatesMatch(d, c.gates) ? null : 'it does not have the gates asked for');
        if (!wrong) return { ok: true, detail: named ? '' : `“${d.name}”` };
        near = near || `“${d.name}” is the right map, but ${wrong}`;
      }
      if (near) return { detail: near };
      if (c.within != null) return { detail: closest ? `“${closest.d.name}” is ε = ${closest.eps.toPrecision(2)} from “${t.name}”, and it should be within ${c.within}` : `No one-qubit circuit is near “${t.name}” yet` };
      return { detail: named ? `“${named.name}” is not the same map as “${t.name}” yet` : `No circuit is the same map as “${t.name}” yet` };
    }
    const docs = c.doc ? [byName(store, 'diagram', c.doc) || byName(store, 'circuit', c.doc)].filter(Boolean) : store.list('diagram');
    if (c.doc && !docs.length) return { detail: `There is no diagram called “${c.doc}” any more` };
    let near = null;
    for (const d of docs) {
      if (d.nodes && !d.nodes.size) continue;
      const r = SyncController.check(d, c.equals);
      // upToPhase: a global phase e^{iα} does not count (PQS ch. 6: a stabilizer state, or a Clifford, is fixed up to one)
      if (c.upToPhase && !r.exact && r.status === 'equivalent' && r.scalar && Math.abs(Math.hypot(r.scalar[0], r.scalar[1]) - 1) < 1e-9) r.exact = true;
      // upToScalar: any non-zero number does not count (PQP's ≈, equal up to a number)
      if (c.upToScalar && !r.exact && r.status === 'equivalent') r.exact = true;
      if (r.exact && nodesMatch(d, c.nodes) && gatesMatch(d, c.gates)) {
        const wrong = circuitRule(d, c);
        if (wrong) return { detail: `“${d.name}” is the right map, but ${wrong}` };
        return { ok: true, detail: c.doc ? '' : `“${d.name}”` };
      }
      if (r.exact) near = d;   // the right value, built from other pieces
    }
    if (c.doc && docs[0].nodes && !docs[0].nodes.size) return { detail: `“${c.doc}” is still empty` };
    if (near) return { detail: `“${near.name}” has the right value, but not from the ${near.kind === 'circuit' ? 'gates' : 'states and effects'} asked for` };
    return { detail: c.doc ? `“${c.doc}” is not this yet` : 'No diagram is this yet' };
  },

  formula(c, { store, formulas }) {
    // (what `uses` can ask for: a partial trace, a named SWAP)
    const doc = byName(store, 'diagram', c.doc) || byName(store, 'circuit', c.doc);
    if (!doc) return { detail: `There is no diagram called “${c.doc}” any more` };
    const texts = [...new Set(formulas.filter(f => f.text && (f.docId === doc.id || f.docId === null)).map(f => f.text.trim()))];
    const wanted = texts.filter(t => (c.tensor === undefined || hasTensor(t) === c.tensor) && (c.uses || []).every(u => USES[u] && USES[u].test(t)));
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
    const parts = [c.tensor === true ? '⊗' : null, ...(c.uses || []).map(u => (u === 'Tr' ? 'a partial trace Tr_k' : u))].filter(Boolean);
    const how = c.tensor === false ? ' written without ⊗' : parts.length ? ` written with ${parts.join(' and ')}` : '';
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
      // (a step that only redraws the one before needs no rule: ProofDocument.samePicture)
      const missing = p.steps.slice(1).findIndex((s, k) => !s.note.trim() && !samePicture(p.steps[k], s, all.results[k + 1]));
      if (missing >= 0) return { detail: 'Write something in the rule… box of every step' };
    }
    return { ok: true, detail: '' };
  },

  matrix(c, { store }) {
    const d = byName(store, 'diagram', c.doc) || byName(store, 'circuit', c.doc);
    if (!d) return { detail: `There is no diagram called “${c.doc}” any more` };
    if (d.nodes && !d.nodes.size) return { detail: `“${c.doc}” is still empty` };
    const T = numbersOf(d);
    if (!T) return { detail: `“${c.doc}” has no numbers yet (every box needs a matrix: use the ones given, not new symbols)` };
    if (d.nodes && !nodesMatch(d, c.nodes)) return { detail: `“${c.doc}” is not built from the boxes asked for` };
    if (c.kronOf) {
      const [A, B] = c.kronOf.map(n => { const x = byName(store, 'diagram', n); return x && numbersOf(x); });
      if (!A || !B) return { detail: `“${c.kronOf.join('” or “')}” has no numbers` };
      const want = Tensor.kron(A, B);
      if (T.rows !== want.rows || T.cols !== want.cols || !Tensor.equal(T, want, 1e-8))
        return { detail: `“${c.doc}” is not ${c.kronOf[0]} ⊗ ${c.kronOf[1]}, in that order, yet` };
    }
    if (c.of) {
      const src = byName(store, 'diagram', c.of), S = src && numbersOf(src);
      if (!S) return { detail: `“${c.of}” has no numbers` };
      const want = OPS[c.op](S);
      if (T.rows !== want.rows || T.cols !== want.cols || !Tensor.equal(T, want, 1e-8))
        return { detail: `“${c.doc}” is not the ${c.op} of “${c.of}” yet (compare their matrices in the Numbers Editor)` };
    }
    if (c.is) {
      const k = matrixKinds(T);
      const missing = c.is.filter(p => !k[p]);
      if (missing.length) return { detail: `“${c.doc}” is not ${missing.map(p => PROP_NAMES[p]).join(' or ')}` };
    }
    if (c.isNot) {
      const k = matrixKinds(T);
      const wrong = c.isNot.filter(p => k[p]);
      if (wrong.length) return { detail: `“${c.doc}” is ${wrong.map(p => PROP_NAMES[p]).join(' and ')}: look for one that is not` };
    }
    if (c.diagNonNeg) {
      for (let i = 0; i < Math.min(T.rows, T.cols); i++) {
        const [re, im] = T.get(i, i);
        if (Math.abs(im) > 1e-9 || re < -1e-9) return { detail: `“${c.doc}” has a diagonal entry that is not a non-negative number` };
      }
    }
    if (c.rank !== undefined && rank(T) !== c.rank) return { detail: `“${c.doc}” has rank ${rank(T)}, not ${c.rank}` };
    if (c.schmidtRank !== undefined) {
      if (T.cols !== 1 || T.rows !== 4) return { detail: `“${c.doc}” should be a state of two wires` };
      const r = schmidtCoefficients(T, 1).length;
      if (r !== c.schmidtRank) return { detail: `“${c.doc}” has Schmidt rank ${r}, not ${c.schmidtRank} (see Entanglement in the Numbers Editor)` };
    }
    if (c.notEqual) {
      const o = byName(store, 'diagram', c.notEqual), O = o && numbersOf(o);
      if (O && O.rows === T.rows && O.cols === T.cols && Tensor.equal(O, T, 1e-8)) {
        // the usual slip: a spider with no phase on a wire, meant as a gate (X is the red spider with phase π)
        const plain = d.nodes && [...d.nodes.values()].some(n => ['z-spider', 'x-spider'].includes(n.type.key)
          && n.inputs === 1 && n.outputs === 1 && /^\s*0?\s*$/.test(n.label || ''));
        return { detail: `“${c.doc}” is just “${c.notEqual}” again${plain
          ? ': a spider with no phase on a wire is a plain wire, so it changes nothing (an X gate is the red spider with phase π)' : ''}` };
      }
    }
    return { ok: true, detail: '' };
  },

  goal(c, { store }) {
    const p = byName(store, 'proof', c.proof);
    if (!p) return { detail: `There is no proof called “${c.proof}” any more` };
    const st = p.goalStatus();
    if (!st || !st.solved) return { detail: st ? st.message : 'This proof has no goal' };
    if (c.notRules) {
      const used = p.steps.flatMap(s => (s.ops || []).filter(o => o.op === 'rewrite' && c.notRules.includes(o.rule)).map(o => o.rule));
      if (used.length) return { detail: `Solved, but with the rewrite this exercise asks you to prove (${[...new Set(used)].map(id => (ruleById(id) || { name: id }).name).join(', ')}): do it with the other rules instead` };
    }
    if (c.stepHas) {
      const count = (d, type) => [...d.nodes.values()].filter(n => n.type.key === type).length;
      const own = p.steps.slice(1, -1);
      const ok = own.some(s => Object.entries(c.stepHas).every(([type, n]) => count(s.diagram, type) >= n));
      if (!ok) return { detail: c.stepHint || `Solved, but not the way asked: none of your steps has ${Object.entries(c.stepHas).map(([t, n]) => `${n} ${t}${n === 1 ? '' : 's'}`).join(' and ')} in it` };
    }
    return { ok: true, detail: '' };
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

  choice(c, { answers = {} } = {}) {
    const given = answers ? answers[c.id] : undefined;
    const got = (Array.isArray(given) ? given : given === undefined || given === null ? [] : [given]).map(Number).sort((a, b) => a - b);
    if (!got.length) return { detail: 'Not answered yet' };
    const multi = Array.isArray(c.answer);
    const want = (multi ? c.answer : [c.answer]).map(Number).sort((a, b) => a - b);
    if (got.length === want.length && got.every((x, k) => x === want[k])) return { ok: true, detail: '' };
    const wrong = got.find(x => !want.includes(x));
    const why = wrong !== undefined && Array.isArray(c.why) ? c.why[wrong] : null;
    if (why) return { detail: why };
    if (multi && wrong === undefined) return { detail: 'Right so far, but there is more to tick' };
    return { detail: multi ? 'Not quite: one you ticked is wrong' : 'Not that one: think again and try another' };
  },

  newProof(c, { store }) {
    const exclude = new Set(c.exclude || []);
    const mine = store.list('proof').filter(p => !exclude.has(p.name));
    if (!mine.length) return { detail: 'Make a proof of your own with ＋ New in the Proof Editor' };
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
    const want = c.status || 'ok';
    if (right.some(p => p.checkAll().status === want)) return { ok: true, detail: '' };
    if (right.length) return { detail: want === 'ok' ? 'You have a proof of this kind, but not every step checks yet' : 'You have a proof of this kind, but its check does not fail yet' };
    return { detail: c.symbolic
      ? 'None of your proofs uses only symbols (boxes, states and effects named like f, ψ) and plain wires'
      : 'None of your proofs uses a concrete piece (a state labeled 0 or +, an H box, a number)' };
  },
};

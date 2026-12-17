/**
 * DiagramToCircuit — read a diagram as a circuit.
 *
 * A diagram only says what is connected to what; a circuit is a fixed set of
 * qubits, running forward in time, made of things one can do. So a reading
 * has to choose, and it chooses from the drawing:
 *
 *   time        upward, as PQP draws it (lower in the drawing: earlier); a
 *               wire always runs from an output to a later input
 *   qubits      a line for each diagram input, each wire a cup or a state
 *               starts, each leg a spider adds; in the order of where they
 *               start, left to right. A line ends at a cap or an effect
 *               (post-selected there) or at a diagram output.
 *
 * and each piece becomes:
 *
 *   cup ∪       a Bell pair: a new pair of lines from |00⟩, H then CNOT
 *               (the cup is √2 times this normalized state)
 *   cap ∩       the Bell effect: CNOT then H, both lines post-selected on ⟨0|
 *   swap        nothing: the lines are the qubits, and only cross in the drawing
 *   Hadamard    H
 *   box f       the named box f (fᵀ, f†, f* when it is turned); a box with a
 *               matrix that is a known gate, that gate
 *   spider      Z: its inputs merged into the first (a CNOT onto each other,
 *               post-selected on ⟨0|), its phase as Z(α), its outputs copied
 *               out of it (a CNOT onto a new line from |0⟩); no inputs, a new
 *               line from |+⟩; no outputs, post-selected on ⟨+|. X: the same
 *               with H on every leg
 *   state, effect labeled 0, 1, +, − (one symbol a leg): a line starts in that
 *               state, or is post-selected on that effect
 *   scalar      left out (the check below finds the number)
 *
 * The circuit equals the diagram up to a number, the cups' and caps' √2s and
 * the like; checkReading finds it, and how likely the post-selections are.
 *
 * Readings:
 *   'drawn'  the diagram as it is drawn
 *   'taut'   pulled taut first (PullTaut): snakes go, a box round a bend
 *            comes out turned (fᵀ)
 *
 *   diagramToCircuit(doc, { reading }) →
 *     { circuit: { nQubits, inputs, outputs, columns, tensorOrder },
 *       columnNodes: string[][]     the diagram nodes each step comes from
 *       lines: { kind, nodeId }[]   where each qubit comes from: 'input' | 'cup' | 'state' | 'spider'
 *       counts: { cups, caps, postselected },
 *       notes: string[] }
 *     | { why }
 */
import Tensor from './Tensor.js';
import C from './Complex.js';
import Phase from './Phase.js';
import diagramToIR from './DiagramToIR.js';
import circuitToIR, { scalarLabel } from './CircuitToIR.js';
import { GATES, cellMatrix, circuitTensor, boxName } from './CircuitGates.js';
import { checkStep, evaluateWithRandomSymbols, seededRandom, diagramSymbols } from './ProofCheck.js';
import { hermitianEigenvalues } from './LinAlg.js';
import { pullTautChecked } from '../editors/DiagramEditor/PullTaut.js';

export const MAX_LINES = 8;
export const READINGS = {
  drawn: { label: 'As drawn', title: 'Time runs up the drawing: a cup is a Bell pair made from |00⟩, a cap is a Bell measurement post-selected on its ⟨00| outcome' },
  taut: { label: 'Pulled taut', title: 'Pull the wires taut first (snakes go; a box round a bend comes out turned, fᵀ), then read it as drawn' },
  correct: { label: 'Measure and correct', title: 'As drawn, but each cap is a Bell measurement whose outcome is corrected afterwards (Pauli gates, or where none will do a Clifford gate, controlled by the outcome) instead of post-selected: for a snake, teleportation' },
};

const BASIS_STATE = { 0: '0', 1: '1', '+': '+', '-': '-', '−': '-' };

/** @returns {ReturnType<typeof read>} see the header */
export function diagramToCircuit(doc, { reading = 'drawn' } = {}) {
  let d = typeof doc.unfolded === 'function' ? doc.unfolded().doc : doc;
  const notes = [];
  if ([...d.nodes.values()].some(n => typeof n.hasThick === 'function' && n.hasThick()))
    return { why: 'It is in the doubled picture (thick wires): only diagrams of thin wires are read as circuits so far' };
  if ((d.sumIndices || []).length) return { why: `It sums over ${d.sumIndices.join(', ')} (Σ): a circuit has no sums` };
  if (reading === 'taut') {
    d = d.cloneKeepingIds();
    const r = pullTautChecked(d);
    if (!r.ok && r.changed) notes.push(`Not pulled taut: ${r.why}`);
    else if (!r.ok) notes.push('It is taut already: read as drawn');
    else if (r.beadsTransposed) notes.push(`Pulled taut: ${r.beadsTransposed} box${r.beadsTransposed === 1 ? '' : 'es'} came round a bend, so turned (ᵀ)`);
  }
  const r = read(d, notes);
  if (r.why || reading !== 'correct') return r;
  return correctCaps(r, notes);
}

function read(d, notes) {
  if (typeof d.refreshLegs === 'function') d.refreshLegs();
  const nodes = [...d.nodes.values()];
  const name = n => (n.label ? `${n.type.label.replace(/ \(.*\)$/, '')} ${n.label}` : n.type.label);

  // --- wires by port ---
  const into = new Map(), outOf = new Map();       // "id:i" → wire
  for (const w of d.wires) {
    if (!d.nodes.has(w.fromNodeId) || !d.nodes.has(w.toNodeId)) return { why: 'A wire is attached to a missing node' };
    const a = `${w.fromNodeId}:${w.fromPort}`, b = `${w.toNodeId}:${w.toPort}`;
    if (outOf.has(a) || into.has(b)) return { why: 'A port has two wires: each port takes one' };
    outOf.set(a, w); into.set(b, w);
  }

  // --- the order things happen in: lower first, and always after what feeds them ---
  const preds = new Map(nodes.map(n => [n.id, new Set()]));
  for (const w of d.wires) if (w.fromNodeId !== w.toNodeId) preds.get(w.toNodeId).add(w.fromNodeId);
    else return { why: `${name(d.nodes.get(w.fromNodeId))} feeds itself: a loop has no time order` };
  const order = [], done = new Set();
  const earlier = (a, b) => (b.y - a.y) || (a.x - b.x);           // larger y is lower: earlier
  while (order.length < nodes.length) {
    const ready = nodes.filter(n => !done.has(n.id) && [...preds.get(n.id)].every(p => done.has(p)));
    if (!ready.length) return { why: 'Its wires make a loop that runs forward in time all the way round (a trace without a cup and a cap): there is no order to do it in' };
    ready.sort((a, b) => -earlier(a, b));
    const n = ready[0];
    order.push(n); done.add(n.id);
  }

  // --- lines, and the operations on them ---
  const lines = [];                 // { input, output, x, t, kind, nodeId, ended }
  const ops = [];                   // { cells: [[line, cell]], ctrl, node }
  const at = new Map();             // "id:i" (an output port) → the line on it
  let time = 0, cups = 0, caps = 0;
  const capLines = [];              // { nodeId, a, b }: the lines each cap post-selects
  const newLine = (input, x, kind, nodeId) => { lines.push({ input, output: 'open', x, t: time, kind, nodeId, ended: false }); return lines.length - 1; };
  const end = (l, effect) => { lines[l].output = effect; lines[l].ended = true; };
  const op = (node, ...cells) => ops.push({ cells, ctrl: cells.some(([, c]) => c.gate === 'ctrl'), node: node.id });
  const H = (node, l) => op(node, [l, { gate: 'H' }]);
  const CX = (node, c, t) => op(node, [c, { gate: 'ctrl' }], [t, { gate: 'X' }]);
  const inLine = (n, i) => {
    const w = into.get(`${n.id}:${i}`);
    if (w) return at.get(`${w.fromNodeId}:${w.fromPort}`);
    return newLine('open', n.getInputPort(i).x, 'input', n.id);       // a diagram input
  };
  const ins = n => Array.from({ length: n.inputs }, (_, i) => inLine(n, i));
  const setOut = (n, i, l) => at.set(`${n.id}:${i}`, l);

  for (const n of order) {
    time++;
    const k = n.type.key, label = (n.label || '').trim();
    if (k === 'identity') { setOut(n, 0, inLine(n, 0)); continue; }
    if (k === 'swap') { const [a, b] = ins(n); setOut(n, 0, b); setOut(n, 1, a); continue; }
    if (k === 'cup') {
      const a = newLine('0', n.getOutputPort(0).x, 'cup', n.id), b = newLine('0', n.getOutputPort(1).x, 'cup', n.id);
      H(n, a); CX(n, a, b); setOut(n, 0, a); setOut(n, 1, b); cups++;
      continue;
    }
    if (k === 'cap') {
      const [a, b] = ins(n);
      CX(n, a, b); H(n, a); end(a, '0'); end(b, '0'); caps++;
      capLines.push({ nodeId: n.id, a, b });
      continue;
    }
    if (k === 'hadamard') { const [l] = ins(n); H(n, l); setOut(n, 0, l); continue; }
    if (k === 'z-spider' || k === 'x-spider') {
      if (n.inputs + n.outputs === 0) { notes.push(`${name(n)} is a number: left out`); continue; }
      const isX = k === 'x-spider', li = ins(n);
      if (isX) for (const l of li) H(n, l);
      let L;
      if (li.length) {
        L = li[0];
        for (const l of li.slice(1)) { CX(n, L, l); end(l, '0'); }    // |i j⟩ ↦ |i, i⊕j⟩, kept only when i = j
      } else L = newLine('+', n.getOutputPort(0).x, 'spider', n.id);
      const ph = label ? Phase.parse(label) : Phase.ZERO;
      if (!ph || !ph.mod2().isZero()) op(n, [L, { gate: 'P', param: label }]);
      if (!n.outputs) end(L, '+');
      else {
        const outs = [L];
        for (let i = 1; i < n.outputs; i++) { const c = newLine('0', n.getOutputPort(i).x, 'spider', n.id); CX(n, L, c); outs.push(c); }
        if (isX) for (const l of outs) H(n, l);
        outs.forEach((l, i) => setOut(n, i, l));
      }
      continue;
    }
    if (k === 'morphism') {
      if (n.inputs !== 1 || n.outputs !== 1) return { why: `${name(n)} has ${n.inputs} input${n.inputs === 1 ? '' : 's'} and ${n.outputs} output${n.outputs === 1 ? '' : 's'}: only boxes on one wire are read as gates so far` };
      const [l] = ins(n);
      let cell;
      if (n.tensor) {
        cell = knownGate(n);
        if (!cell) return { why: `${name(n)} has a matrix that is not one of the circuit's gates` };
      } else {
        const turn = n.flip && n.flip.v && n.flip.h ? 'ᵀ' : n.flip && n.flip.v ? '†' : n.flip && n.flip.h ? '*' : '';
        cell = { gate: 'BOX', param: `${boxName(label || 'f').name}${turn}` };
      }
      op(n, [l, cell]); setOut(n, 0, l);
      continue;
    }
    if (k === 'state') {
      const chars = [...label];
      if (chars.length !== n.outputs || !chars.every(c => BASIS_STATE[c])) return { why: `${name(n)}: only states labeled 0, 1, + or − (one symbol a leg) start a qubit` };
      chars.forEach((c, i) => setOut(n, i, newLine(BASIS_STATE[c], n.getOutputPort(i).x, 'state', n.id)));
      continue;
    }
    if (k === 'effect') {
      const chars = [...label];
      if (chars.length !== n.inputs || !chars.every(c => BASIS_STATE[c])) return { why: `${name(n)}: only effects labeled 0, 1, + or − (one symbol a leg) are post-selections` };
      ins(n).forEach((l, i) => end(l, BASIS_STATE[chars[i]]));
      continue;
    }
    if (k === 'scalar') { notes.push(`The scalar ${label || 's'} is left out of the circuit`); continue; }
    return { why: `${name(n)}: not read as a circuit yet` };
  }

  // --- the qubits: in the order the lines start, left to right ---
  if (lines.length > MAX_LINES) return { why: `It needs ${lines.length} qubits, and a circuit has at most ${MAX_LINES}` };
  const byX = lines.map((l, i) => i).sort((a, b) => (lines[a].x - lines[b].x) || (lines[a].t - lines[b].t) || (a - b));
  const q = new Array(lines.length);
  byX.forEach((li, k) => { q[li] = k; });

  // --- steps: each operation as early as its qubits allow; one with a control has its step to itself ---
  const columns = [], columnNodes = [], ctrlCol = [], last = new Array(lines.length).fill(-1);
  for (const o of ops) {
    const qs = o.cells.map(([l]) => q[l]);
    let c = Math.max(...qs.map(x => last[x])) + 1;
    while (c < columns.length && (o.ctrl ? columns[c].some(Boolean) : ctrlCol[c])) c++;
    while (columns.length <= c) { columns.push(new Array(lines.length).fill(null)); columnNodes.push([]); ctrlCol.push(false); }
    for (const [l, cell] of o.cells) columns[c][q[l]] = { ...cell };
    if (o.ctrl) ctrlCol[c] = true;
    if (!columnNodes[c].includes(o.node)) columnNodes[c].push(o.node);
    for (const x of qs) last[x] = c;
  }

  // --- the outputs in the diagram's order: the lines still open, by where their wires end ---
  const openEnds = [];
  for (const n of nodes) for (let i = 0; i < n.outputs; i++) {
    if (outOf.has(`${n.id}:${i}`)) continue;
    const p = n.getOutputPort(i);
    openEnds.push({ line: at.get(`${n.id}:${i}`), x: p.x, y: p.y });
  }
  openEnds.sort((a, b) => (a.x - b.x) || (a.y - b.y));
  const slots = openEnds.map(e => q[e.line]).sort((a, b) => a - b);
  const holder = new Map(slots.map(s => [s, s]));            // qubit → the line's qubit whose state it holds now
  const where = new Map(slots.map(s => [s, s]));
  openEnds.forEach((e, k) => {
    const want = q[e.line], s = slots[k];
    if (holder.get(s) === want) return;
    const from = where.get(want), other = holder.get(s);
    const col = new Array(lines.length).fill(null);
    col[s] = { gate: 'swap' }; col[from] = { gate: 'swap' };
    columns.push(col); columnNodes.push([]);
    holder.set(s, want); holder.set(from, other); where.set(want, s); where.set(other, from);
  });

  const inputs = new Array(lines.length), outputs = new Array(lines.length);
  lines.forEach((l, i) => { inputs[q[i]] = l.input; outputs[q[i]] = l.output; });
  return {
    circuit: { nQubits: lines.length, inputs, outputs, columns, tensorOrder: d.tensorOrder || 'big-endian' },
    columnNodes,
    lines: byX.map(li => ({ kind: lines[li].kind, nodeId: lines[li].nodeId })),
    counts: { cups, caps, postselected: outputs.filter(o => o !== 'open').length },
    caps: capLines.map(c => ({ nodeId: c.nodeId, a: q[c.a], b: q[c.b] })),
    notes,
  };
}

/* ---------------- Measure and correct ---------------- */

const PAULI = ['X', 'Y', 'Z'];

/** The circuit's map with every symbol given a value (the same ones each call: `ctx.values`), outputs in qubit order. */
function evalWith(ctx, circ) {
  const ir = circuitToIR({ ...circ, id: 'reading', tensorOrder: 'big-endian' });
  if (!ctx.assumptions) ctx.assumptions = Object.fromEntries(diagramSymbols(ir).map(s => [s, 'unitary']));
  try { return evaluateWithRandomSymbols(ir, ctx.values, ctx.rand, ctx.assumptions).tensor || null; } catch { return null; }
}

/** A word of one-qubit gates, in time order (['X', 'S']: X, then S), as a matrix. */
function wordMatrix(word) {
  let M = Tensor.identity(2);
  for (const g of word) M = Tensor.mul(cellMatrix({ gate: g }), M);
  return M;
}

/** A string of words on k qubits, one per qubit ([] for none; qubit 0 the most significant), as a matrix. */
function stringMatrix(ws) {
  let M = Tensor.identity(1);
  for (const w of ws) M = Tensor.kron(M, w.length ? wordMatrix(w) : Tensor.identity(2));
  return M;
}

/**
 * The 24 one-qubit Clifford gates up to a phase, each as a shortest word in
 * X, Y, Z, S, S†, H (found breadth first): the corrections tried when no
 * Pauli will do (magic state injection's S).
 */
const CLIFFORDS = (() => {
  const gates = ['X', 'Y', 'Z', 'S', 'Sdg', 'H'], found = [{ word: [], M: Tensor.identity(2) }];
  const known = M => found.some(f => Tensor.equalUpToPhase(f.M, M, 1e-9).equal);
  let layer = [[]];
  while (found.length < 24 && layer.length) {
    const next = [];
    for (const w of layer) for (const g of gates) {
      const word = [...w, g], M = wordMatrix(word);
      if (!known(M)) { found.push({ word, M }); next.push(word); }
    }
    layer = next;
  }
  return found.slice(1).map(f => f.word);
})();
const isPauliWord = w => w.length === 1 && PAULI.includes(w[0]);

/** The words a correction string uses, with their gate names (S† for Sdg) for a note: "S", "X then S". */
const wordText = w => w.map(g => (g === 'Sdg' ? 'S†' : g)).join(' then ');

/** The post-selected circuit with some of the caps' qubits post-selected on ⟨1| instead: one outcome of measuring them. */
const outcome = (circ, ones) => ({ ...circ, outputs: circ.outputs.map((o, q) => (ones.has(q) ? '1' : o)) });

/**
 * Turn the caps' post-selections into measurements with corrections: for each
 * outcome bit, the gates on the open outputs that bring that outcome back to
 * the ⟨00| one. Pauli strings are tried first (the fewest gates first); where
 * none will do, a one-qubit Clifford gate on one output with Paulis on the
 * others (up to 3 open outputs). Every outcome, corrected, is then checked
 * against the ⟨00…| one. A cap whose outcome cannot be corrected stays
 * post-selected.
 */
function correctCaps(r, notes) {
  if (!r.caps.length) { notes.push('There is no cap: nothing to measure'); return r; }
  const base = r.circuit, n = base.nQubits;
  const open = []; for (let q = 0; q < n; q++) if (base.outputs[q] === 'open') open.push(q);
  if (open.length > 5) { notes.push('Too many open outputs to search for corrections: the caps stay post-selected'); return r; }
  const ctx = { values: new Map(), rand: seededRandom(777) };
  const A = evalWith(ctx, base);
  if (!A) return r;
  const k = open.length;
  const paulis = [];
  for (let v = 1; v < 4 ** k; v++) paulis.push(open.map((_, i) => { const p = ['', ...PAULI][Math.floor(v / 4 ** (k - 1 - i)) % 4]; return p ? [p] : []; }));
  const size = ws => ws.reduce((t, w) => t + w.length, 0);
  paulis.sort((x, y) => size(x) - size(y));                                 // the fewest gates first
  // where no Pauli will do: one Clifford gate on one output, Paulis on the others
  const cliffords = [];
  if (k <= 3) for (let i = 0; i < k; i++) for (const c of CLIFFORDS) if (!isPauliWord(c))
    for (const ps of [open.map(() => []), ...paulis]) if (!ps[i].length) cliffords.push(ps.map((w, j) => (j === i ? c : w)));
  cliffords.sort((x, y) => size(x) - size(y));
  const fixFor = bit => {
    const B = evalWith(ctx, outcome(base, new Set([bit])));
    if (!B) return null;
    for (const ws of paulis) if (Tensor.equalUpToPhase(A, Tensor.mul(stringMatrix(ws), B), 1e-7).equal) return ws;
    for (const ws of cliffords) if (Tensor.equalUpToPhase(A, Tensor.mul(stringMatrix(ws), B), 1e-7).equal) return ws;
    return null;
  };
  // every outcome of these bits, corrected (corrections in order), is the ⟨00…| one up to a phase
  const correctsAll = (bits, corr) => {
    for (let v = 1; v < 2 ** bits.length; v++) {
      const ones = new Set(bits.filter((_, i) => (v >> i) & 1));
      const B = evalWith(ctx, outcome(base, ones));
      if (!B) return false;
      let M = Tensor.identity(2 ** k);
      for (const c of corr) if (ones.has(c.ctrl)) M = Tensor.mul(stringMatrix(open.map(q => (c.targets.find(t => t[0] === q) || [q, []])[1])), M);
      if (!Tensor.equalUpToPhase(A, Tensor.mul(M, B), 1e-7).equal) return false;
    }
    return true;
  };
  const measured = [], corrections = [], kept = [], clifford = [];
  for (const cap of r.caps) {
    const fa = fixFor(cap.a), fb = fixFor(cap.b);
    if (!fa || !fb) { kept.push(cap); continue; }
    const mine = [[cap.a, fa], [cap.b, fb]].map(([bit, ws]) => ({ ctrl: bit, targets: open.map((q, i) => [q, ws[i]]).filter(([, w]) => w.length) }));
    if (!correctsAll([...measured, cap.a, cap.b], [...corrections, ...mine])) { kept.push(cap); continue; }
    measured.push(cap.a, cap.b);
    corrections.push(...mine);
    for (const c of mine) for (const [, w] of c.targets) if (!isPauliWord(w)) clifford.push(wordText(w));
  }
  if (clifford.length) notes.push(`No Pauli gate corrects ${clifford.length === 1 ? 'one outcome' : 'some outcomes'}: the correction ${[...new Set(clifford)].join(', ')} is a Clifford gate, controlled by the outcome`);
  if (kept.length) {
    const all = kept.length === r.caps.length;
    const who = all ? (kept.length === 1 ? 'The cap' : 'The caps') : `${kept.length} of the ${r.caps.length} caps`;
    notes.push(`${who} could not be corrected: no Pauli gate${k <= 3 ? ', or one-qubit Clifford gate,' : ''} on the outputs undoes ${kept.length === 1 ? 'its' : 'their'} other outcome${k > 3 ? ' (Clifford corrections are only searched for up to 3 outputs)' : ''}, so ${kept.length === 1 ? 'it stays' : 'they stay'} post-selected`);
  }
  if (!measured.length) return r;
  const columns = base.columns.map(c => c.map(x => (x ? { ...x } : null)));
  const m = new Array(n).fill(null); for (const q of measured) m[q] = { gate: 'measure' };
  columns.push(m);
  const columnNodes = [...r.columnNodes, r.caps.filter(c => !kept.includes(c)).map(c => c.nodeId)];
  for (const c of corrections) {
    const depth = Math.max(...c.targets.map(([, w]) => w.length));
    for (let d = 0; d < depth; d++) {                                         // a word's gates, one step each, all controlled by the bit
      const col = new Array(n).fill(null);
      col[c.ctrl] = { gate: 'ctrl' };
      for (const [q, w] of c.targets) if (w[d]) col[q] = { gate: w[d] };
      columns.push(col);
      columnNodes.push(r.caps.filter(x => x.a === c.ctrl || x.b === c.ctrl).map(x => x.nodeId));
    }
  }
  const outputs = base.outputs.map((o, q) => (measured.includes(q) ? 'discard' : o));
  return {
    ...r,
    circuit: { ...base, columns, outputs },
    columnNodes,
    counts: { ...r.counts, postselected: outputs.filter(o => o !== 'open' && o !== 'discard').length, measured: measured.length / 2 },
    correct: { base, measured, corrections },
  };
}

/** A box's matrix, if it is one of the circuit's fixed gates (up to nothing: exactly). */
function knownGate(n) {
  const t = n.tensor;
  if (!t || t.rows !== 2 || t.cols !== 2) return null;
  for (const [id, g] of Object.entries(GATES)) {
    if (g.param) continue;
    const m = cellMatrix({ gate: id });
    if (m && Tensor.equal(m, t, 1e-9)) return { gate: id };
  }
  return null;
}

/**
 * Check a reading against its diagram, and say how likely the circuit's
 * post-selections are.
 * @returns {{ status: 'ok'|'fail'|'unavailable', hint: string, scalar?: [number, number],
 *             symbols: string[], chance?: { every?: number, min?: number, max?: number, assumed?: string[] } }}
 *   scalar: the diagram is `scalar` times the circuit
 */
export function checkReading(doc, result) {
  if (result.correct) return checkCorrected(doc, result);
  const circ = { ...result.circuit, id: 'reading' };
  const cIR = circuitToIR(circ), dIR = diagramToIR(doc);
  const r = checkStep(cIR, dIR, '≈');
  const out = { status: r.status, hint: r.hint, scalar: r.scalar, symbols: r.symbols };
  if (r.status !== 'ok' || !result.counts.postselected) return out;
  const chance = chanceOf(circ, cIR);
  if (chance) out.chance = chance;
  return out;
}

/**
 * The chance that every post-selection comes out right, for an input state:
 * { every } when it is the same for every input, else { min, max }. With
 * named boxes, for random unitaries in their place (assumed: their names).
 */
function chanceOf(circ, cIR = circuitToIR({ ...circ, id: 'reading' })) {
  let M = circuitTensor(circ);
  let assumed = [];
  if (!M) {
    const syms = diagramSymbols(cIR);
    assumed = syms;
    try {
      const e = evaluateWithRandomSymbols(cIR, new Map(), seededRandom(4242), Object.fromEntries(syms.map(s => [s, 'unitary'])));
      M = e.tensor || null;
    } catch { M = null; }
    // the IR is in ⊗ order; the chance does not depend on the order
  }
  if (!M) return null;
  const G = Tensor.mul(Tensor.dagger(M), M);                // ⟨ψ|C†C|ψ⟩: the chance for the input ψ
  let ev;
  try { ev = hermitianEigenvalues(G); } catch { ev = null; }
  if (!ev || !ev.length) return null;
  const min = Math.min(...ev), max = Math.max(...ev);
  return Math.abs(max - min) < 1e-9 ? { every: max, assumed } : { min, max, assumed };
}

/**
 * A measured-and-corrected reading: each outcome of the measurements,
 * corrected, must give the diagram's map, all with the same weight; then the
 * corrections make it work whatever the outcome. The chance is that of the
 * post-selections left (1 if there are none).
 */
function checkCorrected(doc, result) {
  const { base, measured, corrections } = result.correct;
  const dIR = diagramToIR(doc);
  let size = null, symbols = [], every = 0, min = 0, max = 0, assumed = [], anyChance = true, first = null;
  for (let k = 0; k < 2 ** measured.length; k++) {
    const ones = new Set(measured.filter((_, i) => (k >> i) & 1));
    const circ = outcome(base, ones);
    const cols = circ.columns.map(c => [...c]);
    for (const c of corrections) {
      if (!ones.has(c.ctrl)) continue;
      const depth = Math.max(...c.targets.map(([, w]) => w.length));
      for (let d = 0; d < depth; d++) {
        const col = new Array(base.nQubits).fill(null);
        for (const [q, w] of c.targets) if (w[d]) col[q] = { gate: w[d] };
        cols.push(col);
      }
    }
    const branch = { ...circ, columns: cols, id: 'reading' };
    const cIR = circuitToIR(branch);
    const r = checkStep(cIR, dIR, '≈');
    if (r.status !== 'ok') return { status: r.status, symbols: r.symbols, hint: `Outcome ${[...measured].map(q => (ones.has(q) ? 1 : 0)).join('')}, corrected: ${r.hint}` };
    const s = C.abs(r.scalar);
    if (size === null) { size = s; symbols = r.symbols; first = r; }
    else if (Math.abs(s - size) > 1e-7 * Math.max(1, size)) return { status: 'fail', symbols, hint: 'The outcomes, corrected, do not all give the diagram with the same weight' };
    const ch = chanceOf(branch, cIR);
    if (!ch) { anyChance = false; continue; }
    assumed = ch.assumed;
    if (ch.every !== undefined) { every += ch.every; min += ch.every; max += ch.every; } else { every = NaN; min += ch.min; max += ch.max; }
  }
  const out = { status: 'ok', symbols, scalar: first.scalar, deterministic: true,
    hint: `Every outcome, corrected, gives the diagram${symbols.length ? ` (for random values of ${symbols.join(', ')})` : ''}` };
  if (anyChance) out.chance = Number.isNaN(every) ? { min, max, assumed } : { every, assumed };
  return out;
}

/** A probability as a fraction when it is a simple one: 1/4, 1/2, 1/16; else a percentage. */
export function chanceText(p) {
  for (let d = 1; d <= 256; d *= 2) for (let k = 0; k <= d; k++) if (Math.abs(p - k / d) < 1e-9) return k === 0 ? '0' : k === d ? '1' : `${k}/${d}`;
  return `${(100 * p).toFixed(p < 0.1 ? 1 : 0)}%`;
}

/** The diagram's number over the circuit, for "diagram = 2 × circuit": √2, 2, 1/2, −i, … */
export const scalarText = z => scalarLabel(z).replace(/^-/, '−');

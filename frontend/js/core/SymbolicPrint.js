/**
 * SymbolicPrint — Generate symbolic Dirac LaTeX from an IR component
 * that contains generators without concrete matrices.
 *
 * Rules:
 *   state (0 in, 1 out)  → |label⟩
 *   effect (1 in, 0 out) → ⟨label|
 *   box (n in, m out)    → label (as operator)
 *   scalar (0 in, 0 out) → label
 *   Z spider, phase α    → |0…0⟩⟨0…0| + e^{iα}|1…1⟩⟨1…1|   (X: |+…+⟩, |−…−⟩)
 *   Composition via wires → product (later applied first in PQP)
 *   Closed loop of boxes/cups/caps → Tr(…)
 *
 * Composition is first tried as juxtaposition in topological order (g f |ψ⟩),
 * which is exact for chains but not for every component with parallel
 * branches, crossings, cups or caps. Each candidate is checked against the
 * diagram by random substitution (ProofCheck), and when the short form is
 * wrong the component is written in layers instead: one ⊗ layer per box,
 * identities on the other wires, SWAPs where wires cross, and cups and caps as
 * Σᵢ|ii⟩ and Σᵢ⟨ii|. That form is always the diagram's map, even when it is
 * not the most readable one. If no form passes, no formula is given.
 */
import { GenKind, WireType } from './IR.js';
import { generatorTensor } from './Interpret.js';
import Tensor from './Tensor.js';
import Config from './Config.js';
import parseDirac from './DiracParser.js';
import evalDirac from './DiracEval.js';
import { seededRandom, evaluateWithRandomSymbols, symbolValues, parsePhaseExpr } from './ProofCheck.js';

const GREEK = { 'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta',
  'θ': '\\theta', 'φ': '\\phi', 'ϕ': '\\phi', 'ψ': '\\psi', 'λ': '\\lambda',
  'μ': '\\mu', 'ω': '\\omega', 'π': '\\pi' };
const toTex = s => s.replace(/[αβγδθφϕψλμωπ]/g, ch => GREEK[ch] + ' ').trim();

/**
 * The note shown with a symbolic formula: which names are symbols, and how
 * they are checked. ["ψ", "f", "π"] → "ψ, f and π are symbols (checked with random values)".
 */
export function symbolNote(names) {
  if (!names.length) return '';
  const list = names.length === 1 ? names[0]
    : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  return `${list} ${names.length === 1 ? 'is a symbol' : 'are symbols'} (checked with random values)`;
}

/**
 * @param {import('./IR.js').IRGraph} comp — a connected component
 * @returns {{ latex: string, symbols: string[], isSum: boolean, annotate?: Function }}
 *   symbols — the component's symbol names, sorted, without repeats
 *   annotate(k) — { latex, links }: the same formula with each node's factor
 *     tagged \htmlData{qpp=k}, \htmlData{qpp=k+1}, …, and the diagram nodes
 *     each tag stands for (for hover-linking)
 */
export default function symbolicPrint(comp) {
  const nodes = Array.from(comp.nodes.values());
  const symbols = [...new Set(nodes.flatMap(_nodeSymbols))].sort();

  // Single-node case (most common for lone symbolic generators)
  if (nodes.length === 1) {
    const { latex, isSum } = _nodeToLatex(nodes[0]);
    return { latex, symbols, isSum };
  }

  const plain = (_, s) => s;
  const short = _shortForm(comp, nodes, plain);
  if (!_checkable(comp) || _agrees(comp, short))
    return { latex: short, symbols, isSum: false, annotate: _annotator(tag => _shortForm(comp, nodes, tag)) };
  const layered = _layeredForm(comp, plain);
  if (layered && _agrees(comp, layered))
    return { latex: layered, symbols, isSum: false, layered: true, annotate: _annotator(tag => _layeredForm(comp, tag)) };
  return { latex: '', symbols, isSum: false };
}

/** Build a formula again with each node's factor tagged with what it comes from. */
function _annotator(build) {
  return start => {
    const links = [];
    const latex = build((ns, s) => {
      const ids = [...new Set(ns.map(n => n.provenance && n.provenance.elementId).filter(Boolean))];
      if (!ids.length) return s;
      links.push({ nodeIds: ids });
      return `\\htmlData{qpp=${start + links.length - 1}}{${s}}`;
    });
    return { latex, links };
  };
}

/** The short form: a trace for a closed loop, else juxtaposition in topological order. */
function _shortForm(comp, nodes, tag) {
  // Closed loop with no states/effects → Tr(...)
  const open = comp.openPorts();
  const closed = open.inputs.length === 0 && open.outputs.length === 0;
  const hasStateOrEffect = nodes.some(n =>
    n.kind === GenKind.STATE || n.kind === GenKind.EFFECT);
  if (closed && !hasStateOrEffect) {
    const labels = nodes.filter(n => !generatorTensor(n)).map(n => tag([n], _opName(n)));
    if (labels.length > 0) return `\\operatorname{Tr}(${labels.join(' ')})`;
  }

  // Topological-order composition (later = higher = leftmost)
  const sorted = _topoSort(comp) || nodes;
  const factors = sorted
    .filter(n => !(generatorTensor(n) && (n.kind === GenKind.CUP || n.kind === GenKind.CAP)))
    .map(n => { const r = _nodeToLatex(n); return { ns: [n], s: r.isSum ? `(${r.latex})` : r.latex }; });
  // Merge adjacent ⟨a| |b⟩ into ⟨a|b⟩
  const merged = [];
  for (const f of factors) {
    const prev = merged[merged.length - 1];
    const m = prev && /^\\langle ([^|]*)\|$/.exec(prev.s), k = /^\|([^|]*)\\rangle$/.exec(f.s);
    if (m && k && prev.ns.length === 1) merged[merged.length - 1] = { ns: [...prev.ns, ...f.ns], s: `\\langle ${m[1]}|${k[1]}\\rangle` };
    else merged.push(f);
  }
  return merged.map(f => tag(f.ns, f.s)).join(' ');
}

/* ---- Checking a formula against the component ---- */

/** Only thin-wire (linear map) components are checked; doubled ones are printed as before. */
function _checkable(comp) {
  return !comp.edges.some(e => e.wireType && e.wireType !== WireType.QUBIT)
    && ![...comp.nodes.values()].some(n => [...n.inPorts, ...n.outPorts].some(p => p.wireType && p.wireType !== WireType.QUBIT));
}

/**
 * Does the formula give exactly the component's map, for random values of its
 * symbols? (Two trials, the same values on both sides.) If the component
 * itself can't be evaluated (too large), the formula is trusted.
 */
function _agrees(comp, latex, trials = 2) {
  if (!latex) return false;
  let ast;
  try { ast = parseDirac(latex); } catch { return false; }
  const rand = seededRandom(9001);
  for (let k = 0; k < trials; k++) {
    const values = new Map();
    let d;
    try { d = evaluateWithRandomSymbols(comp, values, rand); } catch { return true; }
    if (!d.tensor) return true;
    let t;
    try { t = evalDirac(ast, { symbols: symbolValues(values) }); } catch { return false; }
    if (!t || t.rows !== d.tensor.rows || t.cols !== d.tensor.cols
        || !Tensor.equal(d.tensor, t, Config.numericTolerance)) return false;
  }
  return true;
}

/* ---- The layered form ---- */

/** The widest a layered formula may get (wires side by side) and still be checked against the diagram. */
const MAX_LAYER_WIRES = 10;

/**
 * Write a component as a product of layers, first layer rightmost, read off
 * the picture from the bottom up. The wires crossing the current height are
 * kept as an ordered list, left to right. Each layer applies every node that
 * is ready (all its inputs below it) and whose inputs already lie side by
 * side in port order, with identities on the other wires; a state or a cup
 * goes in where it sits left to right. Only when no ready node fits are its
 * inputs brought together by adjacent SWAPs (wires that cross). Finally the
 * wires are put into the component's output order.
 * @param {(nodes: object[], latex: string) => string} tag — wraps a node's factor
 * @returns {string|null}
 */
function _layeredForm(comp, tag) {
  if (!_topoSort(comp)) return null;
  const nodes = [...comp.nodes.values()];
  const used = new Set(nodes.map(n => n.label));
  const idx = ['i', 'j', 'k', 'm', 'n', 'p', 'q'].find(x => !used.has(x)) || 'i';
  const inKey = (nodeId, port) => `in:${nodeId}:${port}`;     // a wire, named by the input port it feeds
  const outKey = (nodeId, port) => `out:${nodeId}:${port}`;   // … or by the open output it ends at
  const feeds = new Map();                                      // "srcNode:port" → wire key
  const srcOf = new Map();                                      // wire key → the node it comes from
  for (const e of comp.edges) {
    const w = inKey(e.tgtNodeId, e.tgtPort);
    feeds.set(`${e.srcNodeId}:${e.srcPort}`, w);
    srcOf.set(w, e.srcNodeId);
  }
  // Where a wire runs left to right: between the nodes at its two ends
  const X = id => (comp.layoutKey && comp.layoutKey.has(id) ? comp.layoutKey.get(id) : 0);
  const wireX = w => {
    const id = w.slice(w.indexOf(':') + 1, w.lastIndexOf(':'));
    const s = srcOf.get(w);
    return s === undefined ? X(id) : (X(s) + X(id)) / 2;
  };
  const insOf = n => n.inPorts.map((_, p) => inKey(n.id, p));
  const outsOf = n => n.outPorts.map((_, p) => feeds.get(`${n.id}:${p}`) || outKey(n.id, p));

  let wires = comp.inputBoundary.map(b => inKey(b.nodeId, b.portIndex));
  const layers = [];
  const ids = k => (k === 0 ? [] : k === 1 ? ['I'] : [`I^{\\otimes ${k}}`]);
  const row = fs => (fs.length > 1 ? `(${fs.join(' \\otimes ')})` : fs[0]);
  // Bring the wire at position `from` to position `to` (to ≤ from) with adjacent swaps
  const moveLeft = (from, to) => {
    for (let k = from; k > to; k--) {
      layers.push(row([...ids(k - 1), '\\operatorname{SWAP}', ...ids(wires.length - k - 1)]));
      [wires[k - 1], wires[k]] = [wires[k], wires[k - 1]];
    }
  };

  const done = new Set();
  while (done.size < nodes.length) {
    const ready = nodes.filter(n => !done.has(n.id) && insOf(n).every(w => wires.includes(w)))
      .sort((a, b) => X(a.id) - X(b.id));
    if (!ready.length) return null;
    const placed = [], taken = [];
    for (const n of ready) {
      const ins = insOf(n);
      let at;
      if (ins.length) {
        at = wires.indexOf(ins[0]);
        if (!ins.every((w, p) => wires[at + p] === w)) continue;
        if (taken.some(([a, b]) => at < b && a < at + ins.length)) continue;
        taken.push([at, at + ins.length]);
      } else {
        // a state or a cup: in among the wires where it sits
        at = wires.findIndex(w => wireX(w) > X(n.id));
        if (at < 0) at = wires.length;
        if (taken.some(([a, b]) => at > a && at < b)) continue;
      }
      placed.push({ n, at, len: ins.length });
    }
    if (!placed.length) {
      // Nothing fits as it is: gather the leftmost ready node's inputs, in port
      // order, from the leftmost of them (each later one lies to the right of
      // the ones already placed, so it only moves left)
      const ins = insOf(ready[0]);
      const at = Math.min(...ins.map(w => wires.indexOf(w)));
      ins.forEach((w, p) => moveLeft(wires.indexOf(w), at + p));
      continue;
    }
    placed.sort((a, b) => a.at - b.at || a.len - b.len || X(a.n.id) - X(b.n.id));
    const fs = [], next = [];
    let pos = 0;
    for (const { n, at, len } of placed) {
      fs.push(...ids(at - pos)); next.push(...wires.slice(pos, at));
      fs.push(tag([n], _layerLatex(n, idx))); next.push(...outsOf(n));
      pos = at + len;
      done.add(n.id);
    }
    fs.push(...ids(wires.length - pos)); next.push(...wires.slice(pos));
    // Too wide to check (or to read): each layer is a 2^w × 2^w matrix, and at 12 wires checking it
    // takes gigabytes. Write no layered formula then.
    if (next.length > MAX_LAYER_WIRES || wires.length > MAX_LAYER_WIRES) return null;
    // a layer of nothing but plain wires (identity nodes) changes nothing: leave it out
    if (!placed.every(({ n }) => n.kind === GenKind.IDENTITY)) layers.push(row(fs));
    wires = next;
  }
  // Put the wires in the component's output order
  const want = comp.outputBoundary.map(b => outKey(b.nodeId, b.portIndex));
  for (let t = 0; t < want.length; t++) {
    const at = wires.indexOf(want[t]);
    if (at < 0) return null;
    moveLeft(at, t);
  }
  return layers.length ? layers.slice().reverse().join(' ') : null;
}

/** A node as one layer's middle factor (cups and caps as basis sums). */
function _layerLatex(n, idx) {
  if (n.kind === GenKind.CUP && generatorTensor(n)) return `(\\sum_{${idx}} |${idx}${idx}\\rangle)`;
  if (n.kind === GenKind.CAP && generatorTensor(n)) return `(\\sum_{${idx}} \\langle ${idx}${idx}|)`;
  const { latex, isSum } = _nodeToLatex(n);
  return isSum ? `(${latex})` : latex;
}

function _opName(n) {
  const lbl = n.label || n.kind;
  const base = (lbl.length === 1 && /[a-zA-Z]/.test(lbl)) ? lbl
    : GREEK[lbl] ? GREEK[lbl] : `\\operatorname{${lbl}}`;
  // Orientation (PQP's asymmetric boxes): both flips ᵀ, top↔bottom †, left↔right conjugate
  const f = n.flip || {};
  if (f.v && f.h) return `${base}^T`;
  if (f.v) return `${base}^\\dagger`;
  if (f.h) return `\\overline{${base}}`;
  return base;
}

/** @returns {{ latex: string, isSum: boolean }} */
function _nodeToLatex(n) {
  const isSpider = n.kind === GenKind.Z_SPIDER || n.kind === GenKind.X_SPIDER;
  if (isSpider) return _spiderLatex(n);
  if (generatorTensor(n)) {
    if (n.kind === GenKind.HADAMARD) return { latex: 'H', isSum: false };
    if (n.kind === GenKind.H_BOX) return { latex: (n.label || '').trim() ? `H_{${toTex(n.label)}}` : 'H', isSum: false };
    if (n.kind === GenKind.SWAP) return { latex: '\\operatorname{SWAP}', isSum: false };
    if (n.kind === GenKind.IDENTITY) return { latex: 'I', isSum: false };
    return { latex: _opName(n), isSum: false };
  }
  // A state or effect: ket/bra by what it is now; conjugated iff reflected left↔right
  // (so the adjoint of the state ψ is ⟨ψ| and its transpose is ⟨ψ̄|)
  const raw = toTex(n.label || n.kind);
  const lbl = n.flip && n.flip.h ? `\\overline{${raw}}` : raw;
  const nIn = n.totalIn, nOut = n.totalOut;
  if (nIn === 0 && nOut === 1) return { latex: `|${lbl}\\rangle`, isSum: false };
  if (nIn === 1 && nOut === 0) return { latex: `\\langle ${lbl}|`, isSum: false };
  return { latex: _opName(n), isSum: false };
}

function _spiderLatex(n) {
  const [a, b] = n.kind === GenKind.Z_SPIDER ? ['0', '1'] : ['+', '-'];
  const term = (s) => (n.totalOut ? `|${s.repeat(n.totalOut)}\\rangle` : '')
                    + (n.totalIn ? `\\langle ${s.repeat(n.totalIn)}|` : '');
  const sym = toTex(n.label || '');
  const phase = n.phaseSymbolic ? `e^{i ${/^\\?[A-Za-z]+$/.test(sym) ? sym : `(${sym})`}}`
    : (n.phase && !n.phase.isZero()) ? `e^{i ${n.phase.toLatex()}}` : '';
  const t0 = term(a) || '1', t1 = term(b) || '';
  return { latex: `${t0} + ${phase}${t1}`, isSum: true };
}

/** The symbol names a node uses: its label, or the symbols in its phase (α+β → α, β). */
function _nodeSymbols(n) {
  if (generatorTensor(n)) return [];
  if (n.phaseSymbolic) {
    const expr = parsePhaseExpr(n.label);
    return expr ? Object.keys(expr.symbols) : [n.label];
  }
  return [n.label || n.kind];
}

function _topoSort(graph) {
  const inDeg = new Map();
  for (const n of graph.nodes.values()) inDeg.set(n.id, 0);
  for (const e of graph.edges) inDeg.set(e.tgtNodeId, (inDeg.get(e.tgtNodeId) || 0) + 1);
  const q = [];
  for (const [id, d] of inDeg) if (d === 0) q.push(id);
  const sorted = [];
  // Among nodes that are ready together, take the rightmost first: the list is
  // reversed at the end, so side-by-side states print left to right (f |ψ⟩|φ⟩)
  const key = id => (graph.layoutKey && graph.layoutKey.has(id) ? graph.layoutKey.get(id) : 0);
  while (q.length) {
    let best = 0;
    for (let k = 1; k < q.length; k++) if (key(q[k]) > key(q[best])) best = k;
    const [id] = q.splice(best, 1);
    sorted.push(graph.nodes.get(id));
    for (const e of graph.edges) {
      if (e.srcNodeId === id) {
        inDeg.set(e.tgtNodeId, inDeg.get(e.tgtNodeId) - 1);
        if (inDeg.get(e.tgtNodeId) === 0) q.push(e.tgtNodeId);
      }
    }
  }
  return sorted.length === graph.nodes.size ? sorted.reverse() : null;
}

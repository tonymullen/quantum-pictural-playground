/**
 * CircuitToIR — Translate a circuit into a ZX-style IR graph.
 *
 * The IR equals the circuit exactly (scalars included). Boundary order is
 * qubit order, reversed when circ.tensorOrder is 'little-endian'. Translation:
 *   H                      → Hadamard box
 *   Z, S, S†, T, T†, Z(θ)  → Z spider with that phase
 *   X, X(θ)                → X spider (phase π / θ)
 *   Y                      → Z(π) then X(π), times a scalar i   (Y = iXZ)
 *   CNOT (one •, X targets) → Z spider on the control, legs to X spiders
 *   CZ   (one •, Z targets) → Z spider on the control, legs through H to Z spiders
 *   SWAP (two ×)           → wires cross (no generator)
 *   with controlStyle 'hbox': a controlled phase gate (Z, S, T, Z(θ), or X with H around it) on any
 *                            number of controls → Z spiders joined to one H-box (PQS (10.14)); an X target is
 *                            the H-box, a Hadamard and an X spider (PQS (10.15)); an anti-control has X(π) on its leg
 *   named box U, f†, …     → PQP's box with that name (reflected for †, ᵀ, *): a symbol
 *   anything else          → one box over the involved qubits, carrying
 *                            its exact matrix (labeled e.g. "CCX", "CH")
 *   input |0⟩,|1⟩,|+⟩,|−⟩  → X(0), X(π), Z(0), Z(π) state spiders
 *   output ⟨0|,…           → the matching effect spiders
 * The scalars the spider forms introduce (√2 per leg, 1/√2 per state/effect,
 * i for Y) are collected in one scalar node, so the result is exact.
 *
 * Circuits that measure (or discard) are quantum processes, drawn in PQP's
 * doubled picture: the graph is then *marked* rather than contractible —
 * quantum nodes carry thick: true, classical wires are thin, and
 *   measure                → white dot (thick in, thin out)
 *   • on a classical wire  → white dot copying the bit into a thick leg of the
 *                            gate (CNOT/CZ form), or into a doubled controlled
 *                            box whose control output is discarded
 *   output ⏚               → discard (a thin wire: a white dot with no output)
 *   classical output 0/1   → a thin effect ⟨0| / ⟨1|
 * and g.mixed = true. Its meaning is that of the diagram it draws
 * (CircuitDocument.toIR expands it with DiagramToIR).
 *
 * Each IR node gets `layout = { q, t, portQ: { in: [...], out: [...] } }`
 * (qubit position, time step, and the qubit each port belongs to), which
 * IRToDiagram uses to draw the circuit as a PQP diagram.
 */
import C from './Complex.js';
import Tensor from './Tensor.js';
import Phase from './Phase.js';
import { IRGraph, IRNode, IREdge, IRPort, GenKind, applyTensorOrder } from './IR.js';
import { GATES, MEASURE, analyzeColumn, columnOperator, cellPhase, cellMatrix, isMixedCircuit, wireKinds, boxName, gateText } from './CircuitGates.js';

const SQRT2 = Math.SQRT2;

/**
 * @param {{ nQubits:number, inputs:string[], outputs:string[], columns:any[][] }} circ
 * @returns {IRGraph}
 */
export default function circuitToIR(circ) {
  const g = new IRGraph();
  const n = circ.nQubits;
  const cur = new Array(n);     // per qubit position: dangling output { nodeId, port }
  let scalar = C.ONE;
  const mixed = isMixedCircuit(circ);
  let step = 'in', shift = 0;   // the circuit step being drawn (for hover), and the extra rows taken so far by tall steps
  const { classicalBefore } = wireKinds(circ);

  const mk = (kind, nIn, nOut, layout, props = {}) => {
    if (mixed && props.thick === undefined) props = { ...props, thick: true };
    const node = new IRNode(kind,
      Array.from({ length: nIn }, (_, i) => new IRPort('in', i)),
      Array.from({ length: nOut }, (_, i) => new IRPort('out', i)));
    Object.assign(node, props);
    node.layout = { ...layout, step };
    node.provenance = { editorType: 'circuit', elementId: circ.id || null, t: layout.t };
    g.addNode(node);
    return node;
  };
  const feed = (q, node, port) => {
    g.addEdge(new IREdge(cur[q].nodeId, cur[q].port, node.id, port));
  };
  const spider = (color, phase, nIn, nOut, layout) => {
    const symbolic = phase === null;
    return mk(color === 'z' ? GenKind.Z_SPIDER : GenKind.X_SPIDER, nIn, nOut, layout, {
      phase, phaseSymbolic: symbolic,
    });
  };
  const lay = (q, t, portIn, portOut) => ({ q, t, portQ: { in: portIn, out: portOut } });

  // --- Inputs (t = 0) ---
  const inputBoundary = [];
  for (let q = 0; q < n; q++) {
    const inp = circ.inputs[q] || 'open';
    if (inp === 'open') {
      const id = mk(GenKind.IDENTITY, 1, 1, lay(q, 0, [q], [q]));
      inputBoundary.push({ nodeId: id.id, portIndex: 0 });
      cur[q] = { nodeId: id.id, port: 0 };
    } else {
      const st = _stateSpider(inp, 0, 1, lay(q, 0, [], [q]), spider);
      scalar = C.scale(1 / SQRT2, scalar);
      cur[q] = { nodeId: st.id, port: 0 };
    }
  }

  // --- Columns (t = 1 …) ---
  circ.columns.forEach((col, ci) => {
    step = ci;
    const t = ci + 1 + shift;
    const { controls: allControls, targets, swaps, measures, diagnostics } = analyzeColumn(col);
    for (const d of diagnostics) g.addDiagnostic('warning', `Step ${ci + 1}: ${d}`);
    const classical = classicalBefore[ci];
    // Strict typing: on a classical wire only controls are allowed
    const onClassical = [...targets.map(x => x.q), ...swaps, ...measures].filter(q => classical.has(q));
    if (onClassical.length) {
      g.addDiagnostic('error', `Step ${ci + 1}: qubit ${onClassical[0]} was measured earlier, so its wire is classical — `
        + 'only a control (•/∘) can go on it');
      return;
    }
    for (const q of measures) {
      if (allControls.some(c => c.q === q)) continue;
      const dot = mk('dot', 1, 1, lay(q, t, [q], [q]), { thick: false, legThick: { in: [true], out: [false] } });
      feed(q, dot, 0);
      cur[q] = { nodeId: dot.id, port: 0 };
    }
    if (targets.length === 0 && swaps.length === 0) return;
    if (allControls.length && targets.some(x => GATES[x.cell.gate].zx.named)) {
      g.addDiagnostic('error', `Step ${ci + 1}: a named box (${gateText(targets.find(x => GATES[x.cell.gate].zx.named).cell)}) has no matrix, so it cannot be controlled`);
      return;
    }
    const controls = allControls.filter(c => !classical.has(c.q));
    const cctl = allControls.filter(c => classical.has(c.q));

    if (cctl.length) {
      const allOfC = id => targets.length > 0 && targets.every(x => x.cell.gate === id);
      if (cctl.length === 1 && !cctl[0].anti && controls.length === 0 && swaps.length === 0 && (allOfC('X') || allOfC('Z'))) {
        // Classically controlled X / Z: a white dot copies the bit into a thick leg (PQP's CNOT form)
        const c = cctl[0].q, k = targets.length, isX = allOfC('X');
        const dot = mk('dot', 1, 1 + k, lay(c, t, [c], [c]), { thick: false,
          legThick: { in: [false], out: [false, ...Array(k).fill(true)] } });
        feed(c, dot, 0);
        cur[c] = { nodeId: dot.id, port: 0 };
        targets.forEach(({ q }, j) => {
          const tg = spider(isX ? 'x' : 'z', Phase.ZERO, 2, 1, lay(q, t, [q], [q]));
          feed(q, tg, 0);
          if (isX) g.addEdge(new IREdge(dot.id, 1 + j, tg.id, 1));
          else {
            const h = mk(GenKind.HADAMARD, 1, 1, lay(_besideTarget(c, q), t, [], []));
            g.addEdge(new IREdge(dot.id, 1 + j, h.id, 0));
            g.addEdge(new IREdge(h.id, 0, tg.id, 1));
          }
          cur[q] = { nodeId: tg.id, port: 0 };
        });
        scalar = C.scale(SQRT2 ** k, scalar);
        return;
      }
      // General: the doubled controlled box; each classical control is copied
      // in by a white dot, and the box's copy of it is discarded afterwards
      const qs = [...new Set([...allControls.map(x => x.q), ...targets.map(x => x.q), ...swaps])].sort((a, b) => a - b);
      const box = mk(GenKind.MORPHISM, qs.length, qs.length,
        lay(qs.reduce((s, q) => s + q, 0) / qs.length, t, qs, qs), {
          label: _boxLabel(allControls, targets, swaps),
          tensor: columnOperator(col.map(x => (x && x.gate === MEASURE ? null : x)), qs),
        });
      qs.forEach((q, i) => {
        if (classical.has(q)) {
          const dot = mk('dot', 1, 2, lay(q, t - 0.45, [q], [q]), { thick: false, legThick: { in: [false], out: [false, true] } });
          feed(q, dot, 0);
          cur[q] = { nodeId: dot.id, port: 0 };
          g.addEdge(new IREdge(dot.id, 1, box.id, i));
          const ds = mk('discard', 1, 0, lay(q + 0.35, t + 0.45, [q], []));
          g.addEdge(new IREdge(box.id, i, ds.id, 0));
        } else { feed(q, box, i); cur[q] = { nodeId: box.id, port: i }; }
      });
      return;
    }

    if (controls.length === 0) {
      for (const { q, cell } of targets) scalar = C.mul(scalar, _singleQubit(q, t, cell, cur, mk, spider, feed, lay));
      if (swaps.length === 2) { const [a, b] = swaps; [cur[a], cur[b]] = [cur[b], cur[a]]; }
      return;
    }

    const one = controls.length === 1 && !controls[0].anti && swaps.length === 0;
    const allOf = id => targets.length > 0 && targets.every(x => x.cell.gate === id);
    if (one && (allOf('X') || allOf('Z'))) {
      // CNOT / CZ (with fan-out): Z spider on the control, one leg per target
      const c = controls[0].q, k = targets.length, isX = allOf('X');
      const zc = spider('z', Phase.ZERO, 1, 1 + k, lay(c, t, [c], [c]));
      feed(c, zc, 0);
      cur[c] = { nodeId: zc.id, port: 0 };
      targets.forEach(({ q }, j) => {
        const tg = spider(isX ? 'x' : 'z', Phase.ZERO, 2, 1, lay(q, t, [q], [q]));
        feed(q, tg, 0);
        if (isX) {
          g.addEdge(new IREdge(zc.id, 1 + j, tg.id, 1));
        } else {
          const h = mk(GenKind.HADAMARD, 1, 1, lay(_besideTarget(c, q), t, [], []));
          g.addEdge(new IREdge(zc.id, 1 + j, h.id, 0));
          g.addEdge(new IREdge(h.id, 0, tg.id, 1));
        }
        cur[q] = { nodeId: tg.id, port: 0 };
      });
      scalar = C.scale(SQRT2 ** k, scalar);
      return;
    }

    // With controlStyle 'hbox' (PQS §10.2): a controlled phase gate is a Z spider on every wire it touches, all
    // joined to one H-box with the phase (PQS (10.14)). An X target is AND then XOR (PQS (10.15)): the H-box and a
    // Hadamard feed an X spider on the target. An anti-control has X(π) on its leg to the H-box.
    const hb = circ.controlStyle === 'hbox' && swaps.length === 0 && targets.length === 1 ? _hboxPhase(targets[0].cell) : null;
    if (hb) {
      const tq = targets[0].q, legs = [...controls.map(c => ({ q: c.q, anti: c.anti })), ...(hb.h ? [] : [{ q: tq }])].sort((a, b) => a.q - b.q);
      const all = [...legs.map(x => x.q), ...(hb.h ? [tq] : [])].sort((a, b) => a - b), mean = all.reduce((u, q) => u + q, 0) / all.length;
      const hq = Number.isInteger(mean) ? Math.min(mean + 0.5, all[all.length - 1] - 0.5) : mean;
      const tall = hb.h || legs.some(x => x.anti);   // nodes on the legs: the step takes an extra row, the H-box above them
      const hT = tall ? t + 1 : t + 0.45, midT = t + 0.5;
      if (tall) shift++;
      const box = mk(GenKind.H_BOX, legs.length, hb.h ? 1 : 0, lay(hq, hT, [], []),
        { phase: hb.phase, phaseSymbolic: false, label: hb.phase.isPI() ? '' : hb.phase.toString() });
      legs.forEach((x, i) => {
        const z = spider('z', Phase.ZERO, 1, 2, lay(x.q, t, [x.q], [x.q]));
        feed(x.q, z, 0); cur[x.q] = { nodeId: z.id, port: 0 };
        if (x.anti) {
          const nx = spider('x', Phase.PI, 1, 1, lay(x.q + (hq - x.q) / 3, midT, [], []));
          g.addEdge(new IREdge(z.id, 1, nx.id, 0)); g.addEdge(new IREdge(nx.id, 0, box.id, i));
        } else g.addEdge(new IREdge(z.id, 1, box.id, i));
      });
      if (hb.h) {
        const h = mk(GenKind.HADAMARD, 1, 1, lay(tq + (hq - tq) / 2, midT, [], []));
        const x = spider('x', Phase.ZERO, 2, 1, lay(tq, t, [tq], [tq]));
        g.addEdge(new IREdge(box.id, 0, h.id, 0));
        feed(tq, x, 0); g.addEdge(new IREdge(h.id, 0, x.id, 1)); cur[tq] = { nodeId: x.id, port: 0 };
      }
      scalar = C.scale(SQRT2, scalar);   // the H-box's 1/√2, or the X spider's
      return;
    }

    // General controlled operation: one box with the exact matrix
    const qs = [...new Set([...controls.map(x => x.q), ...targets.map(x => x.q), ...swaps])].sort((a, b) => a - b);
    const box = mk(GenKind.MORPHISM, qs.length, qs.length,
      lay(qs.reduce((s, q) => s + q, 0) / qs.length, t, qs, qs), {
        label: _boxLabel(controls, targets, swaps),
        tensor: columnOperator(col.map(x => (x && x.gate === MEASURE ? null : x)), qs),
      });
    qs.forEach((q, i) => { feed(q, box, i); cur[q] = { nodeId: box.id, port: i }; });
  });

  // --- Outputs (t = last + 1) ---
  step = 'out';
  const tOut = circ.columns.length + 1 + shift;
  const outputBoundary = [];
  const classicalOut = classicalBefore[circ.columns.length];
  for (let q = 0; q < n; q++) {
    const out = circ.outputs[q] || 'open';
    const isC = classicalOut.has(q);
    if (out === 'discard') {
      const ds = isC ? mk('dot', 1, 0, lay(q, tOut, [q], []), { thick: false, legThick: { in: [false], out: [] } })
        : mk('discard', 1, 0, lay(q, tOut, [q], []));
      feed(q, ds, 0);
    } else if (isC && out !== 'open') {
      if (out !== '0' && out !== '1') {
        g.addDiagnostic('error', `Qubit ${q} is classical after its measurement: its output can be open, 0, 1 or ⏚, not ${out}`);
        continue;
      }
      const ef = mk(GenKind.EFFECT, 1, 0, lay(q, tOut, [q], []), { thick: false, label: out });   // ⟨0| / ⟨1| on a bit
      feed(q, ef, 0);
    } else if (out === 'open') {
      // After a swap the wire may end on a node at another qubit position:
      // route it to position q with a plain wire so the diagram reads correctly
      const end = g.nodes.get(cur[q].nodeId);
      if ((end.layout.portQ.out[cur[q].port] ?? end.layout.q) !== q) {
        const id = mk(GenKind.IDENTITY, 1, 1, lay(q, tOut, [q], [q]), isC ? { thick: false } : {});
        feed(q, id, 0);
        cur[q] = { nodeId: id.id, port: 0 };
      }
      outputBoundary.push({ nodeId: cur[q].nodeId, portIndex: cur[q].port });
    } else {
      const ef = _stateSpider(out, 1, 0, lay(q, tOut, [q], []), spider);
      feed(q, ef, 0);
      scalar = C.scale(1 / SQRT2, scalar);
    }
  }

  // --- Collected scalar ---
  if (!C.eq(scalar, C.ONE)) {
    mk(GenKind.SCALAR, 0, 0, lay(n, 0, [], []), {
      label: scalarLabel(scalar), tensor: new Tensor(1, 1, [scalar]),
    });
  }

  g.inputBoundary = inputBoundary;
  g.outputBoundary = outputBoundary;
  g.mixed = mixed;
  g.outputT = tOut;           // the outputs' time step (IRToDiagram: which step a node is)
  for (const node of g.nodes.values()) g.layoutKey.set(node.id, node.layout.q);
  _spliceIdentities(g);
  applyTensorOrder(g, circ.tensorOrder);   // qubit order → ⊗ order
  return g;
}

/** A target an H-box can carry: a Z-type phase gate (its phase), or X (phase π with H around it). Else null. */
function _hboxPhase(cell) {
  const g = GATES[cell.gate], zx = g && g.zx;
  if (!zx || !zx.spider) return null;
  if (zx.spider === 'x') return cell.gate === 'X' ? { phase: Phase.PI, h: true } : null;
  const phase = zx.phase === 'param' ? cellPhase(cell) : zx.phase;
  return phase && !phase.mod2().isZero() ? { phase: phase.mod2(), h: false } : null;
}

/** Spider form of a basis state (nIn=0,nOut=1) or effect (nIn=1,nOut=0); scalar 1/√2 handled by caller. */
function _stateSpider(label, nIn, nOut, layout, spider) {
  // |±i⟩ and |T⟩ are Z spiders with phase ±π/2 and π/4 (inputs only: their effects would take the opposite phase)
  const [color, phase] = { '0': ['x', Phase.ZERO], '1': ['x', Phase.PI],
                           '+': ['z', Phase.ZERO], '-': ['z', Phase.PI],
                           '+i': ['z', new Phase(1, 2)], '-i': ['z', new Phase(-1, 2)], T: ['z', new Phase(1, 4)] }[label];
  return spider(color, phase, nIn, nOut, layout);
}

/** Append one uncontrolled single-qubit gate on qubit q. Returns the scalar it introduces. */
function _singleQubit(q, t, cell, cur, mk, spider, feed, lay) {
  const zx = GATES[cell.gate].zx;
  const append = node => { feed(q, node, 0); cur[q] = { nodeId: node.id, port: 0 }; };
  if (zx.h) { append(mk(GenKind.HADAMARD, 1, 1, lay(q, t, [q], [q]))); return C.ONE; }
  if (zx.named) {    // PQP's box with that name, turned for f†, fᵀ, f*: a symbol
    const b = boxName(cell.param), flip = b.flip.v || b.flip.h ? { flip: { ...b.flip } } : {};
    append(mk(GenKind.MORPHISM, 1, 1, lay(q, t, [q], [q]), { label: b.name, ...flip }));
    return C.ONE;
  }
  if (zx.box) {      // a rotation: one box with its matrix (symbolic if its angle is)
    append(mk(GenKind.MORPHISM, 1, 1, lay(q, t, [q], [q]), { label: _boxLabel([], [{ q, cell }], []), tensor: cellMatrix(cell) }));
    return C.ONE;
  }
  if (zx.y) {
    append(spider('z', Phase.PI, 1, 1, lay(q, t - 0.3, [q], [q])));
    append(spider('x', Phase.PI, 1, 1, lay(q, t + 0.3, [q], [q])));
    return C.I;
  }
  const phase = zx.phase === 'param' ? cellPhase(cell) : zx.phase;
  const node = spider(zx.spider, phase, 1, 1, lay(q, t, [q], [q]));
  if (phase === null) node.label = cell.param;   // symbolic phase, e.g. α
  append(node);
  return C.ONE;
}

function _boxLabel(controls, targets, swaps) {
  const pre = controls.map(c => (c.anti ? 'C̄' : 'C')).join('');
  const names = [...new Set(targets.map(x => gateText(x.cell)))];
  const body = [...names, ...(swaps.length ? ['SWAP'] : [])].join('');
  return pre + (body || 'I');
}

/**
 * Remove identity nodes that are not needed: a wire through an identity is
 * just a wire. Kept: bare wires (both ends open), and identities that carry
 * a wire to a different qubit position (after a swap), which the diagram
 * needs so the open ends line up with their qubits.
 */
function _spliceIdentities(g) {
  const qOf = (node, dir, port) => node.layout.portQ[dir][port] ?? node.layout.q;
  for (const node of [...g.nodes.values()]) {
    if (node.kind !== GenKind.IDENTITY) continue;
    const inE = g.edgesAt(node.id, 'in', 0)[0] || null;
    const outE = g.edgesAt(node.id, 'out', 0)[0] || null;
    const inB = g.inputBoundary.findIndex(b => b.nodeId === node.id);
    const outB = g.outputBoundary.findIndex(b => b.nodeId === node.id);
    const q = node.layout.q;
    if (inE && outE) {
      g.edges = g.edges.filter(e => e !== inE && e !== outE);
      g.addEdge(new IREdge(inE.srcNodeId, inE.srcPort, outE.tgtNodeId, outE.tgtPort));
    } else if (inB >= 0 && outE) {
      const tgt = g.nodes.get(outE.tgtNodeId);
      if (qOf(tgt, 'in', outE.tgtPort) !== q) continue;
      g.edges = g.edges.filter(e => e !== outE);
      g.inputBoundary[inB] = { nodeId: outE.tgtNodeId, portIndex: outE.tgtPort };
    } else if (outB >= 0 && inE) {
      const src = g.nodes.get(inE.srcNodeId);
      if (qOf(src, 'out', inE.srcPort) !== q) continue;
      g.edges = g.edges.filter(e => e !== inE);
      g.outputBoundary[outB] = { nodeId: inE.srcNodeId, portIndex: inE.srcPort };
    } else {
      continue;
    }
    g.nodes.delete(node.id);
    g.layoutKey.delete(node.id);
  }
}

/** Short label for a scalar: √2, 2, 1/√2, i√2, … */
export function scalarLabel(z) {
  const mag = C.abs(z), arg = C.arg(z);
  const k = Math.round(2 * Math.log2(mag));               // mag = √2^k ?
  const quarter = Math.round(arg / (Math.PI / 2));        // phase = i^quarter ?
  if (Math.abs(mag - SQRT2 ** k) > 1e-9 || Math.abs(arg - quarter * Math.PI / 2) > 1e-9)
    return C.str(z, 3);
  const a = Math.abs(k), whole = 2 ** Math.floor(a / 2), root = a % 2 ? '√2' : '';
  let m = (whole === 1 && root ? '' : String(whole)) + root;   // '1', '√2', '2', '2√2', …
  if (k < 0) m = '1/' + (/^\d+√/.test(m) ? `(${m})` : m);   // 1/(2√2), so it reads back as one number
  const pre = ['', 'i', '-', '-i'][((quarter % 4) + 4) % 4];
  if (m === '1') return pre === '' ? '1' : pre === '-' ? '-1' : pre;
  return pre + m;
}

/** Where a CZ's H sits: halfway to the target, or (if that is another wire) half a wire short of it. */
function _besideTarget(c, q) {
  const mid = (c + q) / 2;
  return Number.isInteger(mid) ? q - Math.sign(q - c) * 0.5 : mid;
}

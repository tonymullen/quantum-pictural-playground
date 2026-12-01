/**
 * DiagramDocument — Shared data model for a single diagram.
 * Holds nodes, wires, undo/redo stacks, and fires change events
 * so multiple editor views can stay synchronised.
 */
import DiagramNode, { NODE_TYPES } from './DiagramNode.js';
import DiagramWire from './DiagramWire.js';
import Tensor from '../../core/Tensor.js';
import diagramToIR from '../../core/DiagramToIR.js';
import { irToDirac } from '../../core/DiagramToDirac.js';
import { processToDirac, sumToDirac } from '../../core/ProcessDirac.js';
import { unfoldAll } from './Fold.js';

let _docId = 0;

export default class DiagramDocument {
  constructor(name) {
    this.id = `doc-${_docId++}`;
    this.kind = 'diagram';
    this.name = name || `Diagram ${_docId}`;
    /** Id of the circuit this diagram is generated from (its contents get replaced), or null. */
    this.derivedFrom = null;
    /** Which wire is the first ⊗ factor — see IR.TENSOR_ORDERS. */
    this.tensorOrder = 'big-endian';
    /** Σ over these labels (PQP's sums over a basis), e.g. ['i']: states/effects labelled i range over the basis. */
    this.sumIndices = [];
    this.nodes = new Map();
    this.wires = [];
    this._undoStack = [];
    this._redoStack = [];
    this._maxUndo = 50;
    /** @type {Set<Function>} */
    this._listeners = new Set();
    // Boundary ordering (populated by DiagramToIR adapter)
    this.inputBoundary = [];   // { nodeId, portIndex }[]
    this.outputBoundary = [];  // { nodeId, portIndex }[]
  }

  /* ---- Observer pattern ---- */
  /** Register a callback that is invoked on any data change. */
  onChange(fn) { this._listeners.add(fn); }
  offChange(fn) { this._listeners.delete(fn); }
  _notify() { this.fitBends(); for (const fn of this._listeners) fn(this); }

  /** Give the diagram a new name (callers refresh the document menus). */
  rename(name) { this.name = name; this._notify(); }

  /**
   * Cups and caps follow what they are wired to: with both legs wired, each
   * port sits straight under (over) the end it connects to, so the bend is
   * as wide as its legs are apart. (Legs to another cup/cap don't count —
   * the two would chase each other.)
   */
  fitBends() {
    // A leg wired to a box or a wire fits to that port; a leg wired to another cup or cap fits to that
    // bend's port as it stands, so a few passes settle chains of bends (a snake: cap → cup) with every
    // leg vertical. Legs left unwired keep the default width.
    for (let pass = 0; pass < 4; pass++) this._fitBendsOnce();
  }

  _fitBendsOnce() {
    for (const n of this.nodes.values()) {
      if (!n.isBend()) continue;
      const dir = n.type.shape === 'cup' ? 'out' : 'in';
      const xs = [0, 1].map(i => {
        const w = this.wireOnPort(n.id, dir, i);
        if (!w) return null;
        const m = this.nodes.get(dir === 'out' ? w.toNodeId : w.fromNodeId);
        if (!m || m === n) return null;
        return (dir === 'out' ? m.getInputPort(w.toPort) : m.getOutputPort(w.fromPort)).x;
      });
      if (xs[0] === null || xs[1] === null) continue;
      let [a, b] = xs;
      const MIN = 12;                              // never pinch to nothing
      if (Math.abs(b - a) < MIN) { const mid = (a + b) / 2, s = b >= a ? 1 : -1; a = mid - s * MIN / 2; b = mid + s * MIN / 2; }
      n.x = (a + b) / 2;
      n.portXOffsets = [a - n.x, b - n.x];
    }
  }

  /* ---- Serialization (workbooks) ---- */

  /** Plain data for this diagram (no selection state). */
  toJSON() {
    const data = JSON.parse(this._snapshot());
    for (const n of data.nodes) delete n.selected;
    for (const w of data.wires) delete w.selected;
    return { name: this.name, tensorOrder: this.tensorOrder, sumIndices: [...this.sumIndices], derivedFrom: this.derivedFrom,
      ownerProof: this.ownerProof || null, nodes: data.nodes, wires: data.wires };
  }

  /** A new diagram from toJSON() data; nodes and wires get fresh ids. */
  static fromJSON(data, name) {
    const doc = new DiagramDocument(name || data.name);
    doc.tensorOrder = data.tensorOrder || 'big-endian';
    doc.sumIndices = Array.isArray(data.sumIndices) ? [...data.sumIndices] : [];
    doc.derivedFrom = data.derivedFrom || null;
    if (data.ownerProof) doc.ownerProof = data.ownerProof;
    const typeMap = {};
    for (const t of Object.values(NODE_TYPES)) typeMap[t.key] = t;
    const ids = new Map();
    for (const nd of data.nodes) {
      const type = typeMap[nd.typeKey];
      if (!type) throw new Error(`Unknown node type "${nd.typeKey}"`);
      const n = new DiagramNode(type, nd.x, nd.y);
      n.label = nd.label || ''; n.inputs = nd.inputs; n.outputs = nd.outputs;
      n.tensor = nd.tensor ? new Tensor(nd.tensor.rows, nd.tensor.cols, nd.tensor.d) : null;
      n.portXOffsets = nd.portXOffsets || null;
      n.flip = nd.flip ? { v: !!nd.flip.v, h: !!nd.flip.h } : { v: false, h: false };
      n.thick = !!nd.thick; n.process = !!nd.process;
      n.legThick = nd.legThick ? { in: [...nd.legThick.in], out: [...nd.legThick.out] } : { in: [], out: [] };
      n.definition = nd.definition ? JSON.parse(JSON.stringify(nd.definition)) : null;   // a folded box (Fold.js)
      ids.set(nd.id, n.id);
      doc.nodes.set(n.id, n);
    }
    for (const wd of data.wires) {
      const w = new DiagramWire(ids.get(wd.fromNodeId), wd.fromPort, ids.get(wd.toNodeId), wd.toPort);
      w.wireType = wd.wireType || 'qubit';
      doc.wires.push(w);
    }
    doc.fitBends();
    return doc;
  }

  /**
   * An independent copy of `src` (nodes and wires get fresh ids; selection
   * cleared; tensor order kept; not linked to any circuit or proof).
   */
  static copyOf(src, name) {
    return DiagramDocument.fromJSON({ ...src.toJSON(), derivedFrom: null, ownerProof: null }, name || src.name);
  }

  /**
   * Replace this diagram's contents with a fresh copy of `src`'s, as one
   * undoable edit of this diagram (used for deliberate transfers between a
   * proof step and the diagram it came from).
   */
  replaceWithCopyOf(src) {
    const fresh = DiagramDocument.copyOf(src);
    this.pushUndo();
    this.tensorOrder = src.tensorOrder;
    this.nodes = fresh.nodes;
    this.wires = fresh.wires;
    this.commit();
  }

  /* ---- Common document interface (shared with CircuitDocument) ---- */
  /** Its IR. A folded box means what is folded into it, so that is what goes in. */
  toIR() { return diagramToIR(this); }

  /** A copy with the same node and wire ids (not registered anywhere). */
  cloneKeepingIds() {
    const c = new DiagramDocument(this.name);
    c.tensorOrder = this.tensorOrder;
    c.sumIndices = [...this.sumIndices];
    c._restore(this._snapshot());
    return c;
  }

  /** The diagram with its folded boxes unfolded (itself if it has none), and which box each unfolded piece came from. */
  unfolded() { return unfoldAll(this); }

  /** Does the diagram use the doubled picture (any thick wire)? */
  hasThickWires() { return [...this.nodes.values()].some(n => n.hasThick()); }

  /** Set the summed indices (Σ_i …) — a diagram setting, undoable. */
  setSumIndices(list) {
    const clean = [...new Set(list.map(x => x.trim()).filter(x => /^[A-Za-zα-ω][A-Za-z0-9α-ω']*$/.test(x)))];
    if (clean.join() === this.sumIndices.join()) return;
    this.pushUndo();
    this.sumIndices = clean;
    this.commit();
  }

  generateDirac() {
    // A quantum process (doubled picture): both the familiar and PQP's notation
    // (a folded box is written out as what is folded into it)
    const d = this.unfolded().doc;
    if (this.hasThickWires()) return processToDirac(d);
    if (this.sumIndices.length) return sumToDirac(d);
    return irToDirac(this.toIR());
  }

  /** Replace all nodes and wires (used for diagrams generated from a circuit). */
  replaceContents(nodes, wires) {
    this.nodes.clear();
    for (const n of nodes) this.nodes.set(n.id, n);
    this.wires = wires;
    this._undoStack = []; this._redoStack = [];
    this._notify();
  }

  /** Change the tensor order (a document setting; notifies so sync re-checks). */
  setTensorOrder(order) {
    if (order === this.tensorOrder) return;
    this.tensorOrder = order;
    this._notify();
  }

  /* ---- Undo / Redo ---- */
  _snapshot() {
    const nodes = [];
    for (const n of this.nodes.values()) {
      nodes.push({
        id: n.id, typeKey: n.type.key,
        x: n.x, y: n.y, label: n.label,
        inputs: n.inputs, outputs: n.outputs,
        selected: n.selected,
        phase: n.phase, symbolicForm: n.symbolicForm,
        provenance: n.provenance,
        tensor: n.tensor ? { rows: n.tensor.rows, cols: n.tensor.cols, d: n.tensor.d } : null,
        portXOffsets: n.portXOffsets,
        flip: n.flip && (n.flip.v || n.flip.h) ? { v: !!n.flip.v, h: !!n.flip.h } : undefined,
        thick: n.thick || undefined, process: n.process || undefined,
        legThick: (n.legThick && (n.legThick.in.length || n.legThick.out.length)) ? n.legThick : undefined,
        definition: n.definition || undefined
      });
    }
    const wires = this.wires.map(w => ({
      id: w.id, fromNodeId: w.fromNodeId, fromPort: w.fromPort,
      toNodeId: w.toNodeId, toPort: w.toPort, selected: w.selected,
      wireType: w.wireType
    }));
    return JSON.stringify({ nodes, wires, sumIndices: this.sumIndices });
  }

  _restore(json) {
    const data = JSON.parse(json);
    if (Array.isArray(data.sumIndices)) this.sumIndices = [...data.sumIndices];
    const typeMap = {};
    for (const t of Object.values(NODE_TYPES)) typeMap[t.key] = t;
    this.nodes.clear();
    for (const nd of data.nodes) {
      const node = new DiagramNode(typeMap[nd.typeKey], nd.x, nd.y);
      node.id = nd.id; node.label = nd.label;
      node.inputs = nd.inputs; node.outputs = nd.outputs;
      node.selected = nd.selected;
      node.phase = nd.phase || null;
      node.symbolicForm = nd.symbolicForm || null;
      node.provenance = nd.provenance || null;
      node.tensor = nd.tensor ? new Tensor(nd.tensor.rows, nd.tensor.cols, nd.tensor.d) : null;
      node.portXOffsets = nd.portXOffsets || null;
      node.flip = nd.flip ? { v: !!nd.flip.v, h: !!nd.flip.h } : { v: false, h: false };
      node.thick = !!nd.thick; node.process = !!nd.process;
      node.legThick = nd.legThick ? { in: [...nd.legThick.in], out: [...nd.legThick.out] } : { in: [], out: [] };
      node.definition = nd.definition ? JSON.parse(JSON.stringify(nd.definition)) : null;
      this.nodes.set(node.id, node);
    }
    this.wires = data.wires.map(wd => {
      const w = new DiagramWire(wd.fromNodeId, wd.fromPort, wd.toNodeId, wd.toPort);
      w.id = wd.id; w.selected = wd.selected;
      w.wireType = wd.wireType || 'qubit';
      return w;
    });
  }

  /** Record an undo step. Pass a snapshot taken earlier (e.g. at the start
   *  of a drag) to record the state from before a gesture. */
  pushUndo(snapshot = this._snapshot()) {
    this._undoStack.push(snapshot);
    if (this._undoStack.length > this._maxUndo) this._undoStack.shift();
    this._redoStack = [];
  }

  undo() {
    if (this._undoStack.length === 0) return false;
    this._redoStack.push(this._snapshot());
    this._restore(this._undoStack.pop());
    this._notify();
    return true;
  }

  redo() {
    if (this._redoStack.length === 0) return false;
    this._undoStack.push(this._snapshot());
    this._restore(this._redoStack.pop());
    this._notify();
    return true;
  }

  /** Call after any mutation to notify viewers. */
  commit() { this._notify(); }

  /* ---- Spider legs ---- */

  /**
   * Recompute which ports are side legs. A wire joining two spiders (or a
   * spider and a Hadamard box) is drawn
   * as a straight leg out of each spider's edge, facing the other one (PQP
   * draws e.g. the CNOT's control–target wire horizontally). Several legs
   * between the same pair fan out slightly. This is derived layout only.
   */
  refreshLegs() {
    for (const n of this.nodes.values()) n._side = { in: new Map(), out: new Map() };
    const pairs = new Map();
    for (const w of this.wires) {
      const a = this.nodes.get(w.fromNodeId), b = this.nodes.get(w.toNodeId);
      if (!a || !b || !a.isFlexible() || !b.isFlexible()) continue;
      const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push(w);
    }
    for (const list of pairs.values()) {
      list.forEach((w, j) => {
        const a = this.nodes.get(w.fromNodeId), b = this.nodes.get(w.toNodeId);
        const theta = Math.atan2(b.y - a.y, b.x - a.x);
        const off = (j - (list.length - 1) / 2) * 0.45;
        a._side.out.set(w.fromPort, theta + off);
        b._side.in.set(w.toPort, theta + Math.PI - off);
      });
    }
  }

  /**
   * Remove wires. A wire between two spiders *is* a leg of each, so those
   * legs are removed too (on whichever of the two nodes remain).
   */
  removeWires(list) {
    for (const w of list) {
      const i = this.wires.indexOf(w);
      if (i < 0) continue;
      this.wires.splice(i, 1);
      const a = this.nodes.get(w.fromNodeId), b = this.nodes.get(w.toNodeId);
      if (a && b && a.isSpider() && b.isSpider()) {
        this.removePort(a, 'out', w.fromPort);
        this.removePort(b, 'in', w.toPort);
      }
    }
  }

  /* ---- Orientation and sliding (PQP §4.3) ---- */

  /**
   * Flip a box, state or effect: 'T' (transpose: rotate 180°), 'adj' (adjoint
   * †: reflect top↔bottom) or 'conj' (conjugate: reflect left↔right). The
   * adjoint and transpose swap inputs and outputs; for a state or effect that
   * turns it into the other kind, and its wires (now pointing the wrong way)
   * are removed. Returns false if the node has no orientation.
   */
  flipNode(node, which) {
    if (!node.isOrientable()) return false;
    const dv = which !== 'conj', dh = which !== 'adj';
    node.flip = { v: !!node.flip.v !== dv, h: !!node.flip.h !== dh };
    if (dv && node.inputs !== node.outputs) {
      this.wires = this.wires.filter(w => w.fromNodeId !== node.id && w.toNodeId !== node.id);
      [node.inputs, node.outputs] = [node.outputs, node.inputs];
      if (node.type === NODE_TYPES.STATE) node.type = NODE_TYPES.EFFECT;
      else if (node.type === NODE_TYPES.EFFECT) node.type = NODE_TYPES.STATE;
    }
    return true;
  }

  /**
   * Ways a one-wire box can slide round a bend (Proposition 4.30): its input
   * comes from a cup, or its output goes into a cap — directly or along plain
   * Wire pieces (identities), which stay where they are on the leg.
   * @returns {{ via: DiagramNode, side: 'in'|'out', leg: number, through: DiagramNode[] }[]}
   */
  slideOptions(node) {
    if (!node) return [];
    const k = node.type.key;
    const bendable = !node.process && ((k === 'state' && node.inputs === 0 && node.outputs === 1) || (k === 'effect' && node.inputs === 1 && node.outputs === 0));
    if (!bendable && (k !== 'morphism' || node.inputs !== 1 || node.outputs !== 1)) return [];
    const opts = [];
    // follow the wire from the box, through any plain Wire pieces (identities), to what is there
    const follow = (dir) => {
      const through = [];
      let w = this.wireOnPort(node.id, dir, 0), n = w && this.nodes.get(dir === 'in' ? w.fromNodeId : w.toNodeId);
      while (n && n.type.key === 'identity' && !through.includes(n) && n !== node) {
        through.push(n);
        w = this.wireOnPort(n.id, dir, 0);
        n = w && this.nodes.get(dir === 'in' ? w.fromNodeId : w.toNodeId);
      }
      return { w, n, through };
    };
    // a state bent round a cap is an effect, an effect bent round a cup a state: bend: true
    const down = node.inputs ? follow('in') : {};
    if (down.n && down.n.type.key === 'cup') opts.push({ via: down.n, side: 'in', leg: down.w.fromPort, through: down.through, bend: bendable });
    const up = node.outputs ? follow('out') : {};
    if (up.n && up.n.type.key === 'cap') opts.push({ via: up.n, side: 'out', leg: up.w.toPort, through: up.through, bend: bendable });
    return opts;
  }

  /**
   * Bend a state round the cap its wire goes into: the state and the cap go,
   * and the state's transpose — an effect, ψ rotated 180° — takes the cap's
   * other leg (PQP Def. 4.23: (1 ⊗ cap)(ψ ⊗ 1) = ψᵀ). Likewise an effect
   * whose wire comes from a cup becomes a state on the cup's other leg.
   * Plain Wire pieces on the bent leg go with it. Returns the node (same id).
   */
  _bend(node, opt) {
    const via = opt.via, other = 1 - opt.leg, fromCap = opt.side === 'out';
    const otherW = fromCap ? this.wireOnPort(via.id, 'in', other) : this.wireOnPort(via.id, 'out', other);
    const legPort = fromCap ? via.getInputPort(other) : via.getOutputPort(other);
    const gone = new Set([via.id, ...opt.through.map(t => t.id)]);
    this.wires = this.wires.filter(w => !gone.has(w.fromNodeId) && !gone.has(w.toNodeId) && w.fromNodeId !== node.id && w.toNodeId !== node.id);
    for (const id of gone) this.nodes.delete(id);
    this.flipNode(node, 'T');                          // state ↔ effect, rotated 180°
    // its leg's end where the bend's other leg was
    const end = fromCap ? node.getInputPort(0) : node.getOutputPort(0);
    node.x += legPort.x - end.x; node.y += legPort.y - end.y;
    if (otherW) {
      if (fromCap) this.wires.push(new DiagramWire(otherW.fromNodeId, otherW.fromPort, node.id, 0));
      else this.wires.push(new DiagramWire(node.id, 0, otherW.toNodeId, otherW.toPort));
    }
    return node;
  }

  /**
   * Slide a box round a cup or cap: it leaves its leg and appears on the
   * other leg as its transpose (rotated 180°). The map is unchanged —
   * (f ⊗ 1)∘cup = (1 ⊗ fᵀ)∘cup, and likewise for caps. Returns the new box.
   */
  slide(node, opt) {
    if (opt.bend) return this._bend(node, opt);
    const other = 1 - opt.leg, via = opt.via;
    const drop = ws => { this.wires = this.wires.filter(w => !ws.includes(w)); };
    const moved = new DiagramNode(node.type, 0, node.y);
    moved.id = node.id;                                  // the same box, now on the other leg (so selection and animation follow it)
    moved.label = node.label;
    moved.tensor = node.tensor;
    moved.thick = node.thick; moved.process = node.process;
    moved.legThick = { in: [...node.legThick.in], out: [...node.legThick.out] };
    moved.flip = { v: !node.flip.v, h: !node.flip.h };   // transpose = both reflections
    if (opt.side === 'in') {
      // cup.leg → f → Q   and   cup.other → P    becomes    cup.leg → Q   and   cup.other → fᵀ → P
      const wIn = this.wireOnPort(node.id, 'in', 0), up = this.wireOnPort(node.id, 'out', 0);
      const otherW = this.wireOnPort(via.id, 'out', other);
      drop([wIn, up, otherW].filter(Boolean));
      // (the box's place is closed up: whatever fed it — the cup's leg, or a plain wire piece on it — now feeds Q)
      if (up && wIn) this.wires.push(new DiagramWire(wIn.fromNodeId, wIn.fromPort, up.toNodeId, up.toPort));
      moved.x = via.getOutputPort(other).x;
      // Land halfway up the other leg (between the cup and whatever comes next on it)
      const next = otherW && this.nodes.get(otherW.toNodeId);
      const legY = via.getOutputPort(other).y;
      moved.y = next ? (legY + next.getInputPort(otherW.toPort).y) / 2 : legY - 60;
      this.wires.push(new DiagramWire(via.id, other, moved.id, 0));
      if (otherW) this.wires.push(new DiagramWire(moved.id, 0, otherW.toNodeId, otherW.toPort));
    } else {
      // R → f → cap.leg   and   S → cap.other    becomes    R → cap.leg   and   S → fᵀ → cap.other
      const wOut = this.wireOnPort(node.id, 'out', 0), down = this.wireOnPort(node.id, 'in', 0);
      const otherW = this.wireOnPort(via.id, 'in', other);
      drop([wOut, down, otherW].filter(Boolean));
      if (down && wOut) this.wires.push(new DiagramWire(down.fromNodeId, down.fromPort, wOut.toNodeId, wOut.toPort));
      moved.x = via.getInputPort(other).x;
      // Land halfway down the other leg (between the cap and whatever feeds it)
      const prev = otherW && this.nodes.get(otherW.fromNodeId);
      const legY = via.getInputPort(other).y;
      moved.y = prev ? (legY + prev.getOutputPort(otherW.fromPort).y) / 2 : legY + 60;
      this.wires.push(new DiagramWire(moved.id, 0, via.id, other));
      if (otherW) this.wires.push(new DiagramWire(otherW.fromNodeId, otherW.fromPort, moved.id, 0));
    }
    this.nodes.delete(node.id);
    this.nodes.set(moved.id, moved);
    this._tidySlide(moved, opt);
    return moved;
  }

  /**
   * Lay out a box that has just slid onto a bend's leg (positions only; the
   * map is not changed):
   *  · along the leg: clear of the bend, and clear of whatever comes next on
   *    the leg (a box, a Wire piece, an open end). With room, it sits halfway;
   *    without, everything beyond it on that side moves out of the way, as
   *    Insert snake makes room (the order of things across is kept).
   *  · across: the two legs far enough apart for the box (and any box beside
   *    it on the other leg); if they are not, the box moves out, with the plain
   *    Wire pieces and open end that ride its leg beyond it. Then the bend
   *    refits its legs.
   */
  _tidySlide(box, opt) {
    const CLEAR = 26, via = opt.via, other = 1 - opt.leg, up = opt.side === 'in';   // a cup is below (the box rises from it); a cap above
    const legPort = up ? via.getOutputPort(other) : via.getInputPort(other);
    const near = up ? box.getInputPort(0) : box.getOutputPort(0), far = up ? box.getOutputPort(0) : box.getInputPort(0);
    const half = Math.abs(near.y - box.y), span = Math.abs(far.y - near.y);
    // what comes next along the leg, beyond the box
    const nextW = this.wireOnPort(box.id, up ? 'out' : 'in', 0);
    const next = nextW && this.nodes.get(up ? nextW.toNodeId : nextW.fromNodeId);
    const nextY = next ? (up ? next.getInputPort(nextW.toPort).y : next.getOutputPort(nextW.fromPort).y) : null;
    const dir = up ? -1 : 1;                                     // the way along the leg, away from the bend (y grows downwards)
    const need = 2 * CLEAR + span;                               // from the bend's port to the next thing's port
    const gap = nextY === null ? Infinity : (nextY - legPort.y) * dir;
    if (gap < need && next) {
      // make room: everything from the next thing on, beyond the bend's port, moves along by the shortfall
      const by = need - gap, edge = nextY;
      for (const n of this.nodes.values()) {
        if (n === box || n === via) continue;
        const b = n.bounds ? n.bounds() : { y0: n.y, y1: n.y };
        if (up ? b.y1 <= edge + 1 + 2 * n.radius : b.y0 >= edge - 1 - 2 * n.radius) {
          if (up ? n.y <= next.y + 1 : n.y >= next.y - 1) n.y += dir * by;
        }
      }
    }
    // along the leg: halfway along the room there is, but never nearer the bend than CLEAR
    const nY = next ? (up ? next.getInputPort(nextW.toPort).y : next.getOutputPort(nextW.fromPort).y) : null;
    const nearY = nY === null ? legPort.y + dir * CLEAR
      : legPort.y + dir * Math.max(CLEAR, ((nY - legPort.y) * dir - span) / 2);
    box.y += nearY - near.y;
    // across: room between the two legs
    const legW = this.wireOnPort(via.id, up ? 'out' : 'in', opt.leg);
    const legEnd = legW && this.nodes.get(up ? legW.toNodeId : legW.fromNodeId);
    const legX = legEnd ? (up ? legEnd.getInputPort(legW.toPort).x : legEnd.getOutputPort(legW.fromPort).x)
      : (up ? via.getOutputPort(opt.leg) : via.getInputPort(opt.leg)).x;
    const bb = box.bounds(), hw = (bb.x1 - bb.x0) / 2;
    let beside = 0;                                              // a box on the other leg, level with this one
    for (const n of this.nodes.values()) {
      if (n === box || n.type.key !== 'morphism') continue;
      const nb = n.bounds();
      if (Math.abs(n.x - legX) < 2 && nb.y0 < bb.y1 + 8 && nb.y1 > bb.y0 - 8) beside = Math.max(beside, (nb.x1 - nb.x0) / 2);
    }
    const want = hw + (beside ? beside + 16 : 22);
    const sep = box.x - legX, s = sep >= 0 ? 1 : -1;
    if (Math.abs(sep) < want) {
      const shift = s * (want - Math.abs(sep));
      const riders = [box];
      // the plain Wire pieces riding the leg beyond the box move with it
      let w = nextW, n = next;
      while (n && n.type.key === 'identity' && !riders.includes(n)) {
        riders.push(n);
        w = this.wireOnPort(n.id, up ? 'out' : 'in', 0);
        n = w && this.nodes.get(up ? w.toNodeId : w.fromNodeId);
      }
      for (const r of riders) r.x += shift;
    }
    this.fitBends();
  }

  /**
   * A wire a loose box could be dropped into (Blender's auto-insert): the box
   * has a first input and a first output and nothing wired to it yet, its
   * centre is over the wire (within tol), and its legs match the wire
   * (thick with thick, thin with thin).
   * @returns {DiagramWire|null}
   */
  spliceTarget(node, tol = 12) {
    if (!node || node.inputs < 1 || node.outputs < 1 || node.isBend()) return null;
    if (this.wires.some(w => w.fromNodeId === node.id || w.toNodeId === node.id)) return null;
    let best = null, bestD = Infinity;
    for (const w of this.wires) {
      const a = this.nodes.get(w.fromNodeId), b = this.nodes.get(w.toNodeId);
      if (!a || !b) continue;
      const thick = a.portIsThick('out', w.fromPort);
      if (node.portIsThick('in', 0) !== thick || node.portIsThick('out', 0) !== thick) continue;
      if (!w.hitTest(node.x, node.y, this.nodes, tol)) continue;
      const p = a.getOutputPort(w.fromPort), q = b.getInputPort(w.toPort);
      const d = Math.hypot(node.x - (p.x + q.x) / 2, node.y - (p.y + q.y) / 2);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  }

  /**
   * Put a loose box into a wire: P → Q becomes P → box → Q (its first input
   * and output). Then lay it out: on a wire running up, the box goes in line
   * with it and in the room between its ends — and if there is not room,
   * everything from Q up moves up (as Insert snake makes room). In place;
   * the caller records the undo step.
   */
  spliceInto(node, wire) {
    const a = this.nodes.get(wire.fromNodeId), b = this.nodes.get(wire.toNodeId);
    this.wires = this.wires.filter(w => w !== wire);
    this.wires.push(new DiagramWire(a.id, wire.fromPort, node.id, 0), new DiagramWire(node.id, 0, b.id, wire.toPort));
    const CLEAR = 26;
    const p = a.getOutputPort(wire.fromPort), q0 = b.getInputPort(wire.toPort);
    if (p.y > q0.y) {                                            // the wire runs up (y grows downwards)
      const inP = node.getInputPort(0), outP = node.getOutputPort(0), span = inP.y - outP.y;
      const room = p.y - q0.y, need = span + 2 * CLEAR;
      if (room < need) {
        const by = need - room;
        for (const n of this.nodes.values()) if (n !== node && n !== a && n.y <= b.y + 1) n.y -= by;
      }
      const q = b.getInputPort(wire.toPort);
      // in the middle of the room, in line with the wire when it is straight up (else where dropped, across)
      node.y += (p.y + q.y) / 2 - (inP.y + outP.y) / 2;
      if (Math.abs(p.x - q.x) < 2) node.x += p.x - node.getInputPort(0).x;
    }
    this.fitBends();
    return node;
  }

  /** The wire on a given port, if any. */
  wireOnPort(nodeId, dir, index) {
    return this.wires.find(w => dir === 'out'
      ? (w.fromNodeId === nodeId && w.fromPort === index)
      : (w.toNodeId === nodeId && w.toPort === index)) || null;
  }

  /**
   * Remove one specific leg (port) of a node, with its wire. If the wire
   * joins two spiders, the partner spider's leg goes too.
   */
  removeLeg(node, dir, index) {
    const w = this.wireOnPort(node.id, dir, index);
    if (w) {
      const a = this.nodes.get(w.fromNodeId), b = this.nodes.get(w.toNodeId);
      if (a && b && a.isSpider() && b.isSpider()) { this.removeWires([w]); return; }
      this.wires.splice(this.wires.indexOf(w), 1);
    }
    this.removePort(node, dir, index);
  }

  /**
   * Remove one leg of a direction, choosing the least disruptive: the
   * highest-numbered unconnected port, else the highest-numbered one.
   */
  dropLeg(node, dir) {
    const count = dir === 'in' ? node.inputs : node.outputs;
    if (count === 0) return;
    let index = count - 1;
    for (let i = count - 1; i >= 0; i--) {
      if (!this.wireOnPort(node.id, dir, i)) { index = i; break; }
    }
    this.removeLeg(node, dir, index);
  }

  /** Remove one port from a node, renumbering the wires on its later ports. */
  removePort(node, dir, index) {
    if (node.legThick && node.legThick[dir]) node.legThick[dir].splice(index, 1);   // keep leg types in step
    if (dir === 'out') {
      node.outputs = Math.max(0, node.outputs - 1);
      for (const w of this.wires) if (w.fromNodeId === node.id && w.fromPort > index) w.fromPort--;
    } else {
      node.inputs = Math.max(0, node.inputs - 1);
      for (const w of this.wires) if (w.toNodeId === node.id && w.toPort > index) w.toPort--;
    }
  }
}

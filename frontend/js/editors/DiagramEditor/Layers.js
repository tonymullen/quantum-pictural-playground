/**
 * Layers — a diagram read as a formula: layers composed in sequence (∘), and
 * within a layer, pieces side by side (⊗). The ∘/⊗ view option draws them;
 * selecting a layer shows its matrix in the Numbers Editor.
 *
 * A layer is the processes at the same distance from the inputs. Spiders
 * joined by a leg running across (a CNOT's two halves) are one piece. Scalars
 * stand apart. For the layers to compose — L_n ∘ … ∘ L_1 — every wire that
 * passes through a layer without touching it is part of the layer as an
 * identity: a wire from an earlier layer to a later one, an open input
 * of a later layer, or an open output of an earlier one.
 *
 *   structureLayers(nodes, wires) → Layer[], first (nearest the inputs) first
 *     Layer = { pieces: Node[][], nodeIds: string[], through: Through[], box }
 *     Through = { x, y, y0, y1, thick, wire? }: where the identity crosses the layer
 *   layerIR(doc, k) → { ir, layer, count } | null: layer k as an open diagram, its identities included
 */
import DiagramDocument from './DiagramDocument.js';
import DiagramNode, { NODE_TYPES } from './DiagramNode.js';
import { copyFragment, pasteFragment } from './Fragment.js';

const box = ns => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of ns) { const e = n.bounds(); x0 = Math.min(x0, e.x0); x1 = Math.max(x1, e.x1); y0 = Math.min(y0, e.y0); y1 = Math.max(y1, e.y1); }
  return { x0, y0, x1, y1 };
};

/** The point of a wire's curve at height y (null if the wire doesn't reach it). */
function curveAtY(pts, y) {
  const [p0, c1, c2, p3] = pts;
  const at = t => {
    const u = 1 - t;
    return { x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y };
  };
  let prev = at(0);
  for (let i = 1; i <= 48; i++) {
    const p = at(i / 48);
    if ((prev.y - y) * (p.y - y) <= 0 && prev.y !== p.y) {
      const f = (y - prev.y) / (p.y - prev.y);
      return { x: prev.x + f * (p.x - prev.x), y };
    }
    prev = p;
  }
  return null;
}

/**
 * @param {Map<string, DiagramNode>} nodes
 * @param {object[]} wires
 */
export function structureLayers(nodes, wires) {
  const list = [...nodes.values()].filter(n => n.type.key !== 'scalar');
  if (!list.length) return [];
  // pieces: nodes joined by spider–spider legs that run across, not up
  const parent = new Map(list.map(n => [n.id, n.id]));
  const find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  const legPair = w => {
    const a = nodes.get(w.fromNodeId), b = nodes.get(w.toNodeId);
    return a && b && a.isFlexible() && b.isFlexible() && Math.abs(b.y - a.y) < 0.5 * Math.abs(b.x - a.x);
  };
  for (const w of wires) if (legPair(w) && parent.has(w.fromNodeId) && parent.has(w.toNodeId)) parent.set(find(w.fromNodeId), find(w.toNodeId));
  // depth of a piece: one more than the deepest piece feeding it
  const feeds = new Map(), depth = new Map();
  for (const w of wires) {
    if (legPair(w) || !parent.has(w.fromNodeId) || !parent.has(w.toNodeId)) continue;
    const a = find(w.fromNodeId), b = find(w.toNodeId);
    if (a === b) continue;
    if (!feeds.has(b)) feeds.set(b, new Set());
    feeds.get(b).add(a);
  }
  const visiting = new Set();
  const dOf = p => {
    if (depth.has(p)) return depth.get(p);
    if (visiting.has(p)) return 0;                     // a loop (a trace): stop
    visiting.add(p);
    let d = 0;
    for (const q of feeds.get(p) || []) d = Math.max(d, dOf(q) + 1);
    visiting.delete(p); depth.set(p, d); return d;
  };
  const byDepth = new Map();
  for (const n of list) {
    const p = find(n.id), d = dOf(p);
    if (!byDepth.has(d)) byDepth.set(d, new Map());
    const pieces = byDepth.get(d);
    if (!pieces.has(p)) pieces.set(p, []);
    pieces.get(p).push(n);
  }
  const order = [...byDepth.keys()].sort((a, b) => a - b);
  const index = new Map(order.map((d, k) => [d, k]));
  const layers = order.map(d => {
    const pieces = [...byDepth.get(d).values()];
    const all = pieces.flat();
    return { pieces, nodeIds: all.map(n => n.id), through: [], box: box(all) };
  });
  const last = layers.length - 1;
  const layerOf = id => index.get(dOf(find(id)));
  // identities: where each passing wire or open leg crosses a layer's middle
  const cross = (k, x, y, thick, wire) => {
    const L = layers[k];
    L.through.push({ x, y, y0: L.box.y0, y1: L.box.y1, thick, wire: wire || null });
  };
  const mid = L => (L.box.y0 + L.box.y1) / 2;
  for (const w of wires) {
    if (!parent.has(w.fromNodeId) || !parent.has(w.toNodeId)) continue;
    const a = layerOf(w.fromNodeId), b = layerOf(w.toNodeId);
    if (b - a < 2) continue;
    const pts = w.curve(nodes);
    if (!pts) continue;
    const thick = nodes.get(w.fromNodeId).portIsThick('out', w.fromPort);
    for (let k = a + 1; k < b; k++) {
      const y = mid(layers[k]);
      const p = curveAtY(pts, y) || { x: pts[0].x + (pts[3].x - pts[0].x) * (k - a) / (b - a), y };
      cross(k, p.x, y, thick, w);
    }
  }
  const isWired = (id, dir, i) => wires.some(w => (dir === 'in' ? w.toNodeId === id && w.toPort === i : w.fromNodeId === id && w.fromPort === i));
  for (const n of list) {
    const k = layerOf(n.id);
    for (let i = 0; i < n.inputs; i++) {
      if (k === 0 || isWired(n.id, 'in', i)) continue;
      const p = n.getInputPort(i);
      for (let j = 0; j < k; j++) cross(j, p.x, mid(layers[j]), n.portIsThick('in', i));
    }
    for (let i = 0; i < n.outputs; i++) {
      if (k === last || isWired(n.id, 'out', i)) continue;
      const p = n.getOutputPort(i);
      for (let j = k + 1; j <= last; j++) cross(j, p.x, mid(layers[j]), n.portIsThick('out', i));
    }
  }
  return layers;
}

/**
 * Layer k of a diagram as an open diagram of its own: copies of its
 * processes, and a plain wire (an identity) for each wire passing through,
 * all where they are in the diagram, so its legs read left to right as there.
 * @returns {{ ir, layer, count: number }|null}
 */
export function layerIR(doc, k) {
  const layers = structureLayers(doc.nodes, doc.wires);
  const L = layers[k];
  if (!L) return null;
  const d = new DiagramDocument('layer');
  d.tensorOrder = doc.tensorOrder;
  const frag = copyFragment(doc, L.nodeIds);
  const cx = L.nodeIds.reduce((s, id) => s + doc.nodes.get(id).x, 0) / L.nodeIds.length;
  const cy = L.nodeIds.reduce((s, id) => s + doc.nodes.get(id).y, 0) / L.nodeIds.length;
  pasteFragment(d, frag, cx, cy);                      // back where it was
  for (const t of L.through) {
    const id = new DiagramNode(NODE_TYPES.IDENTITY, t.x, t.y);
    id.thick = !!t.thick;
    d.nodes.set(id.id, id);
  }
  return { ir: d.toIR(), layer: L, count: layers.length };
}

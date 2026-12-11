/**
 * Fold — fold some nodes of a diagram into one box, and unfold it again.
 *
 * A folded box is an ordinary box (a morphism, labelled F1, F2, … or as you
 * name it) that keeps a copy of what was folded into it: its definition, a
 * fragment (Fragment.js) whose open legs, left to right, are the box's legs.
 * It means exactly its definition: everything that works out numbers sees
 * through it (unfoldAll, used by diagramToIR), so a proof step that folds or
 * unfolds is an equality. Its legs come from its definition, so they cannot
 * be changed; unfold it to change what is inside.
 *
 * A folded box can be turned over top to bottom (†): then it stands for the
 * adjoint of what is folded into it, and unfolding it puts back its
 * definition reflected top to bottom — PQP (4.28): the adjoint of a diagram
 * is its mirror image, each piece turned over. (ᵀ and the conjugate also
 * reverse the order of legs; for those, unfold the box first.)
 *
 *   foldRegion(doc, ids, label?) → the new box (the caller records the undo step)
 *   unfoldBox(doc, box)          → the nodes put back
 *   unfoldAll(doc)               → doc itself, or a copy with every folded box
 *                                  (at any depth) replaced by its definition
 */
import { copyFragment, regionBoundary, replaceRegion } from './Fragment.js';
import Phase from '../../core/Phase.js';

const MAX_DEPTH = 32;

/** Is this node a folded box? */
export const isFolded = n => !!(n && n.definition);

/** The next free label F1, F2, … in a diagram. */
export function nextFoldLabel(doc) {
  const used = new Set([...doc.nodes.values()].map(n => n.label));
  let k = 1;
  while (used.has(`F${k}`)) k++;
  return `F${k}`;
}

/** Why these nodes cannot be folded, or null. */
export function cannotFold(doc, ids) {
  const nodes = ids.map(id => doc.nodes.get(id)).filter(Boolean);
  if (!nodes.length) return 'Select the nodes to fold into a box';
  if (nodes.length === 1 && isFolded(nodes[0])) return 'It is already a folded box';
  return null;
}

/**
 * Fold the nodes `ids` into one box: it takes their place, wired as they
 * were (their open legs, left to right, become its legs). Thick legs give a
 * thick box; thick and thin together, a general process with both.
 * @returns {import('./DiagramNode.js').default} the box
 */
export function foldRegion(doc, ids, label) {
  const why = cannotFold(doc, ids);
  if (why) throw new Error(why);
  const legs = regionBoundary(doc, ids);
  const definition = copyFragment(doc, ids);
  const all = [...legs.in, ...legs.out];
  const anyThick = all.some(l => l.thick), mixed = anyThick && all.some(l => !l.thick);
  const box = {
    id: 'fold', typeKey: 'morphism', x: 0, y: 0, label: label || nextFoldLabel(doc),
    inputs: legs.in.length, outputs: legs.out.length,
    thick: anyThick || undefined, process: mixed || undefined,
    legThick: mixed ? { in: legs.in.map(l => l.thick), out: legs.out.map(l => l.thick) } : undefined,
    definition,
  };
  const frag = { nodes: [box], wires: [],
    inputs: legs.in.map((l, i) => ({ node: 0, port: i, thick: l.thick })),
    outputs: legs.out.map((l, i) => ({ node: 0, port: i, thick: l.thick })) };
  const [node] = replaceRegion(doc, ids, frag);
  return node;
}

/**
 * Put a folded box's definition back in its place, wired as the box was.
 * `squash`: fit it within the box's width (so its open legs keep their place
 * among the diagram's, as the box's did) — for working out numbers.
 * @returns {import('./DiagramNode.js').default[]} the nodes put back
 */
export function unfoldBox(doc, box, { squash = false } = {}) {
  if (!isFolded(box)) throw new Error('That is not a folded box');
  if (box.flip && box.flip.h) throw new Error('A folded box turned left to right cannot be unfolded: turn it back first');
  let def = box.flip && box.flip.v ? adjointFragment(box.definition) : box.definition;
  if (squash) {
    const xs = def.nodes.map(n => n.x);
    const span = Math.max(...xs) - Math.min(...xs) + 60;          // + a node's width
    const width = Math.max(30, (box.bounds ? box.bounds().x1 - box.bounds().x0 : 60) - 10);
    if (span > width) def = { ...def, nodes: def.nodes.map(n => ({ ...n, x: n.x * width / span })) };
  }
  return replaceRegion(doc, [box.id], def);
}

/**
 * The diagram with every folded box replaced by what it stands for: doc
 * itself if it has none, else a copy (with the same ids for everything not
 * folded). `owner` maps each node and wire put back to the box it came from
 * (the outermost one), so what is worked out can point at the box.
 * @returns {{ doc, owner: Map<string, string> }}
 */
export function unfoldAll(doc) {
  const owner = new Map();
  if (![...doc.nodes.values()].some(isFolded)) return { doc, owner };
  const copy = doc.cloneKeepingIds();
  for (let depth = 0; depth < MAX_DEPTH; depth++) {
    const boxes = [...copy.nodes.values()].filter(isFolded);
    if (!boxes.length) break;
    for (const b of boxes) {
      const root = owner.get(b.id) || b.id;
      const before = new Set(copy.wires.map(w => w.id));
      const added = unfoldBox(copy, b, { squash: true });
      for (const n of added) owner.set(n.id, root);
      for (const w of copy.wires) if (!before.has(w.id)) owner.set(w.id, root);
    }
  }
  return { doc: copy, owner };
}

/** A spider's phase negated (the adjoint and the conjugate negate phases): "π/2" → "-π/2", "α+β" → "-(α+β)". */
export function negatePhase(label) {
  const t = String(label || '').trim();
  if (!t || t === '0' || t === 'π') return t;
  const p = Phase.parse(t);
  if (p) return p.neg().toString();
  if (/^-[^+\-]*$/.test(t)) return t.slice(1);
  return /^[^+\-]*$/.test(t) ? `-${t}` : `-(${t})`;
}

/**
 * A fragment reflected top to bottom: its adjoint (PQP 4.28). Each piece is
 * turned over — a box gets †, a state becomes an effect and back, a cup a
 * cap, a spider's phase is negated — the wires run the other way, and the
 * fragment's inputs become its outputs. Throws for a piece with no adjoint
 * drawn in the Playground (a discard).
 */
export function adjointFragment(frag) {
  const SWAP_TYPE = { state: 'effect', effect: 'state', cup: 'cap', cap: 'cup' };
  const nodes = frag.nodes.map(n => {
    if (n.typeKey === 'discard') throw new Error('A discard has no adjoint drawn here: unfold the box first');
    const m = { ...n, y: -n.y, inputs: n.outputs, outputs: n.inputs, portXOffsets: n.portXOffsets || null };
    if (SWAP_TYPE[n.typeKey]) m.typeKey = SWAP_TYPE[n.typeKey];
    if (['morphism', 'state', 'effect'].includes(n.typeKey)) {
      const f = n.flip || {};
      m.flip = { v: !f.v, h: !!f.h };
    }
    if (n.typeKey === 'z-spider' || n.typeKey === 'x-spider') m.label = negatePhase(n.label);
    if (n.typeKey === 'h-box') m.label = (n.label || '').trim() ? negatePhase(n.label) : '';   // −π is π
    if (n.legThick) m.legThick = { in: [...(n.legThick.out || [])], out: [...(n.legThick.in || [])] };
    return m;
  });
  const wires = frag.wires.map(w => ({ ...w, fromNodeId: w.toNodeId, fromPort: w.toPort, toNodeId: w.fromNodeId, toPort: w.fromPort }));
  return { nodes, wires, inputs: frag.outputs.map(l => ({ ...l })), outputs: frag.inputs.map(l => ({ ...l })) };
}

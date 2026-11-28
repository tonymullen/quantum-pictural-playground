/**
 * Fold — fold some nodes of a diagram into one box, and unfold it again.
 *
 * A folded box is an ordinary box (a morphism, labelled F1, F2, … or as you
 * name it) that keeps a copy of what was folded into it: its definition, a
 * fragment (Fragment.js) whose open legs, left to right, are the box's legs.
 * It means exactly its definition: everything that works out numbers sees
 * through it (unfoldAll, used by diagramToIR), so a proof step that folds or
 * unfolds is an equality. Its legs come from its definition, so they cannot
 * be changed (nor the box flipped); unfold it to change what is inside.
 *
 *   foldRegion(doc, ids, label?) → the new box (the caller records the undo step)
 *   unfoldBox(doc, box)          → the nodes put back
 *   unfoldAll(doc)               → doc itself, or a copy with every folded box
 *                                  (at any depth) replaced by its definition
 */
import { copyFragment, regionBoundary, replaceRegion } from './Fragment.js';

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
  let def = box.definition;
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

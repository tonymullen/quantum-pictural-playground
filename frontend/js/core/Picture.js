/**
 * Picture — are two diagrams the same picture? (PQP §3.1, §4.1: only
 * connectivity matters.)
 *
 * A diagram's picture is what its pieces are and which of their legs are
 * joined. Cups, caps, swaps and plain Wire pieces are only string: a string
 * runs from a leg of one piece to a leg of another (or to the diagram's
 * boundary) through any number of them, so snakes, crossings and bends do
 * not count — which is the yanking equations (4.8), (4.9) and the symmetry of
 * the swap. Each piece keeps its kind, label and orientation (a box turned
 * over is a different piece: sliding it round a bend is a rule, Prop. 4.30).
 * A spider's legs are interchangeable, and so are an H box's; a box's,
 * state's or effect's legs are told apart by side and position. A closed
 * loop of string (the circle, the dimension) counts too.
 *
 * This is the comparison strict proofs use: it is exact, and it holds in
 * every process theory, not just linear maps (no numbers are involved).
 *
 *   samePicture(a, b)                 → true / false
 *   matchPicture(pattern, b)          → { bindings } | null — the pattern's
 *     symbols (boxes, states, effects, scalars) are placeholders, each bound
 *     to one of b's symbols (with how it is turned relative to the pattern)
 */
import Phase from './Phase.js';

const WIRING = new Set(['cup', 'cap', 'swap', 'identity']);
const LOOSE = new Set(['z-spider', 'x-spider', 'dot', 'hadamard', 'h-box']);     // legs interchangeable
const ORIENTABLE = new Set(['morphism', 'state', 'effect']);
const MAX_TRIES = 50000;

/** The port across a piece of string: where a string entering (dir, p) leaves. */
function across(kind, dir, p) {
  if (kind === 'cup') return dir === 'out' ? ['out', 1 - p] : null;
  if (kind === 'cap') return dir === 'in' ? ['in', 1 - p] : null;
  if (kind === 'swap') return [dir === 'in' ? 'out' : 'in', 1 - p];
  if (kind === 'identity') return [dir === 'in' ? 'out' : 'in', 0];
  return null;
}

/** The diagram's open legs, in the planar order (left to right) DiagramToIR uses. */
function boundary(doc) {
  const wired = new Set();
  for (const w of doc.wires) { wired.add(`${w.fromNodeId}:out:${w.fromPort}`); wired.add(`${w.toNodeId}:in:${w.toPort}`); }
  const order = [...doc.nodes.keys()];
  const open = { in: [], out: [] };
  for (const n of doc.nodes.values()) {
    for (const dir of ['in', 'out']) {
      for (let i = 0; i < (dir === 'in' ? n.inputs : n.outputs); i++) {
        if (wired.has(`${n.id}:${dir}:${i}`)) continue;
        const pos = n.port(dir, i);
        open[dir].push({ id: n.id, dir, i, x: pos.x, y: pos.y, k: order.indexOf(n.id) });
      }
    }
  }
  for (const dir of ['in', 'out']) open[dir].sort((a, b) => (a.x - b.x) || (a.y - b.y) || (a.k - b.k) || (a.i - b.i));
  const at = new Map();
  for (const dir of ['in', 'out']) open[dir].forEach((e, k) => at.set(`${e.id}:${dir}:${e.i}`, `B${dir}${k}`));
  return { at, nIn: open.in.length, nOut: open.out.length };
}

/** The picture of a diagram: its pieces, and the strings between their legs. */
export function pictureOf(doc) {
  if (typeof doc.refreshLegs === 'function') doc.refreshLegs();
  const wireAt = new Map();
  for (const w of doc.wires) {
    wireAt.set(`${w.fromNodeId}:out:${w.fromPort}`, [w.toNodeId, 'in', w.toPort]);
    wireAt.set(`${w.toNodeId}:in:${w.toPort}`, [w.fromNodeId, 'out', w.fromPort]);
  }
  const bd = boundary(doc);
  const pieces = [...doc.nodes.values()].filter(n => !WIRING.has(n.type.key));
  const index = new Map(pieces.map((n, k) => [n.id, k]));
  // Ports form a graph: a wire joins two ports, and a piece of string (cup, cap,
  // swap, Wire) joins the two ports a string runs between. Every port meets at
  // most two such joins, so its parts are paths (strings) and cycles (loops).
  const adj = new Map();
  const add = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { if (!adj.has(x)) adj.set(x, []); adj.get(x).push(y); } };
  const ports = [];
  for (const n of doc.nodes.values()) {
    for (const dir of ['in', 'out']) {
      for (let p = 0; p < (dir === 'in' ? n.inputs : n.outputs); p++) {
        const key = `${n.id}:${dir}:${p}`;
        ports.push(key);
        if (!adj.has(key)) adj.set(key, []);
        if (WIRING.has(n.type.key)) {
          const a = across(n.type.key, dir, p);
          if (a && (dir < a[0] || (dir === a[0] && p < a[1]))) add(key, `${n.id}:${a[0]}:${a[1]}`);
        }
      }
    }
  }
  for (const w of doc.wires) add(`${w.fromNodeId}:out:${w.fromPort}`, `${w.toNodeId}:in:${w.toPort}`);
  const pieceOf = key => key.slice(0, key.indexOf(':'));
  // an end of a string: a leg of a piece ("k" when its legs are interchangeable, "k:in0" otherwise), or the boundary
  const token = key => {
    const id = pieceOf(key);
    if (index.has(id)) {
      const n = doc.nodes.get(id), [, dir, p] = key.split(':');
      return LOOSE.has(n.type.key) ? `${index.get(id)}` : `${index.get(id)}:${dir}${p}`;
    }
    return bd.at.get(key) || 'Bopen';
  };
  const seen = new Set();
  const strings = [];
  let loops = 0;
  for (const start of ports) {
    if (seen.has(start)) continue;
    // the whole part this port is in
    const part = [], stack = [start];
    seen.add(start);
    while (stack.length) {
      const x = stack.pop(); part.push(x);
      for (const y of adj.get(x) || []) if (!seen.has(y)) { seen.add(y); stack.push(y); }
    }
    const endsOf = part.filter(x => (adj.get(x) || []).length < 2);
    if (!endsOf.length) { loops++; continue; }
    if (endsOf.length === 1) {
      // a lone port: a piece's leg left open is a string from it to the boundary
      strings.push([token(endsOf[0]), bd.at.get(endsOf[0]) || 'Bopen'].sort().join('~'));
      continue;
    }
    strings.push(endsOf.map(token).sort().join('~'));
  }
  const sig = n => {
    const k = n.type.key;
    const phase = (k === 'z-spider' || k === 'x-spider') ? normPhase(n.label) : k === 'h-box' ? normPhase((n.label || '').trim() || 'π') : null;
    const legs = LOOSE.has(k) ? `${n.inputs + n.outputs}` : `${n.inputs}/${n.outputs}`;
    const thick = n.thick ? 'T' : '';
    const legTh = n.legThick ? `${(n.legThick.in || []).join('')}.${(n.legThick.out || []).join('')}` : '';
    const flip = ORIENTABLE.has(k) && n.flip ? `${n.flip.v ? 'v' : ''}${n.flip.h ? 'h' : ''}` : '';
    return { k, legs, thick, legTh, flip, label: phase !== null ? phase : (n.label || ''), symbolic: ORIENTABLE.has(k) || k === 'scalar' };
  };
  return { pieces, sigs: pieces.map(sig), strings, loops, nIn: bd.nIn, nOut: bd.nOut,
    sums: [...(doc.sumIndices || [])].sort().join(','), order: doc.tensorOrder || '' };
}

function normPhase(label) {
  const p = Phase.parse(label || '');
  return p ? `φ${p.toString ? p.toString() : String(p)}` : `φ${String(label || '').replace(/\s+/g, '')}`;
}

const flipXor = (a, b) => {
  const has = (s, c) => s.includes(c);
  return `${has(a, 'v') !== has(b, 'v') ? 'v' : ''}${has(a, 'h') !== has(b, 'h') ? 'h' : ''}`;
};

/**
 * Find a matching of a's pieces onto b's under which the strings agree.
 * pattern: a's symbols are placeholders (bound consistently to b's).
 */
function iso(A, B, { pattern = false } = {}) {
  if (A.pieces.length !== B.pieces.length || A.strings.length !== B.strings.length) return null;
  if (A.loops !== B.loops || A.nIn !== B.nIn || A.nOut !== B.nOut || A.order !== B.order) return null;
  if (!pattern && A.sums !== B.sums) return null;
  const keyOf = (s, withSym) => [s.k, s.legs, s.thick, s.legTh, withSym || !s.symbolic ? s.flip : '', withSym || !s.symbolic ? s.label : ''].join('|');
  const ka = A.sigs.map(s => keyOf(s, !pattern)), kb = B.sigs.map(s => keyOf(s, !pattern));
  if ([...ka].sort().join(';') !== [...kb].sort().join(';')) return null;
  const want = [...B.strings].sort().join(';');
  const n = A.pieces.length, map = new Array(n), used = new Array(n).fill(false);
  // the rarest kinds first, so the search is short
  const count = new Map(); for (const k of ka) count.set(k, (count.get(k) || 0) + 1);
  const order = [...Array(n).keys()].sort((x, y) => count.get(ka[x]) - count.get(ka[y]));
  let tries = 0;
  const bind = new Map();
  const relabel = tok => (tok.startsWith('B') ? tok : tok.replace(/^\d+/, d => String(map[+d])));
  const check = () => [...A.strings].map(s => s.split('~').map(relabel).sort().join('~')).sort().join(';') === want;
  const go = t => {
    if (++tries > MAX_TRIES) return false;
    if (t === n) return check();
    const i = order[t];
    for (let j = 0; j < n; j++) {
      if (used[j] || kb[j] !== ka[i]) continue;
      let undo = null;
      if (pattern && A.sigs[i].symbolic) {
        const v = { label: B.sigs[j].label, flip: flipXor(A.sigs[i].flip, B.sigs[j].flip) };
        const had = bind.get(A.sigs[i].label);
        if (had && (had.label !== v.label || had.flip !== v.flip)) continue;
        if (!had) { bind.set(A.sigs[i].label, v); undo = A.sigs[i].label; }
      }
      used[j] = true; map[i] = j;
      if (go(t + 1)) return true;
      used[j] = false;
      if (undo !== null) bind.delete(undo);
    }
    return false;
  };
  return go(0) ? { map: [...map], bindings: Object.fromEntries(bind) } : null;
}

/** Are the two diagrams the same picture (only connectivity matters)? */
export function samePicture(a, b) { return !!iso(pictureOf(a), pictureOf(b)); }

/** Match a pattern diagram (its symbols are placeholders) against b. */
export function matchPicture(pattern, b) {
  const r = iso(pictureOf(pattern), pictureOf(b), { pattern: true });
  return r ? { bindings: r.bindings } : null;
}

/** A short key for a diagram's picture: two diagrams with the same picture (moved about, wires bent) have the same key, usually. */
export function pictureKey(doc) {
  const P = pictureOf(doc);
  const sig = s => [s.k, s.legs, s.thick, s.legTh, s.flip, s.label].join('|');
  return [P.sigs.map(sig).sort().join(';'), P.loops, P.nIn, P.nOut, P.sums].join('#');
}

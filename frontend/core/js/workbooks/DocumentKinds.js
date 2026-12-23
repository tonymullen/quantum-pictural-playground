/**
 * DocumentKinds — the kinds of document a playground's workbooks hold, and how each is saved and opened again.
 * The app registers its kinds (a circuit, a diagram, …); a workbook saves every document of every registered
 * kind, and opens them again in the order of `order`, so a kind can refer to kinds opened before it.
 *
 *   registerKind({
 *     kind,                    'circuit' — the documents' doc.kind, and the saved entries' kind
 *     order,                   when it is opened: lower first (a proof's steps are diagrams, opened before it)
 *     restore(data, ctx),      → the document, from its saved data (not yet in the DocumentStore: the workbook adds it)
 *     afterOpen(docs, ctx),    once every kind is open: links between documents put back (optional)
 *     count(entries),          how many to say in listings (default: all); entries are the saved { kind, id, data }
 *     summaryKey, noun,        the summary's key ('circuits') and its words: noun(n) → '2 circuits'
 *   })
 *   ctx: { map(id) — a saved id as the id of the document opened for it; saved — saved id → that document }
 *
 *   kinds()       the registered kinds, in their order
 */
const KINDS = new Map();

export function registerKind(spec) {
  if (!spec || !spec.kind || typeof spec.restore !== 'function') throw new Error('A document kind needs kind and restore()');
  KINDS.set(spec.kind, { order: 0, count: entries => entries.length, summaryKey: `${spec.kind}s`,
    noun: n => `${n} ${spec.kind}${n === 1 ? '' : 's'}`, ...spec });
}

export const kinds = () => [...KINDS.values()].sort((a, b) => a.order - b.order);
export const kindOf = kind => KINDS.get(kind) || null;

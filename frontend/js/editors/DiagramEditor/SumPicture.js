/**
 * SumPicture — a mix or a superposition (a SumDocument) drawn as PQP writes it:
 * a row of diagrams, each with its weight, joined by +.
 *
 *   superpose   Σ cᵢ Dᵢ     each term's diagram as it is
 *   mix         Σ pᵢ D̂ᵢ     each term doubled (PQP §6.1): a pure term is
 *                            drawn with its generators thick (f̄ ⊗ f); a
 *                            term already in the doubled picture (a circuit
 *                            that measures or discards, a diagram with thick
 *                            wires) is drawn as it is
 *
 * The rule for doubling is the one the PQP formula uses (SumDocument.generateDirac):
 * every term is doubled unless the sum is a pure superposition. With "Record
 * which term ran", each term also carries the classical bits naming it (⊗ i).
 *
 * It is a view: the Diagram Editor shows it read-only, and it is edited in
 * the Mix & Superpose Editor.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import { derivedDiagram } from '../CircuitEditor/CircuitDiagramLink.js';
import { drawThumbnail } from '../EquationEditor/EquationEditor.js';
import { weightLatex } from '../SumEditor/SumDocument.js';

/** The diagram a term is drawn with: a circuit's generated diagram, or the diagram itself. */
function termDiagram(doc) {
  if (!doc) return null;
  if (doc.kind === 'circuit') return derivedDiagram(doc);
  return doc.kind === 'diagram' ? doc : null;
}

/** PQP's double(D) of a pure diagram: the same picture with every generator thick (a copy). */
export function doubledCopy(d) {
  const c = d.cloneKeepingIds();
  for (const n of c.nodes.values()) if (n.isDoubleable()) n.thick = true;
  return c;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function tex(latex, cls) {
  const e = el('span', cls);
  if (typeof katex !== 'undefined') katex.render(latex, e, { throwOnError: false });
  else e.textContent = latex;
  return e;
}

/**
 * Draw `sum` into `host` (emptied first).
 * @param {HTMLElement} host
 * @param {import('../SumEditor/SumDocument.js').default} sum
 * @param {{ orientation?: object, height?: number }} opts
 */
export function renderSumPicture(host, sum, { orientation, height = 220 } = {}) {
  host.innerHTML = '';
  const res = sum.check();
  const mixing = !res.pure;                         // as in the PQP formula: doubled unless a pure superposition
  const head = el('div', 'sum-picture-head');
  head.append(el('span', 'sum-picture-name', sum.name),
    el('span', 'sum-picture-kind', sum.mode === 'mix'
      ? 'a mixture: Σ pᵢ D̂ᵢ, each term doubled (thick), then added'
      : mixing ? 'a superposition of doubled terms: Σ cᵢ D̂ᵢ' : 'a superposition: Σ cᵢ Dᵢ, the diagrams added as they are'));
  host.appendChild(head);

  if (!sum.terms.length) {
    host.appendChild(el('div', 'sum-picture-empty', 'No terms yet: add them in the Mix & Superpose Editor'));
    return;
  }

  const row = el('div', 'sum-picture-row');
  const thumbH = Math.max(90, Math.min(260, height));
  const thumbW = Math.round(thumbH * 0.85);
  const bits = sum.record ? Math.max(1, Math.ceil(Math.log2(sum.terms.length))) : 0;
  sum.terms.forEach((t, i) => {
    const doc = DocumentStore.get(t.ref);
    const term = el('div', 'sum-picture-term');
    let w = weightLatex(t.weight);
    const neg = /^-/.test(w);
    if (i > 0) row.appendChild(el('span', 'sum-picture-op', neg ? '−' : '+'));
    else if (neg) term.appendChild(el('span', 'sum-picture-op', '−'));
    if (neg) w = w.slice(1);
    if (w !== '1') term.appendChild(tex(w, 'sum-picture-weight'));

    const fig = el('div', 'sum-picture-fig');
    const d = termDiagram(doc);
    if (!d) {
      fig.appendChild(el('div', 'sum-picture-missing', doc ? `“${doc.name}” cannot be drawn` : 'missing (deleted?)'));
    } else {
      const shown = mixing && !d.hasThickWires() ? doubledCopy(d) : d;
      const cv = el('canvas', 'sum-picture-canvas');
      drawThumbnail(cv, shown, orientation, { width: thumbW, height: thumbH, maxZoom: 1 });
      fig.appendChild(cv);
    }
    const cap = el('div', 'sum-picture-cap', doc ? DocumentStore.displayName(doc) : `Term ${i + 1}`);
    if (mixing && d && !d.hasThickWires()) cap.title = 'A pure term, doubled: its generators drawn thick (PQP: double(f) = f̄ ⊗ f)';
    fig.appendChild(cap);
    term.appendChild(fig);
    if (bits) term.appendChild(tex(`\\otimes\\, ${i.toString(2).padStart(bits, '0')}`, 'sum-picture-record'));
    row.appendChild(term);
  });
  host.appendChild(row);

  const note = res.ok ? '' : res.problems[0] || '';
  if (note) host.appendChild(el('div', 'sum-picture-problem', note));
}

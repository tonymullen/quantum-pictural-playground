/**
 * DocPicker — fill a "Linked to:" <select> with the workbook's documents,
 * grouped: circuits, diagrams, proof steps and (optionally) mixes, after a
 * "(none)" option. Used by the Numbers, Amplitude and Dirac editors, and the
 * Boolean View (circuits only: kinds = ['circuit']).
 */
import DocumentStore from '../../core/js/editors/DocumentStore.js';

export function fillDocSelect(select, current, { sums = true, kinds = null } = {}) {
  select.innerHTML = '';
  const none = document.createElement('option'); none.value = ''; none.textContent = '(none)'; select.appendChild(none);
  const diagrams = DocumentStore.list('diagram');
  const groups = [['Circuits', DocumentStore.list('circuit')], ['Diagrams', diagrams.filter(d => !d.ownerProof)],
    ['Proof steps', diagrams.filter(d => d.ownerProof)]];
  if (sums) groups.push(['Mixes & superpositions', DocumentStore.list('sum')]);
  const want = { Circuits: 'circuit', Diagrams: 'diagram', 'Proof steps': 'diagram', 'Mixes & superpositions': 'sum' };
  for (const [label, docs] of groups) {
    if (!docs.length || (kinds && !kinds.includes(want[label]))) continue;
    const g = document.createElement('optgroup'); g.label = label;
    for (const d of docs) { const o = document.createElement('option'); o.value = d.id; o.textContent = DocumentStore.displayName(d); g.appendChild(o); }
    select.appendChild(g);
  }
  select.value = current || '';
}

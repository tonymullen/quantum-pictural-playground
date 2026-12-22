/**
 * Workspaces — ready-made panel layouts for common tasks (like Blender's
 * workspace tabs), chosen from the app bar. A workspace only rearranges
 * panels: every document stays as it is, and the panels show the documents
 * you were working on (the focused panel's first, then the first of each
 * kind). The layout it replaced can be brought back ("↶ Previous layout").
 *
 *   workspaceSpec(id, docs) → layout spec      (pure: docs = { circuit, diagram, proof, sum })
 *   currentDocs(layout)     → those documents  (what the open panels show)
 *   applyWorkspace(layout, id) → the spec it replaced
 *
 * An exercise keeps its Exercise Area: it is put back beside the workspace.
 */
import DocumentStore from '../../core/js/editors/DocumentStore.js';
import { derivedDiagram } from '../editors/CircuitEditor/CircuitDiagramLink.js';
import SumDocument from '../editors/SumEditor/SumDocument.js';
import { withExerciseArea } from '../core/ExerciseAuthoring.js';

const leaf = (editorType, state = {}) => ({ type: 'leaf', editorType, state });
/** Side by side (a | b), or one above the other (a / b); ratio = the first one's share. */
const row = (ratio, a, b) => ({ type: 'split', direction: 'horizontal', ratio, children: [a, b] });
const col = (ratio, a, b) => ({ type: 'split', direction: 'vertical', ratio, children: [a, b] });
const id = d => (d ? d.id : null);

/**
 * The workspaces, in menu order. build(docs) gives the layout; the docs it
 * needs and doesn't find are left to each panel's own default (or, for a
 * mix, made: see applyWorkspace).
 */
export const WORKSPACES = [
  {
    id: 'circuits', name: 'Circuits & diagrams', icon: '⊞',
    description: 'Build a circuit; see its PQP diagram and Dirac formula alongside (the usual start)',
    build: d => col(0.6,
      row(0.45, leaf('Circuit Editor', { docId: id(d.circuit) }), leaf('Diagram Editor', { docId: id(d.circuitDiagram) })),
      leaf('Dirac Formula Editor', { docId: id(d.circuit) })),
  },
  {
    id: 'circuit-analysis', name: 'Circuit analysis', icon: '◔',
    description: 'A circuit above, its amplitudes (circle notation) and its numbers (matrix, ρ, Bloch ball) below',
    build: d => col(0.52,
      leaf('Circuit Editor', { docId: id(d.circuit) }),
      row(0.5, leaf('Amplitude Viewer', { docId: id(d.circuit) }), leaf('Numbers Editor', { docId: id(d.circuit) }))),
  },
  {
    id: 'diagrams', name: 'Diagrams', icon: '◇',
    description: 'A large Diagram Editor, with its Dirac formula and its numbers beside it',
    build: d => row(0.6,
      leaf('Diagram Editor', { docId: id(d.diagram) }),
      col(0.5, leaf('Dirac Formula Editor', { docId: id(d.diagram) }), leaf('Numbers Editor', { docId: id(d.diagram) }))),
  },
  {
    id: 'proofs', name: 'Proofs', icon: '∴',
    description: 'The Proof Editor, with the Rule Reference beside it to look up and name each step’s rule',
    build: d => row(0.68, leaf('Proof Editor', { proofId: id(d.proof) }), leaf('Rule Reference', {})),
  },
  {
    id: 'mixed-states', name: 'Mixed states', icon: '◐',
    description: 'Mix or superpose circuits (edit a term below it), with ρ, the Bloch ball and the probabilities alongside',
    build: d => row(0.5,
      col(0.55, leaf('Mix & Superpose Editor', { docId: id(d.sum) }), leaf('Circuit Editor', { docId: id(d.sumCircuit || d.circuit) })),
      col(0.6, leaf('Numbers Editor', { docId: id(d.sum), stateView: 'density' }), leaf('Amplitude Viewer', { docId: id(d.sum) }))),
  },
  {
    id: 'compilation', name: 'Compilation', icon: '⚙',
    description: 'A circuit, the Optimizer beside it, and its Boolean and stabilizer readings below (Picturing Quantum Software)',
    build: d => col(0.5,
      row(0.55, leaf('Circuit Editor', { docId: id(d.circuit) }), leaf('Optimizer', { docId: id(d.circuit) })),
      row(0.5, leaf('Boolean View', { docId: id(d.circuit) }), leaf('Stabilizer View', { docId: id(d.circuit) }))),
  },
];

export const workspaceById = wid => WORKSPACES.find(w => w.id === wid) || null;

/** The layout for a workspace, showing these documents. */
export function workspaceSpec(wid, docs = {}) {
  const w = workspaceById(wid);
  if (!w) throw new Error(`No workspace "${wid}"`);
  return w.build(docs);
}

/** The document an open panel shows, if any. */
function panelDoc(area) {
  const e = area && area.editorInstance;
  if (!e) return null;
  const did = e.doc ? e.doc.id : e.currentDocId || (e.proof && e.proof.id) || e.linkedDocId || null;
  return did ? DocumentStore.get(did) || null : null;
}

/**
 * The documents you are working on: what the focused panel shows first,
 * then the other panels, then the first of each kind. A generated diagram
 * counts as its circuit; a proof step as its proof.
 */
export function currentDocs(layout) {
  const out = { circuit: null, diagram: null, proof: null, sum: null };
  const take = doc => {
    if (!doc) return;
    if (doc.kind === 'diagram' && doc.derivedFrom) return take(DocumentStore.get(doc.derivedFrom));
    if (doc.kind === 'diagram' && doc.ownerProof) return take(DocumentStore.get(doc.ownerProof));
    if (doc.kind in out && !out[doc.kind]) out[doc.kind] = doc;
  };
  if (layout) {
    const focused = layout.focusedArea && layout.focusedArea();
    take(panelDoc(focused));
    for (const a of layout.areas.values()) take(panelDoc(a));
  }
  out.circuit = out.circuit || DocumentStore.list('circuit')[0] || null;
  out.diagram = out.diagram || DocumentStore.list('diagram').find(d => !d.derivedFrom && !d.ownerProof) || null;
  out.proof = out.proof || DocumentStore.list('proof')[0] || null;
  out.sum = out.sum || DocumentStore.list('sum')[0] || null;
  return out;
}

/** Does a layout spec have a panel of this type? */
export function specHas(spec, type) {
  return !!spec && (spec.type === 'split' ? spec.children.some(c => specHas(c, type)) : spec.editorType === type);
}

/**
 * Switch the layout to a workspace. Documents it needs: the diagram a
 * circuit draws (Circuits & diagrams), and a mix (Mixed states: an empty
 * one is made if there is none, so the views have something to follow);
 * with no diagram of your own, Diagrams shows the circuit's.
 * @returns {object} the layout spec it replaced (for "↶ Previous layout")
 */
export function applyWorkspace(layout, wid) {
  const before = layout.serialize();
  const docs = currentDocs(layout);
  if (wid === 'circuits' && docs.circuit) docs.circuitDiagram = derivedDiagram(docs.circuit);
  if (wid === 'diagrams' && !docs.diagram && docs.circuit) docs.diagram = derivedDiagram(docs.circuit);
  if (wid === 'mixed-states') {
    if (!docs.sum) docs.sum = DocumentStore.add(new SumDocument(SumDocument.defaultName('mix')));
    const first = docs.sum.terms.map(t => DocumentStore.get(t.ref)).find(x => x && x.kind === 'circuit');
    docs.sumCircuit = first || null;
  }
  let spec = workspaceSpec(wid, docs);
  if (specHas(before, 'Exercise Area')) spec = withExerciseArea(spec);
  layout.loadLayout(spec);
  layout._changed();
  return before;
}

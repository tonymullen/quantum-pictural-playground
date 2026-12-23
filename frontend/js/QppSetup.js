/**
 * QppSetup — the Quantum Pictural Playground as the core sees it (core/js/App.js): what its workbooks hold and
 * how they are saved, what a new workbook is, how documents and exercises are named. Nothing here touches the
 * page, so the tests and the tools (which open workbooks in Node) import it too; app.js adds the editors and
 * the app bar's own buttons, and starts the app.
 */
import { configure } from '../core/js/App.js';
import { registerKind } from '../core/js/workbooks/DocumentKinds.js';
import DocumentStore from '../core/js/editors/DocumentStore.js';
import EditorRegistry from '../core/js/editors/EditorRegistry.js';
import DiagramDocument from './editors/DiagramEditor/DiagramDocument.js';
import CircuitDocument from './editors/CircuitEditor/CircuitDocument.js';
import ProofDocument from './editors/EquationEditor/ProofDocument.js';
import SumDocument from './editors/SumEditor/SumDocument.js';
import { derivedDiagram } from './editors/CircuitEditor/CircuitDiagramLink.js';
import { follow as followDiagram } from './editors/CircuitEditor/DiagramCircuitLink.js';

/* ---------------- The documents of a workbook, in the order they are opened ---------------- */

registerKind({
  kind: 'circuit', order: 1, summaryKey: 'circuits',
  restore: data => CircuitDocument.fromJSON(data),
  // generated diagrams follow their circuits again, and circuits read from diagrams their diagrams
  afterOpen(circuits, { map }) {
    for (const c of circuits) {
      if (c.fromDiagram) { c.fromDiagram = map(c.fromDiagram); followDiagram(c); }
      derivedDiagram(c);
    }
  },
});
registerKind({
  kind: 'diagram', order: 2, summaryKey: 'diagrams',
  // (ownerProof is set when the proofs are rebuilt; a generated diagram names its circuit, opened before it)
  restore: (data, { map }) => DiagramDocument.fromJSON({ ...data, derivedFrom: map(data.derivedFrom), ownerProof: null }),
  // the diagrams a user thinks of as theirs: not generated, not proof steps
  count: entries => entries.filter(d => !d.data.derivedFrom && !d.data.ownerProof).length,
  create: name => new DiagramDocument(name),
});
registerKind({
  kind: 'proof', order: 3, summaryKey: 'proofs',
  restore: (data, { saved, map }) => ProofDocument.fromJSON(data, saved, map),     // it adopts its step diagrams
});
registerKind({
  kind: 'sum', order: 4, summaryKey: 'sums',
  restore: (data, { map }) => SumDocument.fromJSON(data, map),                    // its terms name circuits and diagrams
  noun: n => `${n} ${n === 1 ? 'mix/superposition' : 'mixes/superpositions'}`,
});

/* ---------------- The app ---------------- */

// names editor types used to have (saved layouts still say them)
EditorRegistry.renamed({ 'Diagram Equation Editor': 'Proof Editor', 'Sum Editor': 'Mix & Superpose Editor',
  // American spelling since December 2026
  ['Stabili' + 'ser View']: 'Stabilizer View', ['Optimi' + 'ser']: 'Optimizer' });

/**
 * The default layout:
 *   ┌──────────────┬──────────────┐
 *   │ Circuit      │ Diagram      │
 *   ├──────────────┴──────────────┤
 *   │ Dirac                       │
 *   └─────────────────────────────┘
 */
const defaultLayout = () => ({ type: 'split', direction: 'vertical', ratio: 0.6, children: [
  { type: 'split', direction: 'horizontal', ratio: 0.45, children: [
    { type: 'leaf', editorType: 'Circuit Editor' },
    { type: 'leaf', editorType: 'Diagram Editor' } ] },
  { type: 'leaf', editorType: 'Dirac Formula Editor' } ] });

/**
 * A new workbook. The landing page's shows the circuit's own diagram beside it (each editor makes its own empty
 * document); empty (Start a new, empty workbook) starts as bare as it can: one qubit, and a blank diagram of its
 * own, not linked to the circuit.
 */
function freshWorkbook(spec, { empty }) {
  if (!empty) return spec;
  const circuit = DocumentStore.add(CircuitDocument.fresh('Circuit 1', 1));
  const diagram = DocumentStore.create('diagram', 'Diagram 1');
  const visit = n => {
    if (n.type === 'split') return n.children.forEach(visit);
    if (n.editorType === 'Circuit Editor') n.state = { ...(n.state || {}), docId: circuit.id };
    if (n.editorType === 'Diagram Editor') n.state = { ...(n.state || {}), docId: diagram.id };
  };
  visit(spec);
  return spec;
}

/** How a document is labeled in menus: a proof's step, and a diagram generated from a circuit, say so. */
function displayName(doc, store) {
  if (doc.kind === 'diagram' && doc.ownerProof) {
    const p = store.get(doc.ownerProof);
    const i = p ? p.steps.findIndex(s => s.diagram === doc) : -1;
    if (p && i >= 0) return `${p.name} — step D${i + 1}`;
  }
  if (doc.kind === 'diagram' && doc.derivedFrom) {
    const src = store.get(doc.derivedFrom);
    return `${src ? src.name : doc.name} — PQP diagram (generated)`;
  }
  return null;
}

configure({
  name: 'Quantum Pictural Playground',
  shortName: 'QPP',
  workbookFormat: 'qpp-workbook',
  defaultLayout,
  freshWorkbook,
  displayName,
  shareNote: 'its circuits, diagrams, proofs and panels',
  exportNote: 'Click ⤓ Export in a Diagram, Proof, Circuit, Amplitude Viewer or Numbers editor (each matrix and vector has one) to export it here.',
  latexKinds: { quantikz: { label: 'Quantikz', tip: 'The circuit in Quantikz (needs the quantikz package)', package: '\\usepackage{tikz}\n\\usepackage{quantikz}' } },
  /** "pqp03-ex05" → "3.5" */
  exerciseNumber: id => { const m = /^pqp(\d\d)-ex(\d\d)$/.exec(id); return m ? `${Number(m[1])}.${Number(m[2])}` : null; },
  exerciseChapter: id => { const m = /^pqp(\d\d)-/.exec(id); return m ? Number(m[1]) : null; },
});

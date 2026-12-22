/**
 * DiagramCircuitLink — Keep a circuit that is a reading of a diagram
 * (DiagramToCircuit): the other way round from CircuitDiagramLink.
 *
 * The circuit (named "<diagram> · circuit", with fromDiagram = the diagram's
 * id) is registered in the DocumentStore and read again whenever the diagram
 * changes, in its own reading (circuit.reading: as drawn, pulled taut, or
 * measured and corrected). It is a view of the diagram: edits made to it are
 * replaced on the next change of the diagram (copyReading makes one to keep).
 *
 * circuit.readingInfo holds what the Circuit Editor says about it:
 *   { why }                         the diagram cannot be read (the circuit keeps the last reading that worked)
 *   { result, check }               DiagramToCircuit's reading and checkReading's verdict
 * circuit.columnNodes[t]: the diagram nodes step t comes from (hover-linking).
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import CircuitDocument from './CircuitDocument.js';
import { diagramToCircuit, checkReading, READINGS } from '../../core/DiagramToCircuit.js';

const nameOf = diagram => `${diagram.name} · circuit`;

/** The circuit that reads `diagram`, if there is one. */
export const readingOf = diagram => DocumentStore.list('circuit').find(c => c.fromDiagram === diagram.id) || null;

/**
 * Get (creating if needed) the circuit that reads `diagram`, kept in step with it.
 * @returns {CircuitDocument}
 */
export function circuitFromDiagram(diagram) {
  let circuit = readingOf(diagram);
  if (!circuit) {
    circuit = CircuitDocument.fresh(nameOf(diagram), 1);
    circuit.fromDiagram = diagram.id;
    circuit.reading = 'drawn';
    DocumentStore.add(circuit);
  }
  follow(circuit);
  return circuit;
}

/** Keep an existing reading (e.g. one opened from a workbook) in step with its diagram. */
export function follow(circuit) {
  const diagram = circuit.fromDiagram ? DocumentStore.get(circuit.fromDiagram) : null;
  if (!diagram) return;
  if (!circuit._readSync) {
    let timer = null;
    circuit._readSync = () => { clearTimeout(timer); timer = setTimeout(() => reread(circuit), 150); };   // not on every step of a drag
    diagram.onChange(circuit._readSync);
    circuit._readSyncFrom = diagram;
  }
  reread(circuit);
}

/** Choose how the circuit reads its diagram, and read it again. */
export function setReading(circuit, reading) {
  if (!READINGS[reading] || circuit.reading === reading) return;
  circuit.reading = reading;
  reread(circuit);
}

/** Read the diagram again into the circuit (not an undo step: the circuit is a view). */
export function reread(circuit) {
  const diagram = circuit.fromDiagram ? DocumentStore.get(circuit.fromDiagram) : null;
  if (!diagram) { circuit.readingInfo = { why: 'Its diagram is gone' }; circuit._notify(); return; }
  if (circuit.name !== nameOf(diagram)) { circuit.name = nameOf(diagram); DocumentStore.notifyListChange(); }
  let result;
  try { result = diagramToCircuit(diagram, { reading: circuit.reading }); } catch (e) { result = { why: `It could not be read (${e.message})` }; }
  if (result.why) { circuit.readingInfo = { why: result.why }; circuit._notify(); return; }
  let check;
  try { check = checkReading(diagram, result); } catch (e) { check = { status: 'unavailable', hint: e.message, symbols: [] }; }
  const c = result.circuit;
  circuit._restore({ ...circuit.toJSON(), nQubits: c.nQubits, inputs: c.inputs, outputs: c.outputs, columns: c.columns,
    tensorOrder: c.tensorOrder, bookmarks: [], shownBookmark: null, groups: [], registers: [], slices: [] });
  circuit._undoStack = []; circuit._redoStack = [];
  circuit.columnNodes = result.columnNodes;
  circuit.readingInfo = { result, check };
  circuit._notify();
}

/** An ordinary circuit with the reading's gates, to edit and keep (not read again). @returns the copy */
export function copyReading(circuit) {
  const c = DocumentStore.add(CircuitDocument.fromJSON({ ...circuit.toJSON(), fromDiagram: null, name: `${circuit.name} (copy)` }));
  c.reading = 'drawn';
  return c;
}

/** Stop following the diagram (the circuit was removed). */
export function unfollow(circuit) {
  if (circuit._readSync && circuit._readSyncFrom) circuit._readSyncFrom.offChange(circuit._readSync);
  circuit._readSync = null;
}

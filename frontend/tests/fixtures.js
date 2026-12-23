/**
 * Test fixtures for the diagram→Dirac translation pipeline.
 * Run by opening tests/test-fixtures.html in a browser.
 */
import '../js/QppSetup.js';                 // the app's document kinds and settings (core/js/App.js)
import DiagramDocument from '../js/editors/DiagramEditor/DiagramDocument.js';
import DiagramNode, { NODE_TYPES as NT, phaseColor, screenPolar } from '../js/editors/DiagramEditor/DiagramNode.js';
import DiagramCanvas from '../js/editors/DiagramEditor/DiagramCanvas.js';
import { legsOf, entryAt, rowCol } from '../js/editors/NumbersView/TensorArray.js';
import { ORIENTATIONS } from '../js/core/FlowDirection.js';
import DiagramWire from '../js/editors/DiagramEditor/DiagramWire.js';
import diagramToDirac from '../js/core/DiagramToDirac.js';
import contractIR from '../js/core/ContractIR.js';
import diagramToIR from '../js/core/DiagramToIR.js';
import parseDirac from '../js/core/DiracParser.js';
import evalDirac from '../js/core/DiracEval.js';
import Tensor from '../js/core/Tensor.js';
import Phase from '../js/core/Phase.js';
import C from '../js/core/Complex.js';
import { verify } from '../js/core/Verify.js';
import circuitToIR from '../js/core/CircuitToIR.js';
import circuitToDirac, { circuitAmplitudes } from '../js/core/CircuitToDirac.js';
import { circuitTensor, circuitChannel, outputDensity, wireDistribution, readoutOf, readoutOutcome, registerHeading } from '../js/core/CircuitGates.js';
import { evalProcess } from '../js/core/DiracEval.js';
import { evaluateDiagram, symbolsNote } from '../js/core/ProcessDirac.js';
import { pullTautChecked, planPullTaut, insertSnake, spanBetween } from '../js/editors/DiagramEditor/PullTaut.js';
import { rulesFor, applyRewrite, setProofLookup, niceScalar } from '../js/editors/DiagramEditor/Rewrites.js';
import { whyNotClassical } from '../js/core/BooleanCircuit.js';
import CircuitDocument, { subCircuit, copyCells, macroSteps } from '../js/editors/CircuitEditor/CircuitDocument.js';
import { circleGrid } from '../js/editors/AmplitudeViewer/AmplitudeViewer.js';
import { stateParts, outer } from '../js/core/StateParts.js';
import { samePicture } from '../js/core/Picture.js';
import { applyEquation, equationsOf, equationKey } from '../js/editors/EquationEditor/ProofLogic.js';
import { subjectOf, bookmarkName } from '../js/editors/Subject.js';
import { structureLayers, layerIR } from '../js/editors/DiagramEditor/Layers.js';
import { derivedDiagram } from '../js/editors/CircuitEditor/CircuitDiagramLink.js';
import SyncController from '../js/core/SyncController.js';
import { checkStep, parsePhaseExpr } from '../js/core/ProofCheck.js';
import { ruleById, searchRules } from '../js/core/RuleBook.js';
import { phaseWith } from '../js/editors/EquationEditor/ProofDocument.js';
import { analyse as booleanOf, synthesise as synthCNOT, subspaceOf, andForm, andFormOfTable, oracleOf } from '../js/core/BooleanCircuit.js';
import { optimise as zxOptimise, gatesToColumns } from '../js/core/ZXOptimise.js';
import * as Stab from '../js/core/Stabiliser.js';
import { gflow, asGraph, patternTensor, qubitOrder } from '../js/core/Pattern.js';
import { PATTERN_EXAMPLES } from '../js/editors/PatternEditor/PatternEditor.js';
import { zxNormalForm } from '../js/editors/BooleanView/BooleanView.js';
import { addPauliBox, rebuildPauliBox, isPauliBox, isPauliString } from '../js/editors/DiagramEditor/PauliBox.js';
import { circuitFromGraph } from '../js/core/ZXOptimise.js';
import { orientTensor } from '../js/core/Interpret.js';
import ProofDocument from '../js/editors/EquationEditor/ProofDocument.js';
import DocumentStore from '../core/js/editors/DocumentStore.js';
import EditorRegistry from '../core/js/editors/EditorRegistry.js';
import { captureWorkbook, openWorkbookDocuments, summaryText } from '../core/js/workbooks/Workbook.js';
import { DemoStore, LocalWorkbookStore } from '../core/js/workbooks/WorkbookStores.js';
import { parseScalarLabel } from '../js/core/ScalarLabel.js';
import { renderMiniMarkup } from '../core/js/lib/MiniMarkup.js';
import { latexToUnicode } from '../js/core/LatexSymbols.js';
import { matrixKinds, rank, hermitianEigenvalues, singularValues, schmidtCoefficients } from '../js/core/LinAlg.js';
import { gradeExercise, patternsInLayout, codesInLayout, namesUsedBy } from '../js/core/ExerciseGrader.js';
import { niceReal, niceComplex, niceMatrix, nicePhase, phaseDegrees } from '../js/core/NiceNumbers.js';
import { newDraft, draftFrom, newCheck, renameInChecks, captureFormula, captureNodes, assignmentWorkbook, starterStore, withExerciseArea } from '../js/core/ExerciseAuthoring.js';
import { foldRegion, unfoldBox, unfoldAll, isFolded } from '../js/editors/DiagramEditor/Fold.js';
import TikzContext, { textToLatex } from '../core/js/export/TikzContext.js';
import { diagramSource, matrixSource, quantikz, niceToLatex, THEMES, qsphereSource, ampListSource, stackedSource } from '../js/export/Sources.js';
import { qsphereLayout } from '../js/core/QSphere.js';
import { phaseColour as phaseColourOf, blochColour as blochColourOf, MIXED_GREY } from '../js/core/PhaseColour.js';
import { jpegToPdf } from '../core/js/export/Pdf.js';
import { encodeWorkbook, decodeWorkbook, shareURL, sharedFromHash } from '../core/js/workbooks/ShareLink.js';
import SumDocument, { liftPure, reverseWires, weightValue, weightSymbols, weightLatex } from '../js/editors/SumEditor/SumDocument.js';
import { densityOf, choiOf } from '../js/core/DensityMatrix.js';
import { rank as matRank } from '../js/core/LinAlg.js';
import { WORKSPACES, workspaceSpec, currentDocs, applyWorkspace, specHas } from '../js/layout/Workspaces.js';
import { pastOf, copyFragment, pasteFragment, fits, replaceRegion, regionBoundary, plugCandidates } from '../js/editors/DiagramEditor/Fragment.js';
import * as ExactSyn from '../js/core/ExactSynthesis.js';
import * as Approx from '../js/core/ApproxSynthesis.js';
import * as Nest from '../js/core/SpiderNest.js';
import * as SCode from '../js/core/StabiliserCode.js';
import * as SM from '../js/core/ScratchMath.js';
import * as MF from '../js/core/MatrixFunctions.js';
import { palette as currentPalette, setPalette, textOn } from '../js/core/Palette.js';
import { encoderDiagram } from '../js/editors/CodeEditor/CodeEditor.js';
import { diagramToCircuit, checkReading, chanceText } from '../js/core/DiagramToCircuit.js';
import { boxName, gateText, reducedQubit } from '../js/core/CircuitGates.js';
import { circuitFromDiagram, setReading, copyReading } from '../js/editors/CircuitEditor/DiagramCircuitLink.js';
import { readingText } from '../js/editors/CircuitEditor/CircuitEditor.js';

const out = document.getElementById('out');
let passed = 0, failed = 0;
function log(s, cls='') { out.innerHTML += `<span class="${cls}">${s}</span>\n`; }
function assert(cond, msg) {
  if (cond) { passed++; log(`  ✓ ${msg}`, 'pass'); }
  else { failed++; log(`  ✗ ${msg}`, 'fail'); }
}
function addN(doc, type, x, y, opts={}) {
  const n = new DiagramNode(type, x, y);
  if (opts.inputs !== undefined) n.inputs = opts.inputs;
  if (opts.outputs !== undefined) n.outputs = opts.outputs;
  if (opts.label) n.label = opts.label;
  doc.nodes.set(n.id, n); return n;
}
function w(doc, from, fp, to, tp) {
  doc.wires.push(new DiagramWire(from.id, fp, to.id, tp));
}

/** Round-trip helper: generate → parse → eval → verify exactly. */
function roundTrip(doc, name) {
  const r = diagramToDirac(doc);
  if (!r.latex) { assert(false, `${name}: Generate produced empty latex`); return; }
  let ast;
  try { ast = parseDirac(r.latex); }
  catch(e) { assert(false, `${name}: Parse error: ${e.message} in "${r.latex}"`); return; }
  const et = evalDirac(ast);
  if (!et) { assert(false, `${name}: Eval returned null for "${r.latex}"`); return; }
  const ir = diagramToIR(doc);
  const { tensor: dt } = contractIR(ir);
  if (!dt) { assert(false, `${name}: Diagram contraction returned null`); return; }
  const v = verify(dt, et);
  assert(v.status === 'equivalent' && C.eq(v.scalar, C.ONE),
    `${name}: Round-trip exact (status=${v.status}, scalar=${v.scalar ? C.str(v.scalar) : 'none'})`);
}

/** Standard ZX CNOT: Z spider (control) left, X spider (target) right,
 *  joined by a leg. Wire order follows port positions, so this is CNOT. */
function addCNOT(doc, x = 100, y = 100) {
  const z = addN(doc, NT.Z_SPIDER, x, y, {inputs:1, outputs:2});
  const xs = addN(doc, NT.X_SPIDER, x + 70, y, {inputs:2, outputs:1});
  w(doc, z, 1, xs, 0);
  return { z, x: xs };
}

// ===== NEW FIXTURE SET =====

// Helper: build the example diagram (Z-X CNOT + cap + H)
function makeExample() {
  const doc = new DiagramDocument('example');
  const { z, x } = addCNOT(doc);
  const cap = addN(doc, NT.CAP, 300, 100);
  const h = addN(doc, NT.HADAMARD, 500, 100);
  return { doc, z, x, cap, h };
}

// --- F1: Cap printed as bra, not ket ---
log('\n=== F1: Cap direction (bra, not ket) ===');
{
  const doc = new DiagramDocument('f1');
  addN(doc, NT.CAP, 100, 100);
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  log(`  info: ${r.info}`, 'info');
  assert(r.latex.includes('langle'), 'Cap latex contains ⟨ (langle)');
  assert(!r.latex.includes('rangle'), 'Cap latex does NOT contain ⟩ (rangle)');
  assert(r.info.includes('⟨') || r.info.includes('bra') || r.info.includes('effect'),
    'Info mentions bra/effect direction');
}

// --- F2: Cup printed as ket, not bra ---
log('\n=== F2: Cup direction (ket, not bra) ===');
{
  const doc = new DiagramDocument('f2');
  addN(doc, NT.CUP, 100, 100);
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex.includes('rangle'), 'Cup latex contains ⟩ (rangle)');
  assert(!r.latex.includes('langle'), 'Cup latex does NOT contain ⟨ (langle)');
}

// --- F3: Shape mismatch rejected ---
log('\n=== F3: Shape mismatch (cup formula vs cap diagram) ===');
{
  // Cap diagram (1×4 effect), cup formula (4×1 state)
  const doc = new DiagramDocument('f3');
  addN(doc, NT.CAP, 100, 100);
  const ir = diagramToIR(doc);
  const { tensor: diagT } = contractIR(ir);
  // Evaluate a ket expression (state = 4×1)
  const ast = parseDirac('|00\\rangle + |11\\rangle');
  const exprT = evalDirac(ast);
  if (diagT && exprT) {
    const v = verify(diagT, exprT);
    assert(v.status === 'not-equivalent', 'Shape mismatch → not equivalent');
    assert(v.hint.includes('Shape') || v.hint.includes('mismatch'),
      'Hint mentions shape mismatch');
    log(`  hint: ${v.hint}`, 'info');
  }
  // The first disagreeing entry is named as Dirac writes it: row i, column j is ⟨i|M|j⟩
  const m = r => Tensor.fromRows(r);
  assert(/⟨0\|M\|1⟩/.test(verify(m([[1, 0], [0, 1]]), m([[1, 5], [0, 1]])).hint), 'A mismatch in row 0, column 1 is at ⟨0|M|1⟩ (not its transpose)');
  assert(/⟨1\|ψ⟩/.test(verify(m([[1], [0]]), m([[1], [3]])).hint), '…in a state, at ⟨1|ψ⟩');
  assert(/⟨φ\|1⟩/.test(verify(m([[1, 0]]), m([[1, 3]])).hint), '…in an effect, at ⟨φ|1⟩');
}

// --- F4: Example generates exactly, no scalar ---
log('\n=== F4: Example → 1/√2 · (CNOT ⊗ Σᵢ⟨ii| ⊗ H): the cap stays PQP’s cap ===');
{
  const { doc } = makeExample();
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  log(`  info: ${r.info}`, 'info');
  assert(r.latex !== '', 'Parseable latex produced');
  assert(r.latex.includes('otimes'), 'Components joined with ⊗');
  assert(r.latex.includes('langle'), 'Cap component uses bra (langle)');
  // two phase-free spiders are CNOT/√2; the cap is Σᵢ⟨ii| exactly, not √2⟨Φ⁺|, so the 1/√2 shows up front
  assert(r.latex.startsWith('\\frac{1}{\\sqrt{2}} \\cdot') && r.latex.includes('\\sum_{i} \\langle ii|'), 'The cap is written Σᵢ⟨ii|, and the spiders’ 1/√2 is a prefactor');
}

// --- F5: Round-trip on every concrete fixture ---
log('\n=== F5: Round-trip (generate → parse → eval → verify exact) ===');
{
  // CNOT
  const d1 = new DiagramDocument('rt1');
  const { z, x } = addCNOT(d1);
  roundTrip(d1, 'CNOT');
  // Cap alone
  const d2 = new DiagramDocument('rt2'); addN(d2,NT.CAP,100,100);
  roundTrip(d2, 'Cap');
  // Cup alone
  const d3 = new DiagramDocument('rt3'); addN(d3,NT.CUP,100,100);
  roundTrip(d3, 'Cup');
  // H alone
  const d4 = new DiagramDocument('rt4'); addN(d4,NT.HADAMARD,100,100);
  roundTrip(d4, 'H');
  // Three-component
  const { doc: d5 } = makeExample();
  roundTrip(d5, 'Example (3 components)');
}

// ===== LEGACY TESTS (kept) =====
log('\n=== 1: Z-X pair + cap + H ===');
{
  const doc = new DiagramDocument('t1');
  const { z, x } = addCNOT(doc);
  addN(doc, NT.CAP, 300, 100);
  addN(doc, NT.HADAMARD, 500, 100);
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  log(`  info: ${r.info}`, 'info');
  assert(r.category !== 'D', 'Not Category D');
  assert(r.category !== 'error', 'No errors');
  assert(r.latex !== '', 'Parseable latex produced');
  assert(!r.latex.includes('\\text{'), 'No summaries in latex');
}

// === 2: CNOT alone ===
log('\n=== 2: CNOT alone ===');
{
  const doc = new DiagramDocument('t2');
  const { z, x } = addCNOT(doc);
  const ir = diagramToIR(doc);
  const { tensor } = contractIR(ir);
  const CNOT = Tensor.fromRows([[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]]);
  if (tensor) {
    const eq = Tensor.equalUpToPhase(tensor, CNOT);
    assert(eq.equal, `Tensor equals CNOT up to phase (${C.str(eq.phase)})`);
  } else { assert(false, 'Tensor is null'); }
}

// === 3: Cap alone ===
log('\n=== 3: Cap alone → ⟨Φ⁺| ===');
{
  const doc = new DiagramDocument('t3');
  addN(doc, NT.CAP, 100, 100);
  const ir = diagramToIR(doc);
  const { tensor } = contractIR(ir);
  const bellBra = Tensor.fromRows([[C.ONE, C.ZERO, C.ZERO, C.ONE]]);
  if (tensor) {
    assert(Tensor.equalUpToPhase(tensor, bellBra).equal, 'Cap = ⟨00|+⟨11|');
  }
  const r = diagramToDirac(doc);
  assert(r.latex !== '', 'Produces parseable output');
}

// === 3b: Cup alone ===
log('\n=== 3b: Cup alone → |Φ⁺⟩ ===');
{
  const doc = new DiagramDocument('t3b');
  addN(doc, NT.CUP, 100, 100);
  const ir = diagramToIR(doc);
  const { tensor } = contractIR(ir);
  const bellKet = Tensor.fromRows([[C.ONE],[C.ZERO],[C.ZERO],[C.ONE]]);
  if (tensor) {
    assert(Tensor.equalUpToPhase(tensor, bellKet).equal, 'Cup = |00⟩+|11⟩');
  }
}

// === 4: Closed loop → scalar 2 ===
log('\n=== 4: Cup+cap loop → scalar 2 ===');
{
  const doc = new DiagramDocument('t4');
  const cup = addN(doc, NT.CUP, 100, 50);
  const cap = addN(doc, NT.CAP, 100, 150);
  w(doc, cup, 0, cap, 0); w(doc, cup, 1, cap, 1);
  const ir = diagramToIR(doc);
  const { tensor } = contractIR(ir);
  if (tensor) {
    assert(tensor.rows === 1 && tensor.cols === 1, 'Result is scalar');
    const v = tensor.get(0, 0);
    assert(Math.abs(v[0] - 2) < 0.01, `Value is 2 (got ${C.str(v)})`);
  }
}

// === 5: Hadamard recognized ===
log('\n=== 5: Hadamard alone ===');
{
  const doc = new DiagramDocument('t5');
  addN(doc, NT.HADAMARD, 100, 100);
  const r = diagramToDirac(doc);
  assert(r.reason.includes('Hadamard'), 'Recognized as Hadamard');
}

// === 6: Round-trip parse invariant ===
log('\n=== 6: Generated latex parses without error ===');
{
  const doc = new DiagramDocument('t6');
  const { z, x } = addCNOT(doc);
  addN(doc, NT.CAP, 300, 100);
  addN(doc, NT.HADAMARD, 500, 100);
  const r = diagramToDirac(doc);
  if (r.latex) {
    let ok = true;
    try { parseDirac(r.latex); } catch(e) { ok = false; log(`  Error: ${e.message}`, 'fail'); }
    assert(ok, 'Parses without error');
  } else { assert(true, 'Empty latex — trivially valid'); }
}

// === 7: Numerical verification ===
log('\n=== 7: Verify H diagram against generated Dirac ===');
{
  const doc = new DiagramDocument('t7');
  addN(doc, NT.HADAMARD, 100, 100);
  const ir = diagramToIR(doc);
  const { tensor: dt } = contractIR(ir);
  const r = diagramToDirac(doc);
  if (r.latex && dt) {
    try {
      const ast = parseDirac(r.latex);
      const et = evalDirac(ast);
      if (et) {
        const v = verify(dt, et);
        assert(v.status === 'equivalent', `Tensors match (${v.status})`);
      } else { log('  Eval returned null', 'info'); }
    } catch(e) { failed++; log(`  Error: ${e.message}`, 'fail'); }
  }
}

// === 8: No false symbolic warning ===
log('\n=== 8: No false symbolic warning on concrete diagram ===');
{
  const doc = new DiagramDocument('t8');
  const { z, x } = addCNOT(doc);
  addN(doc, NT.CUP, 300, 100);
  const r = diagramToDirac(doc);
  assert(!r.reason.includes('symbolic'), 'No symbolic warning');
  assert(r.category !== 'F', 'Not Category F');
}

// === 9: Mixed symbolic + concrete components ===
log('\n=== 9: Morphism f (symbolic) + H (concrete) ===');
{
  const doc = new DiagramDocument('t9');
  addN(doc, NT.MORPHISM, 100, 100, { label: 'f' });
  addN(doc, NT.HADAMARD, 300, 100);
  const r = diagramToDirac(doc);
  log(`  latex: "${r.latex}"`, 'info');
  log(`  info: ${r.info}`, 'info');
  log(`  category: ${r.category}`, 'info');
  // The f box is symbolic (Category F), H is recognized (Category B).
  // Overall should report the symbolic part but not crash.
  assert(r.category !== 'error', 'No error');
  // Info should mention symbolic
  assert(r.info.includes('Symbolic') || r.info.includes('symbolic')
    || r.reason.includes('symbolic') || r.category === 'F',
    'Reports symbolic component');
  // The concrete H component should still appear in the latex
  assert(r.latex.includes('H') || r.info.includes('Hadamard'),
    'Concrete H component still appears');
  // Symbolic f should also appear in latex
  assert(r.latex.includes('f'), 'Symbolic f appears in latex');
}

// === 10: One large component next to small ones ===
log('\n=== 10: Large component + small component ===');
{
  const doc = new DiagramDocument('t10');
  // Build a 3-qubit circuit: 3 Hadamards feeding into a Z-spider (3→3)
  // This produces a 8×8 tensor with many non-zero terms → large
  const z3 = addN(doc, NT.Z_SPIDER, 100, 100, { inputs: 3, outputs: 3 });
  const h1 = addN(doc, NT.HADAMARD, 50, 50);
  const h2 = addN(doc, NT.HADAMARD, 100, 50);
  const h3 = addN(doc, NT.HADAMARD, 150, 50);
  w(doc, h1, 0, z3, 0);
  w(doc, h2, 0, z3, 1);
  w(doc, h3, 0, z3, 2);
  // Small component alongside: a standalone cap
  addN(doc, NT.CAP, 400, 100);

  const r = diagramToDirac(doc);
  log(`  latex: "${r.latex}"`, 'info');
  log(`  info: ${r.info}`, 'info');
  log(`  category: ${r.category}`, 'info');
  // The cap component should be recognized even if the large one falls back
  assert(r.info.includes('cap') || r.info.includes('Φ')
    || r.reason.includes('cap') || r.reason.includes('Φ')
    || (r.latex && r.latex.includes('langle')),
    'Cap component still recognized');
  assert(r.category !== 'error', 'No error');
}

// === 11: Snake through H → Tr(H) = 0 ===
log('\n=== 11: Snake through H → Tr(H) = 0 ===');
{
  // cap · (H⊗I) · cup = Tr(H) = H₀₀+H₁₁ = 1/√2 − 1/√2 = 0
  const doc = new DiagramDocument('t11');
  const cup = addN(doc, NT.CUP, 100, 50);
  const h = addN(doc, NT.HADAMARD, 100, 120);
  const cap = addN(doc, NT.CAP, 100, 190);
  w(doc, cup, 0, h, 0);
  w(doc, h, 0, cap, 0);
  w(doc, cup, 1, cap, 1);
  const ir = diagramToIR(doc);
  const { tensor } = contractIR(ir);
  if (tensor) {
    assert(tensor.rows === 1 && tensor.cols === 1, 'Fully contracted to scalar');
    const v = tensor.get(0,0);
    assert(C.isZero(v), `Tr(H) = 0 (got ${C.str(v)})`);
  } else { assert(false, 'Tensor should not be null'); }
}

// === 12: Pure snake (cup+cap, no gate) → Tr(I) = 2 ===
log('\n=== 12: Pure snake → Tr(I) = 2 ===');
{
  // This is the same as test 4 but described as a "snake equation"
  // cap · (I⊗I) · cup = Tr(I) = 2
  const doc = new DiagramDocument('t12');
  const cup = addN(doc, NT.CUP, 100, 50);
  const cap = addN(doc, NT.CAP, 100, 150);
  w(doc, cup, 0, cap, 0);
  w(doc, cup, 1, cap, 1);
  const ir = diagramToIR(doc);
  const { tensor } = contractIR(ir);
  if (tensor) {
    const v = tensor.get(0,0);
    assert(Math.abs(v[0] - 2) < 0.01, `Tr(I) = 2 (got ${C.str(v)})`);
  }
}

// ===== SYMBOLIC GENERATOR TESTS =====

// --- S1: Lone state → |φ⟩ ---
log('\n=== S1: Lone state φ → |φ⟩ ===');
{
  const doc = new DiagramDocument('s1');
  addN(doc, NT.STATE, 100, 100, { label: 'φ' });
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex.includes('rangle'), 'Contains ket (rangle)');
  assert(r.latex.includes('φ') || r.latex.includes('phi'), 'Contains label φ');
  assert(r.latex !== '', 'Non-empty output');
}

// --- S2: Lone effect φ → ⟨φ| ---
log('\n=== S2: Lone effect φ → ⟨φ| ===');
{
  const doc = new DiagramDocument('s2');
  addN(doc, NT.EFFECT, 100, 100, { label: 'φ' });
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex.includes('langle'), 'Contains bra (langle)');
  assert(r.latex.includes('φ') || r.latex.includes('phi'), 'Contains label φ');
}

// --- S3: State ψ below effect φ → ⟨φ|ψ⟩ ---
log('\n=== S3: State ψ + effect φ wired → ⟨φ|ψ⟩ ===');
{
  const doc = new DiagramDocument('s3');
  const st = addN(doc, NT.STATE, 100, 150, { label: 'ψ' });
  const ef = addN(doc, NT.EFFECT, 100, 50, { label: 'φ' });
  w(doc, st, 0, ef, 0);
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex.includes('langle'), 'Contains bra');
  assert(r.latex.includes('rangle') || r.latex.includes('ψ'), 'Contains state ref');
  assert(r.latex !== '', 'Non-empty');
}

// --- S4: State ψ below box f → f|ψ⟩ ---
log('\n=== S4: State ψ + box f → f|ψ⟩ ===');
{
  const doc = new DiagramDocument('s4');
  const st = addN(doc, NT.STATE, 100, 150, { label: 'ψ' });
  const f = addN(doc, NT.MORPHISM, 100, 50, { label: 'f' });
  w(doc, st, 0, f, 0);
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex.includes('f'), 'Contains f');
  assert(r.latex.includes('rangle') || r.latex.includes('ψ'), 'Contains ket/state');
  assert(r.latex !== '', 'Non-empty');
}

// --- S5: Mixed symbolic ψ ⊗ concrete H → |ψ⟩ ⊗ H ---
log('\n=== S5: Symbolic state ⊗ concrete H ===');
{
  const doc = new DiagramDocument('s5');
  addN(doc, NT.STATE, 100, 100, { label: 'ψ' });
  addN(doc, NT.HADAMARD, 300, 100);
  const r = diagramToDirac(doc);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex !== '', 'Non-empty');
  assert(r.latex.includes('otimes'), 'Contains ⊗');
  assert(r.latex.includes('rangle') || r.latex.includes('ψ'), 'Contains state');
  assert(r.latex.includes('H'), 'Contains H');
}

// --- S6: No "[Category F]" in user-facing text ---
log('\n=== S6: No internal codes in user text ===');
{
  const doc = new DiagramDocument('s6');
  addN(doc, NT.MORPHISM, 100, 100, { label: 'f' });
  const r = diagramToDirac(doc);
  assert(!r.reason.includes('[Category'), 'No [Category] in reason');
  assert(!r.info.includes('[Category'), 'No [Category] in info');
  assert(!r.reason.includes('generic boxes'), 'No "generic boxes" for a morphism');
}


// ===== REGRESSION: WIRE ORDER, CONTRACTION, PHASES, PARSER =====

const CNOT_T = Tensor.fromRows([[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]]);
const diagTensor = doc => contractIR(diagramToIR(doc)).tensor;
const evalStr = s => evalDirac(parseDirac(s));

// --- R1: Result does not depend on node creation order ---
log('\n=== R1: CNOT independent of creation order ===');
{
  const d = new DiagramDocument('r1');
  const x = addN(d, NT.X_SPIDER, 170, 100, {inputs:2, outputs:1});  // target created first
  const z = addN(d, NT.Z_SPIDER, 100, 100, {inputs:1, outputs:2});
  w(d, z, 1, x, 0);
  const t = diagTensor(d);
  assert(t && Tensor.equalUpToPhase(CNOT_T, t).equal, 'X-first CNOT is still CNOT up to scalar (control on the left)');
}

// --- R2: Generate verifies against its own diagram with interleaved creation ---
log('\n=== R2: Interleaved components round-trip ===');
{
  const d = new DiagramDocument('r2');
  const z = addN(d, NT.Z_SPIDER, 100, 100, {inputs:1, outputs:2});
  addN(d, NT.HADAMARD, 400, 100);
  const x = addN(d, NT.X_SPIDER, 170, 100, {inputs:2, outputs:1});
  w(d, z, 1, x, 0);
  roundTrip(d, 'CNOT, H, interleaved creation');
}

// --- R3: Tensor order follows left-to-right position ---
log('\n=== R3: Z(π) left, H right → Z ⊗ H ===');
{
  const d = new DiagramDocument('r3');
  addN(d, NT.HADAMARD, 300, 100);                 // created first, but on the right
  addN(d, NT.Z_SPIDER, 100, 100, {label: 'π'});
  const r = diagramToDirac(d);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex === 'Z \\otimes H', 'Prints Z ⊗ H');
  roundTrip(d, 'Z ⊗ H');
}

// --- R4: Boundary markers agree with tensor order ---
log('\n=== R4: Boundary markers follow tensor order ===');
{
  const d = new DiagramDocument('r4');
  const h = addN(d, NT.HADAMARD, 300, 100);
  const zs = addN(d, NT.Z_SPIDER, 100, 100, {label: 'π'});
  diagramToIR(d);
  assert(d.inputBoundary[0].nodeId === zs.id && d.inputBoundary[1].nodeId === h.id,
    'in0 is the left wire, in1 the right wire');
}

// --- R5: Symbolic spider phase is not treated as 0 ---
log('\n=== R5: Z spider with phase α is symbolic ===');
{
  const d = new DiagramDocument('r5');
  addN(d, NT.Z_SPIDER, 100, 100, {label: 'α'});
  assert(diagTensor(d) === null, 'No concrete tensor');
  const r = diagramToDirac(d);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.category === 'F', 'Category F (symbolic)');
  assert(r.latex.includes('alpha'), 'Phase α appears in latex');
  assert(r.info.includes('α'), 'Info names the symbolic phase');
}

// --- R6: Phase parsing ---
log('\n=== R6: Phase labels ===');
{
  const ok = (lbl, deg) => {
    const d = new DiagramDocument('r6');
    addN(d, NT.Z_SPIDER, 100, 100, {label: lbl});
    const t = diagTensor(d);
    return t && C.eq(t.get(1, 1), C.phase(deg * Math.PI / 180));
  };
  assert(ok('π/2', 90) && ok('pi/4', 45) && ok('-3π/4', -135) && ok('1/2', 90) && ok('', 0),
    'π/2, pi/4, -3π/4, 1/2, empty');
  const sym = lbl => { const d = new DiagramDocument('r6'); addN(d, NT.Z_SPIDER, 100, 100, {label: lbl}); return diagTensor(d) === null; };
  assert(sym('i') && sym('2p') && sym('θ'), '"i", "2p", "θ" are symbolic, not multiples of π');
}

// --- R7: Spider with no legs is 1 + e^{iα} ---
log('\n=== R7: 0-leg spiders ===');
{
  const d = new DiagramDocument('r7');
  addN(d, NT.Z_SPIDER, 100, 100, {inputs:0, outputs:0, label: 'π'});
  const t = diagTensor(d);
  assert(t && C.isZero(t.get(0, 0)), 'Z(π) with no legs = 0');
  const d2 = new DiagramDocument('r7b');
  addN(d2, NT.X_SPIDER, 100, 100, {inputs:0, outputs:0});
  assert(C.eq(diagTensor(d2).get(0, 0), [2, 0]), 'X(0) with no legs = 2');
}

// --- R8: Long circuits contract quickly ---
log('\n=== R8: Contraction scales with circuit length ===');
{
  const d = new DiagramDocument('r8');
  let cPrev = null, tPrev = null;
  for (let k = 0; k < 12; k++) {
    const { z, x } = addCNOT(d, 100, 400 - k * 60);
    if (cPrev) { w(d, cPrev, 0, z, 0); w(d, tPrev, 0, x, 1); }
    cPrev = z; tPrev = x;
  }
  const t0 = performance.now();
  const t = diagTensor(d);
  const ms = performance.now() - t0;
  log(`  12 chained CNOTs: ${ms.toFixed(1)} ms`, 'info');
  assert(t && Tensor.equalUpToPhase(Tensor.identity(4), t).equal, 'CNOT^12 = identity up to scalar');
  assert(ms < 200, 'Under 200 ms (old brute force ran out of memory at 5)');
}

// --- R9: Sums are parenthesised before ⊗ ---
log('\n=== R9: Multi-term component ⊗ H ===');
{
  const d = new DiagramDocument('r9');
  const a = addN(d, NT.Z_SPIDER, 100, 100, {inputs:2, outputs:2});
  const b = addN(d, NT.X_SPIDER, 100, 40, {inputs:2, outputs:2});
  w(d, a, 0, b, 0); w(d, a, 1, b, 1);
  addN(d, NT.HADAMARD, 300, 100);
  const r = diagramToDirac(d);
  log(`  latex: ${r.latex}`, 'info');
  assert(r.latex.startsWith('('), 'Sum wrapped in parentheses');
  roundTrip(d, 'Sum ⊗ H');
}

// --- R10: Unprintable component blanks the output ---
log('\n=== R10: Category D component → no partial latex ===');
{
  const d = new DiagramDocument('r10');
  const z3 = addN(d, NT.Z_SPIDER, 100, 100, {inputs:3, outputs:3});
  [50, 100, 150].forEach((x, i) => w(d, addN(d, NT.HADAMARD, x, 160), 0, z3, i));
  addN(d, NT.HADAMARD, 400, 100);
  const r = diagramToDirac(d);
  log(`  category: ${r.category}, info: ${r.info}`, 'info');
  if (r.category === 'D') assert(r.latex === '', 'No latex that silently drops the big component');
  else assert(true, `(component was category ${r.category}; nothing to check)`);
}

// --- R11: Zero component keeps its shape ---
log('\n=== R11: Zero operator keeps shape ===');
{
  const d = new DiagramDocument('r11');
  const s = addN(d, NT.Z_SPIDER, 100, 140, {inputs:1, outputs:1, label: 'π'});
  const a = addN(d, NT.X_SPIDER, 100, 80, {inputs:1, outputs:0});
  const b = addN(d, NT.X_SPIDER, 100, 200, {inputs:0, outputs:1, label: 'π'});
  // ⟨+| Z |−⟩... wired as effect ∘ Z ∘ state → scalar; then H beside it
  w(d, b, 0, s, 0); w(d, s, 0, a, 0);
  addN(d, NT.HADAMARD, 300, 100);
  roundTrip(d, 'scalar · H');
}

// --- R12: Parser precedence and new syntax ---
log('\n=== R12: Parser ===');
{
  const same = (a, b) => { const A = evalStr(a), B = evalStr(b); return A && B && Tensor.equal(A, B); };
  let ok;
  try { ok = Tensor.equal(evalStr('|0\\rangle\\langle 0| \\otimes I + |1\\rangle\\langle 1| \\otimes X'), CNOT_T); }
  catch (e) { ok = false; log('  ' + e.message, 'fail'); }
  assert(ok, '|0⟩⟨0| ⊗ I + |1⟩⟨1| ⊗ X = CNOT');
  assert(same('H|0\\rangle \\otimes |0\\rangle', '|+\\rangle \\otimes |0\\rangle'), 'H|0⟩ ⊗ |0⟩ = |+⟩⊗|0⟩');
  assert(same('(H \\otimes I)|00\\rangle', '|+0\\rangle'), '(H⊗I)|00⟩ = |+0⟩');
  assert(same('|0\\rangle - |1\\rangle', '\\sqrt{2}|-\\rangle'), '|0⟩ − |1⟩ = √2|−⟩');
  const t3 = evalStr('\\frac{1}{\\sqrt{3}}|0\\rangle');
  assert(t3 && Math.abs(t3.get(0, 0)[0] - 1 / Math.sqrt(3)) < 1e-12, '\\frac{1}{\\sqrt{3}} is 1/√3 (was 1)');
  const ti = evalStr('\\frac{i}{2}|0\\rangle');
  assert(ti && C.eq(ti.get(0, 0), [0, 0.5]), '\\frac{i}{2} is i/2 (was 1)');
  assert(same('e^{i\\pi/4}|1\\rangle', 'T|1\\rangle'), 'e^{iπ/4}|1⟩ = T|1⟩');
  assert(same('\\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}', '|+\\rangle'), '\\frac{|0⟩+|1⟩}{√2} = |+⟩');
  assert(same('|0\\rangle^{\\otimes 2}', '|00\\rangle') && same('H^{\\otimes 2}', 'H \\otimes H'), 'Tensor powers');
  assert(same('\\langle 0|+\\rangle', '\\frac{1}{\\sqrt{2}}'), '⟨0|+⟩ braket');
  assert(evalStr('\\frac{1}{\\sqrt{n}}|0\\rangle') === null, 'Symbolic \\frac → null, not a wrong number');
  assert(same('|\\Phi^-\\rangle', '\\frac{1}{\\sqrt{2}}(|00\\rangle - |11\\rangle)'), 'Bell state Φ⁻');
  assert(same('|0\\rangle |1\\rangle', '|01\\rangle'), 'Kets side by side are a tensor product: |0⟩ |1⟩ = |01⟩ (Nielsen & Chuang §2.1.7)');
  let threw = false;
  try { evalStr('X |00\\rangle'); } catch (e) { threw = e.message.includes("don't match"); }
  assert(threw, 'Dimension mismatch gives a readable error');
}


// ===== SPIDER LEGS =====

// --- L1: Spider–spider wires are side legs; open ports re-center ---
log('\n=== L1: CNOT leg drawn from the side ===');
{
  const d = new DiagramDocument('l1');
  const { z, x } = addCNOT(d, 100, 100);
  d.refreshLegs();
  const legZ = z.getOutputPort(1), legX = x.getInputPort(0);
  assert(Math.abs(legZ.y - z.y) < 1 && legZ.x > z.x, 'Z leg leaves from its right side');
  assert(Math.abs(legX.y - x.y) < 1 && legX.x < x.x, 'X leg enters on its left side');
  assert(z.getOutputPort(0).x === z.x && x.getInputPort(1).x === x.x, 'Open ports centered above/below');
  const t = diagTensor(d);
  assert(t && Tensor.equalUpToPhase(CNOT_T, t).equal, 'Still CNOT');
}

// --- L2: Stacked layout now also reads as CNOT ---
log('\n=== L2: Stacked Z-over-X with a leg ===');
{
  const d = new DiagramDocument('l2');
  const z = addN(d, NT.Z_SPIDER, 100, 50, {inputs:1, outputs:2});
  const x = addN(d, NT.X_SPIDER, 100, 150, {inputs:2, outputs:1});
  w(d, z, 0, x, 0);
  const t = diagTensor(d);
  assert(t && Tensor.equalUpToPhase(CNOT_T, t).equal, 'Z above X, joined by a leg = CNOT');
}

// --- L3: Removing a spider–spider wire removes both legs ---
log('\n=== L3: Removing a leg wire prunes the legs ===');
{
  const d = new DiagramDocument('l3');
  const { z, x } = addCNOT(d, 100, 100);
  const h = addN(d, NT.HADAMARD, 100, 30);
  w(d, z, 0, h, 0);                                   // Z.out0 → H (non-spider, kept)
  d.removeWires(d.wires.filter(wr => wr.toNodeId === x.id));
  assert(z.outputs === 1 && x.inputs === 1, 'Z back to 1→1, X back to 1→1');
  assert(d.wires.length === 1 && d.wires[0].fromPort === 0, 'Z→H wire kept, index intact');
}

// --- L4: Port renumbering after removing an earlier leg ---
log('\n=== L4: Later ports renumber ===');
{
  const d = new DiagramDocument('l4');
  const a = addN(d, NT.Z_SPIDER, 100, 100, {inputs:0, outputs:3});
  const b = addN(d, NT.X_SPIDER, 200, 100, {inputs:1, outputs:0});
  const h = addN(d, NT.HADAMARD, 100, 30);
  w(d, a, 0, b, 0); w(d, a, 2, h, 0);
  d.removeWires([d.wires[0]]);
  assert(a.outputs === 2 && d.wires[0].fromPort === 1, 'Wire on out2 moved to out1');
}

// --- L5: Non-spider wires do not prune ports ---
log('\n=== L5: Box wires keep their ports ===');
{
  const d = new DiagramDocument('l5');
  const z = addN(d, NT.Z_SPIDER, 100, 100);
  const h = addN(d, NT.HADAMARD, 100, 30);
  w(d, z, 0, h, 0);
  d.removeWires([d.wires[0]]);
  assert(z.outputs === 1 && h.inputs === 1, 'Ports unchanged');
}


// --- L6: dropLeg prefers an unconnected port ---
log('\n=== L6: Inspector − removes an open leg first ===');
{
  const d = new DiagramDocument('l6');
  const { z, x } = addCNOT(d, 100, 100);         // Z.out1 is the leg to X; Z.out0 is open
  d.dropLeg(z, 'out');
  assert(z.outputs === 1 && d.wires.length === 1 && d.wires[0].fromPort === 0,
    'Open output removed; the leg survives and is renumbered to out0');
  assert(x.inputs === 2, 'X unchanged');
}

// --- L7: dropLeg on a connected spider leg removes the partner leg too ---
log('\n=== L7: Removing a connected leg also removes the partner leg ===');
{
  const d = new DiagramDocument('l7');
  const { z, x } = addCNOT(d, 100, 100);
  d.dropLeg(z, 'out');                            // removes open out0
  d.dropLeg(z, 'out');                            // now only the leg is left
  assert(z.outputs === 0 && x.inputs === 1 && d.wires.length === 0, 'Leg and partner leg removed');
}

// --- L8: removeLeg on a specific open port ---
log('\n=== L8: Remove a specific leg ===');
{
  const d = new DiagramDocument('l8');
  const a = addN(d, NT.Z_SPIDER, 100, 100, {inputs:3, outputs:0});
  const h = addN(d, NT.HADAMARD, 100, 160);
  w(d, h, 0, a, 2);
  d.removeLeg(a, 'in', 0);
  assert(a.inputs === 2 && d.wires[0].toPort === 1, 'in0 removed; wire on in2 now on in1');
  d.removeLeg(a, 'in', 1);
  assert(a.inputs === 1 && d.wires.length === 0 && h.outputs === 1, 'Connected leg to a box: wire removed, box port kept');
}


// ===== CIRCUITS =====

const circ = (n, cols, inputs, outputs) => ({ nQubits: n, columns: cols,
  inputs: inputs || Array(n).fill('open'), outputs: outputs || Array(n).fill('open') });
const col = (...cells) => cells.map(g => (g ? (typeof g === 'string' ? { gate: g } : g) : null));
const CIRCUITS = {
  'H':              circ(1, [col('H')]),
  'Y':              circ(1, [col('Y')]),
  'Z(π/8)':         circ(1, [col({ gate: 'P', param: 'π/8' })]),
  'X(π/3)':         circ(1, [col({ gate: 'XP', param: 'π/3' })]),
  'S† T†':          circ(1, [col('Sdg'), col('Tdg')]),
  'CNOT':           circ(2, [col('ctrl', 'X')]),
  'reverse CNOT':   circ(2, [col('X', 'ctrl')]),
  'fan-out CNOT':   circ(3, [col('ctrl', 'X', 'X')]),
  'CZ':             circ(2, [col('ctrl', 'Z')]),
  'CZ fan-out':     circ(3, [col('Z', 'ctrl', 'Z')]),
  'CNOT 0→2, CH 1': circ(3, [col('ctrl', 'H', 'X')]),
  'CNOT 0→2 only':  circ(3, [col('ctrl', null, 'X')]),
  'Toffoli':        circ(3, [col('ctrl', 'ctrl', 'X')]),
  'anti-control':   circ(2, [col('actrl', 'X')]),
  'CH':             circ(2, [col('ctrl', 'H')]),
  'Fredkin':        circ(3, [col('ctrl', 'swap', 'swap')]),
  'swap':           circ(2, [col('swap', 'swap')]),
  'H then swap':    circ(2, [col('H', null), col('swap', 'swap')]),
  'swap 0,2 + T':   circ(3, [col('swap', 'T', 'swap')]),
  'Bell state':     circ(2, [col('H', null), col('ctrl', 'X')], ['0', '0']),
  'Bell effect':    circ(2, [col('ctrl', 'X'), col('H', null)], undefined, ['0', '0']),
  'mixed in/out':   circ(3, [col('H', 'ctrl', 'X')], ['open', '1', '+'], ['-', 'open', '0']),
  'empty':          circ(2, []),
  'GHZ':            circ(3, [col('H', null, null), col('ctrl', 'X', null), col(null, 'ctrl', 'X')], ['0', '0', '0']),
};

log('\n=== C1: Circuit → IR equals the reference simulator exactly ===');
for (const [name, c] of Object.entries(CIRCUITS)) {
  const ref = circuitTensor(c), t = contractIR(circuitToIR(c)).tensor;
  assert(ref && t && Tensor.equal(ref, t), `${name}`);
}

log('\n=== C2: Circuit → Dirac parses and evaluates to the circuit exactly ===');
for (const [name, c] of Object.entries(CIRCUITS)) {
  const { latex } = circuitToDirac(c);
  let ok = false;
  try { const e = evalStr(latex); ok = !!e && Tensor.equal(circuitTensor(c), e); }
  catch (e) { log(`  ${e.message} in ${latex}`, 'fail'); }
  assert(ok, `${name}: ${latex}`);
}

log('\n=== C3: Generated diagram reads back as the same map ===');
for (const [name, c] of Object.entries(CIRCUITS)) {
  const doc = new CircuitDocument(name, c.nQubits);
  doc._restore({ ...c, name });
  const d = derivedDiagram(doc);
  const t = contractIR(diagramToIR(d)).tensor;
  assert(t && Tensor.equal(circuitTensor(c), t), `${name} (${d.nodes.size} nodes)`);
}

log('\n=== C4: Textbook forms ===');
{
  assert(circuitToDirac(CIRCUITS['Bell state']).latex === '\\operatorname{CNOT} (H \\otimes I) |00\\rangle',
    'Bell state = CNOT (H ⊗ I)|00⟩');
  const ir = circuitToIR(CIRCUITS['CNOT']);
  const kinds = [...ir.nodes.values()].map(n => n.kind).sort().join(',');
  assert(kinds === 'scalar,x-spider,z-spider', 'CNOT is a Z spider + X spider (+ scalar √2)');
  const sc = [...ir.nodes.values()].find(n => n.kind === 'scalar');
  assert(sc.label === '√2', 'Scalar labeled √2');
  const d = derivedDiagram(Object.assign(new CircuitDocument('cnot', 2), { columns: [col('ctrl', 'X')] }));
  const z = [...d.nodes.values()].find(n => n.type.key === 'z-spider');
  const x = [...d.nodes.values()].find(n => n.type.key === 'x-spider');
  assert(z.y === x.y && z.x < x.x, 'Control and target drawn side by side, control on the left');
}

log('\n=== C5: CircuitDocument editing and undo ===');
{
  const doc = new CircuitDocument('edit', 2);
  let notes = 0; doc.onChange(() => notes++);
  doc.setCell(0, 0, { gate: 'H' });
  doc.setCell(1, 0, { gate: 'ctrl' });
  doc.setCell(1, 1, { gate: 'X' });
  assert(doc.columns.length === 2 && notes === 3, 'Three edits, two steps, three notifications');
  doc.setCell(0, 0, null);
  assert(doc.columns.length === 1 && doc.cell(0, 0).gate === 'ctrl', 'Emptied step is removed');
  doc.undo();
  assert(doc.columns.length === 2 && doc.cell(0, 0).gate === 'H', 'Undo restores it');
  doc.redo();
  assert(doc.columns.length === 1, 'Redo removes it again');
  doc.addQubit(1);
  assert(doc.nQubits === 3 && doc.cell(0, 2).gate === 'X' && doc.cell(0, 1) === null, 'Insert a qubit between control and target');
  doc.setInput(0, '0');
  assert(doc.inputs.join() === '0,open,open', 'Set input state');
  doc.removeQubit(1);
  assert(doc.nQubits === 2 && doc.cell(0, 1).gate === 'X', 'Remove it again');
  let threw = false; try { doc.setCell(0, 0, { gate: 'nope' }); } catch { threw = true; }
  assert(threw, 'Unknown gate rejected');
}

log('\n=== C6: Dirac editor can sync with a circuit ===');
{
  const doc = new CircuitDocument('sync', 2);
  doc.setCell(0, 0, { gate: 'H' }); doc.setCell(1, 0, { gate: 'ctrl' }); doc.setCell(1, 1, { gate: 'X' });
  doc.setInput(0, '0'); doc.setInput(1, '0');
  const sc = new SyncController(doc);
  const g = sc.generateDirac();
  sc.onDiracChanged(g.latex, false); sc.verifyNow();
  assert(sc.lastVerifyResult.status === 'equivalent' && C.eq(sc.lastVerifyResult.scalar, C.ONE), 'Generated Dirac verifies exactly');
  sc.onDiracChanged('\\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)', true); sc.verifyNow();
  assert(sc.lastVerifyResult.status === 'equivalent', 'Student writes the Bell state → equivalent');
  sc.onDiracChanged('|00\\rangle', true); sc.verifyNow();
  assert(sc.lastVerifyResult.status === 'not-equivalent', '|00⟩ → not equivalent');
  sc.destroy();
}

log('\n=== C7: Derived diagram follows circuit edits ===');
{
  const doc = new CircuitDocument('follow', 2);
  const d = derivedDiagram(doc);
  doc.setCell(0, 0, { gate: 'ctrl' }); doc.setCell(0, 1, { gate: 'X' });
  const t = contractIR(diagramToIR(d)).tensor;
  assert(t && Tensor.equal(circuitTensor(doc), t), 'Diagram regenerated after edit');
  assert(derivedDiagram(doc) === d, 'Same diagram document reused');
}

log('\n=== C8: Interleaved components in a hand-drawn diagram ===');
{
  // CNOT from wire 0 to wire 2, with a state on wire 1 drawn between them:
  // not expressible as A ⊗ B in wire order, so Generate merges them
  const d = new DiagramDocument('c8');
  const z = addN(d, NT.Z_SPIDER, 100, 100, {inputs:1, outputs:2});
  addN(d, NT.X_SPIDER, 190, 100, {inputs:0, outputs:1});
  const x = addN(d, NT.X_SPIDER, 280, 100, {inputs:2, outputs:1});
  w(d, z, 1, x, 0);
  roundTrip(d, 'CNOT(0,2) beside a state on wire 1');
  const r = diagramToDirac(d);
  assert(!r.latex.includes('otimes'), 'Interleaved pieces merged into one factor (no wrong ⊗)');
}



log('\n=== C9: insertCell / moveCell are single undo steps ===');
{
  const doc = new CircuitDocument('ops', 2);
  doc.setCell(0, 0, { gate: 'H' });
  doc.setCell(1, 1, { gate: 'X' });
  let pos = doc.insertCell(1, 0, { gate: 'T' });
  assert(pos.t === 1 && pos.q === 0 && doc.columns.length === 3 && doc.cell(2, 1).gate === 'X', 'Insert T between the steps');
  doc.undo();
  assert(doc.columns.length === 2 && doc.cell(1, 1).gate === 'X', 'One undo removes it');
  pos = doc.moveCell({ t: 0, q: 0 }, { t: 1, q: 0, insert: false });
  assert(pos.t === 0 && pos.q === 0 && doc.columns.length === 1 && doc.cell(0, 1).gate === 'X',
    'Move H into the X step; the emptied step disappears and H lands at step 1→0');
  doc.undo();
  assert(doc.columns.length === 2 && doc.cell(0, 0).gate === 'H', 'One undo restores it');
  pos = doc.moveCell({ t: 1, q: 1 }, { t: 0, q: 1, insert: true });
  assert(pos.t === 0 && doc.cell(0, 1).gate === 'X' && doc.cell(1, 0).gate === 'H', 'Move X into a new step before H');
}

// ===== TENSOR ORDER (big- vs little-endian) =====

/** Reverse the bit order of a tensor's row and column indices (independent reference). */
function reverseBits(T) {
  const m = Math.round(Math.log2(T.rows)), n = Math.round(Math.log2(T.cols));
  const rev = (x, k) => { let r = 0; for (let i = 0; i < k; i++) r = (r << 1) | ((x >> i) & 1); return r; };
  const R = Tensor.zeros(T.rows, T.cols);
  for (let i = 0; i < T.rows; i++) for (let j = 0; j < T.cols; j++) R.set(rev(i, m), rev(j, n), T.get(i, j));
  return R;
}

log('\n=== E1: Little-endian diagram: CNOT reads as control on the last factor ===');
{
  const d = new DiagramDocument('e1');
  addCNOT(d);
  const big = diagTensor(d);
  d.setTensorOrder('little-endian');
  const little = diagTensor(d);
  assert(Tensor.equal(little, reverseBits(big)), 'Same picture, factors reversed');
  assert(!Tensor.equalUpToPhase(CNOT_T, little).equal, 'No longer the textbook CNOT matrix');
  diagramToIR(d);
  assert(d.inputBoundary[0].nodeId === [...d.nodes.values()].find(n => n.type.key === 'x-spider').id,
    'Marker in0 is now on the rightmost wire');
  roundTrip(d, 'Little-endian CNOT');
}

log('\n=== E2: Little-endian circuits — IR, Dirac and diagram agree with the reference ===');
for (const [name, c0] of Object.entries(CIRCUITS)) {
  const c = { ...c0, tensorOrder: 'little-endian' };
  const want = reverseBits(circuitTensor(c0));
  const ir = contractIR(circuitToIR(c)).tensor;
  let dirac = null;
  try { dirac = evalStr(circuitToDirac(c).latex); } catch (e) { log('  ' + e.message, 'fail'); }
  const doc = new CircuitDocument(name, c.nQubits);
  doc._restore({ ...c, name });
  const dg = contractIR(diagramToIR(derivedDiagram(doc))).tensor;
  assert(ir && dirac && dg && Tensor.equal(want, ir) && Tensor.equal(want, dirac) && Tensor.equal(want, dg), name);
}

log('\n=== E3: Little-endian textbook forms ===');
{
  const bell = { ...CIRCUITS['Bell state'], tensorOrder: 'little-endian' };
  const latex = circuitToDirac(bell).latex;
  log(`  Bell (little-endian): ${latex}`, 'info');
  assert(latex === '(I \\otimes |0\\rangle\\langle 0| + X \\otimes |1\\rangle\\langle 1|) (I \\otimes H) |00\\rangle',
    'H on qubit 0 appears as the last factor');
  const doc = new CircuitDocument('order', 1);
  doc.setTensorOrder('little-endian');
  doc.undo();
  assert(doc.tensorOrder === 'big-endian', 'Changing the order is undoable');
}

log('\n=== E4: Sync follows the document\'s order ===');
{
  const doc = new CircuitDocument('e4', 2);
  doc.setCell(0, 0, { gate: 'X' }); doc.setInput(0, '0'); doc.setInput(1, '0');
  const sc = new SyncController(doc);
  sc.onDiracChanged('|10\\rangle', true); sc.verifyNow();
  assert(sc.lastVerifyResult.status === 'equivalent', 'Big-endian: X on qubit 0 gives |10⟩');
  doc.setTensorOrder('little-endian');
  sc.verifyNow();
  assert(sc.lastVerifyResult.status === 'not-equivalent', 'Little-endian: |10⟩ is now wrong');
  sc.onDiracChanged('|01\\rangle', true); sc.verifyNow();
  assert(sc.lastVerifyResult.status === 'equivalent', 'Little-endian: |01⟩ is right');
  sc.destroy();
}


// ===== PROOFS =====

const fuseDocs = (la, lb, lc) => {
  const a = new DiagramDocument('pa');
  const z1 = addN(a, NT.Z_SPIDER, 100, 150, { label: la }), z2 = addN(a, NT.Z_SPIDER, 100, 60, { label: lb });
  w(a, z1, 0, z2, 0);
  const b = new DiagramDocument('pb'); addN(b, NT.Z_SPIDER, 100, 100, { label: lc });
  return [a, b];
};
const step = (a, b, rel) => checkStep(a.toIR(), b.toIR(), rel);

log('\n=== P1: Phase expressions ===');
{
  const e = parsePhaseExpr('2α-π/2+β/3');
  assert(e && e.constant.equals(new Phase(-1, 2)) && e.symbols['α'].num === 2 && e.symbols['β'].den === 3, '2α − π/2 + β/3');
  assert(parsePhaseExpr('\\alpha+\\beta') && Object.keys(parsePhaseExpr('\\alpha+\\beta').symbols).join() === 'α,β', 'LaTeX names');
  assert(parsePhaseExpr('α-α').symbols['α'] === undefined, 'α − α cancels');
  assert(parsePhaseExpr('2') === null && parsePhaseExpr('f(x)') === null, 'Non-expressions are opaque symbols');
}

log('\n=== P2: Spider fusion with symbolic phases ===');
{
  assert(step(...fuseDocs('α', 'β', 'α+β'), '=').status === 'ok', 'Z(α);Z(β) = Z(α+β)');
  assert(step(...fuseDocs('α', 'β', 'β+α'), '=').status === 'ok', '… = Z(β+α)');
  assert(step(...fuseDocs('α', '-α', ''), '=').status === 'ok', 'Z(α);Z(−α) = identity spider');
  assert(step(...fuseDocs('α', 'β', 'α'), '=').status === 'fail', 'Z(α);Z(β) ≠ Z(α)');
  assert(step(...fuseDocs('π/4', 'π/4', 'π/2'), '=').status === 'ok', 'Concrete: π/4 + π/4 = π/2');
}

log('\n=== P3: Boxes: same label = same symbol ===');
{
  const a = new DiagramDocument('box-a');
  const f = addN(a, NT.MORPHISM, 100, 150, { label: 'f' }), g = addN(a, NT.MORPHISM, 100, 60, { label: 'g' });
  w(a, f, 0, g, 0);
  const b = new DiagramDocument('box-b');
  const g2 = addN(b, NT.MORPHISM, 100, 150, { label: 'g' }), f2 = addN(b, NT.MORPHISM, 100, 60, { label: 'f' });
  w(b, g2, 0, f2, 0);
  const r = step(a, b, '≈');
  assert(r.status === 'fail' && /f, g/.test(r.hint), 'g∘f ≠ f∘g for generic f, g');
  const c = DiagramDocument.copyOf(a);
  assert(step(a, c, '=').status === 'ok', 'A copy equals the original');
  const ids = new Set([...a.nodes.keys()]);
  assert([...c.nodes.keys()].every(id => !ids.has(id)), 'Copies get fresh node ids');
}

log('\n=== P4: = versus ≈ ===');
{
  // A plain wire vs the same wire beside a scalar 2: equal only up to the scalar
  const a = new DiagramDocument('wire'); addN(a, NT.IDENTITY, 100, 100);
  const b = new DiagramDocument('wire2'); addN(b, NT.IDENTITY, 100, 100);
  const sc = addN(b, NT.SCALAR, 200, 100, { label: '2' }); sc.tensor = new Tensor(1, 1, [[2, 0]]);
  const eq = step(a, b, '='), ap = step(a, b, '≈');
  log(`  = : ${eq.hint} | ≈ : ${ap.hint}`, 'info');
  assert(eq.status === 'fail' && /up to a scalar \(2\)/.test(eq.hint), "Wire vs wire ⊗ 2: not '='");
  assert(ap.status === 'ok' && /up to 2/.test(ap.hint), "… but '≈' (up to 2)");
  const s = step(a, new DiagramDocument('empty'), '≈');
  assert(s.status === 'fail' && /Different shapes/.test(s.hint), 'Shape mismatch is explained');
}

log('\n=== P5: ProofDocument ===');
{
  const p = DocumentStore.add(new ProofDocument('T'));
  const [a, b] = fuseDocs('α', 'β', 'α+β');
  DocumentStore.add(a);
  p.insertDiagram(a);
  p.insertDiagram(b);
  p.setRelation(1, '=');
  let r = p.checkAll();
  assert(r.status === 'ok' && r.relation === '=', 'Two-step proof checks (=)');
  assert(p.steps[0].diagram !== a && p.steps[0].source.id === a.id, 'Steps are copies that remember their source');
  a.nodes.values().next().value.label = 'γ'; a.commit();
  assert(p.checkAll().status === 'ok', 'Editing the source does not change the proof');
  const i = p.duplicateStep(1);
  assert(i === 2 && p.steps.length === 3 && p.checkAll().status === 'ok', 'Duplicate a step: D₂ ≈ D₃ trivially');
  const d3 = p.steps[2].diagram;
  d3.nodes.values().next().value.label = 'α'; d3.commit();
  r = p.checkAll();
  assert(r.status === 'fail' && r.firstBad === 2, 'A wrong step is reported at its position');
  p.removeStep(2);
  assert(p.steps.length === 2 && !DocumentStore.get(d3.id), 'Removing a step removes its diagram');
  p.undo();
  assert(p.steps.length === 3 && DocumentStore.get(d3.id) === d3, 'Undo brings the step (and its diagram) back');
  assert(DocumentStore.displayName(d3) === 'T — step D3', 'Steps are named after their proof');
  p.updateFromSource(0);
  assert(p.steps[0].diagram.nodes.values().next().value.label === 'γ', 'Update from source re-copies the source');
}


log('\n=== P6: Deliberate transfers between a step and its source ===');
{
  const src = DocumentStore.add(new DiagramDocument('Src'));
  addN(src, NT.HADAMARD, 100, 100);
  const p = DocumentStore.add(new ProofDocument('Transfers'));
  p.insertDiagram(src);
  const step = p.steps[0].diagram;
  addN(step, NT.Z_SPIDER, 200, 100); step.commit();
  assert(src.nodes.size === 1 && step.nodes.size === 2, 'Editing the step leaves the source alone');
  assert(p.applyToSource(0) && src.nodes.size === 2, 'Apply to source copies the step into the source');
  assert(src.undo() && src.nodes.size === 1, '… as one undoable edit of the source');
  const d = p.saveAsNewDiagram(0);
  assert(d && DocumentStore.get(d.id) === d && d.nodes.size === 2 && !d.ownerProof, 'Save as new diagram makes a standalone copy');
  assert(p.sourceOf(0) === d, '… which becomes the step\'s source');
  addN(d, NT.X_SPIDER, 300, 100); d.commit();
  assert(step.nodes.size === 2, 'The new diagram is independent of the step');
  const c = DocumentStore.add(new CircuitDocument('Gen', 1));
  c.setCell(0, 0, { gate: 'H' });
  p.insertDiagram(derivedDiagram(c));
  assert(!p.canApplyToSource(1), 'A circuit\'s generated diagram cannot be overwritten');
}


// ===== WORKBOOKS =====

log('\n=== W1: Workbook round trip keeps every document and link ===');
{
  DocumentStore.clear();
  const ex = DocumentStore.add(new DiagramDocument('Ex'));
  addCNOT(ex); ex.setTensorOrder('little-endian');
  const c = DocumentStore.add(new CircuitDocument('Bell', 2));
  c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' });
  c.setInput(0, '0'); c.setInput(1, '0');
  const gen = derivedDiagram(c);
  const p = DocumentStore.add(new ProofDocument('Pf'));
  p.insertDiagram(gen);
  p.duplicateStep(0); p.setNote(1, 'same'); p.setRelation(1, '=');
  const layout = { type: 'split', direction: 'vertical', ratio: 0.5, children: [
    { type: 'leaf', editorType: 'Diagram Editor', state: { docId: ex.id, orientation: 'algebraic' } },
    { type: 'leaf', editorType: 'Proof Editor', state: { proofId: p.id, selected: 1 } }] };
  const before = { ex: diagTensor(ex), c: circuitTensor(c), check: p.checkAll().status };
  const wb = JSON.parse(JSON.stringify(captureWorkbook({ name: 'RT', description: 'd' }, layout)));
  assert(summaryText(wb.summary) === '1 circuit · 1 diagram · 1 proof', `Summary: ${summaryText(wb.summary)}`);

  const { layout: lay2, idMap } = openWorkbookDocuments(wb);
  const ex2 = DocumentStore.list('diagram').find(d => d.name === 'Ex');
  const c2 = DocumentStore.list('circuit')[0], p2 = DocumentStore.list('proof')[0];
  assert(ex2 && ex2 !== ex && ex2.id !== ex.id && ex2.tensorOrder === 'little-endian', 'Diagram restored as a new document, order kept');
  assert(Tensor.equal(diagTensor(ex2), before.ex), 'Same diagram tensor');
  assert(Tensor.equal(circuitTensor(c2), before.c) && c2.inputs.join() === '0,0', 'Same circuit');
  const gen2 = DocumentStore.list('diagram').find(d => d.derivedFrom === c2.id);
  assert(gen2 && derivedDiagram(c2) === gen2, 'Generated diagram re-linked to its circuit');
  c2.setCell(2, 1, { gate: 'Z' });
  assert(Tensor.equal(contractIR(diagramToIR(gen2)).tensor, circuitTensor(c2)), '… and still follows it');
  assert(p2.steps.length === 2 && p2.steps[1].note === 'same' && p2.steps[1].relation === '=', 'Proof steps, notes, relations');
  assert(p2.steps.every(s => s.diagram.ownerProof === p2.id), 'Steps owned by the restored proof');
  assert(p2.steps[0].source.id === gen2.id, 'Step source remapped to the restored generated diagram');
  assert(lay2.children[0].state.docId === ex2.id && lay2.children[1].state.proofId === p2.id, 'Panel states point at the restored documents');
  assert(lay2.children[0].state.orientation === 'algebraic', 'Other panel state kept');
  assert(idMap.get(ex.id) === ex2.id, 'Id map exposed');
}

log('\n=== W2: Bad input is rejected clearly ===');
{
  let msg = '';
  try { openWorkbookDocuments({ format: 'other' }); } catch (e) { msg = e.message; }
  assert(msg === 'Not a workbook', 'Not a workbook');
  try { openWorkbookDocuments({ format: 'qpp-workbook', version: 99, documents: [] }); } catch (e) { msg = e.message; }
  assert(/newer version/.test(msg), 'Newer format version');
}

log('\n=== W3: My Workbooks store (browser storage stand-in) ===');
{
  const mem = new Map();
  const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const store = new LocalWorkbookStore({ storage });
  const wb = { format: 'qpp-workbook', version: 1, name: 'A', summary: { circuits: 1, diagrams: 0, proofs: 0 }, savedAt: '2026-01-01', documents: [] };
  const id = await store.save(wb);
  await store.save({ ...wb, name: 'B', savedAt: '2026-02-01' });
  let list = await store.list();
  assert(list.length === 2 && list[0].name === 'B', 'Two saved, newest first');
  await store.save({ ...wb, name: 'A2', savedAt: '2026-03-01' }, id);
  list = await store.list();
  assert(list.length === 2 && list[0].name === 'A2' && (await store.load(id)).name === 'A2', 'Save with an id overwrites');
  await store.remove(id);
  assert((await store.list()).length === 1, 'Remove');
  let threw = false; try { await store.load(id); } catch { threw = true; }
  assert(threw, 'Loading a removed workbook fails clearly');
}

log('\n=== W4: Every demo opens, and its proofs check ===');
{
  // In Node read the files directly; in the browser test page, fetch them
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const demos = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  const list = await demos.list();
  assert(list.length >= 4 && list.some(d => d.id === 'getting-started'), `${list.length} demos listed, Getting started among them`);
  assert(list.every(d => Array.isArray(d.folder) && d.folder.length && d.file), 'Every demo has a folder and a file');
  for (const item of list.filter(d => !d.exercise)) {   // exercise starters: X6
    const wb = await demos.load(item.id);
    const { layout } = openWorkbookDocuments(wb);
    const proofs = DocumentStore.list('proof');
    const ok = proofs.every(p => p.checkAll().status === 'ok');
    assert(ok && layout && wb.name === item.name, `${item.name}: opens; ${proofs.length} proof(s) check`);
  }
  // Getting started: every panel is about the same state, and its saved formulas all check
  openWorkbookDocuments(await demos.load('getting-started'));
  const bell = DocumentStore.list('circuit')[0];
  const dirac = (function find(n) { return n.type === 'leaf' ? (n.editorType === 'Dirac Formula Editor' ? n : null) : find(n.children[0]) || find(n.children[1]); })((await demos.load('getting-started')).layout);
  const want = circuitTensor(bell);
  assert(dirac.state.formulas.length >= 2 && dirac.state.formulas.every(f => Tensor.equal(evalStr(f), want)),
    `Getting started: all ${dirac.state.formulas.length} saved formulas are the circuit's state`);
  const pf = DocumentStore.list('proof')[0];
  assert(pf.sourceOf(0) && pf.sourceOf(0).derivedFrom === bell.id, 'Its proof starts from the circuit\'s own diagram');

  let threw = false; try { await demos.save({}); } catch { threw = true; }
  assert(threw, 'Demos are read-only');
  threw = false; try { await demos.load('../secret'); } catch { threw = true; }
  assert(threw, 'Demo ids cannot escape the demos folder');
}


// ===== ORIENTATION AND SLIDING (PQP §4.3) =====

const M3 = Tensor.fromRows([[C.of(1, 2), C.of(3, -1)], [C.of(0, 1), C.of(-2, 0)]]);
const same = (A, B) => Tensor.equal(A, B);

log('\n=== O1: Orientation transforms a concrete matrix ===');
{
  const T = orientTensor(M3, { v: true, h: true }), A = orientTensor(M3, { v: true, h: false }), B = orientTensor(M3, { v: false, h: true });
  assert(C.eq(T.get(0, 1), M3.get(1, 0)) && C.eq(T.get(1, 0), M3.get(0, 1)), 'Both flips = transpose');
  assert(C.eq(A.get(0, 1), C.conj(M3.get(1, 0))), 'Top↔bottom = adjoint');
  assert(C.eq(B.get(0, 0), C.conj(M3.get(0, 0))) && C.eq(B.get(0, 1), C.conj(M3.get(0, 1))), 'Left↔right = conjugate');
  const d = new DiagramDocument('o1');
  const box = addN(d, NT.MORPHISM, 100, 100); box.tensor = M3;
  d.flipNode(box, 'T');
  assert(same(diagTensor(d), T), 'A flipped box evaluates to the transformed matrix');
  d.flipNode(box, 'adj'); d.flipNode(box, 'adj'); d.flipNode(box, 'T');
  assert(same(diagTensor(d), M3) && !box.flip.v && !box.flip.h, 'Flips compose (and undo themselves)');
}

// f on the left leg of a cup (cup.out0 → f), right leg open; and the mirror image
const cupWithBox = (onLeft, flip) => {
  const d = new DiagramDocument('cupbox');
  const cup = addN(d, NT.CUP, 150, 200);
  const f = addN(d, NT.MORPHISM, onLeft ? 138 : 162, 120, { label: 'f' });
  if (flip) f.flip = { ...flip };
  w(d, cup, onLeft ? 0 : 1, f, 0);
  return { d, cup, f };
};

log('\n=== O2: Proposition 4.30 (boxes slide round bends as transposes) ===');
{
  const L = cupWithBox(true), R = cupWithBox(false, { v: true, h: true });
  assert(step(L.d, R.d, '=').status === 'ok', 'f on the left leg of a cup = fᵀ on the right leg (random f)');
  const Rwrong = cupWithBox(false);
  assert(step(L.d, Rwrong.d, '≈').status === 'fail', '… but plain f on the right leg is different');
  const Radj = cupWithBox(false, { v: true, h: false });
  assert(step(L.d, Radj.d, '≈').status === 'fail', '… and so is f† (it is the transpose, not the adjoint)');
}

log('\n=== O3: Sliding is a rewrite that keeps the map ===');
{
  const { d, cup, f } = cupWithBox(true);
  const top = addN(d, NT.MORPHISM, 138, 40, { label: 'g' }); w(d, f, 0, top, 0);
  const before = DiagramDocument.copyOf(d);
  const opts = d.slideOptions(f);
  assert(opts.length === 1 && opts[0].via === cup && opts[0].side === 'in', 'A box on a cup leg can slide');
  const g2 = d.slide(f, opts[0]);
  assert(g2.flip.v && g2.flip.h, 'It arrives transposed');
  assert(g2.x === cup.getOutputPort(1).x, '… on the other leg');
  assert(d.wireOnPort(cup.id, 'out', 0).toNodeId === top.id, 'What was above it is now joined straight to the cup');
  assert(step(before, d, '=').status === 'ok', 'Same map before and after (random f, g)');
  const back = d.slide(g2, d.slideOptions(g2)[0]);
  assert(!back.flip.v && !back.flip.h && step(before, d, '=').status === 'ok', 'Sliding back restores f');

  // through a cap: f's output goes into cap.in1
  const c = new DiagramDocument('capbox');
  const cap = addN(c, NT.CAP, 150, 60);
  const h = addN(c, NT.MORPHISM, 162, 140, { label: 'h' });
  w(c, h, 0, cap, 1);
  const c0 = DiagramDocument.copyOf(c);
  const o = c.slideOptions(h);
  assert(o.length === 1 && o[0].side === 'out', 'A box under a cap can slide');
  c.slide(h, o[0]);
  assert(step(c0, c, '=').status === 'ok', 'Same map after sliding through the cap');
}

log('\n=== O3b: A state bent round a cap is an effect (Def. 4.23) ===');
{
  // Exercise 4.10's picture: in0 → cap ← ψ, beside ψ → out0
  const d = new DiagramDocument('bend');
  const cap = addN(d, NT.CAP, 150, 60), psi = addN(d, NT.STATE, 162, 200, { label: 'ψ' }), psi2 = addN(d, NT.STATE, 260, 200, { label: 'ψ' });
  w(d, psi, 0, cap, 1);
  const before = DiagramDocument.copyOf(d);
  const o = d.slideOptions(psi);
  assert(o.length === 1 && o[0].bend && o[0].side === 'out', 'A state whose wire goes into a cap can bend round it');
  assert(!d.slideOptions(psi2).length, '… a state with an open wire cannot');
  const rule = rulesFor(d, [psi.id]).find(r => r.id === 'bend');
  assert(rule && rule.name === 'Bend round a cap (transpose)', `It is a rewrite: ${rule && rule.name}`);
  const res = applyRewrite(d, rule);
  const eff = d.nodes.get(psi.id);
  assert(res.ok && res.relation === '=' && eff.type === NT.EFFECT && eff.flip.v && eff.flip.h && ![...d.nodes.values()].some(n => n.type.key === 'cap'),
    'The cap goes and ψ becomes the effect ψᵀ (rotated 180°), exactly');
  assert(Math.abs(eff.getInputPort(0).x - cap.getInputPort(0).x) < 1e-9 && step(before, d, '=').status === 'ok', '… on the cap’s other leg, the same map (random ψ)');
  // and back: the effect bent round a cup is the state again
  const e = new DiagramDocument('bend2');
  const cup = addN(e, NT.CUP, 150, 260), ef = addN(e, NT.EFFECT, 138, 120, { label: 'φ' }), top = addN(e, NT.MORPHISM, 162, 150, { label: 'f' });
  w(e, cup, 0, ef, 0); w(e, cup, 1, top, 0);
  const e0 = DiagramDocument.copyOf(e);
  const r2 = rulesFor(e, [ef.id]).find(r => r.id === 'bend');
  assert(r2 && r2.name === 'Bend round a cup (transpose)' && applyRewrite(e, r2).ok, 'An effect fed by a cup bends round it');
  const st = e.nodes.get(ef.id);
  assert(st.type === NT.STATE && e.wireOnPort(st.id, 'out', 0)?.toNodeId === top.id && step(e0, e, '=').status === 'ok',
    '… into a state feeding what the cup’s other leg fed, the same map');
  // numbers: |+⟩ bent round a cap is ⟨+| (real, so transposing changes nothing)
  const n = new DiagramDocument('bend3');
  const c3 = addN(n, NT.CAP, 150, 60), plus = addN(n, NT.STATE, 162, 200, { label: '1' });
  w(n, plus, 0, c3, 1);
  const n0 = DiagramDocument.copyOf(n);
  assert(applyRewrite(n, rulesFor(n, [plus.id]).find(r => r.id === 'bend')).ok && Tensor.equal(contractIR(diagramToIR(n0)).tensor, contractIR(diagramToIR(n)).tensor, 1e-12),
    '|1⟩ round a cap: ⟨1|, the same numbers');
}

log('\n=== O4: The necklace (PQP: beads on a snake) ===');
{
  // f1 → cap → f2 … : a box chain bent by caps and cups; sliding every bead onto one strand keeps the map
  const d = new DiagramDocument('necklace');
  const f1 = addN(d, NT.MORPHISM, 100, 200, { label: 'a' });
  const cap1 = addN(d, NT.CAP, 112, 120);
  const f2 = addN(d, NT.MORPHISM, 124, 200, { label: 'b' });
  const cup1 = addN(d, NT.CUP, 136, 280);
  const f3 = addN(d, NT.MORPHISM, 148, 200, { label: 'c' });
  w(d, f1, 0, cap1, 0);           // a's output into the cap
  w(d, cup1, 0, f2, 0); w(d, f2, 0, cap1, 1);   // b: from the cup, up into the cap
  w(d, cup1, 1, f3, 0);           // c on the cup's other leg, output open
  const before = DiagramDocument.copyOf(d);
  let n = 0;
  for (let k = 0; k < 6; k++) {
    const node = [...d.nodes.values()].find(x => x.type.key === 'morphism' && d.slideOptions(x).length);
    if (!node) break;
    d.slide(node, d.slideOptions(node)[0]); n++;
    assert(step(before, d, '=').status === 'ok', `After slide ${n}: same map`);
  }
}

log('\n=== O5: States and effects ===');
{
  const a = new DiagramDocument('s'); const st = addN(a, NT.STATE, 100, 200, { label: 'ψ' });
  const ef = addN(a, NT.STATE, 100, 100, { label: 'ψ' }); a.flipNode(ef, 'adj');
  assert(ef.type === NT.EFFECT && ef.inputs === 1 && ef.outputs === 0, 'The adjoint of a state is an effect');
  w(a, st, 0, ef, 0);
  const lat = diagramToDirac(a).latex;
  log(`  latex: ${lat}`, 'info');
  assert(/\\langle\s*\\psi\s*\|\s*\\psi\\rangle|\\langle \\psi\|\\psi\\rangle/.test(lat) || lat.includes('\\langle \\psi|'), 'Prints ⟨ψ|ψ⟩');
  // ⟨ψ|ψ⟩ is a positive number for random ψ: compare with |ψ⟩ then ⟨ψ̄| transposed (= ⟨ψ|ψ⟩* = same)
  const b = new DiagramDocument('s2'); const st2 = addN(b, NT.STATE, 100, 200, { label: 'ψ' });
  const ef2 = addN(b, NT.STATE, 100, 100, { label: 'ψ' }); b.flipNode(ef2, 'adj'); b.flipNode(ef2, 'conj');
  w(b, st2, 0, ef2, 0);
  assert(step(a, b, '=').status === 'fail', '⟨ψ|ψ⟩ ≠ ⟨ψ̄|ψ⟩ in general');
}

log('\n=== O6: Orientation survives copies and workbooks ===');
{
  const { d, f } = cupWithBox(false, { v: true, h: true });
  const c = DiagramDocument.copyOf(d);
  assert([...c.nodes.values()].some(n => n.flip.v && n.flip.h), 'copyOf keeps the flip');
  assert(step(d, c, '=').status === 'ok', 'and the map');
  d.pushUndo(); d.flipNode(f, 'conj'); d.undo();
  assert([...d.nodes.values()].find(n => n.type.key === 'morphism').flip.h === true, 'Undo restores the orientation');
}


// ===== THE DOUBLED PICTURE (PQP ch. 6–8) =====

const thickN = (d, type, x, y, o = {}) => { const n = addN(d, type, x, y, o); n.thick = true; return n; };
const dot = (d, x, y, ins, outs) => {   // ins/outs: arrays of 'thin' | 'thick'
  const n = addN(d, NT.DOT, x, y, { inputs: ins.length, outputs: outs.length });
  n.legThick = { in: ins.map(t => t === 'thick'), out: outs.map(t => t === 'thick') };
  return n;
};

log('\n=== Q1: Discarding a doubled pure state gives ⟨ψ|ψ⟩ (Born rule) ===');
{
  const a = new DiagramDocument('q1a');
  const st = thickN(a, NT.STATE, 100, 200, { label: 'ψ' }), ds = addN(a, NT.DISCARD, 100, 110);
  w(a, st, 0, ds, 0);
  const b = new DiagramDocument('q1b');
  const s2 = addN(b, NT.STATE, 100, 200, { label: 'ψ' }), e2 = addN(b, NT.STATE, 100, 110, { label: 'ψ' });
  b.flipNode(e2, 'adj'); w(b, s2, 0, e2, 0);
  assert(step(a, b, '=').status === 'ok', 'ψ̂ then ⏚  =  ⟨ψ|ψ⟩ (random ψ)');
}

log('\n=== Q2: Measurement and encoding (white dots with thin and thick legs) ===');
{
  // measure (thick in, thin out) then delete (thin in, no out)  =  discard
  const a = new DiagramDocument('q2a');
  const m = dot(a, 100, 200, ['thick'], ['thin']), del = dot(a, 100, 120, ['thin'], []);
  w(a, m, 0, del, 0);
  const b = new DiagramDocument('q2b'); addN(b, NT.DISCARD, 100, 160);
  assert(step(a, b, '=').status === 'ok', 'measure, then delete  =  discard');
  // encode (thin in, thick out) then discard  =  delete
  const c = new DiagramDocument('q2c');
  const enc = dot(c, 100, 200, ['thin'], ['thick']), dis = addN(c, NT.DISCARD, 100, 120);
  w(c, enc, 0, dis, 0);
  const dd = new DiagramDocument('q2d'); dot(dd, 100, 160, ['thin'], []);
  assert(step(c, dd, '=').status === 'ok', 'encode, then discard  =  delete');
  // measure then encode  =  decoherence (a white dot, thick to thick)
  const e = new DiagramDocument('q2e');
  const m2 = dot(e, 100, 200, ['thick'], ['thin']), en2 = dot(e, 100, 120, ['thin'], ['thick']);
  w(e, m2, 0, en2, 0);
  const f = new DiagramDocument('q2f'); dot(f, 100, 160, ['thick'], ['thick']);
  assert(step(e, f, '=').status === 'ok', 'measure, then encode  =  decoherence');
  // decoherence is not the identity on a quantum wire
  const g = new DiagramDocument('q2g'); thickN(g, NT.IDENTITY, 100, 160);
  assert(step(f, g, '≈').status === 'fail', '… which is not a plain thick wire');
}

log('\n=== Q3: Doubling ===');
{
  const fuse = (la, lb, lc) => {
    const a = new DiagramDocument('q3a');
    const z1 = thickN(a, NT.Z_SPIDER, 100, 200, { label: la }), z2 = thickN(a, NT.Z_SPIDER, 100, 110, { label: lb });
    w(a, z1, 0, z2, 0);
    const b = new DiagramDocument('q3b'); thickN(b, NT.Z_SPIDER, 100, 150, { label: lc });
    return [a, b];
  };
  assert(step(...fuse('α', 'β', 'α+β'), '=').status === 'ok', 'Doubled spiders fuse: Ẑ(α);Ẑ(β) = Ẑ(α+β)');
  assert(step(...fuse('α', 'β', 'α-β'), '≈').status === 'fail', '… and not to Ẑ(α−β)');
  // a doubled unitary is causal; a general process is not
  const a = new DiagramDocument('q3c');
  const h = thickN(a, NT.HADAMARD, 100, 200), ds = addN(a, NT.DISCARD, 100, 120); w(a, h, 0, ds, 0);
  const b = new DiagramDocument('q3d'); addN(b, NT.DISCARD, 100, 160);
  assert(step(a, b, '=').status === 'ok', 'Ĥ then ⏚  =  ⏚ (a doubled unitary is causal)');
  const c = new DiagramDocument('q3e');
  const phi = thickN(c, NT.MORPHISM, 100, 200, { label: 'Φ' }); phi.process = true;
  const ds2 = addN(c, NT.DISCARD, 100, 120); w(c, phi, 0, ds2, 0);
  assert(step(c, b, '≈').status === 'fail', 'A general process Φ is not causal without assuming it');
  // a pure (doubled) box is f̄ ⊗ f: discarding after it gives Tr(f†f · ) — equal to discard only for isometries
  const d = new DiagramDocument('q3f');
  const fb = thickN(d, NT.MORPHISM, 100, 200, { label: 'f' }), ds3 = addN(d, NT.DISCARD, 100, 120); w(d, fb, 0, ds3, 0);
  assert(step(d, b, '≈').status === 'fail', 'f̂ then ⏚ ≠ ⏚ for a generic f');
}

log('\n=== Q4: Sliding a doubled box round a doubled cup ===');
{
  const d = new DiagramDocument('q4');
  const cup = thickN(d, NT.CUP, 150, 200);
  const f = thickN(d, NT.MORPHISM, 138, 120, { label: 'f' });
  w(d, cup, 0, f, 0);
  const before = DiagramDocument.copyOf(d);
  d.slide(f, d.slideOptions(f)[0]);
  assert(step(before, d, '=').status === 'ok', 'f̂ slides round the thick cup as f̂ᵀ');
}

log('\n=== Q5: Strict typing ===');
{
  const a = new DiagramDocument('q5a');
  const st = thickN(a, NT.STATE, 100, 200, { label: 'ρ' }); st.process = true;
  addN(a, NT.Z_SPIDER, 200, 150);
  const ir = diagramToIR(a);
  assert(!ir.isValid && /thin wires are classical/.test(ir.diagnostics[0].message), 'A thin Z spider in a doubled diagram is an error');
  const b = new DiagramDocument('q5b');
  const ts = thickN(b, NT.STATE, 100, 200, { label: 'ψ' }), thin = addN(b, NT.MORPHISM, 100, 110, { label: 'g' });
  w(b, ts, 0, thin, 0);
  const ir2 = diagramToIR(b);
  assert(!ir2.isValid && /cannot be joined/.test(ir2.diagnostics.map(x => x.message).join()), 'A thick wire into a thin port is an error');
  const c = new DiagramDocument('q5c');
  const ts2 = thickN(c, NT.STATE, 100, 200, { label: 'ψ' }); addN(c, NT.MORPHISM, 200, 110, { label: 'g' });
  assert(diagramToIR(c).isValid, 'A thin box (a classical process) is allowed');
  assert(!!c.generateDirac().familiar && !!c.generateDirac().pqp, 'Dirac generation for a doubled diagram offers both notations');
}

log('\n=== Q6: Thick and leg types survive saving ===');
{
  const d = DocumentStore.add(new DiagramDocument('q6'));
  const m = dot(d, 100, 200, ['thick'], ['thin']); const p2 = thickN(d, NT.MORPHISM, 200, 200, { label: 'Ψ' });
  p2.process = true; p2.inputs = 2; p2.legThick = { in: [true, false], out: [true] };
  const c = DiagramDocument.fromJSON(JSON.parse(JSON.stringify(d.toJSON())));
  const [m2, q2] = [...c.nodes.values()];
  assert(m2.portIsThick('in', 0) && !m2.portIsThick('out', 0), 'White dot leg types restored');
  assert(q2.isMixed() && q2.portIsThick('in', 0) && !q2.portIsThick('in', 1) && q2.portIsThick('out', 0), 'Process leg types restored');
  d.removePort(p2, 'in', 0);
  assert(p2.inputs === 1 && !p2.portIsThick('in', 0), 'Removing a leg keeps the others\' types');
}


// ===== ASSUMPTIONS AND SUMS (phase 3) =====

const stepA = (a, b, rel, assumptions) => checkStep(a.toIR(), b.toIR(), rel, { assumptions });
const proc = (d, x, y, label, ins, outs) => {      // a general process with leg types ('q' thick / 'c' thin)
  const n = addN(d, NT.MORPHISM, x, y, { label, inputs: ins.length, outputs: outs.length });
  n.thick = true; n.process = true;
  n.legThick = { in: ins.map(t => t === 'q'), out: outs.map(t => t === 'q') };
  return n;
};

log('\n=== A1: Sequential composition of causal cq-maps is causal (PQP 8.16) ===');
{
  // D1: Φ (q in → q, c out), Ψ on Φ's quantum output, then ⏚ and delete
  const d1 = new DiagramDocument('a1');
  const phi = proc(d1, 100, 300, 'Φ', ['q'], ['q', 'c']);
  const psi = proc(d1, 88, 200, 'Ψ', ['q'], ['q']);
  const ds = addN(d1, NT.DISCARD, 88, 120), del = dot(d1, 140, 200, ['c'], []);
  w(d1, phi, 0, psi, 0); w(d1, psi, 0, ds, 0); w(d1, phi, 1, del, 0);
  // D2: Ψ discarded away (Ψ causal)
  const d2 = new DiagramDocument('a2');
  const phi2 = proc(d2, 100, 300, 'Φ', ['q'], ['q', 'c']);
  const ds2 = addN(d2, NT.DISCARD, 88, 200), del2 = dot(d2, 140, 200, ['c'], []);
  w(d2, phi2, 0, ds2, 0); w(d2, phi2, 1, del2, 0);
  // D3: Φ discarded away (Φ causal)
  const d3 = new DiagramDocument('a3'); addN(d3, NT.DISCARD, 100, 250);
  const A = { 'Φ': 'causal', 'Ψ': 'causal' };
  assert(stepA(d1, d2, '=', A).status === 'ok', 'D₁ = D₂ assuming Ψ causal');
  assert(stepA(d2, d3, '=', A).status === 'ok', 'D₂ = D₃ assuming Φ causal');
  assert(/assuming Φ causal, Ψ causal|assuming Ψ causal/.test(stepA(d1, d2, '=', A).hint), 'The hint says what was assumed');
  assert(stepA(d1, d2, '=', {}).status === 'fail', 'Without the assumption the step fails');
  assert(stepA(d2, d3, '=', { 'Ψ': 'causal' }).status === 'fail', 'Assuming only Ψ causal is not enough for D₂ = D₃');
}

log('\n=== A2: Unitaries, isometries, normalized states ===');
{
  const chain = (label, ins, outs) => {    // V then V†
    const d = new DiagramDocument('ch');
    const v = addN(d, NT.MORPHISM, 100, 220, { label, inputs: ins, outputs: outs });
    const vd = addN(d, NT.MORPHISM, 100, 120, { label, inputs: ins, outputs: outs }); d.flipNode(vd, 'adj');   // V, flipped: V†
    for (let k = 0; k < outs; k++) w(d, v, k, vd, k);
    return d;
  };
  const wire1 = new DiagramDocument('w'); addN(wire1, NT.IDENTITY, 100, 170);
  assert(stepA(chain('U', 1, 1), wire1, '=', { U: 'unitary' }).status === 'ok', 'U then U† = wire, assuming U unitary');
  assert(stepA(chain('U', 1, 1), wire1, '=', {}).status === 'fail', '… false without the assumption');
  assert(stepA(chain('V', 1, 2), wire1, '=', { V: 'isometry' }).status === 'ok', 'V then V† = wire for an isometry V (1 → 2 wires)');
  const r = stepA(chain('V', 1, 2), wire1, '=', { V: 'unitary' });
  assert(r.status === 'unavailable' && /assumed unitary/.test(r.hint), 'Assuming a non-square box unitary is reported');
  const a = new DiagramDocument('n');
  const st = addN(a, NT.STATE, 100, 200, { label: 'ψ' }), ef = addN(a, NT.STATE, 100, 100, { label: 'ψ' });
  a.flipNode(ef, 'adj'); w(a, st, 0, ef, 0);
  assert(stepA(a, new DiagramDocument('empty'), '=', { 'ψ': 'isometry' }).status === 'ok', '⟨ψ|ψ⟩ = 1 for a normalized ψ');
  // a doubled pure f is causal exactly when f is an isometry
  const b = new DiagramDocument('fh');
  const fb = thickN(b, NT.MORPHISM, 100, 200, { label: 'f' }), d0 = addN(b, NT.DISCARD, 100, 120); w(b, fb, 0, d0, 0);
  const disc = new DiagramDocument('disc'); addN(disc, NT.DISCARD, 100, 160);
  assert(stepA(b, disc, '=', { f: 'causal' }).status === 'ok', 'f̂ then ⏚ = ⏚ assuming f causal (an isometry)');
}

log('\n=== A3: Basis labels and Σ over a basis (PQP 8.14 → 8.6 → 5.37) ===');
{
  const z = new DiagramDocument('b');
  const s0 = addN(z, NT.STATE, 100, 200, { label: '0' }), e1 = addN(z, NT.EFFECT, 100, 100, { label: '1' }); w(z, s0, 0, e1, 0);
  assert(Tensor.equal(diagTensor(z), Tensor.fromRows([[0]])), '⟨1|0⟩ = 0 (basis labels are basis vectors)');
  // D1: measure, then delete
  const d1 = new DiagramDocument('m1');
  const m = dot(d1, 100, 220, ['thick'], ['thin']), del = dot(d1, 100, 140, ['thin'], []); w(d1, m, 0, del, 0);
  // D2: Σ_i measure, then the classical effect i
  const d2 = new DiagramDocument('m2'); d2.sumIndices = ['i'];
  const m2 = dot(d2, 100, 220, ['thick'], ['thin']), ei = addN(d2, NT.EFFECT, 100, 140, { label: 'i' }); w(d2, m2, 0, ei, 0);
  // D3: Σ_i the doubled effect i
  const d3 = new DiagramDocument('m3'); d3.sumIndices = ['i']; thickN(d3, NT.EFFECT, 100, 180, { label: 'i' });
  // D4: discard
  const d4 = new DiagramDocument('m4'); addN(d4, NT.DISCARD, 100, 180);
  assert(stepA(d1, d2, '=').status === 'ok', 'delete = Σᵢ ⟨i|  (8.14)');
  assert(stepA(d2, d3, '=').status === 'ok', 'Σᵢ ⟨i| after measuring = Σᵢ doubled ⟨i|  (8.6)');
  assert(stepA(d3, d4, '=').status === 'ok', 'Σᵢ doubled ⟨i| = ⏚  (5.37)');
  const d3wrong = DiagramDocument.copyOf(d3); d3wrong.sumIndices = [];
  assert(stepA(d3wrong, d4, '≈').status === 'fail', 'Without the Σ, a single doubled ⟨i| is not the discard');
  // Σ_i |i⟩⟨i| = identity
  const r = new DiagramDocument('res'); r.sumIndices = ['i'];
  addN(r, NT.EFFECT, 100, 220, { label: 'i' }); addN(r, NT.STATE, 100, 120, { label: 'i' });
  const id = new DiagramDocument('id'); addN(id, NT.IDENTITY, 100, 170);
  assert(stepA(r, id, '=').status === 'ok', 'Σᵢ |i⟩⟨i| = the identity (resolution of the identity)');
  const c = DiagramDocument.copyOf(r);
  assert(c.sumIndices.join() === 'i', 'Σ survives copying (and so saving)');
}

log('\n=== A4: Proofs carry their assumptions ===');
{
  const p = DocumentStore.add(new ProofDocument('Causal'));
  const d1 = new DiagramDocument('p1');
  const f = proc(d1, 100, 200, 'Φ', ['q'], ['q']), ds = addN(d1, NT.DISCARD, 100, 120); w(d1, f, 0, ds, 0);
  const d2 = new DiagramDocument('p2'); addN(d2, NT.DISCARD, 100, 160);
  p.insertDiagram(d1); p.insertDiagram(d2); p.setRelation(1, '=');
  assert(p.checkAll().status === 'fail', 'Unassumed: fails');
  assert(p.symbols().join() === 'Φ', 'The proof knows its symbols: Φ');
  p.setAssumption('Φ', 'causal');
  assert(p.checkAll().status === 'ok', 'Assume Φ causal: checks');
  p.undo();
  assert(!p.assumptions['Φ'] && p.checkAll().status === 'fail', 'Undo drops the assumption');
  p.redo();
  const q = ProofDocument.fromJSON(JSON.parse(JSON.stringify(p.toJSON())), new Map(p.steps.map(s => [s.diagram.id, s.diagram])));
  assert(q.assumptions['Φ'] === 'causal', 'Assumptions are saved with the proof');
}


log('\n=== G1: Copying a fragment ===');
{
  const d = new DiagramDocument('chain');
  const psi = addN(d, NT.STATE, 100, 300, { label: 'ψ' });
  const g = addN(d, NT.MORPHISM, 100, 200, { label: 'g' });
  const f = addN(d, NT.MORPHISM, 100, 100, { label: 'f' });
  w(d, psi, 0, g, 0); w(d, g, 0, f, 0);
  const fr = copyFragment(d, [g.id, f.id]);
  assert(fr.nodes.length === 2 && fr.wires.length === 1, 'f∘g: two nodes and the wire between them');
  assert(fr.inputs.length === 1 && fr.outputs.length === 1, 'Its legs: the wire from ψ and the open output → 1 input, 1 output');
  assert(Math.abs(fr.nodes[0].y + fr.nodes[1].y) < 1e-9, 'Positions are relative to the fragment’s center');
  const e = new DiagramDocument('target');
  const added = pasteFragment(e, fr, 500, 500);
  assert(e.nodes.size === 2 && e.wires.length === 1, 'Paste: nodes and internal wire arrive');
  assert(added.every(n => !d.nodes.has(n.id)), 'Pasted nodes get fresh ids');
  assert(added.some(n => n.label === 'g' && n.y === 550) && added.some(n => n.label === 'f' && n.y === 450), 'Pasted centered on the given point');
  const again = pasteFragment(e, fr, 0, 0);
  assert(e.nodes.size === 4 && again.every(n => !added.includes(n)), 'Pasting twice gives two independent copies');
  assert(copyFragment(d, []) === null, 'Copying nothing gives nothing');
}

log('\n=== G2: Replacing a region (the rewrite gesture) ===');
{
  // ψ → f → g → (open)   ;   replace {f, g} by h
  const d = new DiagramDocument('r');
  const psi = addN(d, NT.STATE, 100, 300, { label: 'ψ' });
  const f = addN(d, NT.MORPHISM, 100, 200, { label: 'f' });
  const g = addN(d, NT.MORPHISM, 100, 100, { label: 'g' });
  w(d, psi, 0, f, 0); w(d, f, 0, g, 0);
  const src = new DiagramDocument('h'); const h = addN(src, NT.MORPHISM, 0, 0, { label: 'h' });
  const fr = copyFragment(src, [h.id]);
  assert(fits(d, [f.id, g.id], fr).ok, 'h (1 in, 1 out) fits the region g∘f (1 in, 1 out)');
  replaceRegion(d, [f.id, g.id], fr);
  const labels = [...d.nodes.values()].map(n => n.label).sort().join();
  assert(labels === 'h,ψ', 'The region is gone, h is in its place');
  const nh = [...d.nodes.values()].find(n => n.label === 'h');
  assert(d.wires.length === 1 && d.wires[0].fromNodeId === psi.id && d.wires[0].toNodeId === nh.id, 'ψ is wired into h');
  assert(Math.abs(nh.y - 150) < 1e-9, 'h sits where the region was');
  // A 2-output piece doesn't fit a 1-output region
  const two = new DiagramDocument('two'); const t = addN(two, NT.MORPHISM, 0, 0, { label: 't', inputs: 1, outputs: 2 });
  const ft = fits(d, [nh.id], copyFragment(two, [t.id]));
  assert(!ft.ok && /1 output/.test(ft.why) && /2 outputs/.test(ft.why), `Mismatch explained: "${ft.why}"`);
}

log('\n=== G3: Spider fusion by replacement ===');
{
  const d = new DiagramDocument('fuse');
  const a = addN(d, NT.Z_SPIDER, 100, 200, { label: 'α', inputs: 1, outputs: 1 });
  const b = addN(d, NT.Z_SPIDER, 100, 100, { label: 'β', inputs: 1, outputs: 2 });
  w(d, a, 0, b, 0);
  const before = DiagramDocument.copyOf(d);
  const src = new DiagramDocument('s'); const s = addN(src, NT.Z_SPIDER, 0, 0, { label: 'α+β', inputs: 0, outputs: 0 });
  const fr = copyFragment(src, [s.id]);
  assert(fits(d, [a.id, b.id], fr).ok, 'A lone spider fits any region (its legs are interchangeable)');
  replaceRegion(d, [a.id, b.id], fr);
  const z = [...d.nodes.values()][0];
  assert(d.nodes.size === 1 && z.inputs === 1 && z.outputs === 2, 'It takes the region’s legs: 1 in, 2 out');
  assert(checkStep(before.toIR(), d.toIR(), '=').status === 'ok', 'Z(α);Z(β) = Z(α+β) — the rewrite checks');
  // Thick region, thin spider: refused
  const q = new DiagramDocument('q'); const qa = addN(q, NT.Z_SPIDER, 0, 0, { inputs: 1, outputs: 1 }); qa.thick = true;
  assert(!fits(q, [qa.id], fr).ok, 'A thin spider can’t replace a doubled one');
}

log('\n=== G4: Outside spiders keep their legs ===');
{
  const d = new DiagramDocument('legs');
  const s = addN(d, NT.Z_SPIDER, 100, 300, { inputs: 0, outputs: 2 });
  const a = addN(d, NT.MORPHISM, 60, 200, { label: 'a' });
  const b = addN(d, NT.MORPHISM, 140, 200, { label: 'b' });
  w(d, s, 0, a, 0); w(d, s, 1, b, 0);
  const src = new DiagramDocument('c'); const c = addN(src, NT.MORPHISM, 0, 0, { label: 'c' });
  replaceRegion(d, [a.id], copyFragment(src, [c.id]));
  const nc = [...d.nodes.values()].find(n => n.label === 'c');
  assert(s.outputs === 2, 'The spider still has both legs');
  assert(d.wires.some(x => x.fromNodeId === s.id && x.fromPort === 0 && x.toNodeId === nc.id), 'Leg 0 now feeds c');
  assert(d.wires.some(x => x.fromNodeId === s.id && x.fromPort === 1 && x.toNodeId === b.id), 'Leg 1 still feeds b');
  const bd = regionBoundary(d, [nc.id, b.id]);
  assert(bd.in.length === 2 && bd.in[0].nodeId === nc.id, 'Region legs read left to right');
}

log('\n=== G5: Plugging in ===');
{
  const d = new DiagramDocument('plug');
  const a = addN(d, NT.MORPHISM, 100, 200, { label: 'a' });
  const b = addN(d, NT.MORPHISM, 100, 100, { label: 'b' });
  const gap = b.getInputPort(0).y - a.getOutputPort(0).y;
  b.y -= gap - 5;                                   // b's input 5 units above a's output
  let c = plugCandidates(d, [b.id], 18);
  assert(c.length === 1 && c[0].from.nodeId === a.id && c[0].to.nodeId === b.id, 'a’s free output plugs into b’s input');
  b.y -= 100;
  assert(plugCandidates(d, [b.id], 18).length === 0, 'Too far: nothing');
  b.y += 100; b.thick = true;
  assert(plugCandidates(d, [b.id], 18).length === 0, 'Thick and thin don’t plug together');
  b.thick = false; w(d, a, 0, b, 0);
  assert(plugCandidates(d, [b.id], 18).length === 0, 'Ports already wired are not candidates');
}


log('\n=== M1: Measurement in circuits (the doubled picture) ===');
{
  const mkC = (n, f) => { const c = new CircuitDocument('m', n); f(c); return c; };
  const chan = c => contractIR(c.toIR()).tensor;
  const same = (A, B) => A && B && A.rows === B.rows && A.cols === B.cols && Tensor.equal(A, B, 1e-9);
  const m1 = mkC(1, c => c.setCell(0, 0, { gate: 'measure' }));
  assert(m1.isMixed() && m1.toIR().diagnostics.every(d => d.severity !== 'error'), 'A measuring circuit is a quantum process, well-typed');
  assert(same(chan(m1), Tensor.fromRows([[1, 0, 0, 0], [0, 0, 0, 1]].map(r => r.map(v => [v, 0])))),
    'Measuring a qubit: the white dot δ — thick (a, b) in, thin c out, a = b = c');
  const d = m1.doubledDiagram();
  const kinds = [...d.nodes.values()].map(n => n.type.key);
  assert(kinds.includes('dot'), 'Drawn with a white dot');
  const hm = mkC(1, c => { c.setInput(0, '0'); c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'measure' }); });
  const p = chan(hm);
  assert(p.rows === 2 && p.cols === 1 && Math.abs(p.get(0, 0)[0] - 0.5) < 1e-9 && Math.abs(p.get(1, 0)[0] - 0.5) < 1e-9,
    '|0⟩, H, measure: outcomes 0 and 1 with probability ½ each (Born rule)');
  const hd = [...hm.doubledDiagram().nodes.values()];
  assert(hd.filter(n => n.type.key !== 'dot').every(n => n.thick), 'Every quantum generator is doubled (thick)');
  for (const [name, build] of [
    ['classically controlled X', c => { c.setCell(0, 0, { gate: 'measure' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' }); }],
    ['classically controlled Z', c => { c.setCell(0, 0, { gate: 'measure' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'Z' }); }],
    ['classically controlled H (doubled box, copy discarded)', c => { c.setCell(0, 0, { gate: 'measure' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'H' }); }],
    ['classical anti-control', c => { c.setCell(0, 0, { gate: 'measure' }); c.setCell(1, 0, { gate: 'actrl' }); c.setCell(1, 1, { gate: 'X' }); }],
    ['Bell state, then measure one half', c => { c.setInput(0, '0'); c.setInput(1, '0'); c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' }); c.setCell(2, 0, { gate: 'measure' }); }],
    ['discarded output', c => { c.setCell(0, 0, { gate: 'H' }); c.setOutput(1, 'discard'); }],
    ['classical outputs 1 and ⏚', c => { c.setCell(0, 0, { gate: 'measure' }); c.setCell(0, 1, { gate: 'measure' }); c.setOutput(0, '1'); c.setOutput(1, 'discard'); }],
  ]) {
    const c = mkC(2, build);
    assert(same(chan(c), circuitChannel(c)), `${name}: diagram = density-operator reference`);
  }
}

log('\n=== M1b: Rotations R_y(θ) and channels of chosen strength ===');
{
  const same = (A, B) => A && B && A.rows === B.rows && A.cols === B.cols && Tensor.equal(A, B, 1e-9);
  const ry = new CircuitDocument('ry', 1);
  ry.setCell(0, 0, { gate: 'RY', param: 'π/2' });
  const s = Math.SQRT1_2;
  assert(same(circuitTensor(ry), Tensor.fromRows([[s, -s], [s, s]])), 'R_y(π/2) = [[1, −1], [1, 1]]/√2');
  assert(same(contractIR(ry.toIR()).tensor, circuitTensor(ry)), 'R_y(θ) is drawn as one box with its matrix');
  ry.setCell(0, 0, { gate: 'RY', param: '1.2' });
  assert(Math.abs(circuitTensor(ry).get(1, 0)[0] - Math.sin(0.6)) < 1e-12, 'A decimal angle is in radians: R_y(1.2) has sin 0.6 below the diagonal');
  assert(/R_y\(1\.2\)/.test(circuitToDirac(ry).latex || ''), 'The Dirac form writes R_y(1.2)');
  ry.setCell(0, 0, { gate: 'RY', param: 'θ' });
  assert(circuitTensor(ry) === null, 'A symbolic angle has no numbers');
  // Amplitude damping (γ = sin²(θ/2)): the system controls R_y(θ) on an environment in |0⟩, which hands the
  // excitation back with a CNOT, and is discarded. Its Kraus form: K₀ = diag(1, √(1−γ)), K₁ = √γ |0⟩⟨1|.
  for (const [param, g] of [['π/3', 1 / 4], ['π/2', 1 / 2], ['1.2', Math.sin(0.6) ** 2]]) {
    const c = new CircuitDocument('ad', 2);
    c.setInput(1, '0');
    c.setCell(0, 0, { gate: 'ctrl' }); c.setCell(0, 1, { gate: 'RY', param });
    c.setCell(1, 1, { gate: 'ctrl' }); c.setCell(1, 0, { gate: 'X' });
    c.setOutput(1, 'discard');
    const K = [[[1, 0], [0, Math.sqrt(1 - g)]], [[0, Math.sqrt(g)], [0, 0]]];
    const M = Tensor.zeros(4, 4);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let r = 0; r < 2; r++) for (let cc = 0; cc < 2; cc++) {
      let v = 0; for (const k of K) v += k[r][b] * k[cc][a];
      M.set(cc * 2 + r, a * 2 + b, [v, 0]);
    }
    assert(same(circuitChannel(c), M), `Amplitude damping with θ = ${param}: the dilation is the Kraus form, γ = ${g.toFixed(4)}`);
    assert(same(contractIR(c.toIR()).tensor, M), `…and so is its doubled diagram (θ = ${param})`);
  }
}

log('\n=== M1d: The Choi matrix of a process ===');
{
  const R = rows => Tensor.fromRows(rows.map(r => r.map(v => [v, 0])));
  const same = (A, B) => A && B && A.rows === B.rows && A.cols === B.cols && Tensor.equal(A, B, 1e-9);
  const one = { in: ['q'], out: ['q'] };
  const chan = c => contractIR(c.toIR()).tensor;
  // the identity channel: Λ = |Φ⁺⟩⟨Φ⁺| (unnormalized), rank 1
  const id = choiOf(Tensor.identity(4), one);
  assert(same(id, R([[1, 0, 0, 1], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 1]])), 'The identity channel’s Choi matrix is |Φ⁺⟩⟨Φ⁺| = Σᵢⱼ |ii⟩⟨jj|');
  assert(matRank(id) === 1, '…of rank 1: one Kraus operator');
  // amplitude damping with γ = ¼, from its dilation (a controlled R_y(π/3), then a CNOT back)
  const ad = new CircuitDocument('ad', 2);
  ad.setInput(1, '0');
  ad.setCell(0, 0, { gate: 'ctrl' }); ad.setCell(0, 1, { gate: 'RY', param: 'π/3' });
  ad.setCell(1, 1, { gate: 'ctrl' }); ad.setCell(1, 0, { gate: 'X' }); ad.setOutput(1, 'discard');
  const g = 1 / 4, Lad = choiOf(chan(ad), one);
  assert(same(Lad, R([[1, 0, 0, Math.sqrt(1 - g)], [0, 0, 0, 0], [0, 0, g, 0], [Math.sqrt(1 - g), 0, 0, 1 - g]])),
    'Amplitude damping (γ = ¼): Λ = [[1, 0, 0, √(1−γ)], [0, 0, 0, 0], [0, 0, γ, 0], [√(1−γ), 0, 0, 1−γ]] in |i r⟩ order');
  assert(matRank(Lad) === 2 && hermitianEigenvalues(Lad).every(x => x > -1e-9), '…positive, of rank 2: two Kraus operators');
  // the trace over the output is the identity on the input exactly when the process is causal
  const trOut = L => R([0, 1].map(i => [0, 1].map(j => L.get(2 * i, 2 * j)[0] + L.get(2 * i + 1, 2 * j + 1)[0])));
  assert(same(trOut(Lad), Tensor.identity(2)), 'Tr over the output of Λ is 1 on the input: causal (trace-preserving)');
  // full dephasing (the white dot): Λ = |00⟩⟨00| + |11⟩⟨11|
  const deph = new CircuitDocument('deph', 2);
  deph.setInput(1, '0'); deph.setCell(0, 0, { gate: 'ctrl' }); deph.setCell(0, 1, { gate: 'X' }); deph.setOutput(1, 'discard');
  assert(same(choiOf(chan(deph), one), R([[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 1]])), 'Decoherence: Λ = |00⟩⟨00| + |11⟩⟨11|');
  // the transpose map ρ ↦ ρᵀ is not completely positive: its Choi matrix is the swap, eigenvalue −1
  const S = Tensor.zeros(4, 4);
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) S.set(b * 2 + a, a * 2 + b, [1, 0]);   // |b⟩⟨a| ↦ |a⟩⟨b|
  const Lt = choiOf(S, one);
  assert(same(Lt, R([[1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1]])) && hermitianEigenvalues(Lt).some(x => x < -0.5),
    'The transpose map’s Choi matrix is the swap, with eigenvalue −1: not completely positive');
  // two wires in, one out: Λ is 8 × 8, input bits first
  const two = choiOf(Tensor.zeros(4, 16), { in: ['q', 'q'], out: ['q'] });
  assert(two.rows === 8 && two.cols === 8, 'Two qubits in, one out: Λ is 8 × 8');
}

log('\n=== M1e: Strong complementarity (sc) and Euler decomposition (eu) ===');
{
  const of = (d, k) => [...d.nodes.values()].filter(n => n.type.key === k);
  const apply = (d, nodes, id) => { const r = rulesFor(d, nodes.map(n => n.id)).find(x => x.id === id); return r ? applyRewrite(d, r) : { ok: false, why: `${id} does not apply` }; };
  const tensorOf = d => contractIR(diagramToIR(d)).tensor;
  // a CNOT: a Z spider (control) joined by one wire to an X spider (target), with open legs
  const cnot = (zBelow = true) => {
    const d = new DiagramDocument('cnot');
    const z = addN(d, NT.Z_SPIDER, 150, 250, { inputs: 1, outputs: 2 }), x = addN(d, NT.X_SPIDER, 250, 250, { inputs: 2, outputs: 1 });
    if (zBelow) w(d, z, 1, x, 1); else { z.inputs = 2; z.outputs = 1; x.inputs = 1; x.outputs = 2; w(d, x, 1, z, 1); }
    return { d, z, x };
  };
  for (const zBelow of [true, false]) {
    const { d, z, x } = cnot(zBelow), before = tensorOf(d);
    const r = apply(d, [z, x], 'bialgebra');
    assert(r.ok, `(sc) applies to a phase-free Z and X spider joined by one wire (${zBelow ? 'Z → X' : 'X → Z'})`);
    const kind = id => d.nodes.get(id).type.key, bip = d.wires.filter(w => new Set([kind(w.fromNodeId), kind(w.toNodeId)]).size === 2 && [kind(w.fromNodeId), kind(w.toNodeId)].every(k => /spider/.test(k)));
    assert(of(d, 'x-spider').length === 2 && of(d, 'z-spider').length === 2 && bip.length === 4,
      '…giving two X spiders and two Z spiders, each X joined to each Z (a 2 × 2 complete bipartite graph)');
    const after = tensorOf(d);
    // the same map up to a non-zero number (the check that made the step kept it)
    const k = before.d.findIndex(z => C.abs(z) > 1e-9), lam = C.div(after.d[k], before.d[k]);
    assert(!C.isZero(lam) && Tensor.equal(after, Tensor.scale(lam, before), 1e-9), `…the same map up to the number ${C.str(lam)}`);
  }
  // and back: the 2 × 2 bipartite graph of a CNOT's (sc) into one Z and one X spider again
  {
    const { d, z, x } = cnot(true), before = tensorOf(d);
    apply(d, [z, x], 'bialgebra');
    const four = [...of(d, 'x-spider'), ...of(d, 'z-spider')];
    const r = rulesFor(d, four.map(n => n.id)).find(q => q.id === 'bialgebra');
    assert(r && r.name === 'Strong complementarity (back to two spiders)', '(sc) backwards is offered on the complete bipartite graph');
    const res = applyRewrite(d, r);
    const after = tensorOf(d), k = before.d.findIndex(v => C.abs(v) > 1e-9), lam = C.div(after.d[k], before.d[k]);
    assert(res.ok && of(d, 'z-spider').length === 1 && of(d, 'x-spider').length === 1 && Tensor.equal(after, Tensor.scale(lam, before), 1e-9),
      '…giving one Z and one X spider joined by one wire: the CNOT again (up to a number)');
    assert(!rulesFor(d, [...of(d, 'x-spider'), ...of(d, 'z-spider'), ...of(d, 'scalar')].map(n => n.id)).some(q => q.id === 'bialgebra' && q.ctx.back), '…not offered when the selection is not a bipartite graph');
  }
  // GHZ-like: a Z state with three legs, one into an X spider with two more outputs — the bipartite graph is 2 × 2 again
  const d2 = new DiagramDocument('sc2');
  const z2 = addN(d2, NT.Z_SPIDER, 200, 300, { inputs: 0, outputs: 3 }), x2 = addN(d2, NT.X_SPIDER, 260, 220, { inputs: 1, outputs: 2 });
  w(d2, z2, 2, x2, 0);
  assert(apply(d2, [z2, x2], 'bialgebra').ok, '(sc) with open legs only (a state into a spider)');
  const ph = new DiagramDocument('sc3');
  const z3 = addN(ph, NT.Z_SPIDER, 150, 250, { inputs: 1, outputs: 2, label: 'π/2' }), x3 = addN(ph, NT.X_SPIDER, 250, 250, { inputs: 2, outputs: 1 });
  w(ph, z3, 1, x3, 1);
  assert(!rulesFor(ph, [z3.id, x3.id]).some(r => r.id === 'bialgebra'), '…but not with a phase on a spider');
  // Euler: H → Z(π/2) X(π/2) Z(π/2), then back to H
  const e = new DiagramDocument('eu');
  const i0 = addN(e, NT.IDENTITY, 200, 330), h = addN(e, NT.HADAMARD, 200, 250), o0 = addN(e, NT.IDENTITY, 200, 170);
  w(e, i0, 0, h, 0); w(e, h, 0, o0, 0);
  const H = tensorOf(e);
  let r = apply(e, [h], 'euler');
  const sp = [...of(e, 'z-spider'), ...of(e, 'x-spider')];
  assert(r.ok && r.relation === '=' && sp.length === 3 && sp.every(n => n.label === 'π/2') && of(e, 'hadamard').length === 0,
    '(eu) H becomes Z(π/2) X(π/2) Z(π/2), with the number that makes it exact');
  assert(Tensor.equal(tensorOf(e), H, 1e-9), '…the same matrix as H');
  r = apply(e, sp, 'euler');
  assert(r.ok && of(e, 'hadamard').length === 1 && of(e, 'z-spider').length === 0, '…and the three spiders back into H');
  assert(ruleById('bialgebra').pqs === 'sc' && ruleById('euler').pqs === 'eu' && ruleById('fuse').pqs === 'sp', 'PQS’s rule names: (sc), (eu), (sp)…');
}

log('\n=== M1f: Boolean View — parity matrices, phase polynomials, truth tables (PQS §4.1, §7.1) ===');
{
  const circ = (n, cells) => { const c = new CircuitDocument('b', n); c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } }); return c; };
  const eqM = (A, B) => JSON.stringify(A) === JSON.stringify(B);
  let a = booleanOf(circ(2, [[0, 0, 'ctrl'], [0, 1, 'X']]));
  assert(eqM(a.affine.A, [[1, 0], [1, 1]]) && a.affine.isCNOT && a.phase.terms.length === 0, 'CNOT (control q0): parity matrix [[1,0],[1,1]] — y₁ = x₀ ⊕ x₁');
  a = booleanOf(circ(2, [[0, 0, 'ctrl'], [0, 1, 'X'], [1, 1, 'ctrl'], [1, 0, 'X'], [2, 0, 'ctrl'], [2, 1, 'X']]));
  assert(eqM(a.affine.A, [[0, 1], [1, 0]]), 'Three CNOTs: the parity matrix of a swap');
  assert(eqM(booleanOf(circ(2, [[0, 0, 'swap'], [0, 1, 'swap']])).affine.A, [[0, 1], [1, 0]]), '…the same as the swap gate’s');
  a = booleanOf(circ(2, [[0, 0, 'X']]));
  assert(eqM(a.affine.b, [1, 0]) && !a.affine.isCNOT, 'X on q0: affine, b = (1, 0)');
  a = booleanOf(circ(1, [[0, 0, 'T']]));
  assert(a.phase.terms.length === 1 && a.phase.terms[0].phase.equals(new Phase(1, 4)), 'T: φ(x) = π/4 · x₀');
  a = booleanOf(circ(2, [[0, 0, 'ctrl'], [0, 1, 'Z']]));
  const byMask = new Map(a.phase.terms.map(t => [t.mask, t.phase]));
  assert(byMask.get(1).equals(new Phase(1, 2)) && byMask.get(2).equals(new Phase(1, 2)) && byMask.get(3).equals(new Phase(3, 2)),
    'CZ: φ = π/2 x₀ + π/2 x₁ − π/2 (x₀ ⊕ x₁), as x·y = ½(x + y − x⊕y) (PQS (10.4))');
  a = booleanOf(circ(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'X']]));
  assert(!a.affine && a.table.find(r => r.x === 3).y === 7 && a.table.find(r => r.x === 7).y === 3 && a.table.filter(r => r.x !== r.y).length === 2,
    'Toffoli: not affine; its truth table swaps 110 and 111 (x₀ = x₁ = 1)');
  assert(/H on qubit 0/.test(booleanOf(circ(1, [[0, 0, 'H']])).why), 'H is not classical, and is named');
  assert(booleanOf(circ(1, [[0, 0, 'P', 'α']])).symbolic, 'A symbolic phase: the phase polynomial is not written out');
  // property: on random circuits of X, CNOT, swaps and (controlled) phases, A x ⊕ b and φ(x) agree with the truth table
  let seed = 7; const rnd = k => (seed = (seed * 1103515245 + 12345) % 2147483648) % k;
  const PH = ['Z', 'S', 'Sdg', 'T', 'Tdg'];
  let agree = true, synthOk = true;
  for (let trial = 0; trial < 40; trial++) {
    const n = 2 + rnd(3), cells = [];
    for (let t = 0; t < 8; t++) {
      const kind = rnd(4), q = rnd(n), c = (q + 1 + rnd(n - 1)) % n;
      if (kind === 0) cells.push([t, q, 'X']);
      else if (kind === 1) cells.push([t, c, rnd(2) ? 'ctrl' : 'actrl'], [t, q, 'X']);
      else if (kind === 2) cells.push([t, q, 'swap'], [t, c, 'swap']);
      else { if (rnd(2)) cells.push([t, c, rnd(2) ? 'ctrl' : 'actrl']); cells.push([t, q, PH[rnd(PH.length)]]); }
    }
    const r = booleanOf(circ(n, cells));
    for (const row of r.table) {
      let y = 0;
      r.affine.A.forEach((Ar, i) => { let v = r.affine.b[i]; Ar.forEach((x, j) => { v ^= x & ((row.x >> j) & 1); }); y |= v << i; });
      let ph = r.phase.constant;
      for (const t of r.phase.terms) { let p = 0, m = t.mask & row.x; while (m) { p ^= m & 1; m >>= 1; } if (p) ph = ph.add(t.phase); }
      if (y !== row.y || !ph.mod2().equals(row.phase)) agree = false;
    }
    const s2 = synthCNOT(r.affine.A, r.affine.b);
    const back = booleanOf(circ(n, s2.columns.flatMap((col, t) => col.map((c, q) => c && [t, q, c.gate]).filter(Boolean))));
    if (!eqM(back.affine.A, r.affine.A) || !eqM(back.affine.b, r.affine.b)) synthOk = false;
  }
  assert(agree, 'On 40 random circuits: A x ⊕ b and e^{iφ(x)} agree with the truth table, for every x');
  assert(synthOk, '…and Gaussian elimination gives back a CNOT circuit with the same parity matrix (and X gates for b)');
  assert(synthCNOT([[1, 1], [1, 1]]).why, 'A parity matrix that is not invertible has no circuit');
}

log('\n=== M1g: Optimizer — simplify as a ZX-diagram, extract a circuit (PQS §3.4, ch. 5) ===');
{
  const C2 = (n, cols) => ({ nQubits: n, inputs: Array(n).fill('open'), outputs: Array(n).fill('open'), columns: cols });
  const g = (gate, param) => (param ? { gate, param } : { gate });
  const sameMap = (a, b) => { const A = circuitTensor(a), B = circuitTensor(b); return A && B && Tensor.equalUpToPhase(A, B, 1e-8).equal; };
  // random Clifford+T circuits with CNOTs, CZs and Toffolis: the extracted circuit is the same map, up to a global phase
  let seed = 11; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % k; };
  const G1 = ['H', 'S', 'T', 'Tdg', 'Z', 'X', 'Sdg', 'Y'];
  let all = 0, same = 0, before = 0, after = 0, tb = 0, ta = 0;
  for (let trial = 0; trial < 40; trial++) {
    const n = 2 + rnd(3), cols = [];
    for (let t = 0; t < 4 + rnd(14); t++) {
      const c = Array(n).fill(null), k = rnd(6), q = rnd(n), r = (q + 1 + rnd(n - 1)) % n;
      if (k < 3) c[q] = g(G1[rnd(G1.length)]);
      else if (k === 3) { c[r] = g(rnd(4) ? 'ctrl' : 'actrl'); c[q] = g('X'); }
      else if (k === 4) { c[r] = g('ctrl'); c[q] = g(rnd(2) ? 'Z' : 'T'); }
      else { const s = [0, 1, 2, 3].slice(0, n).find(x => x !== q && x !== r); if (s !== undefined) { c[r] = g('ctrl'); c[s] = g('ctrl'); c[q] = g('X'); } else c[q] = g('H'); }
      cols.push(c);
    }
    const circ = C2(n, cols), res = zxOptimise(circ);
    all++;
    if (!res.why && sameMap(circ, C2(n, gatesToColumns(res.gates, n)))) same++;
    if (!res.why) { before += res.before.total; after += res.after.total; tb += res.before.nonClifford; ta += res.after.nonClifford; }
  }
  assert(same === all, `40 random Clifford+T circuits (with CNOT, CZ, controlled T, Toffoli): every extracted circuit is the same map up to a global phase (${same}/${all})`);
  assert(after < before && ta <= tb, `…and smaller: ${before} gates → ${after}; non-Clifford phases ${tb} → ${ta} (never more)`);
  // Extraction's Gauss–Jordan step must leave input spiders' rows alone (a plain wire to an input is not in the matrix):
  // with seed 7, circuit 280 was refused ("no gflow") before that was fixed
  seed = 7; let refused = 0, wrong = 0;
  for (let trial = 0; trial < 300; trial++) {
    const n = 2 + rnd(3), cols = [];
    for (let t = 0; t < 4 + rnd(18); t++) {
      const c = Array(n).fill(null), k = rnd(6), q = rnd(n), r = (q + 1 + rnd(n - 1)) % n;
      if (k < 3) c[q] = g(G1[rnd(G1.length)]);
      else if (k === 3) { c[r] = g(rnd(4) ? 'ctrl' : 'actrl'); c[q] = g('X'); }
      else if (k === 4) { c[r] = g('ctrl'); c[q] = g(rnd(2) ? 'Z' : 'T'); }
      else { const s = [0, 1, 2, 3].slice(0, n).find(x => x !== q && x !== r); if (s !== undefined) { c[r] = g('ctrl'); c[s] = g('ctrl'); c[q] = g('X'); } else c[q] = g('H'); }
      cols.push(c);
    }
    const circ = C2(n, cols), res = zxOptimise(circ);
    if (res.why) refused++; else if (!sameMap(circ, C2(n, gatesToColumns(res.gates, n)))) wrong++;
  }
  assert(!refused && !wrong, `300 more random circuits: none refused, none wrong (refused ${refused}, wrong ${wrong})`);
  // what it reads
  const tof = zxOptimise(C2(3, [[g('ctrl'), g('ctrl'), g('X')]]));
  assert(tof.before.t === 7, 'A Toffoli is read as Clifford+T with seven T gates');
  const swap3 = zxOptimise(C2(2, [[g('ctrl'), g('X')], [g('X'), g('ctrl')], [g('ctrl'), g('X')]]));
  assert(swap3.gates.every(x => x.g === 'CNOT' || x.g === 'SWAP') && sameMap(C2(2, [[g('swap'), g('swap')]]), C2(2, gatesToColumns(swap3.gates, 2))), 'Three CNOTs come back as CNOTs (or a swap): the same map as a swap');
  const tt = zxOptimise(C2(1, [[g('T')], [g('T')]]));
  assert(tt.gates.length === 1 && tt.gates[0].phase.equals(new Phase(1, 2)) && tt.after.t === 0, 'T·T fuses into one Z(π/2) = S: T-count 2 → 0');
  assert(/measures/.test(zxOptimise(C2(1, [[g('measure')]])).why), 'A measurement is refused, with a reason');
  assert(/symbol/.test(zxOptimise(C2(1, [[g('P', 'α')]])).why), '…and so is a symbolic phase');
  assert(/controls/.test(zxOptimise(C2(4, [[g('ctrl'), g('ctrl'), g('ctrl'), g('X')]])).why), '…and a gate with three controls');
  const lc = zxOptimise(C2(2, [[g('H'), g('H')], [g('ctrl'), g('Z')], [g('S'), g('S')], [g('ctrl'), g('Z')], [g('H'), g('H')]]), { level: 'clifford' });
  assert(!lc.why && sameMap(C2(2, [[g('H'), g('H')], [g('ctrl'), g('Z')], [g('S'), g('S')], [g('ctrl'), g('Z')], [g('H'), g('H')]]), C2(2, gatesToColumns(lc.gates, 2))), 'Clifford simplification (local complementation, pivoting) keeps the map');
}

log('\n=== M1h: Stabilizer View — tableaux and stabilizer states (PQS ch. 6) ===');
{
  const pauliMatrix = P => {
    const X = Tensor.fromRows([[0, 1], [1, 0]]), Zm = Tensor.fromRows([[1, 0], [0, -1]]);
    let M = null;
    P.x.forEach((x, q) => { let m = Tensor.identity(2); if (x) m = X; if (P.z[q]) m = Tensor.mul(m, Zm); M = M ? Tensor.kron(M, m) : m; });
    return Tensor.scale([[1, 0], [0, 1], [-1, 0], [0, -1]][P.e], M);
  };
  let seed = 5; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % k; };
  const G1 = ['H', 'S', 'Sdg', 'X', 'Y', 'Z'];
  let ok = 0;
  for (let trial = 0; trial < 40; trial++) {
    const n = 1 + rnd(3), cols = [];
    for (let t = 0; t < 2 + rnd(10); t++) {
      const c = Array(n).fill(null), q = rnd(n);
      if (rnd(5) < 3 || n === 1) c[q] = { gate: G1[rnd(6)] };
      else { const r = (q + 1 + rnd(n - 1)) % n; c[r] = { gate: rnd(3) ? 'ctrl' : 'actrl' }; c[q] = { gate: ['X', 'Z', 'Y'][rnd(3)] }; }
      cols.push(c);
    }
    const circ = { nQubits: n, inputs: Array(n).fill('open'), outputs: Array(n).fill('open'), columns: cols };
    const tab = Stab.tableauOf(circ), U = circuitTensor(circ);
    const P = { x: Array.from({ length: n }, () => rnd(2)), z: Array.from({ length: n }, () => rnd(2)), e: rnd(4) };
    if (Tensor.equal(Tensor.mul(U, Tensor.mul(pauliMatrix(P), Tensor.dagger(U))), pauliMatrix(Stab.push(tab, P)), 1e-9)) ok++;
  }
  assert(ok === 40, `40 random Clifford circuits (H, S, S†, Paulis, CNOT, CZ, CY, anti-controls): U P U† from the tableau is U P U† in matrices (${ok}/40)`);
  const ghz = Stab.stabilisersOf({ nQubits: 3, inputs: ['0', '0', '0'], columns: [[{ gate: 'H' }, null, null], [{ gate: 'ctrl' }, { gate: 'X' }, null], [null, { gate: 'ctrl' }, { gate: 'X' }]] });
  assert(ghz.generators.map(Stab.pauliText).join() === '+XXX,+ZZI,+IZZ', 'GHZ (H, then two CNOTs, on |000⟩) is stabilized by +XXX, +ZZI, +IZZ');
  const minus = Stab.stabilisersOf({ nQubits: 1, inputs: ['1'], columns: [[{ gate: 'H' }]] });
  assert(Stab.pauliText(minus.generators[0]) === '−X', 'H|1⟩ = |−⟩ is stabilized by −X');
  assert(Stab.pauliText(Stab.parsePauli('-iZY', 2)) === '−iZY' && Stab.pauliText(Stab.parsePauli('Y', 1)) === '+Y', 'Pauli strings read and write back, phases and Y included');
  assert(Stab.pauliText(Stab.parsePauli('IZXZ', 4)) === '+IZXZ' && Stab.pauliText(Stab.parsePauli('-IY', 2)) === '−IY' && Stab.pauliText(Stab.parsePauli('iIY', 2)) === '+iIY',
    'a Pauli string starting with I reads the I as a letter (not the phase i)');
  // bit strings and symplectic matrices (PQS §6.4.3–6.4.4)
  assert(Stab.bitText(Stab.parsePauli('X', 1)) === '(0|1)+' && Stab.bitText(Stab.parsePauli('Y', 1)) === '(1|1)+' && Stab.bitText(Stab.parsePauli('Z', 1)) === '(1|0)+', 'X, Y, Z as bit strings: (0|1), (1|1), (1|0), as PQS (6.19)');
  assert(Stab.bitText(Stab.parsePauli('YX', 2)) === '(10|11)+' && Stab.bitText(Stab.parsePauli('-iZY', 2)) === '(11|01)−i', 'Y ⊗ X is (10|11), as in PQS after (6.23); a sign stays in front');
  const cnotTab = Stab.tableauOf({ nQubits: 2, columns: [[{ gate: 'ctrl' }, { gate: 'X' }]] });
  const SC = Stab.symplecticOf(cnotTab);
  assert(JSON.stringify(SC) === '[[1,1,0,0],[0,1,0,0],[0,0,1,0],[0,0,1,1]]' && Stab.isSymplectic(SC), 'Ŝ(CNOT) is PQS’s matrix after (6.23), and it is symplectic');
  const mulBits = (M, v) => M.map(r => r.reduce((s, b, j) => s ^ (b & v[j]), 0));
  const yx = Stab.parsePauli('YX', 2), img = Stab.push(cnotTab, yx);
  assert(JSON.stringify(mulBits(SC, [...yx.z, ...yx.x])) === JSON.stringify([...img.z, ...img.x]) && JSON.stringify([...img.z, ...img.x]) === '[1,0,1,0]', 'Ŝ(CNOT) times S(Y ⊗ X) is S(CNOT (Y ⊗ X) CNOT) = (1, 0, 1, 0), as PQS computes');
  const cliff = Stab.tableauOf({ nQubits: 3, columns: [[{ gate: 'H' }, { gate: 'S' }, null], [{ gate: 'ctrl' }, null, { gate: 'X' }], [null, { gate: 'ctrl' }, { gate: 'Z' }], [{ gate: 'swap' }, { gate: 'swap' }, { gate: 'H' }]] });
  assert(Stab.isSymplectic(Stab.symplecticOf(cliff)), 'A three-qubit Clifford circuit’s matrix is symplectic');
  assert(!Stab.isSymplectic([[1, 1, 0, 0], [0, 1, 0, 0], [0, 0, 1, 1], [0, 0, 0, 1]]), 'CNOT on both halves the same way round is not symplectic');
  assert(/not a Clifford gate/.test(Stab.tableauOf({ nQubits: 1, columns: [[{ gate: 'T' }]] }).why), 'T is not Clifford, and is named');
  assert(/open input/.test(Stab.stabilisersOf({ nQubits: 1, inputs: ['open'], columns: [] }).why), 'An open input: a map, not a state');
}

log('\n=== M1i: Pattern Editor — gflow and circuits from measurement patterns (PQS ch. 9) ===');
{
  const prop = (A, B) => { const k = A.d.findIndex(z => C.abs(z) > 1e-9); if (k < 0) return false; return Tensor.equal(B, Tensor.scale(C.div(B.d[k], A.d[k]), A), 1e-8); };
  const asCirc = (gates, n) => circuitTensor({ nQubits: n, inputs: Array(n).fill('open'), outputs: Array(n).fill('open'), columns: gatesToColumns(gates, n) });
  const line = { vertices: [{ input: true, angle: 'π/4' }, { angle: 'π/2' }, { output: true }], edges: [[0, 1], [1, 2]] };
  const f = gflow(line);
  assert(!f.why && JSON.stringify(f.layers) === '[[2],[1],[0]]' && JSON.stringify([...f.g]) === '[[1,[2]],[0,[1]]]', 'A line of three: a gflow, g(v₁) = {v₂}, g(v₀) = {v₁}, measured v₀ then v₁');
  const ex = circuitFromGraph(asGraph(line));
  const want = circuitTensor({ nQubits: 1, inputs: ['open'], outputs: ['open'], columns: [[{ gate: 'P', param: 'π/4' }], [{ gate: 'H' }], [{ gate: 'P', param: 'π/2' }], [{ gate: 'H' }]] });
  assert(!ex.why && prop(want, asCirc(ex.gates, 1)), '…and it computes J(π/2) J(π/4), J(θ) = H Z(θ) (up to a number)');
  const two = { vertices: [{ input: true, angle: '0' }, { output: true }, { input: true, angle: '0' }, { output: true }], edges: [[0, 1], [2, 3], [1, 3]] };
  const e2 = circuitFromGraph(asGraph(two));
  const cz = circuitTensor({ nQubits: 2, inputs: ['open', 'open'], outputs: ['open', 'open'], columns: [[{ gate: 'H' }, { gate: 'H' }], [{ gate: 'ctrl' }, { gate: 'Z' }]] });
  assert(!gflow(two).why && !e2.why && prop(cz, asCirc(e2.gates, 2)), 'Two lines and a rung: (H ⊗ H) then CZ');
  assert(/no gflow/.test(gflow({ vertices: [{ input: true, angle: '0' }, { angle: '0' }, { output: true }], edges: [[0, 2], [1, 2]] }).why), 'A pattern whose outcomes cannot all be corrected has no gflow');
  assert(/as many/.test(circuitFromGraph(asGraph({ vertices: [{ input: true, angle: '0' }, { output: true }, { output: true }], edges: [[0, 1], [0, 2]] })).why), 'One input and two outputs: no circuit (as many of each are needed)');
  // the pattern's map by simulation agrees with the extracted circuit
  assert(prop(patternTensor(line), asCirc(ex.gates, 1)), 'patternTensor: the line’s map is the extracted circuit’s, up to a number');
  // three planes (PQS §9.5): a phase gadget on the output is a YZ vertex (PQS (9.29), (9.33))
  const gad = plane => ({ vertices: [{ input: true, angle: 'π/4', y: 0 }, { output: true, y: 0 }, { angle: 'π/3', plane, y: 1 }], edges: [[0, 1], [1, 2]] });
  const gY = gflow(gad('YZ'));
  assert(/no gflow/.test(gflow(gad('XY')).why || '') && !gY.why && gY.g.get(2).includes(2) && gY.layerOf[2] === 1,
    'A gadget on the output: as an XY vertex no gflow, as a YZ vertex a 3-plane gflow with v ∈ g(v), corrected in the first round');
  const wantG = circuitTensor({ nQubits: 1, inputs: ['open'], outputs: ['open'], columns: [[{ gate: 'P', param: 'π/4' }], [{ gate: 'H' }], [{ gate: 'P', param: 'π/3' }]] });
  assert(prop(wantG, patternTensor(gad('YZ'))), '…and its map is J(π/4) then Z(π/3): the gadget is a phase gate on the output wire');
  const exG = circuitFromGraph(asGraph(gad('YZ'), qubitOrder(gad('YZ'))));
  assert(!exG.why && prop(wantG, asCirc(exG.gates, 1)), '…and ▭ As a circuit extracts that circuit (the YZ vertex a phase gadget, PQS (9.33))');
  assert(/no gflow/.test(gflow({ vertices: [{ input: true, angle: '0', plane: 'YZ' }, { output: true }], edges: [[0, 1]] }).why || ''), 'An input measured in the YZ plane: no gflow (g(v) has no inputs, and YZ needs v ∈ g(v))');
  // random 3-plane patterns: each with a 3-plane gflow is an isometry (up to a number)
  {
    let s = 21; const rnd = k => { s = (s * 1103515245 + 12345) % 2147483648; return (s >>> 16) % k; };
    const A = ['π/4', 'π/2', '-π/4', '3π/4', 'π/8', 'π/3'], PL = ['XY', 'XZ', 'YZ'];
    const iso = T => { const Cn = T.cols, R = T.rows, G = (i, j) => { let re = 0, im = 0; for (let r = 0; r < R; r++) { const a = T.d[r * Cn + i], b = T.d[r * Cn + j]; re += a[0] * b[0] + a[1] * b[1]; im += a[0] * b[1] - a[1] * b[0]; } return [re, im]; };
      const n0 = G(0, 0)[0]; if (n0 < 1e-9) return false;
      for (let i = 0; i < Cn; i++) for (let j = 0; j < Cn; j++) { const z = G(i, j); if (Math.abs(z[0] - (i === j ? n0 : 0)) > 1e-6 * n0 || Math.abs(z[1]) > 1e-6 * n0) return false; } return true; };
    // PQS Def. 9.5.2: g(u) has no inputs; u ∈ g(u) iff Z ∈ λ(u); u ∈ Odd(g(u)) iff X ∈ λ(u); every other vertex of g(u) and Odd(g(u)) is later
    const valid = (p, f) => {
      const adj = p.vertices.map(() => new Set()); for (const [a, b] of p.edges) { adj[a].add(b); adj[b].add(a); }
      for (const [u, gu] of f.g) {
        const pl = p.vertices[u].plane || 'XY', odd = new Set();
        for (const w of gu) for (const x of adj[w]) { if (odd.has(x)) odd.delete(x); else odd.add(x); }
        if (gu.some(w => p.vertices[w].input) || gu.includes(u) !== (pl !== 'XY') || odd.has(u) !== (pl !== 'YZ')) return false;
        if ([...gu, ...odd].some(w => w !== u && !(f.layerOf[w] < f.layerOf[u]))) return false;
      }
      return true;
    };
    let found = 0, ok = 0, xz = 0, extracted = 0;
    for (let t = 0; t < 3000 && found < 60; t++) {
      const k = 1 + rnd(2), n = 2 * k + rnd(5);
      const vertices = Array.from({ length: n }, (_, i) => ({ x: i, y: i, angle: A[rnd(A.length)], plane: PL[rnd(3)] }));
      for (let i = 0; i < k; i++) { vertices[i].input = true; vertices[i].plane = 'XY'; vertices[n - 1 - i] = { x: n - 1 - i, y: n - 1 - i, output: true }; }
      const edges = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rnd(3) === 0) edges.push([a, b]);
      const p = { vertices, edges };
      if (gflow(p).why || !vertices.some(v => !v.output && v.plane !== 'XY')) continue;
      found++; if (iso(patternTensor(p)) && valid(p, gflow(p))) ok++;
      const ex3 = circuitFromGraph(asGraph(p, qubitOrder(p)));
      if (!ex3.why && prop(patternTensor(p), asCirc(ex3.gates, k))) extracted++;
      if (vertices.some(v => v.plane === 'XZ' && !v.output)) xz++;
    }
    assert(found >= 30 && xz >= 10 && ok === found, `${found} random patterns with XZ or YZ vertices (${xz} with XZ) and a 3-plane gflow: each gflow meets PQS Def. 9.5.2, and each pattern is an isometry, up to a number (${ok}/${found})`);
    assert(extracted === found, `…and each gives a circuit, its XZ and YZ vertices read as phase gadgets, with the pattern’s map up to a number (${extracted}/${found})`);
  }
}

log('\n=== M1k: The inputs |±i⟩ and the magic state |T⟩ (PQS §3.3.1, §6.5) ===');
{
  const r = 1 / Math.sqrt(2), w = [Math.cos(Math.PI / 4), Math.sin(Math.PI / 4)];
  const one = s => { const c = new CircuitDocument('s', 1); c.setInput(0, s); return c; };
  const amp = (s, k) => circuitTensor(one(s)).get(k, 0);
  const near = (z, re, im) => Math.abs(z[0] - re) < 1e-9 && Math.abs(z[1] - im) < 1e-9;
  assert(near(amp('+i', 0), r, 0) && near(amp('+i', 1), 0, r) && near(amp('-i', 1), 0, -r) && near(amp('T', 1), r * w[0], r * w[1]),
    '|±i⟩ = (|0⟩ ± i|1⟩)/√2 and |T⟩ = (|0⟩ + e^{iπ/4}|1⟩)/√2, normalized');
  for (const s of ['+i', '-i', 'T']) {
    const c = one(s), via = SyncController.check(c, circuitToDirac(c).latex);
    assert(via.exact, `|${s}⟩: the generated Dirac formula is exactly the circuit (its diagram has the right spider)`);
  }
  let threw = false; try { new CircuitDocument('o', 1).setOutput(0, 'T'); } catch { threw = true; }
  assert(threw, 'The new states are inputs only: an output cannot post-select |T⟩');
  const stab = ins => Stab.stabilisersOf({ nQubits: ins.length, inputs: ins, columns: [] });
  assert(stab(['+i', '-i']).generators.map(Stab.pauliText).join(' ') === '+YI −IY', '|+i⟩ is stabilized by +Y and |−i⟩ by −Y');
  const m = stab(['0', 'T']);
  assert(m.why && m.magic === 1 && /not a stabilizer state/.test(m.why), '|T⟩ is not a stabilizer state, and the reason names it');
  // magic state injection (PQS (3.85)): CNOT onto |T⟩, measure it, S controlled by the outcome
  const inj = corr => { const c = new CircuitDocument('Injection', 2); c.setInput(1, 'T'); c.setOutput(1, 'discard');
    c._edit(() => { c.columns = [[{ gate: 'ctrl' }, { gate: 'X' }], [null, { gate: 'measure' }], ...(corr ? [[{ gate: corr }, { gate: 'ctrl' }]] : [])]; }); return c; };
  const Tch = '\\rho \\mapsto T \\rho T^\\dagger';
  assert(SyncController.check(inj('S'), Tch).exact, 'Injection with the classically controlled S is the channel ρ ↦ TρT†');
  assert(!SyncController.check(inj(null), Tch).exact && SyncController.check(inj(null), '\\rho \\mapsto \\frac{1}{2} T \\rho T^\\dagger + \\frac{1}{2} T^\\dagger \\rho T').exact,
    'Without it: half the time T, half the time T†');
  DocumentStore.clear();
  const doc = DocumentStore.add(inj('S'));
  const chk = { kind: 'diagram', doc: 'Injection', equals: Tch, only: ['ctrl', 'X', 'measure', 'S'] };
  assert(gradeExercise([chk], { store: DocumentStore, formulas: [] }).passed === 1, 'The grader passes the injection circuit');
  doc._edit(() => { doc.columns = [[{ gate: 'T' }, null]]; });
  assert(gradeExercise([chk], { store: DocumentStore, formulas: [] }).passed === 0, '…and refuses a plain T gate');
  DocumentStore.clear();
}

log('\n=== M1l: The Clifford hierarchy, level 3 (PQS Def. 6.5.1) ===');
{
  const c = (n, cols) => ({ nQubits: n, inputs: Array(n).fill('open'), outputs: Array(n).fill('open'), columns: cols });
  const L3 = x => Stab.levelThree(x).level3;
  assert(L3(c(1, [[{ gate: 'T' }]])) && L3(c(3, [[{ gate: 'ctrl' }, { gate: 'ctrl' }, { gate: 'X' }]])) && L3(c(2, [[{ gate: 'ctrl' }, { gate: 'S' }]])),
    'T, the Toffoli and controlled-S are in level 3');
  assert(L3(c(1, [[{ gate: 'H' }]])) && L3(c(1, [[{ gate: 'H' }], [{ gate: 'T' }]])), 'A Clifford is in level 3 too, and so is T after a Clifford');
  const z8 = Stab.levelThree(c(1, [[{ gate: 'P', param: 'π/8' }]]));
  assert(z8.level3 === false && z8.witness === 'X0', 'Z(π/8) is not in level 3 (it is in level 4): X is the witness');
  assert(!L3(c(2, [[{ gate: 'ctrl' }, { gate: 'T' }]])) && !L3(c(1, [[{ gate: 'RY', param: 'π/3' }]])), 'Controlled-T and Ry(π/3) are not in level 3');
  assert(!L3(c(1, [[{ gate: 'T' }], [{ gate: 'H' }], [{ gate: 'T' }]])), 'T H T is not, although T and H are: level 3 is not closed under products');
  assert(/limited/.test(Stab.levelThree(c(5, [[{ gate: 'T' }]])).why) && /measures/.test(Stab.levelThree(c(1, [[{ gate: 'measure' }]])).why), 'Too many qubits, or a measurement: said why');
}

log('\n=== M1n: Measuring every qubit of a stabilizer state: strong and weak simulation (PQS §5.4.2) ===');
{
  let seed = 11; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % k; };
  const G1 = ['H', 'S', 'Sdg', 'X', 'Y', 'Z'], INS = ['0', '1', '+', '-', '+i', '-i'];
  let ok = 0;
  for (let trial = 0; trial < 60; trial++) {
    const n = 1 + rnd(4), cols = [];
    for (let t = 0; t < 2 + rnd(12); t++) {
      const c = Array(n).fill(null), q = rnd(n);
      if (rnd(5) < 3 || n === 1) c[q] = { gate: G1[rnd(6)] };
      else { const r = (q + 1 + rnd(n - 1)) % n; c[r] = { gate: rnd(3) ? 'ctrl' : 'actrl' }; c[q] = { gate: ['X', 'Z', 'Y'][rnd(3)] }; }
      cols.push(c);
    }
    const circ = { nQubits: n, inputs: Array.from({ length: n }, () => INS[rnd(6)]), outputs: Array(n).fill('open'), columns: cols };
    const out = Stab.outcomesOf(Stab.stabilisersOf(circ)), p = circuitTensor(circ).d.map(([re, im]) => re * re + im * im);
    const bits = i => i.toString(2).padStart(n, '0');
    const support = p.map((v, i) => [v, i]).filter(([v]) => v > 1e-9).map(([, i]) => bits(i));
    const sameP = support.every(x => Math.abs(p[parseInt(x, 2)] - 1 / out.count) < 1e-9);
    const marg = out.marginal.every((m, q) => Math.abs(m - p.reduce((s, v, i) => s + (bits(i)[q] === '1' ? v : 0), 0)) < 1e-9);
    const drawn = Stab.sampleOutcomes(out, 20, () => rnd(1000) / 1000).every(x => support.includes(x));
    if (JSON.stringify(Stab.allOutcomes(out, 64)) === JSON.stringify(support) && sameP && marg && drawn) ok++;
  }
  assert(ok === 60, `Outcomes from the stabilizers match the state vector: the support, equal probabilities, each qubit’s marginal, and samples in the support (${ok}/60 random Clifford states)`);
  const ghz = Stab.outcomesOf(Stab.stabilisersOf({ nQubits: 3, inputs: ['0', '0', '0'], columns: [[{ gate: 'H' }, null, null], [{ gate: 'ctrl' }, { gate: 'X' }, null], [null, { gate: 'ctrl' }, { gate: 'X' }]] }));
  const shots = Stab.sampleOutcomes(ghz, 2000);
  const zeros = shots.filter(x => x === '000').length;
  assert(JSON.stringify(Stab.allOutcomes(ghz)) === '["000","111"]' && ghz.marginal.every(m => m === 0.5) && zeros + shots.filter(x => x === '111').length === 2000 && zeros > 850 && zeros < 1150,
    'GHZ: outcomes 000 and 111, each ½, every qubit ½; 2000 shots split roughly evenly');
  const demo = Stab.outcomesOf(Stab.stabilisersOf({ nQubits: 4, inputs: ['0', '0', '0', '0'], columns: [[{ gate: 'H' }, { gate: 'H' }, null, { gate: 'X' }], [{ gate: 'ctrl' }, null, { gate: 'X' }, null], [null, { gate: 'ctrl' }, { gate: 'X' }, null], [null, { gate: 'S' }, null, null]] }));
  assert(JSON.stringify(demo.parities) === '[{"a":[1,1,1,0],"b":0},{"a":[0,0,0,1],"b":1}]' && demo.count === 4 && JSON.stringify(demo.marginal) === '[0.5,0.5,0.5,1]',
    'Demo 5.3’s state: x₀ ⊕ x₁ ⊕ x₂ = 0 and x₃ = 1, four outcomes each ¼, x₃ always 1');
  assert(Stab.allOutcomes(Stab.outcomesOf(Stab.stabilisersOf({ nQubits: 5, inputs: Array(5).fill('+'), columns: [] }))) === null, '32 outcomes are too many to list');
}

log('\n=== M1m: Cluster states in the Pattern Editor’s examples (PQS §9.1.1) ===');
{
  const grid = PATTERN_EXAMPLES.cluster, carved = PATTERN_EXAMPLES.carved;
  const count = (p, k) => p.vertices.filter(v => v[k]).length;
  assert(grid.vertices.length === 15 && grid.edges.length === 22 && count(grid, 'input') === 3 && count(grid, 'output') === 3, 'The cluster state is a 3 × 5 grid: 15 vertices, 22 edges, a column of inputs and one of outputs');
  assert(gflow(grid).depth === 4 && !circuitFromGraph(asGraph(grid)).why, 'It has a gflow, measured in 4 rounds, and extracts to a circuit');
  const deg = carved.vertices.map((_, i) => carved.edges.filter(e => e.includes(i)).length);
  assert(carved.vertices.length === 7 && carved.edges.length === 6 && deg.filter(d => d === 1).length === 2 && !gflow(carved).why, 'Carved: a line of seven, one input and one output, with a gflow');
}

log('\n=== M1j: Grading a measurement pattern (the pattern check) ===');
{
  DocumentStore.clear();
  const t = DocumentStore.add(new CircuitDocument('Target', 1));
  t._edit(() => { t.columns = [[{ gate: 'P', param: 'π/4' }], [{ gate: 'XP', param: 'π/2' }]]; });
  const lineOf = angles => ({ vertices: [...angles.map((a, k) => ({ x: k * 90, y: 100, angle: a, ...(k ? {} : { input: true }) })), { x: angles.length * 90, y: 100, output: true }], edges: angles.map((_, k) => [k, k + 1]) });
  const pass = (c, ps) => gradeExercise([c], { store: DocumentStore, formulas: [], patterns: ps }).results[0];
  const want = { kind: 'pattern', gflow: true, inputs: 1, outputs: 1, unitary: 'Target' };
  assert(pass(want, [lineOf(['π/4', 'π/2'])]).ok, 'A line measured at π/4 then π/2 implements Z(π/4) then X(π/2), up to a global phase');
  const swapped = pass(want, [lineOf(['π/2', 'π/4'])]);
  assert(!swapped.ok && /does not implement/.test(swapped.detail), 'The angles the other way round: a different gate, and the feedback says so');
  assert(pass(want, [{ vertices: [], edges: [] }, lineOf(['π/4', 'π/2'])]).ok, 'An empty pattern beside a right one: the right one counts');
  assert(/no measurement pattern/.test(pass(want, []).detail), 'No pattern at all: said so');
  const twoIn = { vertices: [{ x: 0, y: 0, input: true, angle: '0' }, { x: 0, y: 100, input: true, angle: '0' }, { x: 90, y: 50, angle: '0' }, { x: 180, y: 50, output: true }], edges: [[0, 2], [1, 2], [2, 3]] };
  assert(pass({ kind: 'pattern', gflow: false }, [twoIn]).ok && /no gflow/.test(pass({ kind: 'pattern', gflow: true }, [twoIn]).detail), 'gflow: false passes a pattern with none; gflow: true says it has none');
  const long = lineOf(['0', '0', '0', '0']);
  assert(pass({ kind: 'pattern', maxRounds: 4 }, [long]).ok && /4 rounds/.test(pass({ kind: 'pattern', maxRounds: 3 }, [long]).detail), 'maxRounds: a line of four measurements takes 4 rounds');
  assert(/2 inputs/.test(pass({ kind: 'pattern', inputs: 1 }, [twoIn]).detail), 'inputs: the count is checked');
  const tree = { type: 'split', children: [{ type: 'leaf', editorType: 'Pattern Editor', state: { pattern: long } }, { type: 'leaf', editorType: 'Circuit Editor', state: {} }] };
  assert(patternsInLayout(tree).length === 1 && patternsInLayout(tree)[0] === long && patternsInLayout(null).length === 0, 'patternsInLayout finds the Pattern Editors’ patterns in a layout');
  DocumentStore.clear();
}

log('\n=== M1n: Grading measurement outcomes (the outcomes check, PQS §5.4.2) ===');
{
  DocumentStore.clear();
  const mk = (name, cols, ins) => { const c = DocumentStore.add(new CircuitDocument(name, 3)); c._edit(() => { c.columns = cols; }); ins.forEach((s, q) => c.setInput(q, s)); return c; };
  const g = (gate, param) => (param ? { gate, param } : { gate });
  mk('Even', [[g('H'), g('H'), null], [g('ctrl'), null, g('X')], [null, g('ctrl'), g('X')]], ['0', '0', '0']);
  mk('GHZ', [[g('H'), null, null], [g('ctrl'), g('X'), null], [g('ctrl'), null, g('X')]], ['0', '0', '0']);
  mk('Magic', [], ['0', '0', 'T']);
  const grade = c => gradeExercise([c], { store: DocumentStore, formulas: [], answers: {} }).results[0];
  const EVEN = ['000', '011', '101', '110'];
  assert(grade({ kind: 'outcomes', doc: 'Even', support: EVEN }).ok, 'H, H and two CNOTs onto q2: the outcomes are exactly the even-parity strings');
  const ghz = grade({ kind: 'outcomes', doc: 'GHZ', support: EVEN });
  assert(!ghz.ok && /111/.test(ghz.detail), 'GHZ instead: it can give 111, and the feedback names it');
  assert(grade({ kind: 'outcomes', doc: 'GHZ', count: 2 }).ok && /4 are wanted/.test(grade({ kind: 'outcomes', doc: 'GHZ', count: 4 }).detail), 'count: GHZ has 2 outcomes');
  assert(grade({ kind: 'outcomes', doc: 'Even', marginal: [0.5, 0.5, 0.5] }).ok && !grade({ kind: 'outcomes', doc: 'Even', marginal: [null, null, 0] }).ok, 'marginal: each qubit of Even gives 1 half the time');
  assert(/not a stabilizer state/.test(grade({ kind: 'outcomes', doc: 'Magic', count: 1 }).detail), 'A |T⟩ input: its outcomes cannot be read off, and it says why');
  assert(/does not allow/.test(grade({ kind: 'outcomes', doc: 'Even', support: EVEN, only: ['H'] }).detail), 'only: the gate rules apply too');
  DocumentStore.clear();
}

log('\n=== M1o: Graph-like rewrites: local complementation, pivoting, gadget fusion (PQS ch. 5, 7) ===');
{
  // a graph-like diagram: Z spiders on a grid, Hadamard edges, an input on vertex 0 and an output on the last
  const graph = (nV, edges, phases) => {
    const d = new DiagramDocument('g');
    const pos = i => ({ x: 120 + (i % 3) * 110, y: 520 - Math.floor(i / 3) * 120 });
    const nd = (type, x, y, i, o, label = '') => { const n = new DiagramNode(type, x, y); n.inputs = i; n.outputs = o; n.label = label; d.nodes.set(n.id, n); return n; };
    const deg = Array.from({ length: nV }, () => ({ i: 0, o: 0 }));
    const dirE = edges.map(([a, b]) => (pos(a).y > pos(b).y || (pos(a).y === pos(b).y && pos(a).x < pos(b).x) ? [a, b] : [b, a]));
    for (const [a, b] of dirE) { deg[a].o++; deg[b].i++; }
    deg[0].i++; deg[nV - 1].o++;
    const vs = Array.from({ length: nV }, (_, i) => nd(NT.Z_SPIDER, pos(i).x, pos(i).y, deg[i].i, deg[i].o, phases[i]));
    const used = vs.map(() => ({ i: 0, o: 0 }));
    const w = (a, ap, b, bp) => d.wires.push(new DiagramWire(a.id, ap, b.id, bp));
    for (const [a, b] of dirE) { const h = nd(NT.HADAMARD, (pos(a).x + pos(b).x) / 2 + 10, (pos(a).y + pos(b).y) / 2, 1, 1); w(vs[a], used[a].o++, h, 0); w(h, 0, vs[b], used[b].i++); }
    const i0 = nd(NT.IDENTITY, pos(0).x, pos(0).y + 60, 1, 1), o0 = nd(NT.IDENTITY, pos(nV - 1).x, pos(nV - 1).y - 60, 1, 1);
    w(i0, 0, vs[0], used[0].i++); w(vs[nV - 1], used[nV - 1].o++, o0, 0);
    return { d, vs };
  };
  const hCount = d => [...d.nodes.values()].filter(n => n.type === NT.HADAMARD).length;
  // a star: center 1 (π/2) joined to 0, 2, 3; removing it joins 0, 2 and 3 in a triangle, each with −π/2
  {
    const { d, vs } = graph(4, [[0, 1], [1, 2], [1, 3], [2, 3]], ['', 'π/2', 'π/4', '']);
    const r = rulesFor(d, [vs[1].id]).find(x => x.id === 'lc-remove');
    assert(r && r.group === 'graph', 'Local complementation applies to an internal π/2 spider, in the Graph-like group');
    const res = applyRewrite(d, r);
    assert(res.ok && !d.nodes.has(vs[1].id) && hCount(d) === 2, `…it checks, the spider goes, and the edges among 0, 2, 3 are complemented (2–3 goes, 0–2 and 0–3 come): ${hCount(d)} H edges`);
    assert(vs[0].label === '-π/2' && vs[2].label === '-π/4' && vs[3].label === '-π/2', `…and each neighbor gets −π/2 (${vs[0].label}, ${vs[2].label}, ${vs[3].label})`);
    assert(!rulesFor(d, [vs[0].id]).some(x => x.id === 'lc-remove'), 'A boundary spider (with an input) is not removed');
  }
  {
    const { d, vs } = graph(4, [[0, 1], [1, 2], [2, 3]], ['', 'π/4', '', '']);
    assert(!rulesFor(d, [vs[1].id]).some(x => x.id === 'lc-remove'), 'A π/4 spider is not removed by local complementation');
  }
  // pivoting: 1 (π) and 2 (0) joined, with neighbors 0 (only 1’s), 3 (only 2’s), 4 (both)
  {
    const { d, vs } = graph(5, [[0, 1], [1, 2], [2, 3], [1, 4], [2, 4], [3, 4]], ['', 'π', '', 'π/2', 'α']);
    const r = rulesFor(d, [vs[1].id, vs[2].id]).find(x => x.id === 'pivot-remove');
    const res = r && applyRewrite(d, r);
    assert(res && res.ok && !d.nodes.has(vs[1].id) && !d.nodes.has(vs[2].id), 'Pivoting removes two joined internal spiders with phases π and 0, and checks');
    assert(vs[0].label === '' && vs[3].label === '-π/2' && vs[4].label === 'α', `…only 1’s neighbors get kπ = 0, only 2’s get jπ = π, both get (j+k+1)π = 0 (${vs[0].label || 0}, ${vs[3].label}, ${vs[4].label})`);
  }
  // random graph-like diagrams: every removal the rules offer checks (the checker refuses any that would change the map)
  let seed = 5; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % k; };
  const PH = ['', 'π/2', 'π', '-π/2', 'π/4', 'α'];
  let offered = 0, ok = 0;
  for (let t = 0; t < 60; t++) {
    const nV = 4 + rnd(4), edges = [];
    for (let a = 0; a < nV; a++) for (let b = a + 1; b < nV; b++) if (rnd(3) === 0) edges.push([a, b]);
    const { d, vs } = graph(nV, edges, Array.from({ length: nV }, () => PH[rnd(PH.length)]));
    const pairs = [...vs.map(u => [u.id]), ...vs.flatMap(u => vs.filter(v => v !== u).map(v => [u.id, v.id]))];
    const hit = pairs.map(ids => [ids, rulesFor(d, ids).find(x => x.group === 'graph')]).find(([, r]) => r);
    if (!hit) continue;
    offered++; if (applyRewrite(d, hit[1]).ok) ok++;
  }
  assert(offered > 30 && ok === offered, `60 random graph-like diagrams: every local complementation or pivot offered checks (${ok}/${offered})`);
  // gadget fusion: two gadgets on the same two spiders
  {
    const d = new DiagramDocument('gadgets');
    const nd = (type, x, y, i, o, label = '') => { const n = new DiagramNode(type, x, y); n.inputs = i; n.outputs = o; n.label = label; d.nodes.set(n.id, n); return n; };
    const w = (a, ap, b, bp) => d.wires.push(new DiagramWire(a.id, ap, b.id, bp));
    const q0 = nd(NT.Z_SPIDER, 100, 300, 1, 3), q1 = nd(NT.Z_SPIDER, 300, 300, 1, 3);
    const i0 = nd(NT.IDENTITY, 100, 400, 1, 1), i1 = nd(NT.IDENTITY, 300, 400, 1, 1), o0 = nd(NT.IDENTITY, 100, 150, 1, 1), o1 = nd(NT.IDENTITY, 300, 150, 1, 1);
    w(i0, 0, q0, 0); w(i1, 0, q1, 0); w(q0, 0, o0, 0); w(q1, 0, o1, 0);
    const gad = (x, label, port) => { const hub = nd(NT.X_SPIDER, x, 230, 2, 1); const leaf = nd(NT.Z_SPIDER, x, 170, 1, 0, label); w(q0, port, hub, 0); w(q1, port, hub, 1); w(hub, 0, leaf, 0); return leaf; };
    const a = gad(180, 'α', 1), b = gad(230, 'β', 2);
    const r = rulesFor(d, [a.id, b.id]).find(x => x.id === 'gadget-fuse');
    const res = r && applyRewrite(d, r);
    assert(res && res.ok && a.label === 'α+β' && !d.nodes.has(b.id) && q0.outputs === 2 && q1.outputs === 2, `Two gadgets on the same qubits fuse, phases adding, and it checks (${a.label}; relation ${res && res.relation})`);
    assert(!rulesFor(d, [a.id, q0.id]).some(x => x.id === 'gadget-fuse'), 'A gadget and a wire spider: no gadget fusion');
  }
  // gadget walking (PQS (7.14)–(7.16)): a CNOT from q0 to q1, a gadget on a spider beside its target (or control),
  // perhaps also on the control wire and on a third wire q2
  {
    const walk = ({ label, onC = false, onQ2 = false, side = 'target' }) => {
      const d = new DiagramDocument('walk');
      const nd = (type, x, y, l = '') => { const n = new DiagramNode(type, x, y); n.inputs = 0; n.outputs = 0; n.label = l; d.nodes.set(n.id, n); return n; };
      // a wire from a's next output to b's next input (identity wires: their one port)
      const w = (a, b) => { const ap = a.type === NT.IDENTITY ? 0 : a.outputs++, bp = b.type === NT.IDENTITY ? 0 : b.inputs++; d.wires.push(new DiagramWire(a.id, ap, b.id, bp)); };
      const id = (x, y) => { const n = nd(NT.IDENTITY, x, y); n.inputs = 1; n.outputs = 1; return n; };
      const [i0, o0, i1, o1, i2, o2] = [id(100, 460), id(100, 120), id(220, 460), id(220, 120), id(340, 460), id(340, 120)];
      const t = nd(NT.X_SPIDER, 220, 260), c = nd(NT.Z_SPIDER, 100, 260), e = nd(NT.Z_SPIDER, 340, 330);
      const hub = nd(NT.X_SPIDER, 260, 380), leaf = nd(NT.Z_SPIDER, 300, 420, label);
      const a = nd(NT.Z_SPIDER, side === 'target' ? 220 : 100, 330);
      if (side === 'target') { w(i1, a); w(a, t); w(i0, c); } else { w(i0, a); w(a, c); w(i1, t); }
      w(c, t); w(t, o1); w(c, o0); w(i2, e); w(e, o2);
      w(a, hub); w(hub, leaf);
      if (onC) w(hub, c);
      if (onQ2) w(e, hub);
      return { d, leaf, hub, a, t, c };
    };
    const wireBetween = (d, x, y) => d.wires.some(v => (v.fromNodeId === x.id && v.toNodeId === y.id) || (v.fromNodeId === y.id && v.toNodeId === x.id));
    const hubLegs = (d, hub) => d.wires.filter(x => x.fromNodeId === hub.id || x.toNodeId === hub.id).length;
    {
      const { d, leaf, hub, t, c } = walk({ label: 'π/4' });
      const r = rulesFor(d, [leaf.id, t.id]).find(x => x.id === 'gadget-walk');
      const res = r && applyRewrite(d, r);
      assert(res && res.ok && hubLegs(d, hub) === 3 && wireBetween(d, hub, c), `(7.15): a gadget on the target walks through and gains a leg on the control, and it checks (relation ${res && res.relation}${res && res.scalar ? ', number ' + res.scalar : ''})`);
    }
    {
      const { d, leaf, hub, t, c } = walk({ label: 'π/4', onC: true });
      const r = rulesFor(d, [leaf.id, t.id]).find(x => x.id === 'gadget-walk');
      const res = r && applyRewrite(d, r);
      assert(res && res.ok && hubLegs(d, hub) === 2 && !wireBetween(d, hub, c), `(7.16): a gadget on both qubits loses its leg on the control, and it checks (relation ${res && res.relation}${res && res.scalar ? ', number ' + res.scalar : ''})`);
    }
    {
      const { d, leaf, hub, c } = walk({ label: 'α', side: 'control' });
      const r = rulesFor(d, [leaf.id, c.id]).find(x => x.id === 'gadget-walk');
      const res = r && applyRewrite(d, r);
      assert(res && res.ok && res.relation === '=' && hubLegs(d, hub) === 2, `(7.14): past the control it is unchanged, exactly (relation ${res && res.relation})`);
    }
    // every variant: phases, a third leg on q2, on the control or not, either side
    let tries = 0, good = 0;
    for (const label of ['π/4', '-π/2', 'π', 'α', 'π/8'])
      for (const onQ2 of [false, true]) for (const onC of [false, true]) for (const side of ['target', 'control']) {
        if (side === 'control' && onC) continue;
        const { d, leaf, t, c } = walk({ label, onC, onQ2, side });
        const r = rulesFor(d, [leaf.id, side === 'target' ? t.id : c.id]).find(x => x.id === 'gadget-walk');
        tries++; if (r && applyRewrite(d, r).ok) good++;
      }
    assert(good === tries, `Gadget walking in ${tries} variants (phases, a leg on a third wire, on the control or not, either end): each is offered and checks (${good}/${tries})`);
  }
  // copying a state through a spider whose other legs are wired (it once gave those legs a second, open copy)
  {
    const d = new DiagramDocument('copy');
    const nd = (type, x, y, i, o, label = '') => { const n = new DiagramNode(type, x, y); n.inputs = i; n.outputs = o; n.label = label; d.nodes.set(n.id, n); return n; };
    const w = (a, ap, b, bp) => d.wires.push(new DiagramWire(a.id, ap, b.id, bp));
    const k = nd(NT.Z_SPIDER, 200, 400, 0, 1), x = nd(NT.X_SPIDER, 200, 340, 1, 2), o0 = nd(NT.IDENTITY, 150, 260, 1, 1), o1 = nd(NT.IDENTITY, 250, 260, 1, 1);
    w(k, 0, x, 0); w(x, 0, o0, 0); w(x, 1, o1, 0);
    const res = applyRewrite(d, rulesFor(d, [k.id, x.id]).find(r => r.id === 'copy'));
    const states = [...d.nodes.values()].filter(n => n.type === NT.Z_SPIDER);
    assert(res.ok && states.length === 2 && states.every(n => n.outputs === 1 && n.inputs === 0), `A Z(0) state copies through an X spider with two wired legs: two states, one per leg (${states.length})`);
  }
}

log('\n=== M1p: Phase-free states as subspaces of 𝔽₂ⁿ (PQS §4.3) ===');
{
  const g = gate => ({ gate });
  const C3 = (ins, cols) => ({ nQubits: 3, inputs: ins, outputs: ['open', 'open', 'open'], columns: cols });
  // |+⟩|+⟩|0⟩, CNOT 0→1, CNOT 1→2: (x₀, x₀⊕x₁, x₀⊕x₁) — S = {000, 011, 100, 111}
  const c = C3(['+', '+', '0'], [[g('ctrl'), g('X'), null], [null, g('ctrl'), g('X')]]);
  const sp = subspaceOf(c, booleanOf(c));
  assert(JSON.stringify(sp.elements) === '["000","011","100","111"]' && sp.basis.length === 2, `A CNOT circuit on |+⟩|+⟩|0⟩: S has the four strings it should (${sp.elements})`);
  assert(JSON.stringify(sp.perp) === '[[0,1,1]]', 'S⊥ = Span{011}: one parity check, x₁ ⊕ x₂ = 0');
  // the state really is the uniform superposition over S, and so is the Z-X normal form, up to a number
  const uniform = els => { const T = Tensor.zeros(8, 1); for (const e of els) T.set(parseInt(e, 2), 0, [1, 0]); return T; };
  const want = uniform(sp.elements);
  assert(Tensor.equalUpToPhase(circuitTensor(c), want).equal, 'The circuit’s state is the sum of |x⟩ over S, up to a number (Thm 4.3.2)');
  const nf = zxNormalForm(new DiagramDocument('nf'), sp.basis, 3);
  assert(Tensor.equalUpToPhase(evaluateDiagram(nf.toIR()).tensor, want).equal, 'The Z-X normal form drawn from S’s basis is the same state up to a number (Def. 4.3.1)');
  assert(/π phase/.test(subspaceOf(C3(['1', '+', '0'], []), booleanOf(C3(['1', '+', '0'], []))).why), 'A |1⟩ input: a state, but not phase-free, and it says why');
  assert(subspaceOf(C3(['open', '+', '0'], []), booleanOf(C3(['open', '+', '0'], []))) === null, 'An open input: a map, so no subspace');
  const ghz = C3(['+', '0', '0'], [[g('ctrl'), g('X'), null], [g('ctrl'), null, g('X')]]);
  const sg = subspaceOf(ghz, booleanOf(ghz));
  assert(JSON.stringify(sg.basis) === '[[1,1,1]]' && sg.perp.length === 2, 'GHZ: S = Span{111}, and S⊥ has two vectors (PQS’s example in §4.3.2)');
}

log('\n=== M1q: Pauli boxes (PQS §6.2, Definition 6.2.3, (6.8)) ===');
{
  const PM = { I: [[1, 0], [0, 1]], X: [[0, 1], [1, 0]], Z: [[1, 0], [0, -1]], Y: [[[0, 0], [0, -1]], [[0, 1], [0, 0]]] };
  const pm = p => Tensor.fromRows(PM[p].map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));
  const L = ['I', 'X', 'Y', 'Z'];
  const strs = [...L, ...L.flatMap(a => L.map(b => a + b)), 'XYZ', 'ZIZ', 'III', 'YYX'];
  const wrong = strs.filter(s => {
    const d = new DiagramDocument('p'); addPauliBox(d, s, 0, 0);
    const T = evaluateDiagram(d.toIR()).tensor, N = 1 << s.length;
    const P = [...s].map(pm).reduce((a, b) => Tensor.kron(a, b));
    if (T.rows !== 2 * N || T.cols !== N) return true;
    for (const k of [0, 1]) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const got = T.d[(k * N + r) * N + c], p = P.d[r * N + c], sg = k ? -1 : 1;
      if (Math.abs(got[0] - ((r === c) + sg * p[0]) / 2) > 1e-9 || Math.abs(got[1] - sg * p[1] / 2) > 1e-9) return true;
    }
    return false;
  });
  assert(!wrong.length, `⟨k| on a Pauli box's outcome is exactly ½(I + (−1)ᵏP), for ${strs.length} strings (Prop. 6.2.4)${wrong.length ? ': not ' + wrong : ''}`);
  // renamed in place: the wires on the legs it keeps stay
  const d = new DiagramDocument('r'); const box = addPauliBox(d, 'XZ', 300, 300);
  const a = addN(d, NT.IDENTITY, 280, 400), b = addN(d, NT.IDENTITY, 320, 400), o = addN(d, NT.IDENTITY, 330, 200);
  w(d, a, 0, box, 0); w(d, b, 0, box, 1); w(d, box, 2, o, 0);
  rebuildPauliBox(d, box, 'Y');
  assert(box.inputs === 1 && box.outputs === 2 && box.label === 'Y' && d.wires.length === 1 && d.wires[0].fromNodeId === a.id,
    'Renaming a Pauli box rebuilds it: XZ → Y keeps the wire on input 0 and drops those on legs it no longer has');
  const back = DiagramDocument.fromJSON(JSON.parse(JSON.stringify(d.toJSON())));
  const nb = [...back.nodes.values()].find(n => n.label === 'Y');
  assert(isPauliBox(nb) && nb.definition.pauli === 'Y', 'A Pauli box is still one after saving and loading');
  assert(!isPauliString('XA') && !isPauliString('') && isPauliString('IXYZ'), 'Only strings of I, X, Y, Z are Pauli strings');
}

log('\n=== M1r: H-boxes and their rules (PQS §10.2, Figure 10.1) ===');
{
  const ev = d => evaluateDiagram(d.toIR()).tensor;
  const close = (T, rows) => { const R = Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0])))); return T && T.rows === R.rows && T.cols === R.cols && Tensor.equal(T, R, 1e-9); };
  const s = Math.SQRT1_2;
  // (10.9): two inputs, one output, phase α: every entry 1/√2 but the all-ones one, e^{iα}/√2
  let d = new DiagramDocument('h'); let h = addN(d, NT.H_BOX, 0, 0, { inputs: 2, outputs: 1, label: 'π/2' });
  assert(close(ev(d), [[s, s, s, s], [s, s, s, [0, s]]]), 'An H-box is (1/√2) Σ e^{iα·j₁j₂k} |k⟩⟨j₁j₂| (PQS (10.8), (10.9))');
  h.label = ''; h.inputs = 1;
  assert(close(ev(d), [[s, s], [s, -s]]), 'With no label its phase is π, and with two legs it is the Hadamard (PQS (10.10), (10.11))');
  h.inputs = 0; h.outputs = 0; h.label = 'π/2';
  assert(close(ev(d), [[[0, s]]]), 'With no legs it is the number e^{iα}/√2');
  // (10.16): AND is a phase-free H-box with two inputs, then a Hadamard
  d = new DiagramDocument('and'); h = addN(d, NT.H_BOX, 0, 0, { inputs: 2, outputs: 1 }); const hd = addN(d, NT.HADAMARD, 0, -50); w(d, h, 0, hd, 0);
  assert(close(ev(d), [[1, 1, 1, 0], [0, 0, 0, 1]]), 'A phase-free H-box then a Hadamard is AND (PQS (10.16))');
  // (10.14): CCZ = √2 · three Z spiders on a three-legged phase-free H-box
  d = new DiagramDocument('ccz'); h = addN(d, NT.H_BOX, 0, 0, { inputs: 3, outputs: 0 });
  [0, 1, 2].forEach(i => { const z = addN(d, NT.Z_SPIDER, i * 60, 50, { inputs: 1, outputs: 2 }); w(d, z, 1, h, i); });
  const ccz = ev(d), want = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => (r === c ? (r === 7 ? -s : s) : 0)));
  assert(close(ccz, want), 'CCZ is √2 times three Z spiders joined to a phase-free H-box (PQS (10.14))');
  // a symbolic phase stays a symbol; saving and loading keeps an H-box
  d = new DiagramDocument('sym'); addN(d, NT.H_BOX, 0, 0, { inputs: 1, outputs: 1, label: 'α' });
  assert(!ev(d), 'An H-box with phase α has no matrix of its own (α is a symbol)');
  const back = DiagramDocument.fromJSON(JSON.parse(JSON.stringify(d.toJSON())));
  assert([...back.nodes.values()][0].type === NT.H_BOX, 'An H-box is still one after saving and loading');
  // every H-box rewrite, on random small diagrams: kept only if it checks, and the numbers agree exactly afterwards
  let seed = 23; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % k; };
  const PH = ['', '0', 'π', 'π/2', '-π/2', 'π/4', '3π/4'];
  const tally = {}, bad = [];
  const run = (rule, build) => {
    const dd = new DiagramDocument('fz'); const sel = build(dd);
    const r = rulesFor(dd, sel.map(n => n.id)).find(x => x.id === rule);
    if (!r) { bad.push(rule + ' (did not apply)'); return; }
    const before = ev(dd), res = applyRewrite(dd, r), after = ev(dd);
    if (!res.ok || !after || !Tensor.equal(before, after, 1e-8)) bad.push(rule); else tally[rule] = (tally[rule] || 0) + 1;
  };
  for (let t = 0; t < 8; t++) {
    run('hbox-fuse', dd => {
      const a = addN(dd, NT.H_BOX, 0, 100, { inputs: rnd(3), outputs: 1 + rnd(2), label: rnd(2) ? '' : PH[rnd(PH.length)] });
      const c = rnd(2) ? addN(dd, NT.HADAMARD, 0, 50) : addN(dd, NT.H_BOX, 0, 50, { inputs: 1, outputs: 1 });
      const b = addN(dd, NT.H_BOX, 0, 0, { inputs: 1 + rnd(2), outputs: rnd(3), label: a.label ? '' : PH[rnd(PH.length)] });
      w(dd, a, 0, c, 0); w(dd, c, 0, b, 0); return [a, b];
    });
    run('zh-bialgebra', dd => { const a = addN(dd, NT.H_BOX, 0, 100, { inputs: rnd(3), outputs: 1 }); const x = addN(dd, NT.X_SPIDER, 0, 0, { inputs: 1, outputs: rnd(3) }); w(dd, a, 0, x, 0); return [a, x]; });
    run('hbox-double', dd => {
      const k = 2 + rnd(2), z = addN(dd, NT.Z_SPIDER, 0, 100, { inputs: rnd(2), outputs: k, label: PH[rnd(PH.length)] }), a = addN(dd, NT.H_BOX, 0, 0, { inputs: k, outputs: rnd(3), label: PH[rnd(PH.length)] });
      for (let i = 0; i < k; i++) w(dd, z, i, a, i); return [z, a];
    });
    run('hbox-pi', dd => { const p = addN(dd, NT.Z_SPIDER, 0, 100, { inputs: 0, outputs: 1, label: 'π' }); const a = addN(dd, NT.H_BOX, 0, 0, { inputs: 1 + rnd(2), outputs: 1 + rnd(2) }); w(dd, p, 0, a, 0); return [p, a]; });
    run('hbox-one', dd => { const x = addN(dd, NT.X_SPIDER, 0, 100, { inputs: 0, outputs: 1, label: 'π' }); const a = addN(dd, NT.H_BOX, 0, 0, { inputs: 1 + rnd(2), outputs: rnd(3), label: PH[rnd(PH.length)] }); w(dd, x, 0, a, 0); return [x, a]; });
    run('hbox-zero', dd => { const x = addN(dd, NT.X_SPIDER, 0, 100, { inputs: 0, outputs: 1 }); const a = addN(dd, NT.H_BOX, 0, 0, { inputs: 1 + rnd(2), outputs: rnd(3), label: PH[rnd(PH.length)] }); w(dd, x, 0, a, 0); return [x, a]; });
    run('hbox-fourier', dd => { const n = 1 + rnd(4), i = rnd(n + 1); return [addN(dd, NT.H_BOX, 0, 0, { inputs: i, outputs: n - i, label: PH[rnd(PH.length)] })]; });
    run('hbox-spider', dd => [addN(dd, NT.H_BOX, 0, 0, { inputs: 0, outputs: 1, label: PH[rnd(PH.length)] })]);
    run('hbox-had', dd => [addN(dd, NT.H_BOX, 0, 0, { inputs: 1, outputs: 1 })]);
  }
  assert(!bad.length, `Every H-box rewrite keeps the numbers exactly, on 72 random diagrams (${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ')})${bad.length ? ': not ' + bad.join(', ') : ''}`);
  // the Fourier transform there and back (PQS Thm 10.2.2), 2–4 legs: the same numbers, and one H-box with the phase it started with
  {
    const trips = [], fails = [];
    for (let t = 0; t < 12; t++) {
      const n = 2 + (t % 3), i = rnd(n + 1), lab = ['', 'π/2', '-π/2', 'π/4', '3π/4'][rnd(5)];
      const dd = new DiagramDocument('ft'); const h0 = addN(dd, NT.H_BOX, 0, 0, { inputs: i, outputs: n - i, label: lab });
      const start = ev(dd), fwd = applyRewrite(dd, rulesFor(dd, [h0.id]).find(r => r.id === 'hbox-fourier'));
      const sel = fwd.nodes.map(x => x.id), r = rulesFor(dd, sel).find(x => x.id === 'hbox-fourier-back');
      const res = r && applyRewrite(dd, r), hs = [...dd.nodes.values()].filter(x => x.type === NT.H_BOX);
      const same = hs.length === 1 && (hs[0].label || 'π') === (lab || 'π');
      if (fwd.ok && res && res.ok && Tensor.equal(start, ev(dd), 1e-8) && same) trips.push(n); else fails.push(`${n} legs, ${lab || 'π'}`);
    }
    assert(!fails.length, `Fourier transform and back: an H-box with 2–4 legs comes back with its phase and numbers (${trips.length} diagrams)${fails.length ? '; not ' + fails.join(', ') : ''}`);
    // seven ±π/4 gadgets on three wires (PQS (10.6)) are CCZ: the spiders stay, as they have an input and an output each
    const dd = new DiagramDocument('ccz-back');
    const zs = [0, 1, 2].map(k => addN(dd, NT.Z_SPIDER, k * 80, 0, { inputs: 1, outputs: 1, label: 'π/4' }));
    const gad = (on, label) => { const hub = addN(dd, NT.X_SPIDER, 0, 90, { inputs: 1, outputs: on.length }), leaf = addN(dd, NT.Z_SPIDER, 0, 140, { inputs: 0, outputs: 1, label });
      w(dd, leaf, 0, hub, 0); on.forEach((z, j) => { z.inputs++; w(dd, hub, j, z, z.inputs - 1); }); return [hub, leaf]; };
    const parts = [...gad([zs[0], zs[1]], '-π/4'), ...gad([zs[0], zs[2]], '-π/4'), ...gad([zs[1], zs[2]], '-π/4'), ...gad(zs, 'π/4')];
    const all = [...zs, ...parts].map(x => x.id), start = ev(dd);
    const r = rulesFor(dd, all).find(x => x.id === 'hbox-fourier-back'), res = r && applyRewrite(dd, r);
    const hs = [...dd.nodes.values()].filter(x => x.type === NT.H_BOX);
    assert(res && res.ok && hs.length === 1 && hs[0].label === '' && Tensor.equal(start, ev(dd), 1e-8),
      'Seven ±π/4 gadgets on three wires go back to one phase-free H-box on three Z spiders, a CCZ (PQS (10.6), (10.14))');
    // one gadget with the wrong sign, or one missing, and it is not offered
    const dd2 = new DiagramDocument('no-back');
    const z2 = [0, 1].map(k => addN(dd2, NT.Z_SPIDER, k * 80, 0, { inputs: 1, outputs: 1, label: 'π/2' }));
    const hub = addN(dd2, NT.X_SPIDER, 40, 90, { inputs: 1, outputs: 2 }), leaf = addN(dd2, NT.Z_SPIDER, 40, 140, { inputs: 0, outputs: 1, label: 'π/2' });
    w(dd2, leaf, 0, hub, 0); z2.forEach((z, j) => { z.inputs++; w(dd2, hub, j, z, 1); });
    const offeredBack = ids => rulesFor(dd2, ids).some(x => x.id === 'hbox-fourier-back');
    assert(!offeredBack([...z2, hub, leaf].map(x => x.id)) && !offeredBack(z2.map(x => x.id)), 'A gadget with the wrong sign, or none at all, is not offered as an H-box');
    leaf.label = '-π/2';
    assert(offeredBack([...z2, hub, leaf].map(x => x.id)), '…and with the sign put right it is (a CZ-like H-box with phase π)');
  }
  // a wrong one is refused: a two-legged H-box with phase π/2 is not the Hadamard
  d = new DiagramDocument('no'); h = addN(d, NT.H_BOX, 0, 0, { inputs: 1, outputs: 1, label: 'π/2' });
  assert(!rulesFor(d, [h.id]).some(r => r.id === 'hbox-had') && !applyRewrite(d, { id: 'hbox-had', ctx: { n: h, toH: true } }).ok,
    'An H-box with phase π/2 is not offered as a Hadamard, and forcing it is refused');
  // Z spider ↔ H-box is offered only in a diagram that has H-boxes
  d = new DiagramDocument('z'); const z1 = addN(d, NT.Z_SPIDER, 0, 0, { inputs: 0, outputs: 1, label: 'π/4' });
  const offered = () => rulesFor(d, [z1.id]).some(r => r.id === 'hbox-spider');
  const without = offered(); addN(d, NT.H_BOX, 90, 0);
  assert(!without && offered(), 'A one-legged Z spider is offered as an H-box only once the diagram has H-boxes');
}

log('\n=== M1s: Phase functions as ANDs and classical oracles (PQS §10.1.3, §10.3) ===');
{
  const circ = (n, cells) => { const c = new CircuitDocument('b', n); c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } }); return c; };
  const str = ts => ts.map(t => t.mask + ':' + t.phase).join(' ');
  const ccz = booleanOf(circ(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'Z']]));
  assert(ccz.phase.terms.length === 7 && str(andForm(ccz.phase.terms)) === '7:π', '(10.6) CCZ: seven ±π/4 parities are the one AND term π·x0x1x2');
  assert(str(andFormOfTable(ccz.table).terms) === '7:π', '…and the truth table gives the same AND form');
  const cs = booleanOf(circ(2, [[0, 0, 'ctrl'], [0, 1, 'S']]));
  assert(str(andFormOfTable(cs.table).terms) === '3:π/2', 'CS: φ = (π/2)·x0x1');
  const tt = booleanOf(circ(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'X'], [1, 2, 'T'], [2, 0, 'Z']]));
  assert(!tt.affine && str(andFormOfTable(tt.table).terms) === '1:π 4:π/4 3:π/4 7:3π/2', 'A Toffoli then T: φ = π x0 + π/4 x2 + π/4 x0x1 − π/2 x0x1x2, though f is not affine');
  // random diagonal/CNOT circuits: the AND form from the parities equals the one from the truth table
  const G = ['Z', 'S', 'T', 'Sdg', 'Tdg']; let rnd = 7, ok = 0, all = 0;
  const R = k => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd % k; };
  for (let k = 0; k < 120; k++) {
    const n = 2 + R(3), cells = [];
    for (let t = 0; t < 4; t++) { const g = R(n); cells.push([t, g, G[R(5)]]); for (let q = 0; q < n; q++) if (q !== g && R(3) === 0) cells.push([t, q, 'ctrl']); }
    const a = booleanOf(circ(n, cells)); if (!a.phase) continue; all++;
    const f = andFormOfTable(a.table);
    if (str(andForm(a.phase.terms)) === str(f.terms) && f.constant.equals(a.phase.constant.mod2())) ok++;
  }
  assert(all > 50 && ok === all, `The two routes to the AND form agree on ${ok}/${all} random circuits`);
  const tof = booleanOf(circ(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'X']]));
  assert(JSON.stringify(oracleOf(tof.table, 3)) === '{"xs":[0,1],"targets":[{"q":2,"anf":[3]}]}', 'Toffoli is the classical oracle for AND (PQS Example 10.3.3)');
  const maj = booleanOf(circ(4, [[0, 0, 'X'], [0, 1, 'ctrl'], [1, 1, 'X'], [1, 2, 'ctrl'], [2, 0, 'ctrl'], [2, 1, 'ctrl'], [2, 3, 'X'], [3, 1, 'X'], [3, 2, 'ctrl'], [4, 0, 'X'], [4, 1, 'ctrl'], [5, 1, 'ctrl'], [5, 3, 'X']]));
  assert(JSON.stringify(oracleOf(maj.table, 4).targets) === '[{"q":3,"anf":[3,5,6]}]', 'A majority circuit is the oracle for x0x1 ⊕ x0x2 ⊕ x1x2');
  assert(oracleOf(booleanOf(circ(2, [[0, 0, 'swap'], [0, 1, 'swap']])).table, 2) === null, 'A swap is not an oracle: no wire is left alone');
  assert(oracleOf(ccz.table, 3) === null, '…nor is a circuit with phases');
}

log('\n=== M1t: Part II Chapter 10 — its exercises solved, and the gate rules of its grader (PQS §10.2–10.4) ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const store = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  const open = async id => { DocumentStore.clear(); const wb = await store.load(id); openWorkbookDocuments(wb); return wb.exercise; };
  const results = ex => gradeExercise(ex.checks, { store: DocumentStore, formulas: [], answers: {} }).results.map(r => !!r.ok);
  const setC = (name, cells) => { const c = DocumentStore.list('circuit').find(x => x.name === name); c._edit(() => { c.columns = []; for (const [t, q, gate] of cells) { while (c.columns.length <= t) c.columns.push(Array(c.nQubits).fill(null)); c.columns[t][q] = { gate }; } }); };
  const cx = (t, c, x) => [[t, c, 'ctrl'], [t, x, 'X']], tof = (t, a, b, x) => [[t, a, 'ctrl'], [t, b, 'ctrl'], [t, x, 'X']];
  // 10.2: (10.26) and (10.31), rule by rule
  {
    const ex = await open('pqs10-ex02');
    const by = (d, k) => [...d.nodes.values()].filter(n => n.type.key === k);
    const adj = (d, a, b) => d.wires.some(w => (w.fromNodeId === a.id && w.toNodeId === b.id) || (w.fromNodeId === b.id && w.toNodeId === a.id));
    const state = d => by(d, 'x-spider').find(n => n.inputs + n.outputs === 1);
    const hb = (d, k) => by(d, 'h-box').filter(n => n.inputs + n.outputs === k);
    const onH = d => { const h = hb(d, 3)[0]; return [by(d, 'x-spider').find(n => n.inputs + n.outputs === 1 && adj(d, n, h)), h]; };
    const run = (name, moves) => {
      const p = DocumentStore.list('proof').find(x => x.name === name);
      let at = 0;
      for (const [rule, pick] of moves) {
        at = p.duplicateStep(at); const d = p.steps[at].diagram;
        const r = rulesFor(d, pick(d).map(n => n.id)).find(x => x.id === rule);
        if (!r) return `${rule} is not offered`;
        const res = applyRewrite(d, r); if (!res.ok) return res.why;
        p.steps[at].relation = res.relation; p.steps[at].note = r.name; p.steps[at].ops = [{ op: 'rewrite', rule, sel: [] }];
      }
      return p.goalStatus().solved ? 'solved' : p.goalStatus().message;
    };
    assert(results(ex).every(ok => !ok), 'Exercise 10.2: neither proof is solved on the starter');
    const one = run('Control set to |1⟩', [['copy', d => [state(d), by(d, 'z-spider').find(n => n.x === 120)]], ['hbox-one', onH],
      ['hbox-had', d => [hb(d, 2)[0]]], ['hbox-had', d => [hb(d, 2)[0]]], ['hh', d => by(d, 'hadamard')], ['numbers', d => by(d, 'scalar')]]);
    assert(one === 'solved', `(10.26) |1⟩ on a Toffoli's control leaves a CNOT: copy, H-box absorbs |1⟩, two Hadamards cancel (${one})`);
    const zero = run('Control set to |0⟩', [['copy', d => [state(d), by(d, 'z-spider').find(n => n.x === 120)]], ['hbox-zero', onH],
      ['fuse', d => { const z = by(d, 'z-spider').find(n => n.x === 220 && n.inputs + n.outputs === 3); return [z, by(d, 'z-spider').find(n => n !== z && n.inputs + n.outputs === 1 && adj(d, n, z))]; }],
      ['identity', d => [by(d, 'z-spider').find(n => n.inputs + n.outputs === 2)]], ['hbox-had', d => [hb(d, 2)[0]]],
      ['colour', d => [by(d, 'z-spider').find(n => n.inputs + n.outputs === 1)]],
      ['fuse', d => { const x = by(d, 'x-spider').find(n => n.inputs + n.outputs === 3); return [x, by(d, 'x-spider').find(n => n !== x && n.inputs + n.outputs === 1 && adj(d, n, x))]; }],
      ['identity', d => [by(d, 'x-spider').find(n => n.inputs + n.outputs === 2)]], ['numbers', d => by(d, 'scalar')]]);
    assert(zero === 'solved', `(10.31) |0⟩ on a control leaves the identity: copy, |0⟩ explodes the H-box, then fusion (${zero})`);
    assert(results(ex).every(ok => ok), '…and Exercise 10.2 grades both proofs as solved');
  }
  // 10.3: one Toffoli for a controlled swap; a controlled H from T gates, not a controlled-H gate
  {
    const ex = await open('pqs10-ex03');
    setC('Controlled swap', [...cx(0, 2, 1), ...tof(1, 0, 1, 2), ...cx(2, 2, 1)]);
    setC('Controlled H', [[0, 1, 'S'], [1, 1, 'H'], [2, 1, 'T'], ...cx(3, 0, 1), [4, 1, 'Tdg'], [5, 1, 'H'], [6, 1, 'Sdg']]);
    assert(results(ex).join() === 'true,true', 'Exercise 10.3: CNOT·Toffoli·CNOT is a controlled swap, S H T · CNOT · T† H S† a controlled H (PQS Exercise 10.6)');
    setC('Controlled swap', [...tof(0, 0, 2, 1), ...tof(1, 0, 1, 2), ...tof(2, 0, 2, 1)]);
    setC('Controlled H', [[0, 0, 'ctrl'], [0, 1, 'H']]);
    assert(results(ex).join() === 'false,false', '…three Toffolis (maxToffolis) and a controlled-H gate (controlledGates) are refused');
  }
  // 10.4: the majority oracle with one Toffoli
  {
    const ex = await open('pqs10-ex04'), maj = ex.checks.find(c => c.kind === 'diagram');
    const ok = () => gradeExercise([maj], { store: DocumentStore, formulas: [] }).passed === 1;
    setC('Yours', [...cx(0, 1, 0), ...cx(1, 2, 1), ...tof(2, 0, 1, 3), ...cx(3, 2, 1), ...cx(4, 1, 0), ...cx(5, 1, 3)]);
    const one = ok();
    setC('Yours', [...tof(0, 0, 1, 3), ...tof(1, 0, 2, 3), ...tof(2, 1, 2, 3)]);
    assert(one && !ok(), 'Exercise 10.4: PQS (10.57) passes with one Toffoli; the normal form’s three Toffolis do not');
  }
  // 10.5: (10.61), a 3-controlled Toffoli from four Toffolis and a borrowed bit
  {
    const ex = await open('pqs10-ex05');
    setC('Borrowed', [...tof(0, 2, 3, 4), ...tof(1, 0, 1, 3), ...tof(2, 2, 3, 4), ...tof(3, 0, 1, 3)]);
    const a = results(ex)[0];
    setC('Borrowed', [...tof(0, 0, 1, 3), ...tof(1, 2, 3, 4), ...tof(2, 0, 1, 3)]);
    const b = results(ex)[0];
    setC('Borrowed', [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'ctrl'], [0, 4, 'X']]);
    assert(a && !b && !results(ex)[0], 'Exercise 10.5: (10.61) passes; (10.59), which needs b = 0, and one 3-controlled gate (maxControls) do not');
  }
}

log('\n=== M1c: Proving a dilation, rule by rule (⏚ into a spider, ⏚ as a sum, basis copy) ===');
{
  // The dephasing dilation: a CNOT onto an environment in |0⟩, which is discarded
  const dil = () => { const c = new CircuitDocument('deph', 2);
    c.setInput(1, '0'); c.setCell(0, 0, { gate: 'ctrl' }); c.setCell(0, 1, { gate: 'X' }); c.setOutput(1, 'discard'); return c.doubledDiagram(); };
  const of = (d, k) => [...d.nodes.values()].filter(n => n.type.key === k);
  const apply = (d, nodes, id) => { const r = rulesFor(d, nodes.map(n => n.id)).find(x => x.id === id); return r ? applyRewrite(d, r) : { ok: false, why: `${id} does not apply` }; };
  const start = () => { const d = dil(); apply(d, of(d, 'x-spider'), 'fuse'); apply(d, of(d, 'x-spider'), 'identity'); return d; };
  let d = start();
  assert(of(d, 'z-spider').length === 1 && of(d, 'discard').length === 1 && d.nodes.size === 2, 'Fusing |0⟩ into the CNOT’s X spider leaves the doubled copy spider, one output discarded');
  let r = apply(d, of(d, 'discard'), 'discard-leg');
  const dot = of(d, 'dot')[0];
  assert(r.ok && r.relation === '=' && d.nodes.size === 1 && dot && dot.inputs === 1 && dot.outputs === 1
    && dot.portIsThick('in', 0) && dot.portIsThick('out', 0), '⏚ fused into the quantum spider: one white dot, thick in and out — decoherence (PQP (8.63), Thm 8.72)');
  d = start();
  r = apply(d, of(d, 'discard'), 'discard-sum');
  assert(r.ok && d.sumIndices.join() === 'i' && of(d, 'effect')[0].label === 'i' && of(d, 'effect')[0].thick, '⏚ = Σᵢ doubled ⟨i| (PQP (6.37))');
  r = apply(d, [...of(d, 'z-spider'), ...of(d, 'effect')], 'copy');
  assert(r.ok && r.relation === '=' && of(d, 'state').length === 1 && of(d, 'effect').length === 1 && of(d, 'z-spider').length === 0,
    'Doubled ⟨i| copies through the Z spider: Σᵢ |i⟩⟨i| doubled, the Kraus form with K_i = |i⟩⟨i|');
  const back = apply(d, of(d, 'effect'), 'discard-sum');
  assert(!back.ok, 'A summed effect is not folded back into ⏚ while the index is used elsewhere');
  const e = new DiagramDocument('e'); e.sumIndices = ['i'];
  const ew = new DiagramNode(NT.IDENTITY, 200, 300); ew.thick = true; e.nodes.set(ew.id, ew);
  const ef = new DiagramNode(NT.EFFECT, 200, 200); ef.thick = true; ef.label = 'i'; e.nodes.set(ef.id, ef);
  e.wires.push(new DiagramWire(ew.id, 0, ef.id, 0));
  r = apply(e, [ef], 'discard-sum');
  assert(r.ok && of(e, 'discard').length === 1 && !e.sumIndices.length, 'And back: Σᵢ doubled ⟨i| is ⏚');
  // A thin Z spider copies a thin |1⟩
  const t = new DiagramDocument('t');
  const z = new DiagramNode(NT.Z_SPIDER, 200, 250); z.inputs = 1; z.outputs = 2; t.nodes.set(z.id, z);
  const one = new DiagramNode(NT.STATE, 200, 330); one.label = '1'; t.nodes.set(one.id, one);
  t.wires.push(new DiagramWire(one.id, 0, z.id, 0));
  r = apply(t, [z, one], 'copy');
  assert(r.ok && r.relation === '=' && of(t, 'state').length === 2 && of(t, 'state').every(n => n.label === '1'), 'A Z spider copies |1⟩: |1⟩ ⊗ |1⟩');
  const plus = new DiagramDocument('p');
  const z2 = new DiagramNode(NT.Z_SPIDER, 200, 250); z2.inputs = 1; z2.outputs = 2; plus.nodes.set(z2.id, z2);
  const ps = new DiagramNode(NT.STATE, 200, 330); ps.label = '+'; plus.nodes.set(ps.id, ps);
  plus.wires.push(new DiagramWire(ps.id, 0, z2.id, 0));
  assert(!rulesFor(plus, [z2.id, ps.id]).some(x => x.id === 'copy'), '…but not |+⟩ (the Z spider copies only its own basis)');
}

log('\n=== M2: Teleportation ===');
{
  const c = new CircuitDocument('teleport', 3);
  c.setInput(1, '0'); c.setInput(2, '0');
  c.setCell(0, 1, { gate: 'H' }); c.setCell(1, 1, { gate: 'ctrl' }); c.setCell(1, 2, { gate: 'X' });   // Bell pair on 1, 2
  c.setCell(2, 0, { gate: 'ctrl' }); c.setCell(2, 1, { gate: 'X' }); c.setCell(3, 0, { gate: 'H' });  // Bell measurement…
  c.setCell(4, 0, { gate: 'measure' }); c.setCell(4, 1, { gate: 'measure' });
  c.setCell(5, 1, { gate: 'ctrl' }); c.setCell(5, 2, { gate: 'X' });                                   // …and corrections
  c.setCell(6, 0, { gate: 'ctrl' }); c.setCell(6, 2, { gate: 'Z' });
  c.setOutput(0, 'discard'); c.setOutput(1, 'discard');
  const T = contractIR(c.toIR()).tensor;
  assert(T && Tensor.equal(T, Tensor.identity(4), 1e-9), 'Measure, correct, discard the bits: exactly the identity channel on the doubled wire');
  const d = c.doubledDiagram();
  assert([...d.nodes.values()].filter(n => n.type.key === 'dot').length === 6,
    'White dots: two measurements, two classical controls, and two deletes (the discarded bits)');
  c.setCell(6, 0, null);
  const broken = contractIR(c.toIR()).tensor;
  assert(!Tensor.equal(broken, Tensor.identity(4), 1e-6), 'Without the Z correction it is not the identity');
}

log('\n=== M3: Classical wires are typed ===');
{
  const c = new CircuitDocument('typed', 1);
  c.setCell(0, 0, { gate: 'measure' }); c.setCell(1, 0, { gate: 'H' });
  const err = c.toIR().diagnostics.find(d => d.severity === 'error');
  assert(err && /classical/.test(err.message), `A gate after the measurement is an error: "${err && err.message}"`);
  const o = new CircuitDocument('out', 1); o.setCell(0, 0, { gate: 'measure' }); o.setOutput(0, '+');
  assert(o.toIR().diagnostics.some(d => d.severity === 'error' && /not \+/.test(d.message)), 'A classical wire can’t end in ⟨+|');
  assert(circuitToDirac(c).latex === '' && /not available yet/.test(circuitToDirac(c).info), 'Dirac: not available yet (said so)');
  const pure = new CircuitDocument('pure', 1); pure.setCell(0, 0, { gate: 'H' });
  assert(!pure.isMixed() && contractIR(pure.toIR()).tensor.rows === 2, 'Circuits without measurement are unchanged');
  const j = CircuitDocument.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
  assert(j.isMixed() && j.columns[0][0].gate === 'measure', 'Measurements are saved');
}


log('\n=== D1: Quantum processes in Dirac notation — familiar and PQP ===');
{
  const mk = (n, f) => { const c = new CircuitDocument('p', n); f(c); return c; };
  const check = (c, latex) => { const sc = new SyncController(c); sc.onDiracChanged(latex, true); sc.verifyNow(); const r = sc.state; sc.destroy(); return r; };
  const meas = mk(1, c => c.setCell(0, 0, { gate: 'measure' }));
  const g = meas.generateDirac();
  assert(g.familiar.latex === '\\rho \\mapsto |0\\rangle\\langle 0| \\rho |0\\rangle\\langle 0| + |1\\rangle\\langle 1| \\rho |1\\rangle\\langle 1|',
    `Measurement, familiar: ${g.familiar.latex}`);
  assert(g.pqp.latex === '\\sum_{i} |i\\rangle \\otimes \\widehat{\\langle i|}', `Measurement, PQP: ${g.pqp.latex}`);
  assert(check(meas, g.familiar.latex) === 'synced' && check(meas, g.pqp.latex) === 'synced', 'Both generated forms verify');
  assert(check(meas, '\\rho \\mapsto \\sum_{i} |i\\rangle\\langle i| \\rho |i\\rangle\\langle i|') === 'synced', 'A student’s Σᵢ |i⟩⟨i| ρ |i⟩⟨i| verifies');
  assert(check(meas, '\\sum_i |i\\rangle \\hat{\\langle i|}') === 'synced', 'and so does Σᵢ |i⟩ ⟨i|̂ (\\hat, juxtaposed)');
  assert(check(meas, '\\rho \\mapsto \\rho') === 'not-equivalent', 'ρ ↦ ρ is not a measurement (it keeps coherences on a classical wire)');
  const disc = mk(1, c => c.setOutput(0, 'discard'));
  assert(check(disc, '\\rho \\mapsto \\mathrm{tr}(\\rho)') === 'synced', 'Discarding: ρ ↦ tr(ρ)');
  assert(check(disc, '\\sum_{i} \\widehat{\\langle i|}') === 'synced', 'Discarding, PQP: Σᵢ ⟨i|̂');
  const coin = mk(1, c => { c.setInput(0, '0'); c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'measure' }); });
  assert(coin.generateDirac().familiar.latex === '\\frac{1}{2}|0\\rangle\\langle 0| + \\frac{1}{2}|1\\rangle\\langle 1|', 'A state, familiar: its density operator ½|0⟩⟨0| + ½|1⟩⟨1|');
  assert(check(coin, '\\frac{1}{2}(|0\\rangle\\langle 0| + |1\\rangle\\langle 1|)') === 'synced', 'and the student’s ½(|0⟩⟨0| + |1⟩⟨1|) verifies');
  assert(check(coin, '\\frac{1}{2}|0\\rangle + \\frac{1}{2}|1\\rangle') === 'synced', 'PQP: a probability distribution on the classical wire, ½|0⟩ + ½|1⟩');
  const dh = mk(1, c => { c.setCell(0, 0, { gate: 'H' }); c.setOutput(0, 'discard'); });
  assert(check(dh, '\\rho \\mapsto \\mathrm{tr}(H \\rho H^\\dagger)') === 'synced', 'Composition inside the trace: tr(HρH†)');
  const tel = new CircuitDocument('teleport', 3);
  tel.setInput(1, '0'); tel.setInput(2, '0');
  for (const [t, q, gate] of [[0, 1, 'H'], [1, 1, 'ctrl'], [1, 2, 'X'], [2, 0, 'ctrl'], [2, 1, 'X'], [3, 0, 'H'], [4, 0, 'measure'], [4, 1, 'measure'],
    [5, 1, 'ctrl'], [5, 2, 'X'], [6, 0, 'ctrl'], [6, 2, 'Z']]) tel.setCell(t, q, { gate });
  tel.setOutput(0, 'discard'); tel.setOutput(1, 'discard');
  const tg = tel.generateDirac();
  assert(tg.familiar.latex === '\\rho \\mapsto \\rho' && tg.pqp.latex === '\\widehat{I}', `Teleportation: ${tg.familiar.latex}  |  ${tg.pqp.latex}`);
  assert(check(tel, '\\rho \\mapsto \\rho') === 'synced', 'and ρ ↦ ρ verifies against the circuit');
  // A process typed for a plain linear map is refused with a reason
  const pure = new CircuitDocument('pure', 1); pure.setCell(0, 0, { gate: 'H' });
  assert(check(pure, '\\rho \\mapsto H \\rho H') === 'not-equivalent', 'ρ ↦ … against a linear map: not equivalent (said why)');
  // Shapes: a doubled matrix of the wrong size is explained
  assert(check(meas, '|0\\rangle\\langle 0|') === 'not-equivalent', 'An operator for a process with an input: not equivalent');
}

log('\n=== D2: Sums over a basis in Dirac notation ===');
{
  const r = new DiagramDocument('res'); r.sumIndices = ['i'];
  addN(r, NT.EFFECT, 100, 220, { label: 'i' }); addN(r, NT.STATE, 100, 120, { label: 'i' });
  const g = r.generateDirac();
  assert(!!g.latex, `Σᵢ |i⟩⟨i| generates: ${g.latex}`);
  const sc = new SyncController(r);
  for (const [tex, want] of [[g.latex, 'synced'], ['\\sum_i |i\\rangle\\langle i|', 'synced'], ['I', 'synced'], ['|0\\rangle\\langle 0|', 'not-equivalent']]) {
    sc.onDiracChanged(tex, true); sc.verifyNow();
    assert(sc.state === want, `${tex} → ${want}`);
  }
  sc.destroy();
  const T = evaluateDiagram(diagramToIR(r)).tensor;
  assert(Tensor.equal(T, Tensor.identity(2)), 'The diagram with its Σ evaluates to the identity');
  const pd = evalProcess(parseDirac('\\widehat{H}'), { in: ['q'], out: ['q'] }).tensor;
  const Hd = new DiagramDocument('Hd'); const h = addN(Hd, NT.HADAMARD, 100, 150); h.thick = true;
  assert(Tensor.equal(pd, contractIR(diagramToIR(Hd)).tensor, 1e-9), '\\widehat{H} equals the doubled H drawn thick');
}


log('\n=== T1: Pulling taut — snakes, crossings, bends ===');
{
  const kinds = d => [...d.nodes.values()].map(n => n.type.key).sort().join(',');
  const same = (a, b) => checkStep(a.toIR(), b.toIR(), '=').status === 'ok';
  // The snake: a cup and a cap → one plain wire
  const sn = new DiagramDocument('snake');
  const cap = addN(sn, NT.CAP, 100, 110), cup = addN(sn, NT.CUP, 160, 210);
  w(sn, cup, 0, cap, 1);
  const before = DiagramDocument.copyOf(sn);
  const r = pullTautChecked(sn);
  assert(r.ok && kinds(sn) === 'identity' && sn.wires.length === 0, `Snake → a plain wire (${kinds(sn)})`);
  assert(same(before, sn), 'and it is the same map (the yanking equation)');
  assert(!pullTautChecked(sn).ok && /Already taut/.test(pullTautChecked(sn).why), 'Pulling again: already taut');

  // Two crossings cancel (σ∘σ = 1): f → h, g → k, no swaps left
  const x2 = new DiagramDocument('x2');
  const f = addN(x2, NT.MORPHISM, 100, 300, { label: 'f' }), g = addN(x2, NT.MORPHISM, 200, 300, { label: 'g' });
  const s1 = addN(x2, NT.SWAP, 150, 220), s2 = addN(x2, NT.SWAP, 150, 140);
  const h = addN(x2, NT.MORPHISM, 100, 60, { label: 'h' }), k = addN(x2, NT.MORPHISM, 200, 60, { label: 'k' });
  w(x2, f, 0, s1, 0); w(x2, g, 0, s1, 1); w(x2, s1, 0, s2, 0); w(x2, s1, 1, s2, 1); w(x2, s2, 0, h, 0); w(x2, s2, 1, k, 0);
  const x2b = DiagramDocument.copyOf(x2);
  assert(pullTautChecked(x2).ok && !kinds(x2).includes('swap'), 'Two crossings: both swaps go');
  const to = (a) => x2.wires.find(x => x.fromNodeId === a.id).toNodeId;
  assert(to(f) === h.id && to(g) === k.id && same(x2b, x2), 'f feeds h and g feeds k again (σ∘σ = 1)');

  // One needed crossing: the swap goes, the wires just cross
  const x1 = new DiagramDocument('x1');
  const f1 = addN(x1, NT.MORPHISM, 100, 300, { label: 'f' }), g1 = addN(x1, NT.MORPHISM, 200, 300, { label: 'g' });
  const sw = addN(x1, NT.SWAP, 150, 200);
  const h1 = addN(x1, NT.MORPHISM, 100, 80, { label: 'h' }), k1 = addN(x1, NT.MORPHISM, 200, 80, { label: 'k' });
  w(x1, f1, 0, sw, 0); w(x1, g1, 0, sw, 1); w(x1, sw, 0, h1, 0); w(x1, sw, 1, k1, 0);
  const x1b = DiagramDocument.copyOf(x1);
  assert(pullTautChecked(x1).ok && !kinds(x1).includes('swap') && same(x1b, x1), 'One crossing: no swap node, the wires cross (only connectivity matters)');
  assert(x1.wires.some(x => x.fromNodeId === f1.id && x.toNodeId === k1.id), '…f still feeds k');

  // Two inputs joined by a cup with an extra snake: exactly one cup is left
  const tt = new DiagramDocument('tt');
  const hh = addN(tt, NT.MORPHISM, 80, 60, { label: 'h' }), kk = addN(tt, NT.MORPHISM, 300, 60, { label: 'k' });
  const c1 = addN(tt, NT.CUP, 120, 300), cp = addN(tt, NT.CAP, 190, 160), c2 = addN(tt, NT.CUP, 260, 260);
  w(tt, c1, 0, hh, 0); w(tt, c1, 1, cp, 0); w(tt, c2, 0, cp, 1); w(tt, c2, 1, kk, 0);
  const ttb = DiagramDocument.copyOf(tt);
  assert(pullTautChecked(tt).ok && kinds(tt) === 'cup,morphism,morphism' && same(ttb, tt), 'Two inputs: a snake goes, one cup ∪ stays');
  // Two outputs (states) joined through a cap and a snake: one cap is left
  const bb = new DiagramDocument('bb');
  const ps = addN(bb, NT.STATE, 80, 320, { label: 'ψ' }), ph = addN(bb, NT.STATE, 300, 320, { label: 'φ' });
  const k1c = addN(bb, NT.CAP, 120, 100), k2 = addN(bb, NT.CUP, 190, 240), k3 = addN(bb, NT.CAP, 260, 140);
  w(bb, ps, 0, k1c, 0); w(bb, k2, 0, k1c, 1); w(bb, k2, 1, k3, 0); w(bb, ph, 0, k3, 1);
  const bbb = DiagramDocument.copyOf(bb);
  assert(pullTautChecked(bb).ok && kinds(bb) === 'cap,state,state' && same(bbb, bb), 'Two outputs: one cap ∩ stays (⟨ψ|… as a bra-ket)');

  // Doubled wiring pulls taut too
  const dd = new DiagramDocument('dd');
  const dcap = addN(dd, NT.CAP, 100, 110), dcup = addN(dd, NT.CUP, 160, 210);
  dcap.thick = dcup.thick = true; w(dd, dcup, 0, dcap, 1);
  const ddb = DiagramDocument.copyOf(dd);
  const rd = pullTautChecked(dd);
  assert(rd.ok && kinds(dd) === 'identity' && [...dd.nodes.values()][0].thick && same(ddb, dd), 'A doubled snake → a thick wire');

  // A closed loop is a trace: left alone
  const lp = new DiagramDocument('loop');
  const lc = addN(lp, NT.CUP, 100, 200), lk = addN(lp, NT.CAP, 100, 100);
  w(lp, lc, 0, lk, 0); w(lp, lc, 1, lk, 1);
  assert(!planPullTaut(lp).changed, 'A closed loop (the dimension, a trace) is left as it is');

  // A bead on a two-output string keeps its side (no needless transpose)
  const bd = new DiagramDocument('bead');
  const s0 = addN(bd, NT.STATE, 80, 380, { label: 'ψ' }), fb = addN(bd, NT.MORPHISM, 80, 280, { label: 'f' });
  const s3 = addN(bd, NT.STATE, 300, 380, { label: 'φ' });
  const q1 = addN(bd, NT.CAP, 120, 120), q2 = addN(bd, NT.CUP, 190, 260), q3 = addN(bd, NT.CAP, 260, 160);
  w(bd, s0, 0, fb, 0); w(bd, fb, 0, q1, 0); w(bd, q2, 0, q1, 1); w(bd, q2, 1, q3, 0); w(bd, s3, 0, q3, 1);
  const bdb = DiagramDocument.copyOf(bd);
  const rb = pullTautChecked(bd);
  assert(rb.ok && rb.beadsTransposed === 0 && !fb.flip.v && same(bdb, bd), 'The bead f stays on ψ’s leg, upright');
}

log('\n=== T2: Pulling taut — every demo proof step ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const demos = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  let pulled = 0, failed = [];
  for (const item of await demos.list()) {
    openWorkbookDocuments(await demos.load(item.id));
    for (const p of DocumentStore.list('proof'))
      p.steps.forEach((st, k) => {
        const d = DiagramDocument.copyOf(st.diagram);
        if (!planPullTaut(d).changed) return;
        const before = DiagramDocument.copyOf(d);
        const r = pullTautChecked(d);
        if (!r.ok || checkStep(before.toIR(), d.toIR(), '=').status !== 'ok') failed.push(`${p.name} D${k + 1}`);
        else pulled++;
      });
  }
  assert(pulled >= 5 && failed.length === 0, `${pulled} demo proof steps pulled taut, each equal to the original${failed.length ? '; failed: ' + failed.join(', ') : ''}`);
  // The necklace: three boxes on a snake → stacked a, bᵀ, c (Prop. 4.30 twice, then yanking)
  openWorkbookDocuments(await demos.load('sliding-round-bends'));
  const nk = DiagramDocument.copyOf(DocumentStore.list('proof').find(p => p.name === 'The necklace').steps[0].diagram);
  const r = pullTautChecked(nk);
  const col = [...nk.nodes.values()].filter(n => n.type.key === 'morphism').sort((a, b) => b.y - a.y);
  assert(r.ok && col.map(n => n.label + (n.flip.v ? 'ᵀ' : '')).join(' ') === 'a bᵀ c' && new Set(col.map(n => Math.round(n.x))).size === 1,
    `The necklace pulled taut: ${col.map(n => n.label + (n.flip.v ? 'ᵀ' : '')).join(' ')}, in one column`);
}


log('\n=== K1: Rewrite rules on a selection ===');
{
  const desc = d => [...d.nodes.values()].map(n => `${n.type.key}${n.label ? '(' + n.label + ')' : ''}`).sort().join(' ');
  const go = (d, nodes, id) => { const r = rulesFor(d, nodes.map(n => n.id)).find(x => x.id === id); return r ? applyRewrite(d, r) : { ok: false, why: 'no match' }; };
  // fusion: α and β → α+β, exactly (checked with α, β symbolic)
  let d = new DiagramDocument('f');
  let a = addN(d, NT.Z_SPIDER, 100, 200, { label: 'α', inputs: 1, outputs: 1 }), b = addN(d, NT.Z_SPIDER, 100, 100, { label: 'β', inputs: 1, outputs: 2 });
  w(d, a, 0, b, 0);
  assert(rulesFor(d, [a.id]).some(r => r.id === 'fuse'), 'Selecting one spider offers fusion with its same-color neighbor');
  let r = go(d, [a], 'fuse');
  assert(r.ok && r.relation === '=' && desc(d) === 'z-spider(α+β)' && [...d.nodes.values()][0].outputs === 2, 'Spider fusion: Z(α);Z(β) = Z(α+β), legs kept');
  d = new DiagramDocument('f2');
  a = addN(d, NT.X_SPIDER, 100, 200, { label: '3π/2', inputs: 1, outputs: 1 }); b = addN(d, NT.X_SPIDER, 100, 100, { label: 'π', inputs: 1, outputs: 1 }); w(d, a, 0, b, 0);
  assert(go(d, [a, b], 'fuse').ok && desc(d) === 'x-spider(π/2)', 'Phases add mod 2π: 3π/2 + π = π/2');
  // identity, H·H
  d = new DiagramDocument('id');
  const f = addN(d, NT.MORPHISM, 100, 300, { label: 'f' }), z = addN(d, NT.Z_SPIDER, 100, 200, { inputs: 1, outputs: 1 }), g = addN(d, NT.MORPHISM, 100, 100, { label: 'g' });
  w(d, f, 0, z, 0); w(d, z, 0, g, 0);
  assert(go(d, [z], 'identity').ok && desc(d) === 'morphism(f) morphism(g)' && d.wires.length === 1, 'A phase-free two-legged spider is a wire');
  d = new DiagramDocument('hh');
  const h1 = addN(d, NT.HADAMARD, 100, 200), h2 = addN(d, NT.HADAMARD, 100, 120); w(d, h1, 0, h2, 0);
  assert(go(d, [h1], 'hh').ok && desc(d) === 'identity', 'H·H = a wire');
  // An identity box (a Wire node) between two boxes vanishes (PQP 3.4); one with an open end is not offered
  d = new DiagramDocument('idbox');
  const ps = addN(d, NT.STATE, 100, 300, { label: 'ψ' }), pw = addN(d, NT.IDENTITY, 100, 220), pf = addN(d, NT.MORPHISM, 100, 140, { label: 'f' });
  w(d, ps, 0, pw, 0); w(d, pw, 0, pf, 0);
  r = go(d, [pw], 'identity-box');
  assert(r.ok && r.relation === '=' && desc(d) === 'morphism(f) state(ψ)' && d.wires.length === 1, `An identity box between ψ and f vanishes (=): ${desc(d)}`);
  d = new DiagramDocument('idopen');
  const os = addN(d, NT.STATE, 100, 300, { label: 'ψ' }), ow = addN(d, NT.IDENTITY, 100, 220); w(d, os, 0, ow, 0);
  assert(!rulesFor(d, [ow.id]).some(x => x.id === 'identity-box'), 'An identity box with an open end (the diagram’s own output wire) is not offered');
  // color change there and back
  d = new DiagramDocument('cc');
  const zc = addN(d, NT.Z_SPIDER, 100, 200, { label: 'α', inputs: 1, outputs: 2 });
  r = go(d, [zc], 'colour');
  assert(r.ok && r.relation === '=' && desc(d) === 'hadamard hadamard hadamard x-spider(α)', 'Color change: Z(α) = X(α) with H on all three legs');
  const xc = [...d.nodes.values()].find(n => n.type.key === 'x-spider');
  assert(rulesFor(d, [xc.id]).find(x => x.id === 'colour').name.includes('remove'), 'Back again is offered when every leg has an H');
  assert(go(d, [xc], 'colour').ok && desc(d) === 'z-spider(α)', 'and gives Z(α) back');
  // π-copy: exact scalar when numeric, ≈ when symbolic
  d = new DiagramDocument('pc');
  let p = addN(d, NT.X_SPIDER, 100, 260, { label: 'π', inputs: 1, outputs: 1 }), zz = addN(d, NT.Z_SPIDER, 100, 180, { label: 'π/4', inputs: 1, outputs: 2 }); w(d, p, 0, zz, 0);
  r = go(d, [zz], 'picopy');
  assert(r.ok && r.relation === '=' && r.scalar === 'e^(iπ/4)' && desc(d).includes('z-spider(-π/4)') && desc(d).split('x-spider(π)').length === 3,
    `π-copy at π/4: Z(−π/4), X(π) on both outputs, and the scalar ${r.scalar} — exact`);
  d = new DiagramDocument('pc2');
  p = addN(d, NT.X_SPIDER, 100, 260, { label: 'π', inputs: 1, outputs: 1 }); zz = addN(d, NT.Z_SPIDER, 100, 180, { label: 'α', inputs: 1, outputs: 1 }); w(d, p, 0, zz, 0);
  r = go(d, [zz, p], 'picopy');
  assert(r.ok && r.relation === '≈' && desc(d).includes('z-spider(-α)'), 'π-copy with α: Z(−α), equal up to the scalar e^{iα} (≈)');
  // state copy, complementarity
  d = new DiagramDocument('cp');
  const k = addN(d, NT.X_SPIDER, 100, 260, { label: 'π', inputs: 0, outputs: 1 }), zs = addN(d, NT.Z_SPIDER, 100, 180, { inputs: 1, outputs: 2 }); w(d, k, 0, zs, 0);
  r = go(d, [zs], 'copy');
  assert(r.ok && r.relation === '=' && desc(d) === 'scalar(1/√2) x-spider(π) x-spider(π)' || (r.ok && desc(d).split('x-spider(π)').length === 3), `Copy: |1⟩ through Z → two copies (${desc(d)})`);
  d = new DiagramDocument('hopf');
  const z2 = addN(d, NT.Z_SPIDER, 100, 200, { inputs: 1, outputs: 2 }), x2 = addN(d, NT.X_SPIDER, 100, 100, { inputs: 2, outputs: 1 });
  w(d, z2, 0, x2, 0); w(d, z2, 1, x2, 1);
  r = go(d, [z2, x2], 'hopf');
  assert(r.ok && d.wires.length === 0 && r.scalar === '1/2', 'Complementarity: two wires between Z and X disconnect (scalar 1/2)');
  // a rule that would be wrong is refused (here: forcing fusion on spiders of different colors)
  d = new DiagramDocument('no');
  const za = addN(d, NT.Z_SPIDER, 100, 200, { label: 'π', inputs: 1, outputs: 1 }), xa = addN(d, NT.X_SPIDER, 100, 100, { label: 'π', inputs: 1, outputs: 1 }); w(d, za, 0, xa, 0);
  assert(!rulesFor(d, [za.id, xa.id]).some(x => x.id === 'fuse'), 'Fusion is not offered for different colors');
  const bad = applyRewrite(d, { id: 'fuse', ctx: { a: za, b: xa } });
  assert(!bad.ok && d.nodes.size === 2, 'and forcing it (Z(π)·X(π) is not Z(2π)) is caught by the check — the diagram is left as it was');
}


// ===== TEXTBOOK SUPPORT (chapter 3) =====

log('\n=== X1: Number labels are numbers (PQP §3.4.1) ===');
{
  const near = (z, re, im = 0) => z && Math.abs(z[0] - re) < 1e-12 && Math.abs(z[1] - im) < 1e-12;
  assert(near(parseScalarLabel('2'), 2) && near(parseScalarLabel('0'), 0) && near(parseScalarLabel('-1'), -1), '2, 0, −1');
  assert(near(parseScalarLabel('1/√2'), Math.SQRT1_2) && near(parseScalarLabel('√2/2'), Math.SQRT1_2) && near(parseScalarLabel('0.5'), 0.5), '1/√2, √2/2, 0.5');
  assert(near(parseScalarLabel('i'), 0, 1) && near(parseScalarLabel('−i'), 0, -1) && near(parseScalarLabel('2i'), 0, 2) && near(parseScalarLabel('(1+i)/2'), 0.5, 0.5), 'i, −i, 2i, (1+i)/2');
  assert(near(parseScalarLabel('e^(iπ)'), -1) && near(parseScalarLabel('e^{iπ/2}'), 0, 1), 'e^(iπ) = −1, e^{iπ/2} = i');
  assert(parseScalarLabel('λ') === null && parseScalarLabel('s') === null && parseScalarLabel('2λ') === null && parseScalarLabel('1/0') === null && parseScalarLabel('') === null, 'λ, s, 2λ, 1/0 and empty are not numbers');
  const d = new DiagramDocument('n'); addN(d, NT.SCALAR, 100, 100, { label: '1/2' });
  const t = contractIR(diagramToIR(d)).tensor;
  assert(t && C.eq(t.get(0, 0), C.real(0.5)), 'A number node labeled 1/2 is the number ½');
  // the labels the Playground writes for numbers (a rewrite's scalar) read back as the same number
  let rt = 0, rtBad = [];
  for (const k of [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4]) for (let n = 0; n < 16; n++) {
    const r = Math.SQRT2 ** k, th = n * Math.PI / 8, z = [r * Math.cos(th), r * Math.sin(th)], s = niceScalar(z), v = parseScalarLabel(s);
    rt++; if (!v || Math.hypot(v[0] - z[0], v[1] - z[1]) > 1e-9) rtBad.push(s);
  }
  assert(!rtBad.length, `Every number label the Playground writes reads back as that number (${rt - rtBad.length}/${rt}${rtBad.length ? '; not: ' + rtBad.slice(0, 4).join(', ') : ''})`);
  assert(niceScalar([0.5, -0.5]) === '1/√2·e^(-iπ/4)' && niceScalar([Math.SQRT1_2 / 2, 0]) === '1/(2√2)', `…written e^(-iπ/4) and 1/(2√2) (${niceScalar([0.5, -0.5])}, ${niceScalar([Math.SQRT1_2 / 2, 0])})`);
  assert(near(parseScalarLabel('e^(i-π/4)'), Math.SQRT1_2, -Math.SQRT1_2) && near(parseScalarLabel('1/2√2'), Math.SQRT1_2 / 2), 'Labels older versions wrote, e^(i-π/4) and 1/2√2, keep their meaning: e^(-iπ/4) and 1/(2√2)');
  // a proof's symbols (the Assume menu) leave numbers out, whatever form they are written in
  {
    const p = DocumentStore.add(new ProofDocument('nums'));
    const dn = new DiagramDocument('n');
    for (const [k, l] of ['1/2·e^(iπ/4)', 'e^(-iπ/4)', '1/(2√2)', 'λ'].entries()) addN(dn, NT.SCALAR, 60 + 50 * k, 100, { label: l });
    p.insertDiagram(dn);
    const syms = p.symbols();
    assert(syms.length === 1 && syms[0] === 'λ', `A proof's symbols leave out numbers such as 1/2·e^(iπ/4) (symbols: ${syms.join(', ')})`);
    DocumentStore.remove ? DocumentStore.remove(p.id) : null;
  }
}

log('\n=== X2: Numbers in proofs: = , ≈ and zero (PQP §3.4.2–3.4.3) ===');
{
  const fWith = lbl => { const d = new DiagramDocument('f'); if (lbl) addN(d, NT.SCALAR, 60, 200, { label: lbl }); const a = addN(d, NT.IDENTITY, 150, 300), f = addN(d, NT.MORPHISM, 150, 200, { label: 'f' }); w(d, a, 0, f, 0); return d; };
  let r = checkStep(fWith('2').toIR(), fWith(null).toIR(), '=');
  assert(r.status === 'fail' && /scalar/.test(r.hint), `2·f = f fails: ${r.hint}`);
  r = checkStep(fWith('2').toIR(), fWith(null).toIR(), '≈');
  assert(r.status === 'ok', '2·f ≈ f');
  r = checkStep(fWith('2').toIR(), fWith('2').toIR(), '=');
  assert(r.status === 'ok', '2·f = 2·f');
  r = checkStep(fWith('0').toIR(), fWith('2').toIR(), '≈');
  assert(r.status === 'fail' && /zero/.test(r.hint), `0·f ≈ 2·f fails, and says why: ${r.hint}`);
  r = checkStep(fWith('0').toIR(), fWith('0').toIR(), '=');
  assert(r.status === 'ok', '0·f = 0·f');
}

log('\n=== X3: Dirac on one line (PQP §3.4.4; Nielsen & Chuang §2.1.7) ===');
{
  const t = evalDirac(parseDirac('|0\\rangle|+\\rangle')), u = evalDirac(parseDirac('|0\\rangle \\otimes |+\\rangle'));
  assert(Tensor.equal(t, u), 'Kets side by side are their tensor product: |0⟩|+⟩ = |0⟩ ⊗ |+⟩');
  assert(Tensor.equal(evalDirac(parseDirac('\\langle 0|\\langle 1|')), evalDirac(parseDirac('\\langle 01|'))), 'and bras: ⟨0|⟨1| = ⟨01|');
  assert(Tensor.equal(evalDirac(parseDirac('|0\\rangle\\langle 1|')), Tensor.fromRows([[0, 1], [0, 0]])), 'A ket then a bra is still the outer product |0⟩⟨1|');
  let d = new DiagramDocument('λf'); addN(d, NT.SCALAR, 60, 200, { label: 'λ' }); addN(d, NT.MORPHISM, 150, 200, { label: 'f' });
  assert(diagramToDirac(d).latex === '\\lambda f', `A symbolic number is written in front: ${diagramToDirac(d).latex}`);
  d = new DiagramDocument('ket-bra'); addN(d, NT.STATE, 100, 100, { label: 'ψ' }); addN(d, NT.EFFECT, 100, 200, { label: 'π' });
  assert(diagramToDirac(d).latex === '|\\psi\\rangle \\langle \\pi|', `A state beside an effect is |ψ⟩⟨π|: ${diagramToDirac(d).latex}`);
  d = new DiagramDocument('fψφ');
  const s1 = addN(d, NT.STATE, 100, 300, { label: 'ψ' }), s2 = addN(d, NT.STATE, 200, 300, { label: 'φ' }), f = addN(d, NT.MORPHISM, 150, 200, { label: 'f', inputs: 2 });
  w(d, s1, 0, f, 0); w(d, s2, 0, f, 1);
  assert(diagramToDirac(d).latex === 'f |\\psi\\rangle |\\phi\\rangle', `States side by side print left to right: ${diagramToDirac(d).latex}`);
}

log('\n=== X4: Exercise goals: given steps are locked ===');
{
  DocumentStore.clear();
  const p = DocumentStore.add(new ProofDocument('goal'));
  p.addEmptyStep(); p.addEmptyStep();
  const [a, b] = [p.steps[0].diagram, p.steps[1].diagram];
  { const s = addN(a, NT.STATE, 100, 300, { label: 'ψ' }), h1 = addN(a, NT.HADAMARD, 100, 220), h2 = addN(a, NT.HADAMARD, 100, 150); w(a, s, 0, h1, 0); w(a, h1, 0, h2, 0); }
  addN(b, NT.STATE, 100, 200, { label: 'ψ' });
  p.steps[1].relation = '=';
  p.goal = { minSteps: 1 };
  assert(p.isLocked(0) && p.isLocked(1), 'The first and last steps are locked');
  assert(p.removeStep(0) === false && p.removeStep(1) === false && p.steps.length === 2, 'and cannot be removed');
  let st = p.goalStatus();
  assert(!st.solved && /now prove it/.test(st.message), `The true claim alone is not a solution: ${st.message}`);
  const at = p.duplicateStep(1);
  assert(at === 1 && p.steps.length === 3 && p.isLocked(2), 'A copy of the goal goes before it, not after');
  const mid = p.steps[1].diagram;
  for (const n of [...mid.nodes.values()]) mid.nodes.delete(n.id);
  mid.wires = [];
  { const s = addN(mid, NT.STATE, 100, 300, { label: 'ψ' }), z = addN(mid, NT.IDENTITY, 100, 200); w(mid, s, 0, z, 0); }
  p.steps[1].relation = '='; p.steps[2].relation = '=';
  st = p.goalStatus();
  assert(!st.solved && /rule/.test(st.message), `Steps that check still need their rules named: ${st.message}`);
  p.goal.relation = '=';
  p.setRelation(1, '≈');
  p.setNote(1, 'H H = 1'); p.setNote(2, 'identity removal');
  st = p.goalStatus();
  assert(!st.solved && /only claims ≈/.test(st.message), `A goal of = is not met by a step that only claims ≈: ${st.message}`);
  p.setRelation(1, '=');
  st = p.goalStatus();
  assert(st.solved, `Then it is solved: ${st.message}`);
  const json = p.toJSON();
  const back = ProofDocument.fromJSON(json, new Map(p.steps.map(x => [x.diagram.id, x.diagram])));
  assert(back.goal && back.goal.minSteps === 1 && back.isLocked(0), 'The goal survives saving');
  DocumentStore.clear();
}

log('\n=== X5: Exercise workbooks keep their exercise ===');
{
  DocumentStore.clear();
  const ex = { id: 'pqp03-ex99', chapter: 3, number: '3.99', title: 'T', level: 2, statement: 's', done: 'd', book: 'textbook/ch03.html#ex-3-99' };
  const wb = captureWorkbook({ name: 'W', exercise: ex }, { type: 'leaf', editorType: 'Exercise Area', state: {} });
  assert(wb.exercise && wb.exercise.number === '3.99' && wb.exercise !== ex, 'captureWorkbook copies the exercise');
  assert(!('exercise' in captureWorkbook({ name: 'W' }, null)), 'and a workbook that is not an exercise has none');
  const html = renderMiniMarkup('Hello **there** <script>alert(1)</script>\n\n- one\n- two');
  assert(!/<script/.test(html) && /&lt;script&gt;/.test(html) && /<strong>there<\/strong>/.test(html) && /<ul><li>one<\/li><li>two<\/li><\/ul>/.test(html), 'Exercise text is rendered safely: bold, lists, and escaped HTML');
}

log('\n=== X6: Every textbook exercise starter opens, and its goals are true ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const demos = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  const list = (await demos.list()).filter(d => d.exercise);
  let goals = 0, bad = [];
  for (const item of list) {
    const wb = await demos.load(item.id);
    openWorkbookDocuments(wb);
    if (!wb.exercise || wb.exercise.number !== item.exercise.number || !wb.exercise.statement) bad.push(item.id + ' (no exercise)');
    for (const p of DocumentStore.list('proof')) if (p.goal) {
      goals++;
      // a strict claim, a contradiction or a witness is not true by numbers — only unsolved at the start.
      // A chain may hold a deliberate mistake for the student to find ("Find the mistake"), so what must
      // be true is the claim: its first diagram against its last.
      const byNumbers = !p.strict && p.form === 'equation' && !p.hypotheses.length;
      const st = p.steps, rel = st.slice(1).some(x => x.relation === '≈') ? '≈' : '=';
      const claimTrue = () => p.checkAll().status === 'ok'
        || checkStep(st[0].diagram.toIR(), st[st.length - 1].diagram.toIR(), rel, { assumptions: p.assumptions || {} }).status === 'ok';
      if ((byNumbers && !claimTrue()) || p.goalStatus().solved) bad.push(`${item.id}: ${p.name}`);
    }
  }
  assert(list.length >= 10 && goals >= 2 && !bad.length, `${list.length} exercise starters; ${goals} goals, each true and not yet solved${bad.length ? '; bad: ' + bad.join(', ') : ''}`);
}

log('\n=== X7: Verify checks a formula against a diagram with symbols ===');
{
  const sym = (build, latex) => {
    const d = new DiagramDocument('x7'); build(d);
    const sc = new SyncController(d);
    if (latex === undefined) { latex = sc.generateDirac().latex; sc.onDiracChanged(latex, false); }
    else sc.onDiracChanged(latex);
    sc.verifyNow();
    return { latex, state: sc.state, hint: sc.lastVerifyResult.hint };
  };
  const tour = d => { const s = addN(d, NT.STATE, 100, 300, { label: 'ψ' }), f = addN(d, NT.MORPHISM, 100, 200, { label: 'f' }), e = addN(d, NT.EFFECT, 100, 100, { label: 'π' }); w(d, s, 0, f, 0); w(d, f, 0, e, 0); };
  let r = sym(tour);
  assert(r.state === 'synced' && /random values of f, π, ψ/.test(r.hint), `π∘f∘ψ: the generated ${r.latex} verifies (${r.hint})`);
  { const d = new DiagramDocument('x7n'); tour(d); const g = diagramToDirac(d);
    assert(g.info === 'f, π and ψ are symbols (checked with random values)' && g.reason === g.info, `one note for the symbols: “${g.info}”`); }
  r = sym(tour, '\\langle \\psi | f | \\pi \\rangle');
  assert(r.state === 'not-equivalent', `with ψ and π swapped it does not: ${r.hint}`);
  r = sym(tour, '\\langle \\pi | g | \\psi \\rangle');
  assert(r.state === 'unavailable' && /g, which is not in the diagram/.test(r.hint), `a symbol the diagram lacks is named: ${r.hint}`);
  r = sym(tour, '2 \\langle \\pi | f | \\psi \\rangle');
  assert(r.state === 'synced' && /scalar 2/.test(r.hint), `twice it is equal up to 2: ${r.hint}`);
  const gf = d => { const f = addN(d, NT.MORPHISM, 100, 200, { label: 'f' }), g = addN(d, NT.MORPHISM, 100, 100, { label: 'g' }); w(d, f, 0, g, 0); };
  r = sym(gf, 'f g');
  assert(r.state === 'not-equivalent' && sym(gf).state === 'synced', `g∘f is g f, not f g (${r.hint})`);
  const alpha = d => addN(d, NT.Z_SPIDER, 100, 200, { label: 'α' });
  r = sym(alpha, '|0\\rangle\\langle 0| + e^{i\\alpha}|1\\rangle\\langle 1|');
  assert(r.state === 'synced', `a symbolic phase is a random angle: ${r.hint}`);
  const fused = d => addN(d, NT.Z_SPIDER, 100, 200, { label: 'α+β' });
  r = sym(fused);
  assert(r.state === 'synced' && /e\^\{i \(/.test(r.latex), `a compound phase is written e^{i(α+β)}: ${r.latex}`);
}

log('\n=== X8: Every generated formula in the demos is the diagram (symbols included) ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const demos = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  let n = 0, layered = 0;
  const bad = [];
  for (const item of await demos.list()) {
    openWorkbookDocuments(await demos.load(item.id));
    for (const d of DocumentStore.list('diagram')) {
      const sc = new SyncController(d);
      const g = sc.generateDirac();
      if (!g || !g.latex) continue;
      n++;
      if (/\\sum_\{[a-z]\} (\\langle [a-z]{2}\||\|[a-z]{2}\\rangle)/.test(g.latex)) layered++;
      sc.onDiracChanged(g.latex, false); sc.verifyNow();
      if (sc.state !== 'synced') bad.push(`${item.id} / ${d.name}: ${sc.lastVerifyResult.hint}`);
    }
  }
  assert(n >= 90 && !bad.length, `${n} generated formulas, all verified against their diagrams${bad.length ? '; bad: ' + bad.join(' | ') : ''}`);
  assert(layered >= 5, `${layered} of them written in layers (cups and caps as Σᵢ|ii⟩, Σᵢ⟨ii|) because the short form would be wrong`);
  // Exercise 3.4: the crossed diagram is no longer printed as the uncrossed one
  openWorkbookDocuments(await demos.load('pqp03-ex04'));
  const [B, Bx] = ['B', 'B crossed'].map(name => DocumentStore.list('diagram').find(d => d.name === name));
  const gB = new SyncController(B).generateDirac().latex, gBx = new SyncController(Bx).generateDirac().latex;
  assert(gB !== gBx, `Exercise 3.4: B is ${gB}, B crossed is ${gBx}`);
  // Exercise 4.9: layers read off the picture — ψ where it sits, no SWAPs where no wires cross,
  // side-by-side boxes in one layer, and each box tagged on its own for hovering
  openWorkbookDocuments(await demos.load('pqp04-ex09'));
  const tele = DocumentStore.list('diagram').find(d => d.name === 'Teleportation');
  const gT = new SyncController(tele).generateDirac();
  assert(gT.latex === '((\\sum_{i} \\langle ii|) \\otimes I) (I \\otimes U^\\dagger \\otimes U^T) (|\\psi\\rangle \\otimes (\\sum_{i} |ii\\rangle))',
    `Exercise 4.9 in three layers, no SWAPs: ${gT.latex}`);
  const tags = [...gT.annotated.matchAll(/\\htmlData\{qpp=(\d+)\}/g)].map(m => gT.links[Number(m[1])].nodeIds);
  assert(tags.length === 5 && tags.every(ids => ids.length === 1) && new Set(tags.flat()).size === 5,
    `each of its 5 nodes is its own hover target: ${JSON.stringify(tags)}`);
}

log('\n=== X11: Every new kind of exercise proof can be solved with the Playground’s tools ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const demos = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  setProofLookup(id => DocumentStore.get(id));
  const open = async (id, name) => { openWorkbookDocuments(await demos.load(id)); return DocumentStore.list('proof').find(p => p.name === name); };
  const pos = (d, n) => [...d.nodes.keys()].indexOf(n.id);
  // a rewrite on the open step's copy, as the Proof Editor does it (ops recorded)
  const rewriteNext = (p, i, pick, ruleId) => {
    p.duplicateStep(i);
    const d = p.steps[i + 1].diagram, nodes = pick(d), sel = nodes.map(n => pos(d, n));
    const rule = rulesFor(d, nodes.map(n => n.id)).find(r => r.id === ruleId);
    if (!rule) return `no rule ${ruleId}`;
    const res = applyRewrite(d, rule);
    if (!res.ok) return res.why;
    p.setOps(i + 1, [{ op: 'rewrite', rule: ruleId, sel }]); p.setRelation(i + 1, res.relation); p.setNote(i + 1, rule.name);
    return null;
  };
  const useNext = (p, i, pick, eq, dir = '→') => {
    p.duplicateStep(i);
    const d = p.steps[i + 1].diagram, nodes = pick(d), sel = nodes.map(n => pos(d, n));
    const why = applyEquation(d, nodes.map(n => n.id), equationsOf(p).find(e => e.id === eq), dir);
    if (why) return why;
    p.setOps(i + 1, [{ op: 'hyp', eq, dir, sel }]); p.setRelation(i + 1, '='); p.setNote(i + 1, `by hypothesis ${eq}`);
    return null;
  };
  const byLabel = l => d => [...d.nodes.values()].filter(n => n.label === l);
  const byType = t => d => [...d.nodes.values()].filter(n => n.type.key === t);
  // 3.9 (b): strict, f ≈ 0 ⇒ f = 0
  let p = await open('pqp03-ex09', 'If f ≈ 0 then f = 0');
  let k = p.addPart({ steps: [DiagramDocument.copyOf(p.hypotheses[0].lhs)] });
  let why = useNext(p, 0, d => [...d.nodes.values()], 'H1') || rewriteNext(p, 1, d => byType('scalar')(d), 'zero');
  p.addPart({ from: { rule: 'nozero', line: k, scalar: 'λ' } });
  assert(!why && p.goalStatus().solved, `3.9 (b) is solvable: ${why || p.goalStatus().message}`);
  // 3.5 (c): 0·f = 0·g
  p = await open('pqp03-ex05', '0·f and 0·g');
  why = rewriteNext(p, 0, d => [...byLabel('0')(d), ...byLabel('f')(d)], 'zero');
  p.setNote(2, 'zero eats everything');
  assert(!why && p.goalStatus().solved, `3.5 (c) is solvable: ${why || p.goalStatus().message}`);
  // 4.7 (b) and 5.9 (a): strict, unfold the turned-over box
  for (const [id, name] of [['pqp04-ex07', 'g†∘g is self-adjoint'], ['pqp05-ex09', 'f†∘f is self-adjoint']]) {
    p = await open(id, name);
    p.duplicateStep(0);
    const d = p.steps[1].diagram, box = [...d.nodes.values()].find(isFolded);
    p.addOp(1, { op: 'unfold', node: pos(d, box) }); unfoldBox(d, box); p.setRelation(1, '='); p.setNote(1, 'The adjoint reflects the picture (4.28)');
    assert(p.goalStatus().solved, `${id} self-adjoint is solvable: ${p.goalStatus().message}`);
  }
  // 4.8 (c): cite (a), renamed
  openWorkbookDocuments(await demos.load('pqp04-ex08'));
  const a = DocumentStore.list('proof').find(q => q.name === '(V∘U)† ∘ (V∘U) = 1');
  a.duplicateStep(0);
  { const d = a.steps[1].diagram, vs = [...d.nodes.values()].filter(n => n.label === 'V'); const r = rulesFor(d, vs.map(n => n.id)).find(x => x.id === 'identity-region'); applyRewrite(d, r); a.setNote(1, 'V unitary'); a.setNote(2, 'U unitary'); }
  assert(a.goalStatus().solved, `(a) solved first: ${a.goalStatus().message}`);
  p = DocumentStore.list('proof').find(q => q.name === '(V∘U) ∘ (V∘U)† = 1');
  p.addPart({ from: { rule: 'cite', proof: a.name, rename: { U: 'V†', V: 'U†' } } });
  assert(p.goalStatus().solved, `4.8 (c) is solvable, by renaming (a): ${p.goalStatus().message}`);
  // 4.10 (a): contradiction, strict
  p = await open('pqp04-ex10', 'The cup is not separable');
  p.duplicateStep(0);
  { const d = p.steps[1].diagram; const w = d.wires.length ? d.wires[0] : null;
    // the plain wire is one Wire piece: a snake through it, as Y does (insertSnake on its wire, or on a new one)
    const { insertSnake } = await import('../js/editors/DiagramEditor/PullTaut.js');
    const piece = [...d.nodes.values()][0];
    const inW = new DiagramWire(addN(d, NT.IDENTITY, piece.x, piece.y + 80).id, 0, piece.id, 0); d.wires.push(inW);
    const made = insertSnake(d, inW); p.setRelation(1, '='); p.setNote(1, 'yanking (4.8)');
    assert(made.ok && p.checkStep(1).status === 'ok', `4.10: a snake in the wire is the same picture: ${p.checkStep(1).hint}`); }
  why = useNext(p, 1, byType('cup'), 'H1') || rewriteNext(p, 2, d => {
    const cap = byType('cap')(d)[0];
    return [...d.nodes.values()].filter(n => n.type.key === 'state' && d.wires.some(x => x.fromNodeId === n.id && x.toNodeId === cap.id));
  }, 'bend');
  assert(!why && p.goalStatus().solved, `4.10 (a) is solvable: ${why || p.goalStatus().message}`);
  // 5.2 (c): a counterexample
  p = await open('pqp05-ex02', 'Not a basis');
  { const d = p.steps[0].diagram; addN(d, NT.EFFECT, 100, 260, { label: '0' }); addN(d, NT.STATE, 100, 140, { label: '0' }); }
  p.insertDiagram(DiagramDocument.copyOf((() => { const d = new DiagramDocument('w'); addN(d, NT.IDENTITY, 100, 200); return d; })()));
  p.setRelation(1, '≠');
  assert(p.goalStatus().solved, `5.2 (c) is solvable: ${p.goalStatus().message}`);
  // 5.6 (b): ⟨+|−⟩ = 0
  p = await open('pqp05-ex06', '⟨+|−⟩ = 0');
  why = rewriteNext(p, 0, byType('hadamard'), 'hh');
  p.setNote(2, 'Work out the numbers');
  assert(!why && p.goalStatus().solved, `5.6 (b) is solvable: ${why || p.goalStatus().message}`);
  // 5.7 (b): for all i, j, k, l
  p = await open('pqp05-ex07', 'The Bell basis is orthonormal');
  why = rewriteNext(p, 0, byLabel('U'), 'identity-region');
  p.setNote(2, 'the same picture');
  assert(!why && p.goalStatus().solved, `5.7 (b) is solvable (U unitary, for all 16 values): ${why || p.goalStatus().message}`);
  // 5.4 (b): insert the resolution of the identity, sandwich
  p = await open('pqp05-ex04', 'tr(M) = Σᵢ ⟨i|M|i⟩');
  p.duplicateStep(0);
  { const d = p.steps[1].diagram; const cup = byType('cup')(d)[0], m = byLabel('M')(d)[0];
    const w = d.wires.find(x => x.fromNodeId === cup.id && x.toNodeId === m.id);
    d.wires = d.wires.filter(x => x !== w);
    const e = addN(d, NT.EFFECT, m.x, m.y + 90, { label: 'i' }), s = addN(d, NT.STATE, m.x, m.y + 60, { label: 'i' });
    d.wires.push(new DiagramWire(cup.id, w.fromPort, e.id, 0), new DiagramWire(s.id, 0, m.id, 0));
    d.sumIndices = ['i']; p.setRelation(1, '='); p.setNote(1, 'Resolution of the identity (5.17)'); }
  p.setNote(2, 'Bend round a cap (transpose)');
  assert(p.checkStep(1).status === 'ok' && p.goalStatus().solved, `5.4 (b) is solvable: ${p.checkStep(1).hint} · ${p.goalStatus().message}`);
}

log('\n=== X9: LaTeX in labels ===');
{
  const cases = [['\\psi', 'ψ'], ['\\pi/2', 'π/2'], ['1/\\sqrt{2}', '1/√2'], ['\\frac{1}{\\sqrt{2}}', '1/√2'],
    ['\\frac{\\pi}{4}', 'π/4'], ['f_1', 'f₁'], ['x_{12}', 'x₁₂'], ['U^\\dagger', 'U†'], ['\\alpha +\\beta', 'α+β'],
    ['\\Psi', 'Ψ'], ['\\foo', '\\foo'], ['plain', 'plain'], ['-\\pi', '-π']];
  for (const [i, o] of cases) assert(latexToUnicode(i) === o, `${i} → ${latexToUnicode(i)}`);
  assert(parsePhaseExpr(latexToUnicode('\\pi/2')) !== null, 'A phase typed as \\pi/2 is understood as π/2');
  assert(latexToUnicode('\\mathrm{AND}') === 'AND' && latexToUnicode('e^{i\\pi/4}') === 'e^(iπ/4)',
    'Font commands keep their text, and a superscript with no Unicode form loses its braces: \\mathrm{AND} → AND, e^{i\\pi/4} → e^(iπ/4)');
  { const d = new DiagramDocument('a new state'); const n = new DiagramNode(NT.STATE, 100, 100); n.outputs = 2; d.nodes.set(n.id, n);
    const note = symbolsNote(diagramToIR(d));
    assert(/ψ/.test(note) && /0\+/.test(note) && !/phase/.test(note), `A new state's note names it and says how to give it numbers: ${note}`);
    n.label = '0+'; const v = evaluateDiagram(diagramToIR(d)).tensor;
    assert(v && Math.abs(v.get(1, 0)[0] - Math.SQRT1_2) < 1e-12, 'Labeled 0+, the two-legged state has numbers: |0⟩ ⊗ |+⟩'); }
  const cx = new CircuitDocument('controlled XP', 2);
  cx._edit(() => { cx.columns.push([{ gate: 'ctrl' }, { gate: 'XP', param: '\\pi/2' }], [{ gate: 'P', param: '\\alpha' }, null]); });
  const cxLabels = [...derivedDiagram(cx).nodes.values()].map(n => n.label).filter(Boolean);
  assert(cxLabels.length && cxLabels.every(l => !l.includes('\\')), `A circuit's LaTeX gate parameters reach its diagram as Unicode: ${cxLabels.join(', ')}`);
  assert(parseScalarLabel(latexToUnicode('\\frac{1}{\\sqrt{2}}')) !== null, 'A number typed as \\frac{1}{\\sqrt{2}} is understood as 1/√2');
  // A label typed as \psi_1 is the symbol ψ₁, and a formula may write it either way
  const d = new DiagramDocument('t');
  const s = new DiagramNode(NT.STATE, 0, 0); s.label = latexToUnicode('\\psi_1'); d.nodes.set(s.id, s);
  for (const f of ['|\\psi_1\\rangle', '|ψ₁\\rangle']) assert(SyncController.check(d, f).exact, `${f} verifies against a state labeled ψ₁`);
}

log('\n=== X10: The exercise grader ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const demos = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  const grade = (ex, formulas = []) => gradeExercise(ex.checks, { store: DocumentStore, formulas });
  const named = (kind, n) => DocumentStore.list(kind).find(d => d.name === n);
  const column = (d, specs) => { let prev = null; specs.forEach(([t, l], k) => { const n = new DiagramNode(t, 200, 300 - 80 * k); n.label = l; d.nodes.set(n.id, n); if (prev) d.wires.push(new DiagramWire(prev.id, 0, n.id, 0)); prev = n; }); };
  const all = (await demos.list()).filter(i => /^pqp\d\d-ex/.test(i.id));
  let withChecks = 0, startUnsolved = 0;
  for (const item of all) {
    const wb = await demos.load(item.id);
    if (!wb.exercise.checks) continue;
    withChecks++;
    openWorkbookDocuments(wb);
    if (grade(wb.exercise).passed === 0) startUnsolved++;
  }
  assert(withChecks === all.length && startUnsolved === withChecks, `All ${withChecks} exercises have checks, and none passes any on the untouched starter`);
  // Multiple-choice questions: right, wrong (with its hint), tick-all-that-apply, unanswered; kept with the work
  {
    const one = { kind: 'choice', id: 'q1', label: 'Q', question: '?', options: ['a', 'b', 'c'], answer: 1, why: ['a is wrong because…', null, null] };
    const many = { kind: 'choice', id: 'q2', label: 'Q2', question: '?', options: ['a', 'b', 'c', 'd'], answer: [0, 2] };
    const g = answers => gradeExercise([one, many], { store: DocumentStore, formulas: [], answers }).results;
    let r = g({});
    assert(!r[0].ok && !r[1].ok && /Not answered/.test(r[0].detail), 'Choice: unanswered never passes');
    r = g({ q1: 1, q2: [2, 0] });
    assert(r[0].ok && r[1].ok && r[0].id === 'q1', 'Choice: the right option passes; tick-all-that-apply in any order');
    r = g({ q1: 0, q2: [0] });
    assert(!r[0].ok && r[0].detail === 'a is wrong because…' && !r[1].ok && /more to tick/.test(r[1].detail), 'Choice: a wrong pick shows its hint; ticking only some of the right ones says there is more');
    r = g({ q1: 2, q2: [0, 1, 2] });
    assert(!r[0].ok && /try another/.test(r[0].detail) && !r[1].ok && /wrong/.test(r[1].detail), 'Choice: a wrong pick with no hint, and one wrong tick among right ones, fail');
    // every textbook question is well formed, passes with its answer and fails with any other
    let nq = 0; const bad = [];
    for (const item of all) {
      const wb = await demos.load(item.id);
      const ids = new Set();
      for (const c of (wb.exercise.checks || []).filter(c => c.kind === 'choice')) {
        nq++;
        if (!c.id || ids.has(c.id) || !c.question || !c.label || !Array.isArray(c.options) || c.options.length < 2) { bad.push(`${item.id}/${c.id}: malformed`); continue; }
        ids.add(c.id);
        const want = Array.isArray(c.answer) ? c.answer : [c.answer];
        if (!want.every(k => Number.isInteger(k) && k >= 0 && k < c.options.length)) { bad.push(`${item.id}/${c.id}: answer out of range`); continue; }
        const pass = a => gradeExercise([c], { store: DocumentStore, formulas: [], answers: { [c.id]: a } }).passed === 1;
        if (!pass(c.answer)) bad.push(`${item.id}/${c.id}: its own answer fails`);
        if (!Array.isArray(c.answer)) c.options.forEach((_, k) => { if (k !== c.answer && pass(k)) bad.push(`${item.id}/${c.id}: option ${k} passes too`); });
      }
    }
    assert(nq >= 30 && !bad.length, `${nq} textbook questions, each passing only with its answer${bad.length ? ': ' + bad.join('; ') : ''}`);
    // the answers are kept with the exercise: saved with the work, restored on opening it; a draft made from it starts without them
    const ex = { id: 'pqp03-ex01', number: '3.1', checks: [one], answers: { q1: 1 } };
    const saved = JSON.parse(JSON.stringify(captureWorkbook({ name: 'w', exercise: ex }, null)));
    assert(saved.exercise.answers.q1 === 1 && gradeExercise(saved.exercise.checks, { store: DocumentStore, formulas: [], answers: saved.exercise.answers }).passed === 1,
      'Choice: the answers are saved with the workbook and grade the same when it is opened again');
    assert(!('answers' in draftFrom(ex)), 'Making one’s own version of an exercise leaves the student answers behind');
  }
  // 4.10 (c): a cup with a phase-free X spider on a leg is the cup again — and the message says why
  {
    const wb = await demos.load('pqp04-ex10');
    openWorkbookDocuments(wb);
    const d = named('diagram', 'The state of a unitary');
    const cup = new DiagramNode(NT.CUP, 200, 300), x = new DiagramNode(NT.X_SPIDER, 188, 200);
    x.inputs = 1; x.outputs = 1; x.label = '';
    d.nodes.set(cup.id, cup); d.nodes.set(x.id, x); d.wires.push(new DiagramWire(cup.id, 0, x.id, 0));
    const c = wb.exercise.checks.find(k => k.doc === 'The state of a unitary');
    let r = gradeExercise([c], { store: DocumentStore, formulas: [] }).results[0];
    assert(!r.ok && /plain wire/.test(r.detail) && /phase π/.test(r.detail), `4.10 (c) with X(0) on the leg: ${r.detail}`);
    x.label = 'π';
    r = gradeExercise([c], { store: DocumentStore, formulas: [] }).results[0];
    assert(r.ok, `… with X(π), the X gate, it passes${r.detail ? ': ' + r.detail : ''}`);
  }


  // 4.3: two proofs, one each way; PQP's way must go through a snake
  {
    const wb = await demos.load('pqp04-ex03');
    openWorkbookDocuments(wb);
    const ex = wb.exercise;
    const pqp = named('proof', 'Sliding round a cap — PQP’s way'), one = named('proof', 'Sliding round a cap — one click');
    const midSnake = p => { const i = p.duplicateStep(0); const d = p.steps[i].diagram;
      const f = [...d.nodes.values()].find(n => n.label === 'f'); insertSnake(d, d.wireOnPort(f.id, 'in', 0)); p.setRelation(i, '='); p.setRelation(i + 1, '='); p.setNote(i, '(4.8)'); p.setNote(i + 1, 'Def. 4.23'); };
    const midSlide = p => { const i = p.duplicateStep(0); const d = p.steps[i].diagram;
      const f = [...d.nodes.values()].find(n => n.label === 'f'); d.slide(f, d.slideOptions(f)[0]); p.setRelation(i, '='); p.setRelation(i + 1, '='); p.setNote(i, 'Prop. 4.30'); p.setNote(i + 1, 'same'); };
    midSlide(pqp); midSlide(one);
    let g = grade(ex);
    assert(!g.results[0].ok && /not PQP’s way/.test(g.results[0].detail) && g.results[1].ok, `4.3: sliding in (a) is solved but not PQP’s way: ${g.results[0].detail}`);
    openWorkbookDocuments(wb);
    midSnake(named('proof', 'Sliding round a cap — PQP’s way')); midSlide(named('proof', 'Sliding round a cap — one click'));
    g = grade(ex);
    assert(g.passed === 2, `4.3: through a snake in (a), Slide in (b): both pass (${g.results.map(r => r.ok ? '✓' : '✗ ' + r.detail).join(' ')})`);
  }
  // Where the student writes the formula, the starter's Dirac editor opens empty (nothing generated)
  for (const id of ['pqp03-ex06', 'pqp03-ex08']) {
    const leaves = [];
    const walk = n => n.type === 'split' ? n.children.forEach(walk) : leaves.push(n);
    walk((await demos.load(id)).layout);
    const d = leaves.find(l => l.editorType === 'Dirac Formula Editor');
    assert(d && d.state.autoGenerate === false && !d.state.text, `${id}: the Dirac editor starts empty, without the generated answer`);
  }

  // 3.1: the right column passes; the wrong order does not
  let wb = await demos.load('pqp03-ex01'); openWorkbookDocuments(wb);
  column(named('diagram', 'My diagram'), [[NT.STATE, 'π'], [NT.MORPHISM, 'f'], [NT.EFFECT, 'ψ']]);
  assert(grade(wb.exercise).passed === 0, '3.1: π, f, ψ in the wrong order does not pass');
  openWorkbookDocuments(wb);
  column(named('diagram', 'My diagram'), [[NT.STATE, latexToUnicode('\\psi')], [NT.MORPHISM, 'f'], [NT.EFFECT, latexToUnicode('\\pi')]]);
  assert(grade(wb.exercise).passed === 1, '3.1: ψ, f, π (typed as \\psi, \\pi) passes');

  // 3.3: the value alone is not enough
  wb = await demos.load('pqp03-ex03'); openWorkbookDocuments(wb);
  column(named('diagram', '⟨0|0⟩'), [[NT.STATE, '1'], [NT.EFFECT, '1']]);
  let g = grade(wb.exercise);
  assert(!g.results[0].ok && /states and effects/.test(g.results[0].detail), `3.3: ⟨1|1⟩ is not ⟨0|0⟩: ${g.results[0].detail}`);

  // 3.5: = with the number added passes; deleting the 2 from D₁ instead does not
  wb = await demos.load('pqp03-ex05'); openWorkbookDocuments(wb);
  let p = named('proof', '2·f and f');
  const two = new DiagramNode(NT.SCALAR, 100, 200); two.label = '2'; p.steps[1].diagram.nodes.set(two.id, two);
  assert(grade(wb.exercise).passed === 1, '3.5: adding the number 2 to D₂ passes');
  openWorkbookDocuments(wb); p = named('proof', '2·f and f');
  for (const n of [...p.steps[0].diagram.nodes.values()]) if (n.type === NT.SCALAR) p.steps[0].diagram.nodes.delete(n.id);
  g = grade(wb.exercise);
  assert(!g.results[0].ok && /first step/.test(g.results[0].detail), `3.5: removing the 2 from D₁ does not: ${g.results[0].detail}`);

  // 3.6 (d): in Qiskit order, the Bell formula still verifies but cannot tell the orders apart; H then X on top can
  wb = await demos.load('pqp03-ex06'); openWorkbookDocuments(wb);
  const circ = named('circuit', 'Two gates');
  const bellF = '\\operatorname{CNOT} (H \\otimes I) |00\\rangle';
  circ.setTensorOrder('little-endian');
  g = grade(wb.exercise, [{ docId: circ.id, text: bellF }]);
  assert(g.results[2].ok && !g.results[3].ok && /both ⊗ orders/.test(g.results[3].detail), `3.6 (d): the Bell formula is not enough: ${g.results[3].detail}`);
  circ.setCell(2, 0, { gate: 'H' }); circ.setCell(3, 0, { gate: 'X' });
  const qiskitF = new SyncController(circ).generateDirac().latex;
  // (with its questions answered right)
  const right36 = Object.fromEntries(wb.exercise.checks.filter(c => c.kind === 'choice').map(c => [c.id, c.answer]));
  g = gradeExercise(wb.exercise.checks, { store: DocumentStore, formulas: [{ docId: circ.id, text: qiskitF }], answers: right36 });
  assert(g.passed === g.total, `3.6: with H then X on the top wire, a Qiskit-order formula (and the questions answered) passes everything (${g.passed}/${g.total})`);
  assert(circ.tensorOrder === 'little-endian', 'and grading did not touch the student’s circuit');

  // 3.8: formulas count from the linked editor or the saved list; ⊗ and side-by-side forms are told apart
  wb = await demos.load('pqp03-ex08'); openWorkbookDocuments(wb);
  g = grade(wb.exercise, [{ docId: named('diagram', 'A').id, text: '\\langle 0|X|1\\rangle' },
    { docId: null, text: '(H|0\\rangle) \\otimes |1\\rangle' }, { docId: null, text: '\\langle 1|X|1\\rangle' }]);
  assert(g.results.map(r => r.ok).join() === 'true,true,false,false', `3.8: A and B-with-⊗ pass, the rest not yet: ${g.results.map(r => r.ok ? '✓' : '✗').join('')}`);
}

log('\n=== X11: Verify follows the circuit\'s ⊗ order ===');
{
  const mk = (cells, order) => { const c = new CircuitDocument('t', 2); for (const [t, q, g] of cells) c.setCell(t, q, { gate: g }); c.setInput(0, '0'); c.setInput(1, '0'); c.setTensorOrder(order); return c; };
  const ok = (c, f) => SyncController.check(c, f).exact;
  const x = o => mk([[0, 0, 'X']], o);
  assert(ok(x('big-endian'), '(X \\otimes I)|00\\rangle') && !ok(x('big-endian'), '(I \\otimes X)|00\\rangle'), 'Top wire first: X on the top wire is X ⊗ I');
  assert(ok(x('little-endian'), '(I \\otimes X)|00\\rangle') && !ok(x('little-endian'), '(X \\otimes I)|00\\rangle'), 'Top wire last: X on the top wire is I ⊗ X');
  // The Bell state reads the same both ways, so Exercise 3.6's formula verifies in either order
  const bell = o => mk([[0, 0, 'H'], [1, 0, 'ctrl'], [1, 1, 'X']], o);
  const f = '\\operatorname{CNOT} (H \\otimes I) |00\\rangle';
  assert(ok(bell('big-endian'), f) && ok(bell('little-endian'), f), 'CNOT (H ⊗ I)|00⟩ is the Bell state in either order (it is swap-symmetric)');
}

log('\n=== X12: Matrix facts for the Numbers Editor (LinAlg) ===');
{
  const m = rows => Tensor.fromRows(rows.map(r => r.map(x => Array.isArray(x) ? x : [x, 0])));
  const near = (xs, ys) => xs.length === ys.length && xs.every((x, i) => Math.abs(x - ys[i]) < 1e-9);
  const s = Math.SQRT1_2, H = m([[s, s], [s, -s]]), Y = m([[0, [0, -1]], [[0, 1], 0]]), P0 = m([[1, 0], [0, 0]]);
  let k = matrixKinds(H);
  assert(k.unitary && k.selfAdjoint && !k.positive && near(k.eigenvalues, [1, -1]), 'H: unitary, self-adjoint, eigenvalues ±1, not positive');
  assert(near(hermitianEigenvalues(Y), [1, -1]), 'Y (complex entries): eigenvalues ±1');
  k = matrixKinds(P0);
  assert(k.projector && k.positive && !k.unitary && rank(P0) === 1, '|0⟩⟨0|: a positive projector of rank 1');
  const G = m([[1, [2, 1]], [[0, -1], 3]]), GdG = Tensor.mul(Tensor.dagger(G), G);
  k = matrixKinds(GdG);
  assert(k.selfAdjoint && k.positive && Math.abs(k.eigenvalues[0] + k.eigenvalues[1] - 16) < 1e-9, 'g†∘g is self-adjoint and positive (eigenvalues sum to tr = 16)');
  assert(!matrixKinds(m([[0, 1], [0, 0]])).selfAdjoint && near(singularValues(m([[0, 1], [0, 0]])), [1, 0]), 'A nilpotent: not self-adjoint; singular values 1, 0');
  const iso = m([[1, 0], [0, 0], [0, 1], [0, 0]]);
  assert(matrixKinds(iso).isometry && !matrixKinds(iso).unitary && rank(iso) === 2, 'A 2 → 4 isometry, rank 2');
  assert(near(schmidtCoefficients(m([[1], [0], [0], [1]]), 1), [1, 1]), 'The cup: Schmidt coefficients 1, 1 (rank 2: not separable)');
  assert(schmidtCoefficients(m([[1], [1], [0], [0]]), 1).length === 1, '|0⟩⊗(|0⟩+|1⟩): one Schmidt coefficient (a product)');
  const ghz = Tensor.zeros(8, 1); ghz.set(0, 0, [s, 0]); ghz.set(7, 0, [s, 0]);
  assert(schmidtCoefficients(ghz, 1).length === 2 && schmidtCoefficients(ghz, 2).length === 2, 'GHZ: entangled across both cuts');
}

log('\n=== X13: States and effects on several wires (PQP Def. 4.2) ===');
{
  const mk = (type, label, legs) => { const d = new DiagramDocument('w'); const n = new DiagramNode(type, 200, 200); n.label = label; if (type === NT.STATE) n.outputs = legs; else n.inputs = legs; d.nodes.set(n.id, n); return { d, n }; };
  assert(SyncController.check(mk(NT.STATE, '01', 2).d, '|01\\rangle').exact, 'A two-leg state labeled 01 is |01⟩ (left leg first)');
  assert(SyncController.check(mk(NT.STATE, '+0', 2).d, '|+\\rangle \\otimes |0\\rangle').exact, 'one basis symbol per leg: +0 is |+⟩ ⊗ |0⟩');
  assert(SyncController.check(mk(NT.EFFECT, '10', 2).d, '\\langle 10|').exact, 'A two-leg effect labeled 10 is ⟨10|');
  assert(SyncController.check(mk(NT.STATE, 'ψ', 2).d, '|\\psi\\rangle').exact, 'A symbolic two-leg ψ is checked with a random two-qubit state');
  assert(mk(NT.STATE, '0', 2).n && SyncController.check(mk(NT.STATE, '0', 2).d, '|00\\rangle').status !== 'equivalent', 'A label with the wrong number of symbols is a name, not a basis state');
  const { d, n } = mk(NT.STATE, 'ψ', 2); d.flipNode(n, 'adj');
  assert(n.type === NT.EFFECT && n.inputs === 2 && n.outputs === 0, '† turns a two-leg state into a two-leg effect');
  const one = mk(NT.STATE, 'ψ', 1).n, three = mk(NT.STATE, 'ψ', 3).n;
  assert(one._triHalfWidth() === one.radius && three._triHalfWidth() > one._triHalfWidth(), 'One leg keeps the usual size; three legs draw wider');
}



log('\n=== T3: Pulling taut a selection; inserting a snake (Exercise 4.3, PQP’s way) ===');
{
  const same = (a, b) => checkStep(a.toIR(), b.toIR(), '=').status === 'ok';
  const twin = src => { const t = new DiagramDocument('t'); t._restore(src._snapshot()); return t; };   // a copy keeping the node ids
  // D₁: f on the left leg of a cap
  const d = new DiagramDocument('D1');
  const a = addN(d, NT.IDENTITY, 150, 330), b = addN(d, NT.IDENTITY, 250, 330), k = addN(d, NT.CAP, 200, 150);
  const f = addN(d, NT.MORPHISM, 150, 240, { label: 'f' });
  w(d, a, 0, f, 0); w(d, f, 0, k, 0); w(d, b, 0, k, 1);
  const d1 = DiagramDocument.copyOf(d);
  // D₂: a snake into the wire below f (the yanking equation, backwards)
  const under = d.wireOnPort(a.id, 'out', 0);
  const ins = insertSnake(d, under), { cap, cup } = ins;
  assert(ins.ok && same(d1, d) && d.nodes.size === 6 && d.wireOnPort(a.id, 'out', 0).toNodeId === cap.id && d.wireOnPort(f.id, 'in', 0).fromNodeId === cup.id,
    'Insert snake: input → cap → down → cup → up into f, and the same map');
  const xs = [a.getOutputPort(0).x, cap.getInputPort(0).x, cap.getInputPort(1).x, cup.getOutputPort(0).x, cup.getOutputPort(1).x, f.getInputPort(0).x];
  assert(cap.getInputPort(0).y < a.getOutputPort(0).y && cup.getOutputPort(1).y > f.getInputPort(0).y && cup.y > cap.y
    && Math.abs(xs[0] - xs[1]) < 1 && Math.abs(xs[2] - xs[3]) < 1 && Math.abs(xs[4] - xs[5]) < 1 && xs[1] < xs[2] && xs[3] < xs[4],
    `It is drawn as an S with vertical legs: the input moved left, the cap above the cup (legs at ${xs.map(Math.round).join(', ')})`);
  assert(f.getInputPort(0).y - a.getOutputPort(0).y <= -150, 'with room for it: f moved up to make the wire tall enough');
  // Pulling the whole of D₂ taut takes the snake out again: back to D₁, f upright
  const whole = twin(d);
  assert(pullTautChecked(whole).ok && !whole.nodes.get(f.id).flip.v && [...whole.nodes.values()].filter(n => n.type.key === 'cap').length === 1, 'Pulling all of D₂ taut: back to f on the left leg (D₁)');
  // Pulling taut only the big cap, f and the snake's cup: fᵀ on the right leg (Def. 4.23 recognized)
  const part = twin(d);
  const r = pullTautChecked(part, { only: new Set([k.id, f.id, cup.id]) });
  const fT = part.nodes.get(f.id), caps = [...part.nodes.values()].filter(n => n.type.key === 'cap');
  assert(r.ok && r.beadsTransposed === 1 && fT.flip.v && fT.flip.h, 'Pulling taut the big cap, f and the cup: f comes out transposed');
  assert(caps.length === 1 && caps[0].id === cap.id && part.wireOnPort(b.id, 'out', 0).toNodeId === f.id && part.wireOnPort(f.id, 'out', 0).toNodeId === cap.id,
    'on the right leg, under the snake’s own cap, which stayed (it was not selected): fᵀ on the right leg of a cap');
  assert(part.nodes.get(a.id).x === a.x && part.nodes.get(a.id).y === a.y, 'Nothing outside the selection moves');
  const d3 = new DiagramDocument('D3');
  const a3 = addN(d3, NT.IDENTITY, 150, 330), b3 = addN(d3, NT.IDENTITY, 250, 330), k3 = addN(d3, NT.CAP, 200, 150);
  const f3 = addN(d3, NT.MORPHISM, 250, 240, { label: 'f' }); d3.flipNode(f3, 'T');
  w(d3, a3, 0, k3, 0); w(d3, b3, 0, f3, 0); w(d3, f3, 0, k3, 1);
  assert(same(part, d3) && same(d1, d3), 'and it equals D₃, the goal');
  // Selecting just the two ends of the stretch: what lies between them along the wire comes too
  const span = spanBetween(d, [k.id, cup.id]);
  assert(span.size === 3 && span.has(f.id) && !span.has(cap.id), 'Selecting the big cap and the snake’s cup takes in f, between them on the wire (not the snake’s cap)');
  const part2 = twin(d);
  assert(pullTautChecked(part2, { only: span }).ok && same(part2, d3) && part2.nodes.get(f.id).flip.v, 'and pulling that taut gives D₃');
  assert(spanBetween(d, [k.id, b.id]).size === 2, 'Two pieces with nothing between them on one wire: just those two');
  // Two boxes with a snake between them: selecting the boxes takes in the snake
  const col = new DiagramDocument('col');
  const i0 = addN(col, NT.IDENTITY, 100, 500), g1 = addN(col, NT.MORPHISM, 100, 420, { label: 'g' }), h1 = addN(col, NT.MORPHISM, 100, 140, { label: 'h' });
  w(col, i0, 0, g1, 0); w(col, g1, 0, h1, 0);
  insertSnake(col, col.wireOnPort(g1.id, 'out', 0));
  const sp2 = spanBetween(col, [g1.id, h1.id]);
  assert(sp2.size === 4 && [...sp2].filter(id => ['cap', 'cup'].includes(col.nodes.get(id).type.key)).length === 2, 'Selecting g and h takes in the snake between them');
  // A selection with nothing to straighten says so
  const d1k = doc => [...doc.nodes.values()].find(n => n.type.key === 'cap').id;
  const r2 = pullTautChecked(twin(d1), { only: new Set([d1k(d1)]) });
  assert(!r2.ok && /selection is already taut/.test(r2.why), 'A taut selection: “The selection is already taut”');
}

log('\n=== X14: Writing an exercise (ExerciseAuthoring) ===');
{
  const stateDoc = (name, label) => { const d = new DiagramDocument(name); const n = new DiagramNode(NT.STATE, 200, 200); n.label = label; d.nodes.set(n.id, n); return d; };
  // the starter: "Flip it" holds |0⟩; the author's answer: |1⟩
  const starterDoc = stateDoc('Flip it', '0');
  const proof = new ProofDocument('A proof');
  proof.steps = [{ diagram: stateDoc('s', '0'), relation: '=', note: '', source: null }, { diagram: stateDoc('s', '0'), relation: '=', note: '', source: null }];
  const starter = { documents: [{ kind: 'diagram', id: 'd1', data: starterDoc.toJSON() },
    { kind: 'diagram', id: 'p1s0', data: { ...proof.steps[0].diagram.toJSON(), ownerProof: 'p1' } },
    { kind: 'diagram', id: 'p1s1', data: { ...proof.steps[1].diagram.toJSON(), ownerProof: 'p1' } },
    { kind: 'proof', id: 'p1', data: { ...proof.toJSON(), steps: [{ diagram: 'p1s0', relation: '=', note: '' }, { diagram: 'p1s1', relation: '=', note: '' }] } }],
    layout: { type: 'leaf', editorType: 'Diagram Editor', state: { docId: 'd1' } }, savedAt: new Date().toISOString() };
  const answer = stateDoc('Flip it', '1');
  const cap = captureFormula(answer);
  assert(cap.latex && SyncController.check(answer, cap.latex).exact && !SyncController.check(starterDoc, cap.latex).exact, `Capture gives the answer’s exact formula (${cap.latex})`);
  assert(captureFormula(new DiagramDocument('empty')).error, 'Capturing from an empty diagram says why not');
  assert(JSON.stringify(captureNodes(answer)) === JSON.stringify({ state: ['1'] }), 'Capture the pieces: one state labeled 1');

  const c = { ...newCheck('diagram', [answer]), equals: cap.latex };
  assert(c.doc === 'Flip it' && c.label === '“Flip it” is right', 'A new check names the first diagram, with a label that says so');
  const goal = newCheck('goal', [proof]);
  const draft = { ...newDraft('Flip a bit'), statement: 'Make |1⟩.', checks: [c, goal], starter };
  const live = { list: k => (k === 'diagram' ? [answer] : k === 'proof' ? [] : []) };
  assert(gradeExercise(draft.checks.slice(0, 1), { store: live, formulas: [] }).passed === 1, 'On the author’s answer the check passes');
  const st = starterStore(draft);
  const onStarter = gradeExercise(draft.checks, { store: st, formulas: [] });
  assert(onStarter.passed === 0 && onStarter.total === 2, 'On the starter neither passes (built without touching the open documents)');
  assert(st.list('proof')[0].goal && st.list('proof')[0].goal.minSteps === 1, 'The goal check makes the starter’s proof a goal');

  const renamed = renameInChecks(draft.checks, 'Flip it', 'Bit');
  assert(renamed[0].doc === 'Bit' && renamed[0].label === '“Bit” is right' && renamed[1].proof === 'A proof', 'Renaming a document renames it in the checks (and a default label follows)');
  assert(renameInChecks([{ ...c, label: 'My own words' }], 'Flip it', 'Bit')[0].label === 'My own words', '…but a label the author wrote stays');

  const wb = { format: 'qpp-workbook', version: 1, name: 'Flip a bit', documents: [{ kind: 'diagram', id: 'x', data: answer.toJSON() }], layout: { type: 'leaf', editorType: 'Diagram Editor', state: {} },
    exercise: { ...draft, assigned: [{ id: 'z' }] } };
  const out = assignmentWorkbook(wb);
  assert(!('draft' in out.exercise) && !('starter' in out.exercise) && !('assigned' in out.exercise) && out.exercise.title === 'Flip a bit', 'The assigned copy carries the exercise without the author’s fields');
  assert(out.documents.length === 4 && out.documents[0].data.nodes.some(n => n.label === '0'), 'It is the starter, not the author’s answer');
  assert(out.documents.find(d => d.kind === 'proof').data.goal.minSteps === 1, 'Goal proofs are goals in it');
  assert(out.layout.type === 'split' && out.layout.children[0].editorType === 'Exercise Area', 'An Exercise Area is added where the layout had none');
  assert(withExerciseArea(out.layout) === out.layout, '…and not twice');
  const own = draftFrom({ id: 'pqp03-ex04', number: '3.4', book: 'textbook/ch03.html', chapter: 3, title: 'T', checks: [c] });
  assert(own.draft && !own.id && !own.number && !own.book && own.checks.length === 1, 'My own version of a textbook exercise: a draft with its checks, no id');
}

// === N1: Numbers written nicely (the Numbers Editor) ===
{
  log('\nN1: Numbers written nicely');
  const r = Math.SQRT1_2;
  assert(niceReal(0.5) === '1/2' && niceReal(-r) === '−1/√2' && niceReal(Math.sqrt(3) / 2) === '√3/2' && niceReal(r / 2) === '1/(2√2)' && niceReal(Math.SQRT2) === '√2', 'Exact forms: 1/2, −1/√2, √3/2, 1/(2√2), √2');
  assert(niceReal(0.123456) === '0.1235', '…and a decimal for anything else');
  assert(niceComplex([0, 1]) === 'i' && niceComplex([0, -0.5]) === '−i/2' && niceComplex([0.5, -0.5]) === '1/2 − i/2' && niceComplex([0, r]) === 'i/√2', 'Complex: i, −i/2, 1/2 − i/2, i/√2');
  const M = rows => ({ rows: rows.length, cols: rows[0].length, get: (i, j) => rows[i][j] });
  const H = niceMatrix(M([[[r, 0], [r, 0]], [[r, 0], [-r, 0]]]));
  assert(H.factor === '1/√2' && H.cells.flat().join(' ') === '1 1 1 −1', 'H = 1/√2 · [[1, 1], [1, −1]]');
  assert(niceMatrix(M([[[1, 0], [0, 0]], [[0, 0], [0.5, 0]]])).factor === null, 'No factor taken out of [[1, 0], [0, 1/2]]');
  assert(niceMatrix(M([[[0.5, 0.5]], [[0.5, -0.5]]])).cells.flat().join(' ') === '1 + i 1 − i', '1/2 · (1 + i, 1 − i)');
  assert(nicePhase([0, 1]) === 'π/2' && nicePhase([r, -r]) === '−π/4' && phaseDegrees([0, -1]) === 270, 'Phases: π/2, −π/4; the dial angle of −i is 270°');
}

// === N2: What is on a wire (the Numbers Editor, with a wire selected) ===
{
  log('\nN2: What is on a wire');
  const d = new DiagramDocument('W');
  const z = addN(d, NT.STATE, 200, 400, { label: '0' }), id = addN(d, NT.IDENTITY, 200, 300), h = addN(d, NT.HADAMARD, 200, 200);
  w(d, z, 0, id, 0); w(d, id, 0, h, 0);
  const valueOf = ids => { const f = new DiagramDocument('f'); pasteFragment(f, copyFragment(d, ids), 0, 0); return evaluateDiagram(f.toIR()).tensor; };
  const low = d.wireOnPort(z.id, 'out', 0), mid = d.wireOnPort(id.id, 'out', 0);
  const p1 = pastOf(d, [low.id]), p2 = pastOf(d, [mid.id]);
  assert(p1.ids.length === 1 && p2.ids.length === 2 && p2.inputs === 0 && p2.outputs === 1 && p2.selected[0] === 0, 'The past of a wire: everything that flows into it (|0⟩, then |0⟩ and the plain wire)');
  const v = valueOf(p2.ids);
  assert(v.rows === 2 && v.cols === 1 && Math.abs(v.get(0, 0)[0] - 1) < 1e-9 && C.abs(v.get(1, 0)) < 1e-9, 'On the wire above the plain wire: |0⟩');
  // a cup's leg: the other leg comes too
  const e = new DiagramDocument('E');
  const cup = addN(e, NT.CUP, 200, 400), h2 = addN(e, NT.HADAMARD, 180, 300);
  w(e, cup, 0, h2, 0);
  const pc = pastOf(e, [e.wireOnPort(cup.id, 'out', 0).id]);
  assert(pc.ids.length === 1 && pc.outputs === 2 && pc.selected.length === 1 && pc.inputs === 0, 'On a cup’s leg: the cup, with its other leg as a further output');
  // an open input below: a map
  const g = new DiagramDocument('G');
  const i3 = addN(g, NT.IDENTITY, 200, 400), h3 = addN(g, NT.HADAMARD, 200, 300);
  w(g, i3, 0, h3, 0);
  assert(pastOf(g, [g.wireOnPort(i3.id, 'out', 0).id]).inputs === 1, 'With an open input below, it depends on that input');
  assert(pastOf(g, ['no-such-wire']) === null, 'No wire, no past');
}

// === SL1: Sliding along plain wire pieces to the bend ===
{
  log('\nSL1: Sliding round a bend with Wire pieces in between');
  const same = (a, b) => checkStep(a.toIR(), b.toIR(), '=').status === 'ok';
  const d = new DiagramDocument('S');
  const cup = addN(d, NT.CUP, 200, 400), i1 = addN(d, NT.IDENTITY, 185, 340), i2 = addN(d, NT.IDENTITY, 185, 290), f = addN(d, NT.MORPHISM, 185, 220, { label: 'f' });
  const o = addN(d, NT.IDENTITY, 215, 300);
  w(d, cup, 0, i1, 0); w(d, i1, 0, i2, 0); w(d, i2, 0, f, 0); w(d, cup, 1, o, 0);
  const before = new DiagramDocument('b'); before._restore(d._snapshot());
  const opts = d.slideOptions(f);
  assert(opts.length === 1 && opts[0].via === cup && opts[0].through.length === 2, 'A box two Wire pieces up a cup leg can slide');
  const moved = d.slide(f, opts[0]);
  assert(same(before, d), 'The slide is equal to what it was');
  assert(d.nodes.has(i1.id) && d.nodes.has(i2.id) && d.wireOnPort(cup.id, 'out', 1).toNodeId === moved.id && moved.flip.v && moved.flip.h, 'f is now fᵀ on the other leg; the Wire pieces stay on the first');
  // and a cap, with a Wire piece between
  const e = new DiagramDocument('C');
  const a = addN(e, NT.IDENTITY, 150, 330), b = addN(e, NT.IDENTITY, 250, 330), k = addN(e, NT.CAP, 200, 120);
  const g = addN(e, NT.MORPHISM, 150, 260, { label: 'g' }), mid = addN(e, NT.IDENTITY, 150, 190);
  w(e, a, 0, g, 0); w(e, g, 0, mid, 0); w(e, mid, 0, k, 0); w(e, b, 0, k, 1);
  const e0 = new DiagramDocument('e0'); e0._restore(e._snapshot());
  const oc = e.slideOptions(g);
  assert(oc.length === 1 && oc[0].side === 'out' && oc[0].through.length === 1, 'A box below a Wire piece under a cap can slide');
  e.slide(g, oc[0]);
  assert(same(e0, e) && e.wireOnPort(a.id, 'out', 0).toNodeId === mid.id, '…equal, with the input now joined to the Wire piece');
  // a Wire piece with an open end is not a way to a bend
  const h = new DiagramDocument('H');
  const i3 = addN(h, NT.IDENTITY, 200, 330), f3 = addN(h, NT.MORPHISM, 200, 220, { label: 'f' }); w(h, i3, 0, f3, 0);
  assert(h.slideOptions(f3).length === 0, 'No bend along the wire: no slide');
}

// === SL2: A slide leaves the diagram tidy ===
{
  log('\nSL2: A slide leaves the diagram tidy');
  const same = (a, b) => checkStep(a.toIR(), b.toIR(), '=').status === 'ok';
  // f two Wire pieces up a cup's left leg; the right leg's open end sits just above the cup
  const d = new DiagramDocument('T');
  const cup = addN(d, NT.CUP, 300, 420), i1 = addN(d, NT.IDENTITY, 280, 360), i2 = addN(d, NT.IDENTITY, 280, 300), f = addN(d, NT.MORPHISM, 280, 220, { label: 'f' });
  const o = addN(d, NT.IDENTITY, 320, 390);
  w(d, cup, 0, i1, 0); w(d, i1, 0, i2, 0); w(d, i2, 0, f, 0); w(d, cup, 1, o, 0);
  d.fitBends();
  const before = new DiagramDocument('b'); before._restore(d._snapshot());
  const m = d.slide(f, d.slideOptions(f)[0]);
  const leg = d.nodes.get(cup.id).getOutputPort(1), boxIn = m.getInputPort(0), boxOut = m.getOutputPort(0), oIn = d.nodes.get(o.id).getInputPort(0);
  assert(same(before, d), 'Still equal after the tidy-up');
  assert(leg.y - boxIn.y >= 25 && boxOut.y - oIn.y >= 25, `The box is clear of the cup and of the open end above it (${Math.round(leg.y - boxIn.y)}, ${Math.round(boxOut.y - oIn.y)} px)`);
  const legX = d.nodes.get(cup.id).getOutputPort(0).x, b = m.bounds();
  assert(Math.min(Math.abs(b.x0 - legX), Math.abs(b.x1 - legX)) >= 20 && !(b.x0 < legX && b.x1 > legX), 'The box is clear of the other leg (the cup widened)');
  assert(Math.abs(m.getInputPort(0).x - leg.x) < 1 && Math.abs(oIn.x - m.getOutputPort(0).x) < 1, 'Its leg is straight: the cup’s leg, the box and the open end in a column');
  // a slide with room to spare moves nothing else
  const e = new DiagramDocument('R');
  const a = addN(e, NT.IDENTITY, 150, 400), bb = addN(e, NT.IDENTITY, 270, 400), k = addN(e, NT.CAP, 210, 100), g = addN(e, NT.MORPHISM, 150, 250, { label: 'g' });
  w(e, a, 0, g, 0); w(e, g, 0, k, 0); w(e, bb, 0, k, 1); e.fitBends();
  const ay = e.nodes.get(a.id).y, by = e.nodes.get(bb.id).y;
  e.slide(g, e.slideOptions(g)[0]);
  assert(e.nodes.get(a.id).y === ay && e.nodes.get(bb.id).y === by && e.nodes.get(bb.id).x === 270, 'With room on the leg, nothing else moves');
}

// === SL3: Dropping a loose box into a wire ===
{
  log('\nSL3: Dropping a loose box into a wire');
  const d = new DiagramDocument('D');
  const a = addN(d, NT.IDENTITY, 200, 420), g = addN(d, NT.MORPHISM, 200, 160, { label: 'g' });
  w(d, a, 0, g, 0);
  const f = addN(d, NT.MORPHISM, 208, 290, { label: 'f' });
  const wire = d.spliceTarget(f);
  assert(wire && wire.fromNodeId === a.id && wire.toNodeId === g.id, 'A loose box over a wire finds it');
  d.spliceInto(f, wire);
  assert(d.wireOnPort(a.id, 'out', 0).toNodeId === f.id && d.wireOnPort(f.id, 'out', 0).toNodeId === g.id && d.wires.length === 2, 'Dropped in: the wire now runs through it');
  assert(Math.abs(f.getInputPort(0).x - a.getOutputPort(0).x) < 1, '…in line with the wire');
  const ref = new DiagramDocument('R');
  const ra = addN(ref, NT.IDENTITY, 200, 420), rf = addN(ref, NT.MORPHISM, 200, 290, { label: 'f' }), rg = addN(ref, NT.MORPHISM, 200, 160, { label: 'g' });
  w(ref, ra, 0, rf, 0); w(ref, rf, 0, rg, 0);
  assert(checkStep(ref.toIR(), d.toIR(), '=').status === 'ok', 'It is g ∘ f');
  // a short wire: room is made
  const e = new DiagramDocument('E');
  const a2 = addN(e, NT.IDENTITY, 200, 300), g2 = addN(e, NT.MORPHISM, 200, 240, { label: 'g' }), above = addN(e, NT.STATE, 320, 150, { label: 'ψ' });
  w(e, a2, 0, g2, 0);
  const f2 = addN(e, NT.MORPHISM, 200, 270, { label: 'f' });
  const y0 = above.y;
  e.spliceInto(f2, e.spliceTarget(f2));
  assert(a2.getOutputPort(0).y - f2.getInputPort(0).y >= 25 && f2.getOutputPort(0).y - g2.getInputPort(0).y >= 25, 'On a short wire, room is made: the box is clear of both ends');
  assert(above.y < y0 && a2.y === 300, '…by moving what is above up (what is below stays)');
  // not for a box already wired, or legs of the wrong thickness
  assert(d.spliceTarget(f) === null, 'A box already wired is not dropped in');
  const t = new DiagramDocument('T');
  const a3 = addN(t, NT.IDENTITY, 200, 420), g3 = addN(t, NT.MORPHISM, 200, 160, { label: 'g' }); w(t, a3, 0, g3, 0);
  const thick = addN(t, NT.MORPHISM, 200, 290, { label: 'f' }); thick.thick = true;
  assert(t.spliceTarget(thick) === null, 'A doubled (thick) box does not go into a thin wire');
  const far = addN(t, NT.MORPHISM, 330, 290, { label: 'h' });
  assert(t.spliceTarget(far) === null, 'Nor one not over the wire');
}

// === G9: A step that only redraws the one before needs no rule ===
{
  log('\nG9: A step that only redraws the one before needs no rule');
  const capF = (onLeft, flipped) => {
    const d = new DiagramDocument('c');
    const a = addN(d, NT.IDENTITY, 150, 330), b = addN(d, NT.IDENTITY, 250, 330), k = addN(d, NT.CAP, 200, 150);
    const f = addN(d, NT.MORPHISM, onLeft ? 150 : 250, 240, { label: 'f' });
    if (flipped) d.flipNode(f, 'T');
    if (onLeft) { w(d, a, 0, f, 0); w(d, f, 0, k, 0); w(d, b, 0, k, 1); } else { w(d, a, 0, k, 0); w(d, b, 0, f, 0); w(d, f, 0, k, 1); }
    return d;
  };
  const p = new ProofDocument('slide-once');
  p.insertDiagram(capF(true, false)); p.insertDiagram(capF(false, true)); p.insertDiagram(capF(false, true));
  p.goal = { minSteps: 1, relation: '=' };
  for (let i = 1; i < 3; i++) p.setRelation(i, '=');
  p.setNote(1, 'Prop. 4.30');
  const g = p.goalStatus();
  assert(g.solved, `D₂ is already the last step: that step needs no rule (${g.message})`);
  const q = new ProofDocument('moved');
  q.insertDiagram(capF(true, false)); q.insertDiagram(capF(true, false)); q.insertDiagram(capF(false, true));
  q.goal = { minSteps: 1, relation: '=' };
  for (let i = 1; i < 3; i++) q.setRelation(i, '=');
  q.setNote(1, 'copy');
  assert(!q.goalStatus().solved && /D₃/.test(q.goalStatus().message), 'A step that slides f still needs its rule');
}

// === CS1: The matrix of some of a circuit's gates ===
{
  log('\nCS1: The matrix of some of a circuit\'s gates');
  const c = new CircuitDocument('cs', 3);
  c.setCell(0, 0, { gate: 'H' }); c.setCell(0, 2, { gate: 'X' });
  c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' });
  c.setCell(2, 2, { gate: 'Z' });
  const H = Tensor.fromRows([[[1 / Math.SQRT2, 0], [1 / Math.SQRT2, 0]], [[1 / Math.SQRT2, 0], [-1 / Math.SQRT2, 0]]]);
  const one = subCircuit(c, [{ t: 0, q: 0 }]);
  assert(one && one.qubits.join() === '0' && one.circuit.nQubits === 1 && Tensor.equal(circuitTensor(one.circuit), H), 'One H: its 2 × 2 matrix, on qubit 0 alone');
  const cnot = subCircuit(c, [{ t: 1, q: 1 }]);
  assert(cnot && cnot.grew && cnot.qubits.join() === '0,1' && circuitTensor(cnot.circuit).rows === 4
    && circuitTensor(cnot.circuit).get(3, 2)[0] === 1, 'A CNOT\'s target brings its control: the 4 × 4 CNOT');
  const hx = subCircuit(c, [{ t: 0, q: 0 }, { t: 0, q: 2 }]);
  assert(hx && hx.qubits.join() === '0,2' && hx.steps.join() === '0' && circuitTensor(hx.circuit).rows === 4, 'H on q0 and X on q2: a 4 × 4 map on just those two qubits');
  const two = subCircuit(c, [{ t: 0, q: 2 }, { t: 2, q: 2 }]);
  const ZX = Tensor.fromRows([[[0, 0], [1, 0]], [[-1, 0], [0, 0]]]);
  assert(two && two.steps.join() === '0,2' && Tensor.equal(circuitTensor(two.circuit), ZX), 'X then Z on one wire: Z·X, composed in circuit order');
  assert(subCircuit(c, [{ t: 0, q: 1 }]) === null, 'An empty cell selects nothing');
  const before = CircuitDocument.prototype && new CircuitDocument('x', 1).id;
  subCircuit(c, [{ t: 0, q: 0 }]);
  assert(new CircuitDocument('y', 1).id === `circ-${+before.split('-')[1] + 1}`, 'A selection does not use up a circuit id');
  c.clearCells([{ t: 0, q: 0 }, { t: 0, q: 2 }]);
  assert(c.columns.length === 2 && c.undo() && c.cell(0, 0) && c.cell(0, 2), 'Clearing several cells is one undo step');
}

// === BM1: Bookmarks π_n — the state partway through a circuit ===
{
  log('\nBM1: Bookmarks π_n — the state partway through a circuit');
  const c = new CircuitDocument('bm', 2);
  c.setInput(0, '0'); c.setInput(1, '0');
  c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' });
  assert(c.addBookmark(1) === 1 && c.shownBookmark === 1 && bookmarkName(1) === 'π₁' && bookmarkName(12) === 'π₁₂', 'Adding π₁ shows it');
  const s1 = circuitTensor(c.stateAt(1)), r = 1 / Math.SQRT2;
  assert(s1.cols === 1 && Math.abs(s1.get(0, 0)[0] - r) < 1e-12 && Math.abs(s1.get(2, 0)[0] - r) < 1e-12 && Math.abs(s1.get(3, 0)[0]) < 1e-12, 'π₁ after H: (|00⟩ + |10⟩)/√2, before the CNOT');
  const subj = subjectOf(c, null);
  assert(subj.bookmark === 1 && /π₁/.test(subj.what), 'The views show the shown bookmark: ' + subj.what);
  c.insertCell(0, 1, { gate: 'X' });
  assert(c.bookmarks.join() === '2' && c.shownBookmark === 2, 'A step inserted before it: π₁ becomes π₂, still after the H');
  c.setCell(c.columns.length, 1, { gate: 'Z' });
  assert(c.bookmarks.join() === '2', 'A step added at the end leaves it where it is');
  c.setCell(0, 1, null);
  assert(c.bookmarks.join() === '1' && c.shownBookmark === 1, 'Its step removed before it: back to π₁');
  c.setCell(0, 0, null);
  assert(c.bookmarks.join() === '0', 'The step it followed removed: it follows the step before (here, the inputs)');
  c.moveBookmark(0, 2);
  assert(c.bookmarks.join() === '2' && c.shownBookmark === 2, 'Moving a bookmark (the shown one stays shown)');
  c.undo();
  assert(c.bookmarks.join() === '0', 'Moving it is an undo step');
  c.showBookmark(null);
  assert(c.shownBookmark === null && subjectOf(c, null).bookmark === undefined, 'Showing the output again');
  const json = c.toJSON(); json.shownBookmark = 0;
  const d = CircuitDocument.fromJSON(json);
  assert(d.bookmarks.join() === '0' && d.shownBookmark === 0, 'Bookmarks are saved with the circuit');
  c.removeBookmark(0);
  assert(c.bookmarks.length === 0, 'Removing a bookmark');
  const n0 = new CircuitDocument('x', 1).id;
  c.stateAt(1);
  assert(new CircuitDocument('y', 1).id === `circ-${+n0.split('-')[1] + 1}`, 'A bookmark\'s state uses up no circuit id');
}

// === CV1: Circle notation fills its panel with a rectangle ===
{
  log('\nCV1: Circle notation fills its panel with a rectangle');
  const shape = (N, W, H) => { const g = circleGrid(N, W, H); return `${g.cols}×${g.rows}`; };
  assert(shape(8, 800, 120) === '8×1', '8 states in a wide, short panel: one row of 8');
  assert(shape(8, 120, 800) === '1×8', '…in a tall, narrow one: a column of 8');
  assert(shape(16, 500, 600) === '4×4', '16 in a squarish panel: 4 × 4');
  assert(shape(64, 900, 300) === '16×4', '64 in a 3:1 panel: 16 × 4');
  assert(shape(256, 600, 600) === '16×16', '256 in a square: 16 × 16');
  const g = circleGrid(32, 640, 400);
  assert(g.cols * g.rows === 32 && Number.isInteger(Math.log2(g.cols)), 'Always a full rectangle, a power of two wide');
}

// === CV2: Part of a state — split on measured wires, show some wires, say when entanglement stops it ===
{
  log('\nCV2: Part of a state: outcomes, chosen wires, entanglement');
  const h = Math.SQRT1_2;
  const vec = a => new Tensor(a.length, 1, a.map(x => (Array.isArray(x) ? x : [x, 0])));
  const near = (a, b) => a.length === b.length && a.every((z, i) => Math.hypot(z[0] - b[i][0], z[1] - b[i][1]) < 1e-9);
  // Bell pair: each qubit alone is entangled with the other
  const bell = outer(vec([h, 0, 0, h]));
  let r = stateParts(bell, ['q', 'q'], { show: [0] });
  let P = r.panels[0];
  assert(r.panels.length === 1 && !P.amps && JSON.stringify(P.entangledWith) === '[1]' && P.probs.every(p => Math.abs(p - 0.5) < 1e-9),
    'Bell pair, wire 0 alone: entangled with wire 1, no amplitudes, probabilities ½ ½');
  // |+⟩ ⊗ Bell(1,2): wire 0 alone is a state of its own; wires 0–1 are entangled with wire 2 (and only it)
  const plusBell = outer(vec([h * h, 0, 0, h * h, h * h, 0, 0, h * h]));
  P = stateParts(plusBell, ['q', 'q', 'q'], { show: [0] }).panels[0];
  assert(P.amps && near(P.amps, [[h, 0], [h, 0]]) && !P.entangledWith, '|+⟩ beside a Bell pair: wire 0 alone has amplitudes |+⟩');
  P = stateParts(plusBell, ['q', 'q', 'q'], { show: [0, 1] }).panels[0];
  assert(!P.amps && JSON.stringify(P.entangledWith) === '[2]', 'Wires 0–1: entangled with wire 2 (named, not wire 0 too)');
  // H then CNOT then measure wire 0: ½(|00⟩⟨00| + |11⟩⟨11|), wire 0 classical
  const meas = Tensor.zeros(4, 4); meas.set(0, 0, [0.5, 0]); meas.set(3, 3, [0.5, 0]);
  r = stateParts(meas, ['c', 'q'], { split: true });
  assert(r.panels.length === 2 && r.panels.every(x => x.pure && Math.abs(x.p - 0.5) < 1e-9)
    && near(r.panels[0].amps, [[1, 0], [0, 0]]) && near(r.panels[1].amps, [[0, 0], [1, 0]]) && r.panels[1].outcome[0].bit === 1,
    'Measured wire 0, split: outcome 0 leaves |0⟩, outcome 1 leaves |1⟩, each with probability ½');
  r = stateParts(meas, ['c', 'q'], { split: false });
  assert(r.panels.length === 1 && !r.panels[0].amps && r.panels[0].mixedBy === 'measured' && !r.panels[0].entangledWith,
    'Not split: one mixed panel, mixed because of the measurement (not entanglement)');
  // H on both, measure wire 0: each outcome leaves |+⟩ on wire 1 — phases come back
  const hh = Tensor.zeros(4, 4);
  for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 2], [2, 3], [3, 2], [3, 3]]) hh.set(a, b, [0.25, 0]);
  r = stateParts(hh, ['c', 'q'], {});
  assert(r.panels.length === 2 && r.panels.every(x => x.amps && near(x.amps, [[h, 0], [h, 0]])), 'H on both, wire 0 measured: each outcome leaves |+⟩, with its amplitudes');
  // a phase is relative within a part: (|0⟩ + i|1⟩)/√2 beside |0⟩
  const ip = outer(vec([h, 0, [0, h], 0]));
  P = stateParts(ip, ['q', 'q'], { show: [0] }).panels[0];
  assert(P.amps && Math.abs(P.amps[1][1] - h) < 1e-9 && Math.abs(P.amps[0][0] - h) < 1e-9, 'A part keeps its relative phase: (|0⟩ + i|1⟩)/√2');
}

// === PF1: Proofs beyond equations: pictures, rules replayed, hypotheses, contradiction, cases, witnesses ===
{
  log('\nPF1: Proofs beyond equations');
  setProofLookup(id => DocumentStore.get(id));
  const D = (build, name = 'd') => { const d = new DiagramDocument(name); build(d); return d; };
  const wire = d => addN(d, NT.IDENTITY, 100, 200);
  // ---- the same picture: only connectivity matters ----
  const snake = d => { const cap = addN(d, NT.CAP, 100, 100), cup = addN(d, NT.CUP, 124, 260); w(d, cup, 0, cap, 1); return { cap, cup }; };
  assert(samePicture(D(wire), D(snake)), 'A snake is the same picture as a plain wire (yanking)');
  const fOnCup = left => D(d => { const cup = addN(d, NT.CUP, 100, 300), f = addN(d, NT.MORPHISM, left ? 88 : 112, 200, { label: 'f' }); w(d, cup, left ? 0 : 1, f, 0); });
  assert(!samePicture(fOnCup(true), fOnCup(false)), 'f on the left leg of a cup is not the same picture as f on the right (sliding is a rule)');
  const sp = order => D(d => { const z = addN(d, NT.Z_SPIDER, 100, 200, { inputs: 0, outputs: 2 }), a = addN(d, NT.MORPHISM, 80, 100, { label: 'a' }), b = addN(d, NT.MORPHISM, 120, 100, { label: 'b' }); w(d, z, order ? 0 : 1, a, 0); w(d, z, order ? 1 : 0, b, 0); });
  assert(samePicture(sp(true), sp(false)), 'A spider’s legs are interchangeable');
  // ---- the adjoint of a folded box reflects what is in it (4.28) ----
  const gg = D(d => { const g = addN(d, NT.MORPHISM, 100, 260, { label: 'g' }), gd = addN(d, NT.MORPHISM, 100, 140, { label: 'g' }); d.flipNode(gd, 'adj'); w(d, g, 0, gd, 0); });
  const folded = gg.cloneKeepingIds();
  const box = foldRegion(folded, [...folded.nodes.keys()]);
  folded.flipNode(box, 'adj');
  assert(checkStep(folded.toIR(), gg.toIR(), '=').status === 'ok', '(g†∘g)†, a folded box turned over, is g†∘g (random g): it stands for the adjoint');
  const opened = folded.cloneKeepingIds();
  unfoldBox(opened, [...opened.nodes.values()].find(isFolded));
  assert(samePicture(opened, gg), '… and unfolding it gives back the same picture: g†∘g is self-adjoint from the picture alone');
  // ---- a strict proof of it: one step, unfold, replayed ----
  let p = DocumentStore.add(new ProofDocument('self-adjoint'));
  p.strict = true;
  p.insertDiagram(folded); p.insertDiagram(folded);
  p.addOp(1, { op: 'unfold', node: 0 });
  unfoldBox(p.steps[1].diagram, [...p.steps[1].diagram.nodes.values()].find(isFolded));
  let r = p.checkStep(1);
  assert(r.status === 'ok' && /adjoint reflects/.test(r.hint), `Strict: unfolding (g†∘g)† is checked by replaying it: ${r.hint}`);
  p.steps[1].diagram.nodes.values().next().value.label = 'h';
  assert(p.checkStep(1).status === 'fail', '… and a step changed by hand afterwards does not check');
  // ---- strict refuses numbers-only rules and hand edits ----
  p = DocumentStore.add(new ProofDocument('strict hh'));
  p.strict = true;
  const hh = D(d => { const h1 = addN(d, NT.HADAMARD, 100, 260), h2 = addN(d, NT.HADAMARD, 100, 160); w(d, h1, 0, h2, 0); });
  p.insertDiagram(hh); p.duplicateStep(0);
  const d1 = p.steps[1].diagram, ids = [...d1.nodes.keys()];
  const rr = applyRewrite(d1, rulesFor(d1, ids).find(x => x.id === 'hh'));
  p.setOps(1, [{ op: 'rewrite', rule: 'hh', sel: [0, 1] }]);
  r = p.checkStep(1);
  assert(rr.ok && r.status === 'fail' && /linear maps/.test(r.hint), `Strict: H·H = 1 holds for linear maps only, so it is refused: ${r.hint}`);
  p.setOps(1, []);
  assert(/strict proof each step/.test(p.checkStep(1).hint), '… and a step drawn by hand (not the same picture) is refused');
  // ---- 4.10 (a): the cup is not separable, by contradiction, strict ----
  p = DocumentStore.add(new ProofDocument('cup not separable'));
  p.form = 'contradiction'; p.strict = true; p.goal = { minSteps: 1, relation: '=' };
  p.addHypothesis(D(d => addN(d, NT.CUP, 100, 200)), D(d => { addN(d, NT.STATE, 80, 200, { label: 'ψ1' }); addN(d, NT.STATE, 120, 200, { label: 'ψ2' }); }), { given: true });
  p.addPremise('Something happens (Remark 4.7): the plain wire is not an effect followed by a state',
    D(wire), D(d => { addN(d, NT.EFFECT, 80, 260, { label: 'e' }); addN(d, NT.STATE, 120, 140, { label: 's' }); }));
  p.insertDiagram(D(wire)); p.insertDiagram(D(snake));
  p.setRelation(1, '=');
  assert(p.checkStep(1).status === 'ok', 'Strict: wire → snake is the same picture (yanking)');
  p.duplicateStep(1);
  let st = p.steps[2].diagram;
  const cupId = [...st.nodes.values()].find(n => n.type.key === 'cup').id;
  const pos = [...st.nodes.keys()].indexOf(cupId);
  assert(applyEquation(st, [cupId], equationsOf(p)[0], '→') === null, 'Use H₁ → on the cup: it becomes ψ₁ ⊗ ψ₂');
  p.setOps(2, [{ op: 'hyp', eq: 'H1', dir: '→', sel: [pos] }]); p.setRelation(2, '=');
  r = p.checkStep(2);
  assert(r.status === 'ok' && /hypothesis/.test(r.hint), `… checked by replaying it, not with numbers: ${r.hint}`);
  p.duplicateStep(2);
  st = p.steps[3].diagram;
  const psi1 = [...st.nodes.values()].find(n => n.label === 'ψ1');
  const bend = rulesFor(st, [psi1.id]).find(x => x.id === 'bend');
  const bpos = [...st.nodes.keys()].indexOf(psi1.id);
  assert(bend && applyRewrite(st, bend).ok, 'Bend ψ₁ round the cap: it becomes the effect ψ₁ᵀ');
  p.setOps(3, [{ op: 'rewrite', rule: 'bend', sel: [bpos] }]); p.setRelation(3, '=');
  p.setNote(1, 'yanking'); p.setNote(2, 'by hypothesis H1'); p.setNote(3, 'bend round a cap');
  let g = p.goalStatus();
  assert(g.solved && /cannot hold/.test(g.message), `The line proves wire = ψ₂ ψ₁ᵀ, an instance of the premise: ${g.message}`);
  // the same chain checked with numbers would say the hypothesis step is wrong
  assert(checkStep(p.steps[1].diagram.toIR(), p.steps[2].diagram.toIR(), '=').status === 'fail', '(with numbers, the step that uses the false supposition fails — so it is checked by its rule)');
  // ---- 3.9 (b): f ≈ 0 ⇒ f = 0, by no zero-divisors ----
  const zw = (d, mu) => { if (mu) addN(d, NT.SCALAR, 40, 200, { label: 'μ' }); addN(d, NT.SCALAR, 60, 200, { label: '0' }); wire(d); };
  p = DocumentStore.add(new ProofDocument('f ≈ 0 ⇒ f = 0'));
  p.strict = true; p.goal = { minSteps: 1, relation: '=' };
  p.assumptions = { λ: 'nonzero', μ: 'nonzero' };
  p.addHypothesis(D(d => { addN(d, NT.SCALAR, 40, 200, { label: 'λ' }); addN(d, NT.MORPHISM, 100, 200, { label: 'f' }); }), D(d => zw(d, true)), { given: true });
  p.insertDiagram(D(d => addN(d, NT.MORPHISM, 100, 200, { label: 'f' }))); p.insertDiagram(D(d => zw(d, false)));
  const L = p.addPart({});
  p.steps[0].diagram.replaceWithCopyOf(p.hypotheses[0].lhs);
  p.duplicateStep(0);
  st = p.steps[1].diagram;
  assert(applyEquation(st, [...st.nodes.keys()], equationsOf(p)[0], '→') === null, 'L₂: λ·f = μ·0 (by H₁)');
  p.setOps(1, [{ op: 'hyp', eq: 'H1', dir: '→', sel: [0, 1] }]); p.setRelation(1, '=');
  p.duplicateStep(1);
  st = p.steps[2].diagram;
  const nums = [...st.nodes.values()].filter(n => n.type.key === 'scalar').map(n => n.id);
  const zr = rulesFor(st, nums).find(x => x.id === 'zero');
  assert(zr && applyRewrite(st, zr).ok, '= 0 (zero eats the μ)');
  p.setOps(2, [{ op: 'rewrite', rule: 'zero', sel: nums.map(id => [...p.steps[1].diagram.nodes.keys()].length && [...st.nodes.keys()].indexOf(id) >= 0 ? 0 : 0).map((_, k) => [...p.steps[1].diagram.nodes.values()].map((n, j) => (n.type.key === 'scalar' ? j : -1)).filter(j => j >= 0)[k]) }]);
  p.setRelation(2, '=');
  assert(p.checkAll(L).status === 'ok', `L₂ checks, strictly: ${p.checkAll(L).results.slice(1).map(x => x.hint).join(' · ')}`);
  const L3 = p.addPart({ from: { rule: 'nozero', line: L, scalar: 'λ' } });
  assert(!p.parts[L3].why && p.checkAll(L3).status === 'ok', 'L₃ follows from L₂ by no zero-divisors (λ not zero): f = 0');
  g = p.goalStatus();
  assert(g.solved && /line 3/.test(g.message), `… and it is the claim: ${g.message}`);
  p.assumptions = { μ: 'nonzero' }; p.refreshDerived(L3);
  assert(/must be assumed non-zero/.test(p.parts[L3].why), `Without λ ≠ 0 it does not follow: ${p.parts[L3].why}`);
  p.assumptions = { λ: 'nonzero', μ: 'nonzero' }; p.refreshDerived(L3);
  // ---- 4.8 (c): the other equation, as another proof renamed ----
  const chain = (labels) => D(d => { let prev = null; labels.forEach(([l, adj], k) => { const n = addN(d, NT.MORPHISM, 100, 400 - 80 * k, { label: l }); if (adj) d.flipNode(n, 'adj'); if (prev) w(d, prev, 0, n, 0); prev = n; }); });
  const A = DocumentStore.add(new ProofDocument('(V∘U)†∘(V∘U) = 1'));
  A.assumptions = { U: 'unitary', V: 'unitary' };
  A.insertDiagram(chain([['U'], ['V'], ['V', 1], ['U', 1]])); A.insertDiagram(chain([['U'], ['U', 1]])); A.insertDiagram(D(wire));
  A.setRelation(1, '='); A.setRelation(2, '=');
  assert(A.checkAll().status === 'ok', 'Proof (a): U†V†VU = U†U = 1 (V, U unitary)');
  const Cp = DocumentStore.add(new ProofDocument('(V∘U)∘(V∘U)† = 1'));
  Cp.assumptions = { U: 'unitary', V: 'unitary' }; Cp.goal = { minSteps: 1, relation: '=' };
  Cp.insertDiagram(chain([['V', 1], ['U', 1], ['U'], ['V']])); Cp.insertDiagram(D(wire));
  const Lc = Cp.addPart({ from: { rule: 'cite', proof: A.name, rename: { U: 'V†', V: 'U†' } } });
  assert(!Cp.parts[Lc].why, `(c) cites (a) with U → V†, V → U†${Cp.parts[Lc].why ? ': ' + Cp.parts[Lc].why : ''}`);
  g = Cp.goalStatus();
  assert(g.solved, `… which is exactly the other equation: ${g.message}`);
  // ---- cases, and for-all ----
  const hhi = lab => D(d => { const s = addN(d, NT.STATE, 100, 300, { label: lab }), a = addN(d, NT.HADAMARD, 100, 200), b = addN(d, NT.HADAMARD, 100, 120); w(d, s, 0, a, 0); w(d, a, 0, b, 0); });
  const just = lab => D(d => addN(d, NT.STATE, 100, 300, { label: lab }));
  p = DocumentStore.add(new ProofDocument('HH|i⟩ = |i⟩'));
  p.insertDiagram(hhi('i')); p.insertDiagram(just('i')); p.setRelation(1, '=');
  p.forAll = ['i'];
  r = p.checkStep(1);
  assert(r.status === 'ok' && /2 cases/.test(r.hint), `For all i: H H |i⟩ = |i⟩, checked for i = 0 and 1: ${r.hint}`);
  p.steps[0].diagram.nodes.values().next().value.label = 'i';
  const xi = D(d => { const s = addN(d, NT.STATE, 100, 300, { label: 'i' }), x = addN(d, NT.X_SPIDER, 100, 200, { label: 'π' }); w(d, s, 0, x, 0); });
  p.insertDiagram(xi); p.setRelation(2, '=');
  assert(/For i = 0/.test(p.checkStep(2).hint), `… and X|i⟩ = |i⟩ fails at a named case: ${p.checkStep(2).hint}`);
  p = DocumentStore.add(new ProofDocument('cases'));
  p.goal = { minSteps: 1, relation: '=' };
  p.insertDiagram(hhi('i')); p.insertDiagram(just('i')); p.setRelation(1, '=');
  p.splitCases('i');
  assert(p.parts.length === 3 && p.parts[1].label === 'i = 0' && p.parts[2].steps[0].diagram.nodes.values().next().value.label === '1', 'Split into cases on i: a line for i = 0 and one for i = 1, the claim put to each value');
  assert(!p.goalStatus().solved, '… not solved until each case is proved');
  for (const k of [1, 2]) { p.openPart(k); p.duplicateStep(0); p.setRelation(1, '='); p.setNote(1, 'cancel H·H'); p.setNote(2, 'cancel H·H'); p.steps[1].diagram.replaceWithCopyOf(just(String(k - 1))); }
  g = p.goalStatus();
  assert(g.solved && /every case/.test(g.message), `… then it is: ${g.message}`);
  // ---- witnesses ----
  p = DocumentStore.add(new ProofDocument('not commuting'));
  p.form = 'witness'; p.goal = { minSteps: 0 };
  const xz = (first) => D(d => { const s = addN(d, NT.STATE, 100, 300, { label: '0' }), a = addN(d, first, 100, 200, { label: 'π' }), b = addN(d, first === NT.X_SPIDER ? NT.Z_SPIDER : NT.X_SPIDER, 100, 120, { label: 'π' }); w(d, s, 0, a, 0); w(d, a, 0, b, 0); });
  p.insertDiagram(xz(NT.X_SPIDER)); p.insertDiagram(xz(NT.Z_SPIDER)); p.setRelation(1, '≠');
  assert(p.goalStatus().solved, 'Witness: Z X |0⟩ ≠ X Z |0⟩, worked out exactly (they differ by −1)');
  p.steps[1].diagram.replaceWithCopyOf(xz(NT.X_SPIDER));
  assert(/equal/.test(p.checkStep(1).hint) && !p.goalStatus().solved, '… two equal diagrams are no counterexample');
  p = DocumentStore.add(new ProofDocument('orthonormal, not a basis'));
  p.form = 'witness'; p.goal = { minSteps: 0 }; p.claim = { property: 'orthonormalNotBasis' };
  p.insertDiagram(just('0'));
  assert(p.goalStatus().solved, `An orthonormal set that is not a basis: {|0⟩} — ${p.goalStatus().message}`);
  p.insertDiagram(just('1'));
  assert(/are a basis/.test(p.goalStatus().message), `… {|0⟩, |1⟩} is a basis: ${p.goalStatus().message}`);
  // ---- saved and opened again ----
  const wb = captureWorkbook({ name: 'pf' }, null);
  openWorkbookDocuments(wb);
  const back = DocumentStore.list('proof').find(q => q.name === 'cup not separable');
  assert(back && back.form === 'contradiction' && back.strict && back.hypotheses.length === 1 && back.premises.length === 1 && back.goalStatus().solved,
    'Saved and opened again: the contradiction keeps its form, hypothesis, premise and ops — and is still solved');
  const back2 = DocumentStore.list('proof').find(q => q.name === 'f ≈ 0 ⇒ f = 0');
  assert(back2 && back2.parts.length === 3 && back2.parts[2].from && back2.goalStatus().solved, `… and the derived line too${back2 ? ': ' + back2.goalStatus().message + ' | ' + [0, 1, 2].map(k => back2.checkAll(k).status + ':' + (back2.checkAll(k).results.slice(1).map(x => x && x.hint).join(';'))).join(' / ') : ''}`);
  DocumentStore.clear();
}

// === PF2: Editing a proof's suppositions and premises ===
{
  log('\nPF2: Editing suppositions and premises');
  setProofLookup(id => DocumentStore.get(id));
  const p = DocumentStore.add(new ProofDocument('edit H'));
  p.form = 'contradiction'; p.strict = true; p.goal = { minSteps: 1, relation: '=' };
  const H = p.addHypothesis(new DiagramDocument('a'), new DiagramDocument('b'));
  const P = p.addPremise('Cannot hold', new DiagramDocument('c'), new DiagramDocument('d'));
  assert(H === 'H1' && P === 'P1' && !p.hypotheses[0].lhs.nodes.size && !p.premises[0].given, 'Blank: H₁ and P₁ with two empty sides each, to draw');
  // draw H₁: cup = ψ₁ ⊗ ψ₂, in its own sides (as the step editor does, in place)
  addN(p.hypotheses[0].lhs, NT.CUP, 100, 200);
  addN(p.hypotheses[0].rhs, NT.STATE, 80, 200, { label: 'ψ1' }); addN(p.hypotheses[0].rhs, NT.STATE, 120, 200, { label: 'ψ2' });
  p.setPremise('P1', { name: 'Something happens', text: 'the wire is not an effect then a state' });
  assert(p.premises[0].name === 'Something happens' && /effect then a state/.test(p.premises[0].text), 'A premise is renamed, and says why it cannot hold');
  // a step that uses H₁ records what H₁ said
  p.insertDiagram((() => { const d = new DiagramDocument('s'); addN(d, NT.CUP, 100, 300); return d; })());
  p.duplicateStep(0);
  const d = p.steps[1].diagram, cup = [...d.nodes.values()][0];
  const eq = equationsOf(p)[0];
  assert(applyEquation(d, [cup.id], eq, '→') === null, 'Use H₁ → on a cup');
  p.setOps(1, [{ op: 'hyp', eq: 'H1', dir: '→', sel: [0], key: equationKey(eq) }]); p.setRelation(1, '=');
  assert(p.checkStep(1).status === 'ok', 'The step checks');
  // edit H₁ afterwards: the step says so
  [...p.hypotheses[0].rhs.nodes.values()][1].label = 'φ';
  const r = p.checkStep(1);
  assert(r.status === 'fail' && /H1 has changed since this step used it/.test(r.hint), `Edit H₁ afterwards, and the step that used it says so: ${r.hint}`);
  // saved and opened again: the premise keeps its name and why; given ones stay given
  const wb = captureWorkbook({ name: 'pf2' }, null);
  openWorkbookDocuments(wb);
  const back = DocumentStore.list('proof').find(q => q.name === 'edit H');
  assert(back && back.premises[0].name === 'Something happens' && !back.premises[0].given && back.premises[0].text, 'Saved and opened again: the premise as written');
  assert(back.removePremise('P1') && !back.premises.length && back.removeHypothesis('H1') && !back.hypotheses.length, 'One you added can be removed');
  const g = DocumentStore.add(new ProofDocument('given P'));
  g.addPremise('Given', new DiagramDocument('x'), new DiagramDocument('y'), '', { given: true });
  assert(!g.setPremise('P1', { name: 'changed' }) && !g.removePremise('P1') && g.premises[0].name === 'Given', 'A premise the exercise gives cannot be renamed or removed');
  DocumentStore.clear();
}

// === CP1: Copying and pasting gates ===
{
  log('\nCP1: Copying and pasting gates');
  const a = new CircuitDocument('a', 3);
  a.setCell(0, 0, { gate: 'H' }); a.setCell(1, 1, { gate: 'ctrl' }); a.setCell(1, 2, { gate: 'X' }); a.setCell(2, 0, { gate: 'P', param: 'π/8' });
  const frag = copyCells(a, [{ t: 1, q: 2 }, { t: 2, q: 0 }]);
  assert(frag && frag.count === 3 && frag.steps.length === 2 && frag.top === 0 && frag.height === 3, 'Copying a CNOT target and a phase gate: the CNOT comes whole, 3 cells over 2 steps');
  const b = new CircuitDocument('b', 2);
  b.setCell(0, 0, { gate: 'Z' });
  const placed = b.pasteCells(frag, 1, 0);
  assert(b.nQubits === 3 && b.columns.length === 3 && placed.length === 3, 'Pasted into a 2-qubit circuit: it grows to 3 qubits, 2 new steps');
  assert(b.cell(1, 1).gate === 'ctrl' && b.cell(1, 2).gate === 'X' && b.cell(2, 0).param === 'π/8', 'Each cell lands where it was relative to the others, phases kept');
  assert(b.undo() && b.nQubits === 2 && b.columns.length === 1, 'A paste is one undo step (the added qubit too)');
  const one = copyCells(a, [{ t: 0, q: 0 }]);
  a.pasteCells(one, 1, 2);
  assert(a.cell(1, 2).gate === 'H' && a.columns.length === 4, 'Pasting an H after step 1, on qubit 2: a new step 2');
  a.pasteCells(frag, a.columns.length, 2);
  assert(a.nQubits === 3 && a.cell(a.columns.length - 2, 2).gate === 'X' && a.cell(a.columns.length - 1, 0).gate === 'P', 'Pasted from qubit 2, it would hang off the bottom: moved up to fit');
  frag.steps[0][1].cell.gate = 'Y';
  assert(a.cell(a.columns.length - 2, 2).gate === 'X' && copyCells(a, [{ t: 0, q: 0 }]).steps[0][0].cell !== a.cell(0, 0), 'Pasted cells are copies');
}

// === GR1: Grouping steps into one gate ===
{
  log('\nGR1: Grouping steps into one gate');
  const c = new CircuitDocument('grover', 2);
  const fill = (t, g) => { c.setCell(t, 0, { gate: g }); c.setCell(t, 1, { gate: g }); };
  fill(0, 'H'); fill(1, 'X'); c.setCell(2, 0, { gate: 'ctrl' }); c.setCell(2, 1, { gate: 'Z' }); fill(3, 'X'); fill(4, 'H');
  const before = circuitTensor(c);
  const g = c.groupSteps(1, 3);
  assert(g && g.start === 1 && g.end === 3 && g.collapsed && g.label === 'G1', 'Steps 2–4 grouped, collapsed, labeled G1');
  assert(Tensor.equal(circuitTensor(c), before), 'Grouping changes only the drawing: the circuit means the same');
  assert(c.groupAt(2) === c.group(g.id) && c.groupAt(0) === null && c.groupQubits(g).join() === '0,1' && c.groupCells(g).length === 6, 'Which steps, qubits and cells it holds');
  c.renameGroup(g.id, 'D');
  assert(c.group(g.id).label === 'D', 'Renamed D');
  c.insertCell(0, 0, { gate: 'Z' });
  assert(c.group(g.id).start === 2 && c.group(g.id).end === 4, 'A step inserted before it: the group moves with its steps');
  c.insertCell(3, 1, { gate: 'S' });
  assert(c.group(g.id).end === 5, 'A step inserted inside it (expanded) joins it');
  c.setCell(3, 1, null);
  assert(c.group(g.id).start === 2 && c.group(g.id).end === 4, 'That step removed: back to 3 steps');
  c.setCollapsed(g.id, false);
  const undos = c._undoStack.length;
  assert(!c.group(g.id).collapsed && c._undoStack.length === undos, 'Expanding is not an undo step');
  c.renameGroup(g.id, 'Diffuse'); c.undo();
  assert(c.group(g.id).label === 'D' && !c.group(g.id).collapsed, 'Undo takes back the rename, and keeps it expanded');
  const g2 = c.groupSteps(4, 5);
  assert(c.groups.length === 1 && g2.start === 2 && g2.end === 5 && g2.label === 'D', 'Grouping over a group takes it in (keeping its label)');
  const d = CircuitDocument.fromJSON(c.toJSON());
  assert(d.groups.length === 1 && d.groups[0].label === 'D' && d.groups[0].end === 5, 'Groups are saved with the circuit');
  c.clearCells(c.groupCells(c.groups[0]));
  assert(c.groups.length === 0, 'Deleting all its gates removes the group');
  c.undo(); c.ungroup(c.groups[0].id);
  assert(c.groups.length === 0 && c.columns.length === 6, 'Ungrouping leaves the gates');
}

// === GR2: Controlling a group, and gates beside it ===
{
  log('\nGR2: Controlling a group, and gates beside it');
  const c = new CircuitDocument('cg', 3);
  // a "diffusion" on qubits 1–2: H H · X X · CZ · X X · H H
  const both = (t, g) => { c.setCell(t, 1, { gate: g }); c.setCell(t, 2, { gate: g }); };
  both(0, 'H'); both(1, 'X'); c.setCell(2, 1, { gate: 'ctrl' }); c.setCell(2, 2, { gate: 'Z' }); both(3, 'X'); both(4, 'H');
  const g = c.groupSteps(0, 4);
  assert(g.q0 === 1 && g.q1 === 2, 'The group covers just qubits 1–2');
  const D = circuitTensor(subCircuit(c, c.groupCells(g)).circuit);
  c.placeBesideGroup(g.id, 0, { gate: 'ctrl' });
  assert(c.groupControls(c.group(g.id)).map(x => x.q).join() === '0' && c.columns.every(col => col[0] && col[0].gate === 'ctrl'),
    'A control dropped beside it goes on every one of its steps');
  // the whole circuit is now |0⟩⟨0| ⊗ 1 + |1⟩⟨1| ⊗ D
  const U = circuitTensor(c), I4 = Tensor.identity(4);
  let ok = true;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const want = (i < 4) !== (j < 4) ? [0, 0] : i < 4 ? I4.get(i, j) : D.get(i - 4, j - 4);
    if (C.abs(C.sub ? C.sub(U.get(i, j), want) : [U.get(i, j)[0] - want[0], U.get(i, j)[1] - want[1]]) > 1e-9) ok = false;
  }
  assert(ok, 'The group became a controlled operation: |0⟩⟨0| ⊗ 1 + |1⟩⟨1| ⊗ D');
  assert(c.groupCells(c.group(g.id)).length === 15 && c.groupBeside(c.group(g.id)).length === 0, 'Its cells: its 10 gates and its control on each of its 5 steps, nothing beside it');
  let threw = '';
  try { c.placeBesideGroup(g.id, 0, { gate: 'H' }); } catch (e) { threw = e.message; }
  assert(/controlled/.test(threw), 'A gate beside a controlled group is refused (it would be controlled too): ' + threw);
  c.addQubit();
  c.moveGroupControl(g.id, 0, 3);
  assert(c.groupControls(c.group(g.id)).map(x => x.q).join() === '3' && !c.cell(0, 0), 'Moving the control to another qubit');
  c.uncontrolGroup(g.id, 3);
  assert(c.groupControls(c.group(g.id)).length === 0 && c.columns.length === 5, 'Taking the control off');
  const pos = c.placeBesideGroup(g.id, 0, { gate: 'H' });
  assert(pos.length === 1 && pos[0].t === 0 && c.groupBeside(c.group(g.id)).length === 1, 'An H beside it goes on its first step without a control (step 1)');
  threw = '';
  try { c.placeBesideGroup(g.id, 3, { gate: 'ctrl' }); } catch (e) { threw = e.message; }
  assert(/beside the group/.test(threw), 'With a gate beside it, a control is refused (that gate would be controlled): ' + threw);
  c.removeQubit(0);
  assert(c.group(g.id) && c.group(g.id).q0 === 0 && c.group(g.id).q1 === 1, 'Removing a qubit above it moves the group up');
}

// === GR3: Moving groups; copying and pasting them ===
{
  log('\nGR3: Moving groups; copying and pasting them');
  const c = new CircuitDocument('mv', 3);
  c.setCell(0, 0, { gate: 'Z' });
  c.setCell(1, 1, { gate: 'H' }); c.setCell(2, 1, { gate: 'ctrl' }); c.setCell(2, 2, { gate: 'X' }); c.setCell(3, 1, { gate: 'H' });
  c.setCell(4, 0, { gate: 'S' });
  const g = c.groupSteps(1, 3, 'B');
  const T0 = circuitTensor(c);
  assert(c.moveGroup(g.id, 5) && c.group(g.id).start === 2 && c.group(g.id).end === 4 && c.cell(1, 0).gate === 'S', 'Dragged to the end: its 3 steps move after the S');
  c.undo();
  assert(c.group(g.id).start === 1 && Tensor.equal(circuitTensor(c), T0), 'Undo puts it back');
  c.moveGroup(g.id, 0);
  assert(c.group(g.id).start === 0 && c.cell(3, 0).gate === 'Z', 'Dragged to the front');
  c.undo();
  c.moveGroup(g.id, null, -1);
  assert(c.group(g.id).q0 === 0 && c.cell(2, 0).gate === 'ctrl' && c.cell(2, 1).gate === 'X', 'Moved up a qubit (q0 is free in its steps)');
  c.undo();
  c.placeBesideGroup(g.id, 0, { gate: 'T' });
  let threw = '';
  try { c.moveGroup(g.id, null, -1); } catch (e) { threw = e.message; }
  assert(/Qubit 0 already/.test(threw), 'With a T beside it on q0, moving it up is refused: ' + threw);
  c.undo();
  threw = '';
  try { c.moveGroup(g.id, null, 2); } catch (e) { threw = e.message; }
  assert(/not enough qubits/.test(threw), 'Moving it off the bottom is refused');
  c.addQubit();
  c.moveGroup(g.id, null, 1);
  assert(c.group(g.id).q0 === 2 && c.group(g.id).q1 === 3 && c.cell(2, 2).gate === 'ctrl' && c.cell(2, 3).gate === 'X' && !c.cell(1, 1), 'Moved down a qubit: its gates go with it');
  c.undo(); c.removeQubit(3);
  // copy the group (and the Z before it), paste at the end
  const frag = copyCells(c, [{ t: 0, q: 0 }, ...c.groupCells(c.group(g.id))]);
  assert(frag.groups.length === 1 && frag.groups[0].s0 === 1 && frag.groups[0].s1 === 3 && frag.groups[0].label === 'B', 'Copying its steps copies the group');
  c.pasteCells(frag, c.columns.length, 0);
  const pg = c.groups.find(x => x.id !== g.id);
  assert(c.groups.length === 2 && pg && pg.start === 6 && pg.end === 8 && pg.q0 === 1 && pg.q1 === 2 && pg.label === 'B′', 'Pasted: a second group, B′, on the pasted steps');
  c.undo();
  assert(c.groups.length === 1 && c.columns.length === 5, 'Undo takes back the paste and its group');
  const part = copyCells(c, [{ t: 1, q: 1 }]);
  assert(part.groups.length === 0, 'Copying only part of a group copies just the gates');
  threw = '';
  const h = c.groupSteps(4, 4, 'S1');
  try { c.moveGroup(h.id, 2); } catch (e) { threw = e.message; }
  assert(/not inside it/.test(threw), 'A group cannot be dropped inside another one: ' + threw);
}

// === FO1: Folding nodes into a box, and unfolding it ===
{
  log('\nFO1: Folding nodes into a box, and unfolding it');
  // two columns: on the left a lone X(π/2); on the right Z(π/2) · H · X(π), each open at both ends
  const make = () => {
    const d = new DiagramDocument('fold');
    const left = addN(d, NT.X_SPIDER, 100, 220, { label: 'π/2' });
    const a = addN(d, NT.Z_SPIDER, 300, 300, { label: 'π/2' }), h = addN(d, NT.HADAMARD || NT.H_BOX || Object.values(NT).find(t => t.shape === 'box'), 300, 220), b = addN(d, NT.X_SPIDER, 300, 140, { label: 'π' });
    w(d, a, 0, h, 0); w(d, h, 0, b, 0);
    return { d, left, a, h, b };
  };
  const T = d => contractIR(d.toIR()).tensor;
  const { d, a, h, b } = make();
  const T0 = T(d), before = DiagramDocument.fromJSON(d.toJSON());
  const box = foldRegion(d, [a.id, h.id]);
  assert(isFolded(box) && box.label === 'F1' && box.inputs === 1 && box.outputs === 1 && d.nodes.size === 3, 'Z(π/2) and H fold into one box F1 with 1 input and 1 output');
  assert(d.wires.length === 1 && d.wires[0].fromNodeId === box.id && d.wires[0].toNodeId === b.id, 'Wired as they were: F1 into the X(π)');
  assert(Tensor.equal(T(d), T0), 'It means what is folded into it: the same map');
  assert(checkStep(before.toIR(), d.toIR(), '=').status === 'ok', 'A proof step that folds is an equality');
  const back = unfoldBox(d, box);
  assert(back.length === 2 && d.nodes.size === 4 && Tensor.equal(T(d), T0), 'Unfolding puts the two nodes back, wired the same');
  // a box on the boundary, beside another column: its open legs keep their place
  const m = make();
  const T1 = T(m.d);
  const col = foldRegion(m.d, [m.a.id, m.h.id, m.b.id]);
  assert(col.inputs === 1 && col.outputs === 1 && Tensor.equal(T(m.d), T1), 'Folding a whole column with open legs: the open legs keep their order beside the other column');
  // nested: fold F1 with the X(π) into F2
  const n = make();
  const f1 = foldRegion(n.d, [n.a.id, n.h.id]);
  const f2 = foldRegion(n.d, [f1.id, n.b.id]);
  assert(f2.label === 'F2' && f2.definition.nodes.some(x => x.definition), 'A folded box can be folded again (F2 holds F1)');
  const u = unfoldAll(n.d);
  assert(![...u.doc.nodes.values()].some(isFolded) && u.doc.nodes.size === 4 && Tensor.equal(T(n.d), T0.rows ? T(make().d) : T0), 'Unfolding all the way down: 4 nodes again, the same map');
  assert(n.d.nodes.has(f2.id) && n.d.nodes.size === 2, '…without touching the diagram itself');
  // kept in workbooks, and copied with the box
  const j = DiagramDocument.fromJSON(n.d.toJSON());
  const jb = [...j.nodes.values()].find(isFolded);
  assert(jb && jb.label === 'F2' && Tensor.equal(T(j), T(n.d)), 'Saved and loaded: the box keeps what is folded into it');
  const frag = copyFragment(n.d, [f2.id]);
  const e = new DiagramDocument('paste');
  pasteFragment(e, frag, 0, 0);
  assert(isFolded([...e.nodes.values()][0]), 'Copy and paste keeps it folded');
  // the IR points what came from inside the box at the box
  const ir = n.d.toIR();
  assert([...ir.nodes.values()].some(x => x.provenance && x.provenance.elementId === f2.id), 'What comes from inside points at the box (for hover-linking)');
  // thick: a folded thick piece is a thick box
  const t = new DiagramDocument('thick');
  const z1 = addN(t, NT.Z_SPIDER, 200, 300, { label: 'π/2' }), z2 = addN(t, NT.Z_SPIDER, 200, 200, { label: 'π/4' });
  z1.thick = true; z2.thick = true; w(t, z1, 0, z2, 0);
  const Tt = T(t);
  const tb = foldRegion(t, [z1.id, z2.id]);
  assert(tb.thick && Tensor.equal(T(t), Tt), 'Folding thick (doubled) nodes gives a thick box, the same process');
}

// === EX1: Export — LaTeX and PDF ===
{
  log('\nEX1: Export — LaTeX and PDF');
  assert(niceToLatex('1/√2') === '\\frac{1}{\\sqrt{2}}' && niceToLatex('−i/2') === '-\\frac{i}{2}' && niceToLatex('1/(2√2)') === '\\frac{1}{2\\sqrt{2}}'
    && niceToLatex('1/2 + i/2') === '\\frac{1}{2} + \\frac{i}{2}' && niceToLatex('√3/2') === '\\frac{\\sqrt{3}}{2}' && niceToLatex('0.3 − 0.1i') === '0.3 - 0.1i',
    'Numbers as the Numbers Editor writes them, in LaTeX (1/√2 → \\frac{1}{\\sqrt{2}}, …)');
  assert(textToLatex('π/2') === '$\\pi /2$' && textToLatex('|01⟩') === '$|01\\rangle$', 'Labels in LaTeX: π/2, |01⟩');
  // Quantikz
  const bell = new CircuitDocument('bell', 2);
  bell.setInput(0, '0'); bell.setInput(1, '0');
  bell.setCell(0, 0, { gate: 'H' }); bell.setCell(1, 0, { gate: 'ctrl' }); bell.setCell(1, 1, { gate: 'X' }); bell.setCell(2, 1, { gate: 'measure' });
  const qk = quantikz(bell, '\\columnwidth');
  assert(/\\lstick\{\$\|0\\rangle\$\} & \\gate\{H\} & \\ctrl\{1\}/.test(qk) && /\\targ\{\}/.test(qk) && /\\meter\{\}/.test(qk) && /\\setwiretype\{c\}/.test(qk)
    && /\\resizebox\{\\columnwidth\}/.test(qk), 'A Bell circuit with a measurement in Quantikz: \\gate{H}, \\ctrl{1}, \\targ{}, \\meter{}, then a classical wire');
  const rows = qk.split('\\begin{quantikz}')[1].split('\\end{quantikz}')[0].split('\\\\');
  assert(rows.length === 2 && rows.every(r => r.split('&').length === rows[0].split('&').length), 'Every row has the same number of cells');
  const grp = new CircuitDocument('grp', 3);
  grp.setCell(0, 1, { gate: 'H' }); grp.setCell(0, 2, { gate: 'H' }); grp.setCell(1, 1, { gate: 'ctrl' }); grp.setCell(1, 2, { gate: 'Z' });
  const gg = grp.groupSteps(0, 1, 'D');
  grp.placeBesideGroup(gg.id, 0, { gate: 'ctrl' });
  const qg = quantikz(grp, '\\textwidth');
  assert(/\\ctrl\{1\}/.test(qg) && /\\gate\[2\]\{D\}/.test(qg), 'A collapsed, controlled group: one \\gate[2]{D} with its control');
  // TikZ, drawn from the diagram itself
  const d = new DiagramDocument('tikz');
  const z = addN(d, NT.Z_SPIDER, 100, 200, { label: 'π/2' }), hb = addN(d, NT.HADAMARD, 100, 120);
  w(d, z, 0, hb, 0);
  const src = diagramSource(d, null);
  const t = new TikzContext();
  src.draw(t, THEMES.white);
  const tikz = t.toTikz({ width: '\\columnwidth', naturalWidth: src.size().w });
  const opens = (tikz.match(/\{/g) || []).length, closes = (tikz.match(/\}/g) || []).length;
  assert(/\\begin\{tikzpicture\}/.test(tikz) && /\\fill\[qpp\d+\]/.test(tikz) && /\\draw\[/.test(tikz) && /\$\\pi \/2\$/.test(tikz) && opens === closes,
    'A diagram in TikZ: filled shapes, stroked wires, the phase π/2 as a label; braces balanced');
  assert(/\\definecolor\{qpp\d+\}\{HTML\}\{6A9955\}/.test(tikz), 'The Z spider keeps its green');
  assert(/\\setlength\{\\qppu\}\{[\d.e-]+\\columnwidth\}/.test(tikz), 'Sized to \\columnwidth');
  const t2 = new TikzContext(); src.draw(t2, THEMES.white);
  const pt = /\\setlength\{\\qppu\}\{([\d.e-]+)pt\}/.exec(t2.toTikz({ width: '241pt', naturalWidth: 482 }));
  assert(pt && Math.abs(parseFloat(pt[1]) - 0.5) < 1e-9, 'Sized to 241pt (standalone): the unit is worked out, 241 / 482 = 0.5pt');
  // amsmath
  const H = Tensor.fromRows([[[1 / Math.SQRT2, 0], [1 / Math.SQRT2, 0]], [[1 / Math.SQRT2, 0], [-1 / Math.SQRT2, 0]]]);
  const am = matrixSource(H, ['|0⟩', '|1⟩'], ['⟨0|', '⟨1|'], { title: 'H' }).latex('amsmath');
  assert(/\\frac\{1\}\{\\sqrt\{2\}\} \\begin\{pmatrix\}/.test(am) && /1 & 1 \\\\\n  1 & -1/.test(am), 'H as amsmath: \\frac{1}{\\sqrt{2}} \\begin{pmatrix} 1 & 1 \\\\ 1 & -1 \\end{pmatrix}');
  // PDF
  const fake = new Uint8Array([0xFF, 0xD8, 1, 2, 3, 0xFF, 0xD9]);
  const pdf = jpegToPdf(fake, 400, 200);
  if (typeof pdf.arrayBuffer === 'function') {
    pdf.arrayBuffer().then(buf => {
      const b = new Uint8Array(buf), text = new TextDecoder('latin1').decode(b);
      const xref = +/startxref\n(\d+)/.exec(text)[1];
      const off1 = +/xref\n0 6\n0000000000 65535 f \n(\d{10})/.exec(text)[1];
      assert(text.startsWith('%PDF-1.4') && /\/DCTDecode/.test(text) && /MediaBox \[0 0 300 150\]/.test(text)
        && text.slice(xref, xref + 4) === 'xref' && text.slice(off1, off1 + 7) === '1 0 obj', 'A PDF around the JPEG: the right page size (0.75 pt per px), offsets that point at its objects');
    });
  }
}

// === EX2: Wrapped Quantikz ===
{
  log('\nEX2: Wrapped Quantikz');
  const c = new CircuitDocument('wrap', 2);
  c.setInput(0, '0'); c.setInput(1, '0');
  for (let t = 0; t < 6; t++) c.setCell(t, t % 2, { gate: 'H' });
  c.setCell(1, 0, { gate: 'measure' });
  const q = quantikz(c, '\\columnwidth', [3]);
  const envs = q.split('\\begin{quantikz}').length - 1;
  assert(envs === 2 && /\\resizebox\{\\columnwidth\}\{!\}\{\\vbox\{/.test(q) && /\\vskip/.test(q), 'Wrapped after 3 steps: two quantikz rows, one under the other, scaled together');
  const rows = q.split('\\begin{quantikz}').slice(1).map(r => r.split('\\end{quantikz}')[0].split('\\\\'));
  assert(rows.every(r => r.every(l => l.split('&').length === r[0].split('&').length)), 'In each row every wire has the same number of cells');
  assert(/\\rstick\{\$\\cdots\$\}/.test(rows[0][0]) && /\\lstick\{\$\\cdots\$\}/.test(rows[1][0]), 'The first row ends with ⋯ and the next begins with ⋯');
  assert(/\\setwiretype\{c\}/.test(rows[1][0]), 'The wire measured in the first row is classical from the second row\'s start');
  assert(quantikz(c, '\\columnwidth').split('\\begin{quantikz}').length - 1 === 1, 'No breaks: one row, as before');
}

// === SH1: Sharing a workbook by a link ===
{
  log('\nSH1: Sharing a workbook by a link');
  DocumentStore.clear();
  const c = DocumentStore.add(new CircuitDocument('Shared Bell', 2));
  c.setInput(0, '0'); c.setInput(1, '0'); c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' });
  derivedDiagram(c);
  const wb = captureWorkbook({ name: 'Bell ✓ ψ' }, { type: 'leaf', editorType: 'Circuit Editor', state: { docId: c.id } });
  const T = circuitTensor(c);
  (async () => {
    const code = await encodeWorkbook(wb);
    assert(/^v1\.[\w-]+$/.test(code), 'The workbook as a compressed, URL-safe code (v1.…)');
    const back = await decodeWorkbook(code);
    assert(back.name === 'Bell ✓ ψ' && JSON.stringify(back) === JSON.stringify(wb), 'Decoded: the same workbook (names with ✓ and ψ too)');
    DocumentStore.clear();
    openWorkbookDocuments(back);
    const c2 = DocumentStore.list('circuit')[0];
    assert(c2 && c2.name === 'Shared Bell' && Tensor.equal(circuitTensor(c2), T), 'Opened from the link: the same circuit');
    const url = await shareURL(wb, 'https://example.org/qpp/index.html');
    assert(url.startsWith('https://example.org/qpp/index.html#wb=v1.') && sharedFromHash(new URL(url).hash) === code, 'The link: …index.html#wb=v1.…, read back from the address');
    assert(code.length < JSON.stringify(wb).length / 2, `Compressed: ${code.length} characters for ${JSON.stringify(wb).length} of JSON`);
    let err = '';
    try { await decodeWorkbook(code.slice(0, code.length / 2)); } catch (e) { err = e.message; }
    assert(/damaged|cut short/.test(err), 'A link cut short says so: ' + err);
    err = '';
    try { await decodeWorkbook('nonsense'); } catch (e) { err = e.message; }
    assert(/does not hold a workbook/.test(err), 'Not a workbook link: ' + err);
    assert(sharedFromHash('#other') === null && sharedFromHash('') === null, 'Other fragments are not shared workbooks');
  })();
}

// === RI1: Remove identity on a selection (V ∘ V† for a unitary V) ===
{
  log('\nRI1: Remove identity on a selection (V ∘ V† for a unitary V)');
  setProofLookup(id => DocumentStore.get(id));
  const fs = await import('node:fs');
  const wb = JSON.parse(fs.readFileSync(new URL('../demos/textbook/ch04/pqp04-ex08.json', import.meta.url), 'utf8'));
  DocumentStore.clear();
  openWorkbookDocuments(wb);
  const proof = DocumentStore.list('proof').find(p => p.name.startsWith('(V∘U)'));
  const d0 = proof.steps[0].diagram;
  const nodes = [...d0.nodes.values()];
  const box = (l, adj) => nodes.find(n => n.label === l && !!(n.flip && n.flip.v) === adj);
  const V = box('V', false), Vd = box('V', true), U = box('U', false), Ud = box('U', true);
  const rules = rulesFor(d0, [V.id, Vd.id]);
  const r = rules.find(x => x.id === 'identity-region');
  assert(r && r.name === 'Remove identity (V unitary)', 'Selecting V and V† (V assumed unitary): "Remove identity (V unitary)" is offered — ' + rules.map(x => x.name).join(', '));
  assert(!rulesFor(d0, [U.id, V.id]).some(x => x.id === 'identity-region') && !rulesFor(d0, [V.id]).some(x => x.id === 'identity-region'),
    'Not for U and V together, nor V alone (they are not the identity)');
  // apply it in a copy of the step, as the proof editor does
  const step2 = DiagramDocument.copyOf(d0); step2.ownerProof = proof.id;
  const ids2 = [...step2.nodes.values()].filter(n => n.label === 'V').map(n => n.id);
  const res = applyRewrite(step2, rulesFor(step2, ids2).find(x => x.id === 'identity-region'));
  assert(res.ok && res.relation === '=' && ![...step2.nodes.values()].some(n => n.label === 'V') && [...step2.nodes.values()].filter(n => n.label === 'U').length === 2,
    'Applied: V and V† are gone, U† joined straight to U, the step is = (' + (res.why || res.relation) + ')');
  const assumptions = proof.assumptions;
  assert(checkStep(d0.toIR(), step2.toIR(), '=', { assumptions }).status === 'ok', 'The checker agrees (assuming U and V unitary)');
  const step3 = DiagramDocument.copyOf(step2); step3.ownerProof = proof.id;
  const ids3 = [...step3.nodes.values()].filter(n => n.label === 'U').map(n => n.id);
  const res3 = applyRewrite(step3, rulesFor(step3, ids3).find(x => x.id === 'identity-region'));
  assert(res3.ok && [...step3.nodes.values()].every(n => n.type.key === 'identity'), 'Then U and U†: only the wire is left');
  // without the assumption it is not the identity, so it is not offered
  const loose = DiagramDocument.copyOf(d0);
  assert(!rulesFor(loose, [...loose.nodes.values()].filter(n => n.label === 'V').map(n => n.id)).some(x => x.id === 'identity-region'),
    'Outside the proof (nothing assumed about V) it is not offered');
  // a numeric one: H then H
  const hh = new DiagramDocument('hh');
  const h1 = addN(hh, NT.HADAMARD, 100, 200), h2 = addN(hh, NT.HADAMARD, 100, 130), zt = addN(hh, NT.Z_SPIDER, 100, 60, { label: 'π/2' });
  w(hh, h1, 0, h2, 0); w(hh, h2, 0, zt, 0);
  const rh = rulesFor(hh, [h1.id, h2.id]).find(x => x.id === 'identity-region');
  assert(rh && rh.name === 'Remove identity', 'Numbers too: H then H is offered as Remove identity');
}

// === QF1: QFT and QFT† gates, any size ===
{
  log('\nQF1: QFT and QFT† gates, any size');
  const T = c => contractIR(c.toIR()).tensor;
  const qftMatrix = k => {
    const N = 1 << k, M = Tensor.zeros(N, N), s = 1 / Math.sqrt(N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = 2 * Math.PI * x * y / N; M.set(y, x, [s * Math.cos(a), s * Math.sin(a)]); }
    return M;
  };
  let ok = true;
  for (const order of ['big-endian', 'little-endian']) for (let k = 1; k <= 4; k++) {
    const c = new CircuitDocument('q', k); c.setTensorOrder(order);
    c.insertMacro('qft', 0, 0, k);
    const d = new CircuitDocument('qi', k); d.setTensorOrder(order);
    d.insertMacro('iqft', 0, 0, k);
    if (!Tensor.equal(T(c), qftMatrix(k), 1e-9)) { ok = false; log(`  QFT ${k} ${order} differs`); }
    if (!Tensor.equal(T(d), Tensor.dagger(qftMatrix(k)), 1e-9)) { ok = false; log(`  QFT† ${k} ${order} differs`); }
  }
  assert(ok, 'QFT on 1–4 qubits is (1/√N) e^{2πi xy/N}, and QFT† its adjoint — in both ⊗ orders');
  const c = new CircuitDocument('c', 4);
  c.setCell(0, 0, { gate: 'X' });
  const g = c.insertMacro('qft', 1, 1, 3);
  assert(g.label === 'QFT' && g.collapsed && g.q0 === 1 && g.q1 === 3 && g.macro.n === 3 && g.end - g.start + 1 === macroSteps('qft', 3).length, 'Inserted after the X on qubits 1–3: a collapsed group, QFT, of its 7 steps');
  c.resizeMacro(g.id, 2);
  const g2 = c.group(g.id);
  assert(g2.q1 === 2 && g2.macro.n === 2 && g2.end - g2.start + 1 === 4 && c.cell(0, 0).gate === 'X', 'Resized to 2 qubits: rebuilt (4 steps), the rest of the circuit as it was');
  c.undo();
  assert(c.group(g.id).macro.n === 3, 'Resizing is one undo step');
  c.placeBesideGroup(g.id, 0, { gate: 'ctrl' });
  c.resizeMacro(g.id, 2);
  const cq = new CircuitDocument('ref', 2); cq.insertMacro('qft', 0, 0, 2);
  const sub = subCircuit(c, c.groupCells(c.group(g.id)));
  const U = T(sub.circuit), Q = T(cq);
  let ctlOk = U.rows === 8;
  for (let i = 0; i < 8 && ctlOk; i++) for (let j = 0; j < 8; j++) {
    const want = (i >> 2) !== (j >> 2) ? [0, 0] : (i >> 2) === 0 ? (i === j ? [1, 0] : [0, 0]) : Q.get(i & 3, j & 3);
    if (C.abs([U.get(i, j)[0] - want[0], U.get(i, j)[1] - want[1]]) > 1e-9) { ctlOk = false; break; }
  }
  assert(ctlOk, 'A control beside it makes it a controlled QFT, and keeps controlling it when it is resized');
  let threw = '';
  try { c.resizeMacro(g.id, 8); } catch (e) { threw = e.message; }
  assert(/At most 8/.test(threw), 'It cannot grow past 8 qubits: ' + threw);
  c.resizeMacro(g.id, 4);
  assert(c.nQubits === 5 && c.group(g.id).q1 === 4, 'Growing past the last wire adds a qubit (now 5)');
  threw = '';
  const h = new CircuitDocument('h', 3); const gh = h.insertMacro('qft', 0, 1, 2); h.placeBesideGroup(gh.id, 0, { gate: 'ctrl' });
  const h2 = new CircuitDocument('h2', 3); const gq = h2.insertMacro('qft', 0, 0, 2); h2.placeBesideGroup(gq.id, 2, { gate: 'ctrl' });
  try { h2.resizeMacro(gq.id, 3); } catch (e) { threw = e.message; }
  assert(/controls it/.test(threw), 'It cannot grow over its own control: ' + threw);
  // the ⊗ order changes: it is rebuilt, still the QFT
  const o = new CircuitDocument('o', 3); o.insertMacro('qft', 0, 0, 3);
  o.setTensorOrder('little-endian');
  assert(Tensor.equal(T(o), qftMatrix(3), 1e-9), 'Changing the ⊗ order rebuilds it: still the QFT in the new order');
  // copied and pasted, it is still a QFT that can be resized
  const frag = copyCells(o, o.groupCells(o.groups[0]));
  o.pasteCells(frag, o.columns.length, 0);
  assert(o.groups.length === 2 && o.groups[1].label === 'QFT' && o.groups[1].macro && o.groups[1].macro.n === 3, 'Copied and pasted: a second QFT (not "QFT′"), still resizable');
  const qk = quantikz(o, '\\columnwidth');
  assert((qk.match(/\\gate\[3\]\{\\mathrm\{QFT\}\}/g) || []).length === 2, 'In Quantikz: \\gate[3]{QFT}, once for each');
}

log('\n=== SUM: Weighted sums of circuits and diagrams (mix / superpose) ===');
{
  DocumentStore.clear();
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const st = (name, input, f) => { const c = new CircuitDocument(name, 1); c.setInput(0, input); if (f) f(c); return DocumentStore.add(c); };
  const sum = (mode, terms, extra = {}) => {
    const s = new SumDocument('s'); s.mode = mode;
    s.terms = terms.map(([d, w]) => ({ ref: d.id, weight: String(w) }));
    Object.assign(s, extra); s._watch();
    return DocumentStore.add(s);
  };
  const rho = s => { const e = s.evaluate(); return e.tensor && e.kinds ? densityOf(e.tensor, e.kinds.out) : null; };
  const isMat = (M, rows) => M && M.rows === rows.length && rows.every((r, i) => r.every((v, j) => C.abs(C.sub(M.get(i, j), typeof v === 'number' ? [v, 0] : v)) < 1e-9));
  const z0 = st('zero', '0'), z1 = st('one', '1'), xp = st('plus', '+'), xm = st('minus', '-');

  // weights
  assert(weightSymbols('1-p').join() === 'p' && weightSymbols('e^(iπ/4)').length === 0 && weightSymbols('2p q').join() === 'p,q', 'Weight symbols: 1-p → p; e^(iπ/4) has none; 2p q → p, q');
  assert(near(weightValue('1-p', { p: 0.3 }).value[0], 0.7) && weightValue('p').missing[0] === 'p' && weightValue('1/').bad && weightValue('foo').missing.length === 2, 'Weights read with params: 1−p at p = 0.3 is 0.7; p alone wants a value; “1/” is not a number; “foo” is f·o·o');
  assert(weightLatex('1/2') === '\\tfrac{1}{2}' && weightLatex('1/√2') === '\\tfrac{1}{\\sqrt{2}}', 'Weights in LaTeX: \\tfrac{1}{2}, \\tfrac{1}{\\sqrt{2}}');

  // the doubling convention matches the views' density matrices
  const H = Tensor.fromRows([[1, 1], [1, -1]].map(r => r.map(v => [v / Math.SQRT2, 0])));
  const psi = Tensor.fromRows([[[0.6, 0]], [[0, 0.8]]]);
  assert(isMat(densityOf(liftPure(psi, 1, 0), ['q']), [[0.36, [0, -0.48]], [[0, 0.48], 0.64]]), 'A pure state lifted to the doubled picture reads as ρ = |ψ⟩⟨ψ|');
  { const dd = new DiagramDocument('Ĥ'); const hn = thickN(dd, NT.HADAMARD, 0, 0); void hn;
    const T = evaluateDiagram(dd.toIR()).tensor;
    assert(T && Tensor.equal(T, liftPure(H, 1, 1), 1e-9), 'A map lifted (Ĥ = H̄ ⊗ H) is the same tensor as a thick H box'); }

  // the two mixes of PQP's ambiguity
  const mZ = sum('mix', [[z0, '1/2'], [z1, '1/2']]), mX = sum('mix', [[xp, '1/2'], [xm, '1/2']]);
  assert(mZ.check().ok && isMat(rho(mZ), [[0.5, 0], [0, 0.5]]), 'Mix ½|0⟩, ½|1⟩: ρ = I/2');
  assert(Tensor.equal(mZ.evaluate().tensor, mX.evaluate().tensor, 1e-9), 'Mix ½|+⟩, ½|−⟩ gives the same ρ: different ensembles, one mixed state');
  assert(mZ.evaluate().kinds.out.join() === 'q', 'A mix is in the doubled picture: one quantum wire');

  // superposing the same states is a different thing
  const sZ = sum('superpose', [[z0, '1/√2'], [z1, '1/√2']]);
  const v = sZ.evaluate();
  assert(sZ.check().pure && v.kinds === null && Tensor.equal(v.tensor, Tensor.fromRows([[[1 / Math.SQRT2, 0]], [[1 / Math.SQRT2, 0]]]), 1e-9), 'Superpose (|0⟩ + |1⟩)/√2: the vector |+⟩, not a density matrix');
  const sHalf = sum('superpose', [[z0, '1/2'], [z1, '1/2']]);
  assert(sHalf.check().ok && sHalf.check().hints.some(h => h.kind === 'mix'), 'Superpose with ½, ½ is fine (unnormalized), with a hint that a mix would differ');
  const mFromS = sum('mix', [[z0, '1/2'], [z1, '1/2']]);
  sHalf.mode = 'mix';
  assert(!Tensor.equal(liftPure(sZ.evaluate().tensor, 1, 0), mFromS.evaluate().tensor, 1e-9), 'Superposed then doubled ≠ mixed: the cross terms (coherences)');

  // what the weights suggest — never a change of mode
  const amp = sum('mix', [[z0, '1/√2'], [z1, '1/√2']]);
  const ac = amp.check();
  assert(!ac.ok && /more than 1/.test(ac.problems.join()) && ac.hints.some(h => h.kind === 'superpose') && amp.mode === 'mix', 'Mix with 1/√2, 1/√2: probabilities over 1, a hint to superpose (the mode stays mix)');
  const neg = sum('mix', [[z0, '1/2'], [z1, '-1/2']]);
  assert(!neg.check().ok && neg.check().hints.some(h => h.kind === 'superpose'), 'A negative probability is a problem, with the hint that it is an amplitude');
  const sub = sum('mix', [[z0, '1/4'], [z1, '1/4']]);
  assert(sub.check().ok && sub.check().hints.some(h => h.kind === 'subnormalised'), 'Probabilities adding up to ½: allowed, flagged as sub-normalized');

  // symbolic weights
  const sym = sum('mix', [[z0, 'p'], [z1, '1-p']]);
  assert(!sym.check().ok && /Give p a value/.test(sym.check().problems.join()) && sym.symbols().join() === 'p', 'Weights p, 1−p: give p a value');
  sym.setParam('p', 0.25);
  assert(isMat(rho(sym), [[0.25, 0], [0, 0.75]]), 'p = 0.25: ρ = diag(¼, ¾)');
  sym.undo();
  assert(!sym.check().ok, 'Setting p is one undo step');

  // types
  const two = DocumentStore.add(new CircuitDocument('two', 2)); two.setInput(0, '0'); two.setInput(1, '0');
  const bad = sum('mix', [[z0, '1/2'], [two, '1/2']]);
  assert(!bad.check().ok && /same type/.test(bad.check().problems.join()), 'One qubit and two qubits cannot be added: ' + bad.check().problems[0]);
  const meas = st('measured +', '+', c => c.setCell(0, 0, { gate: 'measure' }));
  const gate = DocumentStore.add(new CircuitDocument('rot', 1)); gate.setCell(0, 0, { gate: 'Z' });
  const og = sum('mix', [[z0, '1/2'], [gate, '1/2']]);
  assert(!og.check().ok && og.check().hints.some(h => h.kind === 'open-inputs' && /input states/.test(h.text)), 'A circuit with an open input is a process: the hint says to give it input states');
  const tm = DocumentStore.add(new CircuitDocument('T on minus', 1)); tm.setInput(0, '-'); tm.setCell(0, 0, { gate: 'T' });
  const withOps = sum('mix', [[z0, '1/2'], [tm, '1/2']]);
  const fam = withOps.generateDirac().familiar.latex;
  const ev = withOps.evaluate();
  assert(/T\\,\|-\\rangle\\langle -\|\\,T\^\\dagger/.test(fam) && Tensor.equal(evalDirac(parseDirac(fam)), densityOf(ev.tensor, ev.kinds.out), 1e-9),
    'A term T|−⟩ is written T|−⟩⟨−|T† (not two copies run together), and the formula is ρ: ' + fam);
  const qm = sum('superpose', [[z0, '1/2'], [meas, '1/2']]);
  assert(!qm.check().ok, 'A pure state and a measured (classical) one: not the same type');
  const meas0 = st('measured 0', '0', c => c.setCell(0, 0, { gate: 'measure' }));
  const cc = sum('mix', [[meas, '1/2'], [meas0, '1/2']]);
  assert(cc.check().ok && !cc.check().modeMatters && isMat(cc.evaluate().tensor, [[0.75], [0.25]]), 'Mixing two measured outcomes: the classical distribution (¾, ¼); the mode does not matter for doubled terms');
  const sm = sum('superpose', [[meas, '1/2'], [meas0, '1/2']]);
  assert(sm.check().ok && sm.check().hints.some(h => h.kind === 'same'), 'Superposing doubled terms adds the same things, and says so');

  // a channel: the dephasing channel ½ I + ½ Z
  const idC = DocumentStore.add(new CircuitDocument('I', 1));
  const zC = DocumentStore.add(new CircuitDocument('Z', 1)); zC.setCell(0, 0, { gate: 'Z' });
  const deph = sum('mix', [[idC, '1/2'], [zC, '1/2']]);
  const D = deph.evaluate().tensor;
  const plusDoubled = liftPure(Tensor.fromRows([[[1 / Math.SQRT2, 0]], [[1 / Math.SQRT2, 0]]]), 1, 0);
  assert(D && D.rows === 4 && D.cols === 4 && isMat(densityOf(Tensor.mul(D, plusDoubled), ['q']), [[0.5, 0], [0, 0.5]]), 'Mix ½ I, ½ Z is the dephasing channel: it sends |+⟩⟨+| to I/2');
  assert(/\\rho \\mapsto/.test(deph.generateDirac().familiar.latex), 'A mix of maps reads ρ ↦ Σ pᵢ Kᵢ ρ Kᵢ†: ' + deph.generateDirac().familiar.latex);

  // the record: which term ran, kept on a classical wire
  const rec = sum('mix', [[z0, '1/2'], [xp, '1/2']], { record: true });
  const re = rec.evaluate();
  assert(re.kinds.out.join() === 'q,c' && near(re.tensor.get(0 * 2 + 0, 0)[0], 0.5) && near(re.tensor.get(0 * 2 + 1, 0)[0], 0.25), 'Record: a quantum wire and a classical bit, Σ pᵢ ρᵢ ⊗ |i⟩⟨i|');
  rec.setMode('superpose');
  assert(rec.record === false, 'Superposing has no record');

  // live references
  let fired = 0; mZ.onChange(() => fired++);
  z1.setInput(0, '+');
  assert(fired > 0 && isMat(rho(mZ), [[0.75, 0.25], [0.25, 0.25]]), 'Editing a term’s circuit changes the sum (live reference)');
  z1.setInput(0, '1');
  DocumentStore.remove(z1.id);
  assert(!mZ.check().ok && /missing/.test(mZ.check().problems.join()) && mZ.terms.length === 2, 'A deleted term reads “missing”, and is kept');
  DocumentStore.add(z1);
  assert(mZ.check().ok, 'Added back, it is found again');

  // ⊗ order: terms are brought into the first term's order
  const be = DocumentStore.add(new CircuitDocument('be', 2)); be.setInput(0, '0'); be.setInput(1, '1');
  const le = DocumentStore.add(new CircuitDocument('le', 2)); le.setInput(0, '0'); le.setInput(1, '1'); le.setTensorOrder('little-endian');
  const ord = sum('mix', [[be, '1/2'], [le, '1/2']]);
  const r2 = rho(ord);
  assert(r2 && near(r2.get(1, 1)[0], 1), 'A little-endian term is reordered to match: both are qubit 0 = 0, qubit 1 = 1');
  assert(reverseWires(Tensor.ket(1, 2), [2, 2], [1]).get(2, 0)[0] === 1, 'reverseWires: |01⟩ ↔ |10⟩');

  // Dirac
  const g = mZ.generateDirac();
  assert(/\\tfrac\{1\}\{2\}/.test(g.familiar.latex) && /\\langle/.test(g.familiar.latex) && /\\widehat/.test(g.pqp.latex), 'Dirac: ' + g.familiar.latex + '  ·  ' + g.pqp.latex);
  assert(/\\rangle/.test(sZ.generateDirac().latex) && !/\\langle/.test(sZ.generateDirac().latex), 'A superposition reads as kets: ' + sZ.generateDirac().latex);

  // workbooks
  const wb = captureWorkbook({ name: 'sums' }, null);
  assert(wb.summary.sums >= 1 && /mixes\/superpositions|mix\/superposition/.test(summaryText(wb.summary)), 'Workbook summary counts sums: ' + summaryText(wb.summary));
  const before = mX.evaluate().tensor;
  openWorkbookDocuments(JSON.parse(JSON.stringify(wb)));
  const back = DocumentStore.list('sum');
  const mX2 = back.find(s => s.terms.length === 2 && s.terms.every(t => ['plus', 'minus'].includes((DocumentStore.get(t.ref) || {}).name)));
  assert(back.length === wb.summary.sums && mX2 && Tensor.equal(mX2.evaluate().tensor, before, 1e-9), 'Saved and reopened: the sums come back, their terms pointing at the reopened circuits');
  DocumentStore.clear();
}

log('\n=== SUM2: Sums in the views; compare; sliders ===');
{
  DocumentStore.clear();
  const st = (name, input) => { const c = new CircuitDocument(name, 1); c.setInput(0, input); return DocumentStore.add(c); };
  const z0 = st('zero', '0'), z1 = st('one', '1');
  const s = DocumentStore.add(new SumDocument('mixZ'));
  s.addTerm(z0.id, '1/2'); s.addTerm(z1.id, '1/2');
  const subj = subjectOf(s, null);
  const r = evaluateDiagram(subj.ir);
  assert(subj.sum && subj.ir.isValid && subj.ir.doubled && r.tensor && Tensor.equal(r.tensor, s.evaluate().tensor), 'A sum is a subject the views can read: its tensor, doubled');
  assert(subj.wireNames.join() === 'q0', 'Its wires are named after the first term’s (a circuit: q0)');
  s.setRecord(true);
  assert(subjectOf(s, null).wireNames.join() === 'q0,term', 'The record’s bit is named “term”');
  s.setRecord(false);
  const bad = DocumentStore.add(new SumDocument('empty'));
  const bs = subjectOf(bad, null);
  assert(!bs.ir.isValid && /Add circuits or diagrams to mix/.test(bs.ir.diagnostics[0].message), 'An empty sum says why there is nothing to show');

  const cmp = s.compare();
  assert(cmp && cmp.mode === 'superpose' && cmp.weights.join() === '√(1/2),√(1/2)' && Tensor.equal(cmp.tensor, Tensor.fromRows([[[Math.SQRT1_2, 0]], [[Math.SQRT1_2, 0]]]), 1e-9),
    'Compare a mix ½, ½ with superposing √½, √½: the state |+⟩');
  s.setMode('superpose'); s.setWeight(0, '1/√2'); s.setWeight(1, '-1/√2');
  const back = s.compare();
  assert(back && back.mode === 'mix' && back.weights.join() === '0.5,0.5', 'Compare a superposition with mixing: pᵢ = |cᵢ|² (signs gone)');
  assert(DocumentStore.list('sum').length === 2, 'Comparing leaves no extra sum behind');
  const meas = DocumentStore.add(new CircuitDocument('m', 1)); meas.setCell(0, 0, { gate: 'measure' });
  const dd = DocumentStore.add(new SumDocument('dd')); dd.addTerm(meas.id, '1');
  assert(dd.compare() === null, 'No comparison when every term is already doubled');

  const p = DocumentStore.add(new SumDocument('p')); p.addTerm(z0.id, 'p'); p.addTerm(z1.id, '1-p');
  const undos = p._undoStack.length;
  for (const v of [0.1, 0.2, 0.3]) p.previewParam('p', v);
  assert(p._undoStack.length === undos && p.evaluate().tensor, 'Dragging a slider previews without undo steps');
  p.setParam('p', 0.3);
  assert(p._undoStack.length === undos + 1, 'Releasing it is one undo step');
  p.undo();
  assert(p.params.p === undefined, '…which undoes back to before the drag');
  const n1 = DocumentStore.add(new SumDocument());
  assert(/^Mix \d+$/.test(n1.name), 'A new one is named “Mix n”: ' + n1.name);
  n1.setMode('superpose');
  assert(/^Superposition \d+$/.test(n1.name), 'Switching to superpose renames a default name: ' + n1.name);
  n1.undo();
  assert(/^Mix \d+$/.test(n1.name) && n1.mode === 'mix', 'Undo restores mode and name together');
  n1.rename('Coin'); n1.setMode('superpose');
  assert(n1.name === 'Coin', 'A name you gave it stays');
  // untouched weights stay uniform
  const z2 = st('zero again', '0');
  const u = DocumentStore.add(new SumDocument('u'));
  u.addTerm(z0.id);
  assert(u.terms.map(t => t.weight).join() === '1', 'One automatic term: weight 1');
  u.addTerm(z1.id); u.addTerm(z2.id);
  assert(u.terms.map(t => t.weight).join() === '1/3,1/3,1/3' && u.check().ok, 'Adding terms keeps an untouched mix uniform: ⅓ each, adding up to 1');
  u.removeTerm(2);
  assert(u.terms.map(t => t.weight).join() === '1/2,1/2', 'Removing one: ½ each again');
  u.setMode('superpose');
  assert(u.terms.map(t => t.weight).join() === '1/√2,1/√2' && Math.abs(u.evaluate().tensor.normSq() - 1) < 1e-9, 'Switching to superpose: 1/√2 each, normalized');
  u.setMode('mix');
  u.setWeight(0, '3/4');
  u.addTerm(z2.id);
  assert(u.terms.map(t => t.weight).join() === '3/4,1/2,1/3', 'Once a weight is typed in, a new term gets 1/n and the others stay');
  u.undo();
  assert(u.terms.map(t => t.weight).join() === '3/4,1/2', 'Adding a term is one undo step');
  const ru = SumDocument.fromJSON(JSON.parse(JSON.stringify(DocumentStore.add(new SumDocument('v')).toJSON())));
  const v = DocumentStore.list('sum').find(x => x.name === 'v'); v.addTerm(z0.id); v.addTerm(z1.id);
  const v2 = SumDocument.fromJSON(JSON.parse(JSON.stringify(v.toJSON())));
  v2.addTerm(z2.id);
  assert(v2.terms.map(t => t.weight).join() === '1/3,1/3,1/3', 'Saved and reopened, untouched weights still stay uniform');
  ru.dispose(); v2.dispose();
  assert(EditorRegistry.canonical('Sum Editor') === 'Mix & Superpose Editor', 'Old layouts naming the Sum Editor open the Mix & Superpose Editor');
  DocumentStore.clear();
}

log('\n=== WS: Workspaces (ready-made layouts) ===');
{
  DocumentStore.clear();
  const leaves = n => (n.type === 'split' ? n.children.flatMap(leaves) : [n]);
  const types = n => leaves(n).map(l => l.editorType).sort().join(', ');
  for (const w of WORKSPACES) {
    const spec = workspaceSpec(w.id, {});
    const ok = leaves(spec).every(l => EditorRegistry.canonical(l.editorType) === l.editorType) && leaves(spec).length >= 2;
    assert(ok, `${w.icon} ${w.name}: ${types(spec)}`);
  }
  const c1 = DocumentStore.add(new CircuitDocument('first', 1)), c2 = DocumentStore.add(new CircuitDocument('second', 1));
  const pr = DocumentStore.add(new ProofDocument('P'));
  const fake = (spec, focusedDoc) => {
    const areas = new Map([['a', { editorInstance: focusedDoc ? { doc: focusedDoc } : null }]]);
    return { spec, areas, focusedArea: () => areas.get('a'), serialize() { return this.spec; }, loadLayout(s) { this.spec = s; }, _changed() { this.changed = true; } };
  };
  const cd = currentDocs(fake(null, c2));
  assert(cd.circuit === c2 && cd.proof === pr && cd.sum === null, 'The documents to show: the focused panel’s circuit first, else the first of each kind');
  const gen = derivedDiagram(c2);
  assert(currentDocs(fake(null, gen)).circuit === c2, 'A generated diagram counts as its circuit');

  const L = fake({ type: 'leaf', editorType: 'Circuit Editor', state: { docId: c2.id } }, c2);
  const before = applyWorkspace(L, 'proofs');
  assert(before.editorType === 'Circuit Editor' && L.changed && specHas(L.spec, 'Proof Editor') && leaves(L.spec)[0].state.proofId === pr.id, 'Proofs: the Proof Editor on the proof, the Rule Reference beside it; it returns the layout it replaced');
  applyWorkspace(L, 'circuits');
  const ls = leaves(L.spec);
  assert(ls.find(l => l.editorType === 'Diagram Editor').state.docId === gen.id && ls.find(l => l.editorType === 'Circuit Editor').state.docId === c2.id
    && ls.find(l => l.editorType === 'Dirac Formula Editor').state.docId === c2.id,
    'Circuits & diagrams: the focused circuit, its own generated diagram, and its Dirac formula');
  assert(DocumentStore.list('sum').length === 0, '(no mix made until it is needed)');
  applyWorkspace(L, 'mixed-states');
  const mix = DocumentStore.list('sum')[0];
  assert(mix && leaves(L.spec).filter(l => l.state.docId === mix.id).length === 3, 'Mixed states: makes an empty mix if there is none; the editor, Numbers and Amplitudes all show it');
  assert(leaves(L.spec).find(l => l.editorType === 'Numbers Editor').state.stateView === 'density', '…with the Numbers Editor on ρ');
  const n = DocumentStore.list().length;
  applyWorkspace(L, 'mixed-states');
  assert(DocumentStore.list().length === n, 'Choosing it again makes nothing new');
  const ex = fake({ type: 'split', direction: 'horizontal', ratio: 0.27, children: [{ type: 'leaf', editorType: 'Exercise Area', state: {} }, { type: 'leaf', editorType: 'Circuit Editor', state: {} }] }, null);
  applyWorkspace(ex, 'diagrams');
  assert(specHas(ex.spec, 'Exercise Area') && specHas(ex.spec, 'Diagram Editor'), 'An exercise keeps its Exercise Area beside the workspace');
  assert(leaves(ex.spec).find(l => l.editorType === 'Diagram Editor').state.docId === derivedDiagram(c1).id, 'Diagrams, with no diagram of your own: the circuit’s diagram');
  DocumentStore.clear();
}

log('\n=== HYPBY: A hypothesis that follows from another by a cited result ===');
{
  DocumentStore.clear();
  const pr = DocumentStore.add(new ProofDocument('cited'));
  pr.setForm && pr.setForm('contradiction');
  const d = n => { const x = new DiagramDocument(n); const w = new DiagramNode(NT.IDENTITY, 200, 200); x.nodes.set(w.id, w); return x; };
  pr.addHypothesis(d('a'), d('b'), { given: true });
  const h3 = pr.addHypothesis(d('c'), d('e'), { given: true, by: 'from H1, by PQP Prop. 6.80' });
  const back = ProofDocument.fromJSON(JSON.parse(JSON.stringify(pr.toJSON())), new Map(DocumentStore.list('diagram').map(x => [x.id, x])));
  assert(back.hypotheses.find(h => h.id === h3).by === 'from H1, by PQP Prop. 6.80' && !back.hypotheses[0].by, 'A hypothesis’s source is saved with the proof, and only on the one that has it');
  if (pr.form === 'contradiction') {
    const msg = pr._contradictionStatus().message;
    assert(/from H1 \(and H2, which follows from it\)/.test(msg), 'The summary names only what is supposed: ' + msg);
  }
  DocumentStore.clear();
}

log('\n=== M1u: Clifford+T — exact synthesis over 𝔻[ω], spider nests and Reed–Muller decoding (PQS §11.1–11.3) ===');
{
  // Example 11.1.4: lde 3, the ℤ[ω] matrix PQS prints, H·T then H·T³, an X and T³
  const Zw = (a, b, c, d) => [BigInt(a), BigInt(b), BigInt(c), BigInt(d)], half = z => ({ z, m: 1 });
  const U = [[half(Zw(1, 0, 0, -1)), half(Zw(-1, 1, 0, 0))], [half(Zw(0, 0, -1, 1)), half(Zw(-1, 0, 0, 1))]];
  const { k, M } = ExactSyn.overDelta(U);
  assert(k === 3 && M.flat().map(ExactSyn.zText).join(' | ') === '2 + 3ω + 2ω² | −1 − ω + ω³ | −ω − ω² − ω³ | −2 − 3ω − 2ω²',
    'Example 11.1.4: U = (1/δ³)·(2 + 3ω + 2ω², −1 − ω + ω³; −ω − ω² − ω³, −2 − 3ω − 2ω²)');
  const r = ExactSyn.synthesise(U);
  assert(r.steps.map(s => `${s.l}:${s.lde}`).join() === '1:2,3:0' && r.flip && r.fix === 3, '…Algorithm 5: H·T lowers the lde to 2, H·T³ to 0, then X and T³ (as PQS does it)');
  // random one-qubit Clifford+T circuits: synthesized again, the same map up to a phase, and the lde always falls
  let seed = 3; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % n; };
  const G = ['H', 'T', 'S', 'X', 'Y', 'Z', 'Sdg', 'Tdg', 'P', 'XP'];
  const one = cols => ({ nQubits: 1, inputs: ['open'], outputs: ['open'], columns: cols.map(c => [c]) });
  let same = 0, falls = 0, all = 0;
  for (let t = 0; t < 120; t++) {
    const cols = [];
    for (let i = 0; i < 1 + rnd(30); i++) { const g = G[rnd(G.length)]; cols.push(g === 'P' || g === 'XP' ? { gate: g, param: `${rnd(8)}π/4` } : { gate: g }); }
    const m = ExactSyn.matrixOf(one(cols)), s = ExactSyn.synthesise(m.U);
    all++;
    if (!s.why && Tensor.equalUpToPhase(circuitTensor(one(cols)), circuitTensor(one(s.gates)), 1e-9).equal) same++;
    let kk = s.start; if (s.steps.every(st => { const ok = st.lde < kk; kk = st.lde; return ok; })) falls++;
  }
  assert(same === all && falls === all, `120 random one-qubit Clifford+T circuits: Algorithm 5 gives the same map every time, and each H·Tˡ lowers the lde (${same}/${all})`);
  const ht = [], gates = c => ExactSyn.synthesise(ExactSyn.matrixOf(one(c)).U);
  for (let i = 0; i < 5; i++) ht.push({ gate: 'H' }, { gate: 'T' });
  assert(gates(ht).tCount === 5 && ExactSyn.matrixOf(one([{ gate: 'P', param: 'π/8' }])).why, '(HT)⁵ comes back with five T gates; Z(π/8) is not over 𝔻[ω]');

  // spider nests: (11.9), all + gadgets (Exercise 11.7), the 16 gadgets of (11.18)
  const pc = m => m.toString(2).replace(/0/g, '').length;
  const nest = (n, keep, c) => new Map([...Array((1 << n) - 1).keys()].map(i => i + 1).filter(keep).map(m => [m, c(m)]));
  assert(Nest.stronglyThreeEven(nest(4, () => true, m => (pc(m) % 2 ? 1 : 7)), 4).ok, '(11.9): the 15 four-qubit gadgets, odd ones π/4 and even ones −π/4, are strongly 3-even: the identity');
  assert(Nest.stronglyThreeEven(nest(5, () => true, () => 1), 5).ok && Nest.stronglyThreeEven(nest(5, m => m & 1, () => 1), 5).ok,
    'all 31 five-qubit gadgets at +π/4 (Exercise 11.7), and the 16 that touch the first qubit (11.18), are the identity');
  const f15 = Nest.indicatorANF([...nest(4, () => true, () => 1).keys()], 4), f16 = Nest.indicatorANF([...nest(5, m => m & 1, () => 1).keys()], 5);
  assert(f15.degree === 0 && f16.degree === 1 && f16.monomials.join() === '1', '…their indicator polynomials are 1 (degree 0) and y₀ (degree 1), at most n − 4 (§11.2.3)');
  assert(!Nest.threeEven([1, 2, 3], 2).ok && Nest.threeEven([], 3).ok, 'three gadgets on two qubits are not 3-even');
  // dense random gadget sets on 4–5 qubits: 3-even exactly when the degree is at most n − 4 (Thm 11.2.10); decoding
  // never adds T gates, and the circuit it builds is the same map
  const I = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  let agree = 0, ok = 0, fewer = 0, tries = 0;
  for (let t = 0; t < 60; t++) {
    const n = 4 + rnd(2), N = 1 << n, kk = 4 + rnd(N - 5), pool = [...Array(N - 1).keys()].map(i => i + 1);
    for (let i = pool.length - 1; i > 0; i--) { const j = rnd(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const counts = new Map(pool.slice(0, kk).map(m => [m, 1 + rnd(7)]));
    const cols = [];
    for (const [m, c] of counts) for (let rep = 0; rep < c; rep++) cols.push(...Nest.reduce(new Map([[m, 1]]), [m], I(n), Array(n).fill(0), n).columns);
    const circ = { nQubits: n, inputs: Array(n).fill('open'), outputs: Array(n).fill('open'), columns: cols };
    const a = booleanOf(circ), g = Nest.gadgetsOf(a.phase.terms);
    tries++;
    if (Nest.threeEven(g.odd, n).ok === (!g.odd.length || Nest.indicatorANF(g.odd, n).degree <= n - 4)) agree++;
    const dec = Nest.decode(g.odd, n), red = Nest.reduce(g.counts, dec.masks, a.affine.A, a.affine.b, n);
    if (!red.why && red.tCount <= g.odd.length && Tensor.equalUpToPhase(circuitTensor(circ), circuitTensor({ ...circ, columns: red.columns }), 1e-9).equal) ok++;
    if (!red.why && red.tCount < g.odd.length) fewer++;
  }
  assert(agree === tries, `60 random π/4 gadget sets: 3-even exactly when the indicator polynomial has degree ≤ n − 4 (${agree}/${tries})`);
  assert(ok === tries && fewer > 10, `…and Reed–Muller decoding builds the same map with no more T gates every time, fewer in ${fewer}`);
}

log('\n=== M1u2: approximate synthesis — H and T words, and Solovay–Kitaev (PQS §11.1.2) ===');
{
  const one = gates => ({ nQubits: 1, inputs: ['open'], outputs: ['open'], columns: gates.map(g => [{ gate: g }]) });
  const quatOfCirc = c => { const T = circuitTensor(c); return Approx.quatOf([[T.d[0], T.d[1]], [T.d[2], T.d[3]]]); };
  // quaternions agree with the circuits' matrices, and products with circuits
  const gs = ['H', 'X', 'Y', 'Z', 'S', 'Sdg', 'T', 'Tdg'];
  assert(gs.every(g => Approx.dist(quatOfCirc(one([g])), Approx.gateQuat(g)) < 1e-12), 'each gate’s quaternion is its matrix, up to a phase');
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % n; };
  let agree = 0;
  for (let t = 0; t < 50; t++) { const w = Array.from({ length: 1 + rnd(20) }, () => gs[rnd(gs.length)]); if (Approx.dist(quatOfCirc(one(w)), Approx.wordQuat(w)) < 1e-9) agree++; }
  assert(agree === 50, `50 random words: the product of quaternions is the circuit’s matrix (${agree}/50)`);
  assert(Approx.CLIFFORDS.length === 24 && Approx.CLIFFORDS.every(c => Approx.tCount(c.gates) === 0), 'the 24 one-qubit Cliffords, with no T gates');
  // the normal form: 72·2ⁿ − 48 words up to T-count n, all different (Matsumoto–Amano: 192(3·2ⁿ − 2), with 8 phases)
  for (const n of [0, 3, 5]) {
    const keys = new Set(); let count = 0, codesOk = true;
    Approx.eachWord(n, (q, code) => {
      count++;
      const i = q.findIndex(v => Math.abs(v) > 1e-9), sg = q[i] < 0 ? -1 : 1; keys.add(q.map(v => Math.round(sg * v * 1e7)).join());
      const g = Approx.wordGates(code);
      if (Approx.tCount(g) !== code.t + code.m || Approx.dist(Approx.wordQuat(g), q) > 1e-9) codesOk = false;
    });
    assert(count === 72 * 2 ** n - 48 && keys.size === count && codesOk, `T-count ≤ ${n}: ${count} words, every one a different gate, each with its T-count and gates (${keys.size} different)`);
  }
  // distance: ε = min over phases of ‖U − e^{iφ}V‖; a phase does not count
  const z = a => [Math.cos(a / 2), 0, 0, Math.sin(a / 2)];
  assert(Math.abs(Approx.dist(z(0), z(0.1)) - 2 * Math.sin(0.025)) < 1e-12 && Approx.dist(z(0.3), z(0.3).map(v => -v)) === 0,
    'ε between Z turns 0.1 apart is 2 sin(0.1/4), and −q is the same gate as q');
  assert(Math.abs(Approx.blochTurn(Approx.dist(z(0), z(0.1))) - 0.1) < 1e-12, '…and blochTurn gives the 0.1 back');
  // best words: no better at a lower T-count, and exact for a Clifford+T target
  const target = z(Math.PI / 7), best = Approx.bestWords(target, 12);
  assert(best.every((b, i) => i === 0 || b.eps <= best[i - 1].eps + 1e-15) && best.every(b => b.tCount <= b.k && Math.abs(Approx.dist(b.q, target) - b.eps) < 1e-12),
    'the best words for Z(π/7): ε never rises with the T-count allowed, and each is what it says');
  const ht = Approx.wordQuat(['H', 'T', 'H', 'T', 'S', 'H', 'T']);
  assert(Approx.bestWords(ht, 3)[3].eps < 1e-9, 'a Clifford+T gate with T-count 3 is found exactly');
  // the group commutator: v w v† w† = Δ, v and w turn by φ
  let gcOk = 0;
  for (let t = 0; t < 30; t++) {
    const th = 0.001 + rnd(1000) / 1000, ax = [rnd(100) - 50, rnd(100) - 50, rnd(100) - 49], n = Math.hypot(...ax);
    const d = [Math.cos(th / 2), ...ax.map(c => Math.sin(th / 2) * c / n)];
    const { v, w, phi } = Approx.groupCommutator(d);
    const c = Approx.mul(Approx.mul(v, w), Approx.mul(Approx.conj(v), Approx.conj(w)));
    if (Approx.dist(c, d) < 1e-9 && Math.abs(Approx.rotationOf(v).angle - phi) < 1e-9 && Math.abs(Approx.rotationOf(w).angle - phi) < 1e-9) gcOk++;
  }
  assert(gcOk === 30, `30 random small turns Δ: v w v† w† = Δ, with v and w both turns by φ (${gcOk}/30)`);
  // Solovay–Kitaev: each level's word is what it says, and better than the level before, on Z(π/7)
  const sk = Approx.solovayKitaev(target, 3, { net: Approx.baseNet(8) });
  assert(sk.every(k => Math.abs(Approx.dist(Approx.wordQuat(k.gates), target) - k.eps) < 1e-9) && sk.every((k, i) => i === 0 || k.eps < sk[i - 1].eps),
    `Solovay–Kitaev on Z(π/7): ε = ${sk.map(k => k.eps.toExponential(1)).join(', ')}, falling at each level, each word what it says`);
  assert(sk.every((k, i) => i === 0 || k.gates.length > 3 * sk[i - 1].gates.length), `…and each level is more than three times as long (${sk.map(k => k.gates.length).join(', ')} gates)`);
  const merged = Approx.simplify(sk[2].gates);
  assert(merged.length < sk[2].gates.length && Approx.dist(Approx.wordQuat(merged), sk[2].q) < 1e-9 && Approx.simplify(['H', 'T', 'T', 'Tdg', 'Tdg', 'H']).length === 0,
    'merging neighbors shortens U₂ and keeps it the same map; H T T T† T† H merges to nothing');
}

log('\n=== M1v: Part II Chapter 11 — its exercises solved, and sameAs in the grader (PQS §11.1–11.4) ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const store = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  const open = async id => { DocumentStore.clear(); const wb = await store.load(id); openWorkbookDocuments(wb); return wb.exercise; };
  const grade = (ex, answers = {}) => gradeExercise(ex.checks, { store: DocumentStore, formulas: [], answers }).results.map(r => !!r.ok);
  const circ = name => DocumentStore.list('circuit').find(x => x.name === name);
  const setC = (name, cells) => { const c = circ(name); c._edit(() => { c.columns = []; for (const [t, q, gate] of cells) { while (c.columns.length <= t) c.columns.push(Array(c.nQubits).fill(null)); c.columns[t][q] = { gate }; } }); };
  const answers = ex => Object.fromEntries(ex.checks.filter(c => c.kind === 'choice').map(c => [c.id, c.answer]));
  const wrong = ex => Object.fromEntries(ex.checks.filter(c => c.kind === 'choice').map(c => [c.id, (c.answer + 1) % c.options.length]));
  const word = gates => gates.map((g, t) => [t, 0, g]);
  // 11.1: exact synthesis, five T gates, in a new circuit (sameAs with no doc: any circuit of the workbook)
  {
    const ex = await open('pqs11-ex01');
    assert(grade(ex).every(ok => !ok) && grade(ex, wrong(ex)).every(ok => !ok), 'Exercise 11.1: nothing passes on the starter, or with a wrong answer');
    const given = circ('Given'), s = ExactSyn.synthesise(ExactSyn.matrixOf(given).U);
    const mine = DocumentStore.add(new CircuitDocument('Mine', 1));
    setC('Mine', word(['H', 'T']));
    assert(!grade(ex, answers(ex))[1], '…a circuit that is a different map does not pass');
    const copy = given.columns.map(col => col[0].gate);
    setC('Mine', word(copy));
    const r = gradeExercise(ex.checks, { store: DocumentStore, formulas: [], answers: answers(ex) }).results[1];
    assert(!r.ok && /9 T gates/.test(r.detail), `…a copy of Given is the right map, but has nine T gates (${r.detail})`);
    setC('Mine', word(s.gates.map(g => g.gate)));
    assert(grade(ex, answers(ex)).every(ok => ok), '…the synthesized circuit, five T gates, passes, and so does the answer k');
    setC('Mine', word([...s.gates.map(g => g.gate), 'X', 'T', 'X', 'T']));
    assert(!grade(ex, answers(ex))[1], '…with a global phase it is still the map, but has seven T gates');
    DocumentStore.remove(mine.id);
  }
  // 11.2: (11.9) — the eleven gadgets are T† on every wire
  {
    const ex = await open('pqs11-ex02');
    assert(grade(ex).every(ok => !ok), 'Exercise 11.2: nothing passes on the starter');
    setC('Four', [[0, 0, 'T'], [0, 1, 'T'], [0, 2, 'T'], [0, 3, 'T']]);
    assert(!grade(ex, answers(ex))[1], '…T on every wire is not it (the signs matter: it is T†)');
    setC('Four', [[0, 0, 'Tdg'], [0, 1, 'Tdg'], [0, 2, 'Tdg'], [0, 3, 'Tdg']]);
    assert(grade(ex, answers(ex)).every(ok => ok) && !grade(ex, wrong(ex))[0], '…T† on every wire passes, with the 3-even answer');
  }
  // 11.3: catalysis (11.30)
  {
    const ex = await open('pqs11-ex03');
    assert(grade(ex).every(ok => !ok), 'Exercise 11.3: the empty circuit is not a T');
    setC('Catalysis', [[0, 0, 'T']]);
    assert(!grade(ex)[0], '…a T gate is the map, but T gates are not allowed');
    setC('Catalysis', [[0, 1, 'ctrl'], [0, 0, 'X'], [1, 0, 'ctrl'], [1, 1, 'S']]);
    assert(!grade(ex)[0], '…a CNOT the wrong way round does not do it');
    setC('Catalysis', [[0, 0, 'ctrl'], [0, 1, 'X'], [1, 0, 'ctrl'], [1, 1, 'S']]);
    assert(grade(ex).every(ok => ok), '…a CNOT from q0 to q1 and a controlled S: T on q0, |T⟩ given back, exactly');
  }
  // 11.4: the choices
  {
    const ex = await open('pqs11-ex04');
    assert(grade(ex, answers(ex)).every(ok => ok) && grade(ex, wrong(ex)).every(ok => !ok), 'Exercise 11.4: the right answers pass and wrong ones fail');
  }
  // 11.5: approximate synthesis — within 0.03 of Z(π/7), at most 13 T gates
  {
    const ex = await open('pqs11-ex05');
    assert(grade(ex).every(ok => !ok) && grade(ex, wrong(ex)).every(ok => !ok), 'Exercise 11.5: nothing passes on the starter, or with wrong answers');
    const target = circ('Target'), T = circuitTensor({ ...target, inputs: ['open'], outputs: ['open'] });
    const q = Approx.quatOf([[T.d[0], T.d[1]], [T.d[2], T.d[3]]]), best = Approx.bestWords(q, 13);
    const mine = DocumentStore.add(new CircuitDocument('Mine', 1));
    const res = () => gradeExercise(ex.checks, { store: DocumentStore, formulas: [], answers: answers(ex) }).results[2];
    setC('Mine', word(best[12].gates));
    let r = res();
    assert(!r.ok && /ε = 0\.0[56]/.test(r.detail), `…the best word with T-count 12 is not close enough (${r.detail})`);
    const sk = Approx.solovayKitaev(q, 2, { net: Approx.baseNet(8) });
    setC('Mine', word(Approx.simplify(sk[2].gates)));
    r = res();
    assert(!r.ok && /close enough/.test(r.detail) && /T gates/.test(r.detail), `…Solovay–Kitaev’s U₂ is close enough, but has too many T gates (${r.detail})`);
    setC('Mine', word(best[13].gates));
    assert(grade(ex, answers(ex)).every(ok => ok), '…the best word with T-count 13 (ε ≈ 0.02) passes, with both answers');
    DocumentStore.remove(mine.id);
  }
  // sameAs: a missing document, and upToPhase
  {
    DocumentStore.clear();
    const a = DocumentStore.add(new CircuitDocument('A', 1)), b = DocumentStore.add(new CircuitDocument('B', 1));
    a._edit(() => { a.columns = [[{ gate: 'S' }]]; }); b._edit(() => { b.columns = [[{ gate: 'X' }], [{ gate: 'T' }], [{ gate: 'X' }], [{ gate: 'T' }], [{ gate: 'S' }]]; });
    const g = c => gradeExercise([{ kind: 'diagram', ...c }], { store: DocumentStore, formulas: [], answers: {} }).results[0];
    assert(!g({ doc: 'B', sameAs: 'A' }).ok && g({ doc: 'B', sameAs: 'A', upToPhase: true }).ok, 'sameAs: S and ω·S are the same map only up to a phase');
    assert(/no diagram called “C”/.test(g({ doc: 'B', sameAs: 'C' }).detail), 'sameAs: a missing target is reported');
  }
}

log('\n=== M1w0: the Q-sphere and the colors (Amplitude Viewer, Numbers Editor) ===');
{
  const labels3 = ['|000⟩', '|001⟩', '|010⟩', '|011⟩', '|100⟩', '|101⟩', '|110⟩', '|111⟩'];
  const L = qsphereLayout(labels3);
  const near = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 1e-12);
  assert(near(L[0].p, [0, 0, 1]) && near(L[7].p, [0, 0, -1]) && L.every(e => Math.abs(Math.hypot(...e.p) - 1) < 1e-12),
    'Q-sphere, 3 qubits: |000⟩ at the north pole, |111⟩ at the south, every state on the sphere');
  const heights = w => [...new Set(L.filter(e => e.weight === w).map(e => e.p[2].toFixed(9)))];
  assert(heights(1).length === 1 && heights(2).length === 1 && Math.abs(+heights(1)[0] - Math.cos(Math.PI / 3)) < 1e-9 && L.filter(e => e.weight === 1).length === 3,
    '…the three states with one 1 on one circle at polar angle π/3, and those with two 1s on the next');
  const flat = new Set(L.filter(e => e.weight === 1).map(e => e.p.map(v => v.toFixed(6)).join()));
  assert(flat.size === 3, '…spread around their circle, no two in the same place');
  const lon = e => Math.round(((Math.atan2(e.p[1], e.p[0]) * 180 / Math.PI) + 360) % 360);
  assert(lon(L[4]) === 0 && lon(L[2]) === 120 && lon(L[1]) === 240 && lon(L[6]) === 60 && lon(L[3]) === 180 && lon(L[5]) === 300,
    '…longitude: |100⟩, |010⟩, |001⟩ face q0, q1, q2 (0°, 120°, 240°); |110⟩ is between q0 and q1, and each state faces away from its complement');
  // states one bit flip apart are closer than with the circles in index order
  const ang = (p, q) => Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  const meanFlip = (LL, n) => { let t = 0, c = 0; for (let i = 0; i < LL.length; i++) for (let k = 0; k < n; k++) { const j = i ^ (1 << k); if (j > i) { t += ang(LL[i].p, LL[j].p); c++; } } return t / c; };
  const L5 = qsphereLayout(Array.from({ length: 32 }, (_, i) => `|${i.toString(2).padStart(5, '0')}⟩`));
  let minSep = 9; for (let i = 0; i < 32; i++) for (let j = i + 1; j < 32; j++) minSep = Math.min(minSep, ang(L5[i].p, L5[j].p));
  assert(meanFlip(L5, 5) * 180 / Math.PI < 60 && minSep > 0.5, `5 qubits: one-flip neighbors ${(meanFlip(L5, 5) * 180 / Math.PI).toFixed(1)}° apart on average (71° in index order), no two dots closer than ${(minSep * 180 / Math.PI).toFixed(0)}°`);
  // the colors mean the same everywhere: phase 0 red, π/2 green, π cyan (hue = the phase in degrees)
  assert(phaseColourOf([1, 0]) === 'hsl(0, 80%, 55%)' && phaseColourOf([0, 1]) === 'hsl(90, 80%, 55%)' && phaseColourOf([-1, 0], 50) === 'hsl(180, 80%, 50%)',
    'phase colors: 0 → hue 0 (red), π/2 → 90 (green), π → 180 (cyan); exports a little darker');
  assert(blochColourOf(0).startsWith('hsl(0,') && blochColourOf(1).startsWith('hsl(120,'), 'Bloch vectors by length: red 0, green 1');
  // the Q-sphere exports, as TikZ too, in the phases' colors
  const amps = [[Math.SQRT1_2, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, Math.SQRT1_2]];
  const src = qsphereSource({ n: 3, amps, mixed: false }, { az: 0.4, el: 0.3 }, 'GHZ', null);
  const t = new TikzContext(); src.draw(t, THEMES.white);
  const tikz = t.toTikz({ width: '\\columnwidth', naturalWidth: src.size().w });
  const colours = new Set((tikz.match(/\\definecolor\{qpp\d+\}\{HTML\}\{([0-9A-F]{6})\}/g) || []).map(x => x.slice(-7, -1)));
  assert(/\\begin\{tikzpicture\}/.test(tikz) && /\\fill\[qpp\d+\]/.test(tikz) && /000/.test(tikz) && colours.size >= 3,
    'the Q-sphere of |000⟩ + i|111⟩ exports as TikZ: filled dots and labels');
  // the color wheel: an export option, on unless asked not to, as TikZ too; a list makes room for it
  const count = src2 => { const t3 = new TikzContext(); src2.draw(t3, THEMES.white, {}); const x = t3.toTikz({ width: '\\columnwidth', naturalWidth: 440 }); return { fills: (x.match(/\\fill\[/g) || []).length, tikz: x }; };
  const noWheel = (() => { const t4 = new TikzContext(); src.draw(t4, THEMES.white, { wheel: 'no' }); return (t4.toTikz({ width: '\\columnwidth', naturalWidth: 440 }).match(/\\fill\[/g) || []).length; })();
  const withWheel = count(src);
  assert(src.options.some(o => o.key === 'wheel' && o.value === 'yes') && withWheel.fills >= noWheel + 48 && /−i|\$-i\$|-i/.test(withWheel.tikz),
    `the Q-sphere's export has a Color wheel option, on by default: ${withWheel.fills - noWheel} more filled shapes with it, and 1, i, −1, −i marked`);
  const list = ampListSource({ n: 3, amps, mixed: false }, 'GHZ', null);
  assert(list.size({ wheel: 'yes' }).w > list.size({ wheel: 'no' }).w && list.size({ wheel: 'yes' }).h >= 120, '…the list’s export grows a column for the wheel');
  const stack = stackedSource([{ source: list, caption: 'a' }, { source: ampListSource({ n: 3, amps, mixed: false }, 'b', null), caption: 'b' }], 'two', 'amplist', null);
  assert(stack.options.length === 1 && stack.size({ wheel: 'yes' }).w === stack.size({ wheel: 'no' }).w + 120, '…outcomes stacked: one Color wheel option for them all, sized with it');
  // the list's columns fit what is in them: a long amplitude does not run into its label
  {
    const z = (a, b) => [a, b], r8 = 1 / (4 * Math.SQRT2);
    const long = ampListSource({ n: 3, amps: [z(r8, r8), z(-r8, r8), z(0.5, 0), z(0, 0.5), z(r8, -r8), z(-r8, -r8), z(0.25, 0.25), z(0, 0)], mixed: false }, 'long', null);
    const texts = [];
    const rec = new Proxy({ textAlign: 'left', font: '' }, { get: (t, k) => (k === 'fillText' ? (txt, x, y) => texts.push({ txt: String(txt), x, y, align: t.textAlign, font: t.font }) : k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    long.draw(rec, THEMES.white, { wheel: 'no' });
    const rowsAt = new Map();
    for (const t of texts.filter(t => /14px monospace/.test(t.font))) { if (!rowsAt.has(t.y)) rowsAt.set(t.y, []); rowsAt.get(t.y).push(t); }
    let clash = 0;
    for (const row of rowsAt.values()) {
      const [lab, amp] = row;           // label, then amplitude, both right-aligned
      if (amp && amp.x - [...amp.txt].length * 8.5 < lab.x + 6) clash++;
    }
    assert(rowsAt.size === 8 && clash === 0 && long.size({ wheel: 'no' }).w > 580, `the list export: every amplitude clear of its label, even 1/(4√2) + i/(4√2) (${long.size({ wheel: 'no' }).w} px wide)`);
  }
  const mixedSrc = qsphereSource({ n: 1, amps: [[Math.SQRT1_2, 0], [Math.SQRT1_2, 0]], mixed: true }, { az: 0, el: 0 }, 'mixed', null);
  const t2 = new TikzContext(); mixedSrc.draw(t2, THEMES.white);
  assert(new RegExp(MIXED_GREY.slice(1), 'i').test(t2.toTikz({ width: '\\columnwidth', naturalWidth: 440 })) && !mixedSrc.options.length, '…a mixed state’s dots are gray: no phases, and no color wheel to offer');
  // each qubit on its own: a Bell pair's qubits are at the center of their balls
  const bell = Tensor.fromRows([[[0.5, 0], [0, 0], [0, 0], [0.5, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0.5, 0], [0, 0], [0, 0], [0.5, 0]]]);
  assert([0, 1].every(q => reducedQubit(bell, 2, q).bloch.every(v => Math.abs(v) < 1e-12)), 'a Bell pair: each qubit’s reduced Bloch vector is 0, the center of its ball');
}

log('\n=== M1w: Code Editor — stabilizer codes, decoding, transversal gates and encoders (PQS ch. 12) ===');
{
  const pre = key => SCode.readCode({ gens: SCode.PRESETS[key].gens.join('\n'), logicals: SCode.PRESETS[key].logicals.join('\n') });
  const params = key => { const r = pre(key), d = SCode.distance(r.code); return `${r.code.n},${r.code.k},${d.d}`; };
  const want = { ghz: '3,1,1', '422': '4,2,2', '513': '5,1,3', steane: '7,1,3', color8: '8,3,2', rm15: '15,1,3', surface3: '9,1,3', surface5: '25,1,5', surface35: '15,1,3' };
  assert(Object.entries(want).every(([k, v]) => params(k) === v), `the codes of PQS ch. 12 have their ⟦n,k,d⟧: ${Object.keys(want).map(k => `⟦${params(k)}⟧`).join(' ')}`);
  assert(Object.keys(SCode.PRESETS).every(k => pre(k).Lok), '…and the logical operators they come with pass Exercise 12.5’s conditions');
  // PQS's compact notation, signs, labels; problems named
  const a = SCode.parseCode('X1 := X1X5X6X7\nX2X4X6X7\n# a comment\nX3X4X5X7'), b = SCode.parseCode('XIIIXXX\nIXIXIXX\nIIXXXIX');
  assert(a.n === 7 && a.gens.every((g, i) => g.x === b.gens[i].x && g.z === 0), 'compact X1X5X6X7 (with a label, and a comment line) reads as XIIIXXX');
  const bad = SCode.analyse(SCode.parseCode('XX\nZI\nXX').gens, 2);
  assert(!bad.ok && bad.anticommute.length === 2 && bad.dependent.join() === '2', 'XX, ZI, XX: XX and ZI anti-commute, and the third is the first again');
  const y = SCode.parsePauliText('−iY');
  assert(y.P.e === 0 && !SCode.isHermitian(SCode.parsePauliText('iZ').P), '−iY = −i·iXZ = XZ, and iZ is not self-adjoint');
  const r422 = pre('422');
  assert(/should anti-commute/.test(SCode.checkLogicals(r422.code, SCode.parseLogicals('X1 = XXII\nZ1 = ZZII\nX2 = XIXI\nZ2 = ZIZI', 4))[0]), '⟦4,2,2⟧: X̄₁ = XXII and Z̄₁ = ZZII commute, which logical operators of one qubit must not');
  // found logical operators: CSS ones pure, and the others right
  const fs = SCode.findLogicals(pre('steane').code), f5 = SCode.findLogicals(pre('513').code);
  assert(fs.X[0].z === 0 && fs.Z[0].x === 0 && SCode.weight(fs.X[0]) === 3 && !SCode.checkLogicals(pre('513').code, f5).length, 'found: the Steane code’s X̄ all X and of weight 3; the ⟦5,1,3⟧ code’s pass the checks');
  // decoding: every one-qubit error corrected; matching on the surface codes; d = 5 matching corrects all weight-2 errors
  const corrects = (key, decode) => {
    const r = pre(key), n = r.code.n; let ok = 0, all = 0;
    for (let q = 0; q < n; q++) for (const [x, z] of [[1, 0], [0, 1], [1, 1]]) {
      const E = SCode.plain(x << q, z << q), D = decode(r.code, SCode.syndrome(r.code, E));
      all++; if (D && D.Q && SCode.outcome(r.code, r.L, E, D.Q).kind === 'corrected') ok++;
    }
    return ok === all;
  };
  assert(['ghz', '513', 'steane', 'rm15', 'surface3', 'surface5'].filter(k => k !== 'ghz').every(k => corrects(k, SCode.decodeMinWeight)), 'least-weight decoding (Def. 12.1.9) corrects every one-qubit error of the ⟦5,1,3⟧, Steane, ⟦15,1,3⟧ and surface codes');
  assert(corrects('surface3', SCode.matchingDecode) && corrects('surface5', SCode.matchingDecode) && SCode.matchingDecode(pre('steane').code, [1, 0, 0, 0, 0, 0]).why, '…and so does matching on the surface codes; the Steane code’s checks are no graph, so matching says so');
  {
    const r = pre('surface5'), n = 25; let ok = 0, all = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (const [x, z] of [[1, 0], [0, 1]]) {
      const E = x ? SCode.plain((1 << i) | (1 << j), 0) : SCode.plain(0, (1 << i) | (1 << j));
      all++; const M = SCode.matchingDecode(r.code, SCode.syndrome(r.code, E));
      if (M.Q && SCode.outcome(r.code, r.L, E, M.Q).kind === 'corrected') ok++;
    }
    assert(ok === all, `the d = 5 surface code: matching corrects all ${all} two-qubit X and Z errors (it corrects ⌊(5 − 1)/2⌋ = 2)`);
    const r3 = pre('surface3'); let fails = 0;
    for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) { const E = SCode.plain((1 << i) | (1 << j), 0); const M = SCode.matchingDecode(r3.code, SCode.syndrome(r3.code, E)); if (SCode.outcome(r3.code, r3.L, E, M.Q).kind === 'logical') fails++; }
    assert(fails > 0 && SCode.outcome(r3.code, r3.L, SCode.plain(0b11, 0), SCode.matchingDecode(r3.code, SCode.syndrome(r3.code, SCode.plain(0b11, 0))).Q).logical === 'X̄', `the d = 3 surface code: ${fails} two-qubit X errors become a logical X̄ under matching (X1X2 among them)`);
  }
  // the surface code's shape: d e − 1 checks, distance min(d, e)
  assert([[2, 2], [3, 3], [3, 4], [4, 3], [5, 5], [4, 6]].every(([d, e]) => { const s = SCode.surfaceCode(d, e), c = SCode.analyse(s.gens, d * e); return c.ok && c.gens.length === d * e - 1 && SCode.distance(c).d === Math.min(d, e) && !SCode.checkLogicals(c, s).length; }),
    'rotated surface codes of 2 × 2 to 4 × 6 qubits: d e − 1 commuting, independent checks, distance min(d, e), and X̄, Z̄ along a row and a column');
  // transversal gates
  const tr = key => { const r = pre(key); return SCode.transversal(r.code, r.L); };
  const ts = tr('steane'), t4 = tr('422'), t15 = tr('rm15'), t5 = tr('513');
  assert(ts.H.name === 'H' && ts.S.name === 'S†' && t4.H.name === 'H on both logical qubits, then a swap', 'Steane: H on every qubit is a logical H, S a logical S†; ⟦4,2,2⟧: H on every qubit is H on both then a swap (PQS after Thm 12.3.9)');
  assert(t15.T.name === 'T†' && t15.triorthogonal.strong && !ts.T.keeps && !ts.triorthogonal.three && !t5.H.keeps && !t5.cnot, '⟦15,1,3⟧: T on every qubit is a logical T†, and the code is strongly triorthogonal (Example 12.3.12, Thm 12.3.11); not so for Steane; ⟦5,1,3⟧ is not CSS');
  // encoders as circuits: random codes, random signs, given and found logical operators
  {
    let seed = 5; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % n; };
    const masks = P => ({ x: P.x.reduce((m, b, q) => m | (b << q), 0), z: P.z.reduce((m, b, q) => m | (b << q), 0), e: P.e });
    const encodes = (code, L, enc) => ['0', '+'].every(st => {
      const c = JSON.parse(JSON.stringify(enc.circuit)); enc.logicalWires.forEach(w => { c.inputs[w] = st; });
      const r = Stab.stabilisersOf(c); if (r.why) return false;
      const T = r.generators.map(masks);
      return [...code.gens, ...(st === '0' ? L.Z : L.X)].every(P => SCode.inGroup(P, T, code.n) === 1);
    });
    let ok = 0, all = 0, parity = 0;
    for (let t = 0; t < 240; t++) {
      const n = 2 + rnd(6), k = rnd(Math.min(3, n)), css = t % 2 === 0, cols = [], plus = new Set();
      for (let i = 0; i < 4 + rnd(16); i++) {
        const col = Array(n).fill(null), g = css ? 'CX' : ['H', 'S', 'CX', 'CX'][rnd(4)];
        if (g === 'CX') { const p = rnd(n); let q = rnd(n - 1); if (q >= p) q++; col[p] = { gate: 'ctrl' }; col[q] = { gate: 'X' }; } else col[rnd(n)] = { gate: g };
        cols.push(col);
      }
      if (css) for (let q = k; q < n; q++) if (rnd(2)) plus.add(q);
      const tab = Stab.tableauOf({ nQubits: n, inputs: Array(n).fill('open'), outputs: Array(n).fill('open'), columns: cols });
      const X = tab.X.map(masks), Z = tab.Z.map(masks);
      const gens = []; for (let q = k; q < n; q++) { const P = plus.has(q) ? X[q] : Z[q]; gens.push({ ...P, e: (P.e + 2 * rnd(2)) % 4 }); }
      const code = SCode.analyse(gens, n), L = { X: X.slice(0, k), Z: Z.slice(0, k) }, F = SCode.findLogicals(code);
      for (const LL of [L, F]) { all++; const e = SCode.encoderCircuit(code, LL); if (!e.why && encodes(code, LL, e)) ok++; if (e.form === 'parity') parity++; }
    }
    assert(ok === all && parity > 50, `encoders as circuits: ${all} random codes (CSS or not, random signs; given and found logical operators) — each encodes the code, signs and all, and each logical operator (${ok}/${all}; ${parity} in parity form)`);
  }
  // encoders as diagrams: the generators fix the image, and X̄ᵢ, Z̄ᵢ act as X, Z on input i
  {
    const pm = (P, n) => { const N = 1 << n, M = Tensor.zeros(N, N); for (let r = 0; r < N; r++) { let o = r, ph = P.e; for (let q = 0; q < n; q++) { if ((P.z >>> q) & 1 && (r >> (n - 1 - q)) & 1) ph += 2; if ((P.x >>> q) & 1) o ^= 1 << (n - 1 - q); } M.set(o, r, [[1, 0], [0, 1], [-1, 0], [0, -1]][ph % 4]); } return M; };
    const near = (A, B) => A.d.every((v, i) => Math.hypot(v[0] - B.d[i][0], v[1] - B.d[i][1]) < 1e-8);
    const good = (key, form) => {
      const r = pre(key), doc = new DiagramDocument('enc'); encoderDiagram(doc, r.code, r.L, form);
      const E = evaluateDiagram(diagramToIR(doc)).tensor, n = r.code.n, k = r.code.k;
      if (!E || E.rows !== 1 << n || E.cols !== 1 << k) return false;
      const lg = (t, i) => pm({ x: t === 'X' ? 1 << i : 0, z: t === 'Z' ? 1 << i : 0, e: 0 }, k);
      return r.code.gens.every(g => near(Tensor.mul(pm(g, n), E), E)) && [...Array(k).keys()].every(i => ['X', 'Z'].every(t => near(Tensor.mul(pm(r.L[t][i], n), E), Tensor.mul(E, lg(t, i)))));
    };
    assert(['steane', '422', 'surface3', 'color8'].every(key => good(key, 'X') && good(key, 'Z')), 'encoders as ZX-diagrams, X-form and Z-form (PQS (12.21)–(12.23), (12.25)): Steane, ⟦4,2,2⟧, the d = 3 surface code and ⟦8,3,2⟧ — the generators fix the image and X̄ᵢ, Z̄ᵢ act as X, Z on input i');
  }
  // the 'code' check
  {
    const st = key => ({ gens: SCode.PRESETS[key].gens.join('\n'), logicals: SCode.PRESETS[key].logicals.join('\n') });
    const g = (c, codes) => gradeExercise([{ kind: 'code', label: 'c', ...c }], { store: DocumentStore, formulas: [], codes }).results[0];
    const shor = ['ZZIIIIIII', 'IZZIIIIII', 'IIIZZIIII', 'IIIIZZIII', 'IIIIIIZZI', 'IIIIIIIZZ', 'XXXXXXIII', 'IIIXXXXXX'];
    assert(g({ n: 7, k: 1, d: 3, css: true }, [st('steane')]).ok && /distance is 2/.test(g({ d: 3 }, [st('422')]).detail) && /no Code Editor/.test(g({ d: 3 }, []).detail), 'code check: Steane is a ⟦7,1,3⟧ CSS code; ⟦4,2,2⟧ has distance 2; no Code Editor is reported');
    assert(g({ group: shor }, [{ gens: [...shor].reverse().join('\n') }]).ok && g({ group: shor }, [{ gens: ['ZZIIIIIII', 'ZIZIIIIII', ...shor.slice(2)].join('\n') }]).ok && !g({ group: shor }, [{ gens: ['−ZZIIIIIII', ...shor.slice(1)].join('\n') }]).ok,
      '…group: the same stabilizer group from other generators passes, a sign changed does not');
    assert(!g({ ownLogicals: true }, [{ gens: 'XXXX\nZZZZ' }]).ok && g({ ownLogicals: true }, [st('422')]).ok, '…ownLogicals: found ones do not count, typed ones that are right do');
    const e = c => g({ error: { maxWeight: 2, decoder: 'matching', logical: true } }, [{ ...st('surface3'), error: c }]);
    assert(e('XXIIIIIII').ok && !e('XIIIIIIII').ok && !e('XXXIIIIII').ok, '…error: X1X2 on the d = 3 surface code fools matching; X1 is corrected, and X1X2X3 is too heavy');
    const tree = { type: 'split', children: [{ type: 'leaf', editorType: 'Code Editor', state: st('steane') }, { type: 'leaf', editorType: 'Pattern Editor', state: {} }] };
    assert(codesInLayout(tree).length === 1 && codesInLayout(null).length === 0, 'codesInLayout finds the Code Editors in a layout');
  }
}

log('\n=== M1x: Part II Chapter 12 — its exercises solved, and the code check’s undetected errors and powers of T (PQS §12.1–12.3) ===');
{
  const inNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const store = inNode
    ? new DemoStore({ base: new URL('../demos/', import.meta.url).pathname,
        fetchJSON: async p => JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8')) })
    : new DemoStore({ base: new URL('../demos/', import.meta.url).href });
  let codes = [];
  const open = async id => { DocumentStore.clear(); const wb = await store.load(id); openWorkbookDocuments(wb); codes = codesInLayout(wb.layout); return wb.exercise; };
  const grade = (ex, answers = {}, cs = codes) => gradeExercise(ex.checks, { store: DocumentStore, formulas: [], answers, codes: cs }).results.map(r => !!r.ok);
  const answers = ex => Object.fromEntries(ex.checks.filter(c => c.kind === 'choice').map(c => [c.id, c.answer]));
  const wrong = ex => Object.fromEntries(ex.checks.filter(c => c.kind === 'choice').map(c => [c.id, (c.answer + 1) % c.options.length]));
  const st = (key, extra = {}) => ({ gens: SCode.PRESETS[key].gens.join('\n'), logicals: SCode.PRESETS[key].logicals.join('\n'), ...extra });
  const nothing = ex => grade(ex).every(ok => !ok) && grade(ex, wrong(ex)).every(ok => !ok);
  // 12.1 and 12.6: choices only
  for (const id of ['pqs12-ex01', 'pqs12-ex06']) {
    const ex = await open(id);
    assert(nothing(ex) && grade(ex, answers(ex)).every(Boolean), `Exercise ${ex.number}: nothing passes on the starter or with wrong answers; the right answers pass`);
  }
  // 12.2: the doubled GHZ code, with logical operators typed in
  {
    const ex = await open('pqs12-ex02');
    const shor = ['ZZIIIIIII', 'IZZIIIIII', 'IIIZZIIII', 'IIIIZZIII', 'IIIIIIZZI', 'IIIIIIIZZ', 'XXXXXXIII', 'IIIXXXXXX'];
    assert(nothing(ex), 'Exercise 12.2: the empty Code Editor passes nothing');
    assert(grade(ex, {}, [{ gens: shor.join('\n'), logicals: '' }]).join() === 'true,false', '…the generators alone pass (a) but not (b), which wants logical operators typed in');
    assert(grade(ex, {}, [{ gens: shor.join('\n'), logicals: 'X = XXXIIIIII\nZ = ZIIZIIZII' }]).every(Boolean), '…with X̄ = X1X2X3 and Z̄ = Z1Z4Z7 both pass');
    assert(!grade(ex, {}, [{ gens: shor.join('\n'), logicals: 'X = XXXIIIIII\nZ = ZIIIIIIII' }])[1], '…a Z̄ that commutes with X̄ is turned down');
  }
  // 12.3: an error that fools matching, and a choice
  {
    const ex = await open('pqs12-ex03');
    assert(nothing(ex), 'Exercise 12.3: nothing passes on the starter');
    assert(grade(ex, answers(ex), [st('surface3', { error: 'XXIIIIIII' })]).every(Boolean) && !grade(ex, answers(ex), [st('surface3', { error: 'XIIIIIIII' })])[0],
      '…X1X2 with the right answer passes; a single X does not fool matching');
  }
  // 12.4: transversal H, and powers of T that make a CCZ on the ⟦8,3,2⟧ code
  {
    const ex = await open('pqs12-ex04');
    assert(nothing(ex), 'Exercise 12.4: nothing passes on the starter (T on every qubit is not quite a CCZ)');
    assert(grade(ex, answers(ex), [st('color8', { tPowers: '1 7 7 1 7 1 1 7' })]).every(Boolean), '…T on the even corners of the cube and T† on the odd ones is a logical CCZ');
    assert(grade(ex, answers(ex), [st('color8', { tPowers: '7 1 1 7 1 7 7 1' })])[1] && grade(ex, answers(ex), [st('color8', { tPowers: 'T T† T† T T† T T T†' })])[1]
      && !grade(ex, answers(ex), [st('color8', { tPowers: '1 1 1 1 1 1 1' })])[1],
      '…the opposite pattern is CCZ† = CCZ and passes too, as do T and T† written out; seven powers for eight qubits do not');
  }
  // 12.5: an undetected Z error on three qubits, and the distillation numbers
  {
    const ex = await open('pqs12-ex05');
    assert(nothing(ex), 'Exercise 12.5: nothing passes on the starter');
    const z = qs => SCode.pauliString(SCode.plain(0, qs.reduce((m, q) => m | (1 << (q - 1)), 0)), 15);
    const e = qs => grade(ex, answers(ex), [st('rm15', { error: z(qs) })]);
    assert(e([1, 2, 3]).every(Boolean) && e([5, 9, 12]).every(Boolean), '…Z on qubits 1, 2, 3 or 5, 9, 12 (binary labels adding to 0) is undetected and logical');
    assert(!e([1, 2, 4])[0] && !e([1, 2])[0] && !e([1, 2, 3, 4, 5, 6, 7, 8])[0], '…Z1Z2Z4 is detected, Z1Z2 is detected, and an eight-qubit error is too heavy');
  }
  // the grader's new options on their own
  {
    const g = (c, cs) => gradeExercise([{ kind: 'code', label: 'c', ...c }], { store: DocumentStore, formulas: [], codes: cs }).results[0];
    assert(!g({ error: { maxWeight: 3, undetected: true } }, [st('steane', { error: 'ZZIIIII' })]).ok && g({ error: { maxWeight: 3, undetected: true } }, [st('steane', { error: 'IIIZZZI' })]).ok
      && !g({ error: { maxWeight: 3, undetected: true } }, [st('steane', { error: 'IIIIIII' })]).ok,
      'code check, error.undetected: on the Steane code Z1Z2 is seen, Z4Z5Z6 is not and is logical, and no error is no answer');
    assert(g({ tGate: 'T†' }, [st('rm15')]).ok && !g({ tGate: 'CCZ' }, [st('rm15')]).ok && /not one for each/.test(g({ tGate: 'T†' }, [st('rm15', { tPowers: '1 1' })]).detail),
      '…tGate: with no powers typed, T on every qubit of the ⟦15,1,3⟧ code is a T†, not a CCZ; too few powers are reported');
  }
}

log('\n=== M1y: controlled gates as H-boxes in a circuit’s diagram, and the Fourier transform there and back (PQS §10.2) ===');
{
  const mkC = (n, cells, style = 'hbox') => {
    const c = new CircuitDocument('h', n);
    c._edit(() => { for (const [t, q, gate, param] of cells) { while (c.columns.length <= t) c.columns.push(Array(n).fill(null)); c.columns[t][q] = param ? { gate, param } : { gate }; } });
    c.controlStyle = style;
    return c;
  };
  const viaIR = c => evaluateDiagram(circuitToIR(c)).tensor;
  const viaDiagram = c => evaluateDiagram(diagramToIR(c.doubledDiagram())).tensor;
  const kinds = c => [...circuitToIR(c).nodes.values()].map(x => x.kind);
  // CCZ, Toffoli, controlled S, an anti-controlled T and a C-C-Z(θ): the diagram is the circuit exactly, with one H-box
  const cases = {
    CCZ: mkC(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'Z']]),
    Toffoli: mkC(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'X']]),
    CS: mkC(2, [[0, 0, 'ctrl'], [0, 1, 'S']]),
    'anti-controlled T': mkC(3, [[0, 0, 'actrl'], [0, 2, 'ctrl'], [0, 1, 'T']]),
    'CCCZ(π/3)': mkC(4, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 3, 'ctrl'], [0, 2, 'P', 'π/3']]),
  };
  const bad = Object.entries(cases).filter(([, c]) => !(Tensor.equal(viaIR(c), circuitTensor(c), 1e-9) && Tensor.equal(viaDiagram(c), circuitTensor(c), 1e-9)
    && kinds(c).filter(k => k === 'h-box').length === 1 && !kinds(c).includes('morphism'))).map(([k]) => k);
  assert(!bad.length, `CCZ, Toffoli, CS, an anti-controlled T and CCCZ(π/3) are drawn as Z spiders on one H-box, exactly the circuit${bad.length ? ': not ' + bad.join(', ') : ''}`);
  assert(kinds(mkC(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'Z']], 'box')).includes('morphism') && !kinds(mkC(2, [[0, 0, 'ctrl'], [0, 1, 'X']])).includes('h-box'),
    '…the default is still one box, and a plain CNOT keeps its spider form');
  // random circuits of controlled gates, several in a row
  let seed = 41; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 16) % k; };
  let ok = 0; const fails = [];
  for (let t = 0; t < 30; t++) {
    const n = 3 + rnd(2), cells = [];
    for (let s = 0; s < 3; s++) {
      const qs = [...Array(n).keys()].sort(() => rnd(3) - 1), k = 1 + rnd(n - 1);
      qs.slice(0, k).forEach(q => cells.push([s, q, rnd(3) ? 'ctrl' : 'actrl']));
      cells.push([s, qs[k], ['Z', 'X', 'S', 'Sdg', 'T', 'Tdg', 'H'][rnd(7)]]);
    }
    const c = mkC(n, cells);
    if (Tensor.equal(viaIR(c), circuitTensor(c), 1e-9)) ok++; else fails.push(t);
  }
  assert(!fails.length, `30 random circuits of (anti-)controlled gates drawn with H-boxes are the circuit exactly (${ok})`);
  // saved only when it is 'hbox', so other circuits save exactly as before
  const c0 = mkC(3, [[0, 0, 'ctrl'], [0, 1, 'ctrl'], [0, 2, 'Z']]);
  assert(CircuitDocument.fromJSON(c0.toJSON()).controlStyle === 'hbox' && !('controlStyle' in mkC(2, [], 'box').toJSON()),
    'controlStyle is saved and loaded, and left out of the saved circuit when it is the default box');
  // the whole pipeline: a CCZ circuit's diagram, its H-box Fourier-transformed into seven ±π/4 phases, and back again
  {
    const d = cases.CCZ.doubledDiagram(), start = evaluateDiagram(diagramToIR(d)).tensor;
    const h = [...d.nodes.values()].find(x => x.type === NT.H_BOX);
    const f = applyRewrite(d, rulesFor(d, [h.id]).find(r => r.id === 'hbox-fourier'));
    const leaves = [...d.nodes.values()].filter(x => x.type === NT.Z_SPIDER && x.inputs + x.outputs === 1 && /π\/4/.test(x.label || '')).length;
    const back = f.ok && rulesFor(d, f.nodes.map(x => x.id)).find(r => r.id === 'hbox-fourier-back');
    const b = back && applyRewrite(d, back);
    assert(f.ok && leaves === 4 && b && b.ok && Tensor.equal(start, evaluateDiagram(diagramToIR(d)).tensor, 1e-9),
      'A CCZ circuit’s diagram: its H-box becomes three π/4 spiders and four ±π/4 gadgets, and goes back to one H-box (PQS (10.6), Thm 10.2.2)');
  }
}

log('\n=== M1z: fixes from the review of PR #11 ===');
{
  const pat = { kind: 'pattern', unitary: 'Target', label: 'p' };
  assert(namesUsedBy([pat]).has('Target') && renameInChecks([pat], 'Target', 'Goal')[0].unitary === 'Goal',
    'A pattern check’s target circuit (unitary) blocks a rename in the workbook, and follows a rename in a draft (keeping its label, where it used to crash)');
  const mk = cols => { const c = DocumentStore.add(new CircuitDocument('Adj', 4)); c._edit(() => { c.columns = cols.map(col => { const a = Array(4).fill(null); for (const [q, g] of col) a[q] = { gate: g }; return a; }); }); return c; };
  DocumentStore.clear();
  mk([[[0, 'X'], [2, 'X']], [[0, 'ctrl'], [1, 'X']]]);
  const adj = () => gradeExercise([{ kind: 'diagram', doc: 'Adj', sameAs: 'Adj', adjacent: true, label: 'a' }], { store: DocumentStore, formulas: [], answers: {} }).results[0];
  assert(adj().ok, 'adjacent: X on q0 and X on q2 in one step are two one-qubit gates, not a gate on far-apart wires');
  DocumentStore.clear();
  mk([[[0, 'ctrl'], [2, 'X']]]);
  assert(/not next to each other/.test(adj().detail || ''), '…while a CNOT from q0 to q2 still is');
  DocumentStore.clear();
  const cl = new CircuitDocument('lc', 2);
  cl._edit(() => { cl.columns = [[{ gate: 'XP', param: '-π/2' }, { gate: 'P', param: 'π/2' }], [{ gate: 'P', param: 'π' }, { gate: 'XP', param: '3π/2' }]]; });
  const tb = Stab.tableauOf(cl), ref = new CircuitDocument('ref', 2);
  ref._edit(() => { ref.columns = [[{ gate: 'H' }, { gate: 'S' }], [{ gate: 'Sdg' }, { gate: 'H' }], [{ gate: 'H' }, { gate: 'Sdg' }], [{ gate: 'Z' }, { gate: 'H' }]]; });
  const tr = Stab.tableauOf(ref);
  assert(!tb.why && JSON.stringify([tb.X, tb.Z]) === JSON.stringify([tr.X, tr.Z]) && Stab.tableauOf({ ...cl.toJSON(), columns: [[{ gate: 'P', param: 'π/4' }, null]] }).why,
    'Stabilizer View: Z(kπ/2) and X(kπ/2) are Clifford, with the tableau of the S and H gates they are; Z(π/4) is still not');
  const v = l => parseScalarLabel(l), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-12;
  assert(near(v('1/2√2'), [1 / (2 * Math.SQRT2), 0]) && near(v('1/2i'), [0, 0.5]) && near(v('1/2 e^(iπ/4)'), [0.5 * Math.SQRT1_2, 0.5 * Math.SQRT1_2]),
    'Number labels: 1/2√2 is 1/(2√2), as older versions wrote it, but 1/2i is still i/2 and 1/2 e^(iπ/4) still e^(iπ/4)/2');
  {
    DocumentStore.clear();
    const d = DocumentStore.add(new DiagramDocument('Bell')); addN(d, NT.Z_SPIDER, 0, 0, { inputs: 0, outputs: 2 });
    const g = c => gradeExercise([{ kind: 'diagram', doc: 'Bell', label: 'b', ...c }], { store: DocumentStore, formulas: [], answers: {} }).results[0].ok;
    assert(!g({ equals: '3i(|00\\rangle + |11\\rangle)' }) && g({ equals: '3i(|00\\rangle + |11\\rangle)', upToScalar: true })
      && !g({ equals: '3i(|00\\rangle + |11\\rangle)', upToPhase: true }) && !g({ equals: '|00\\rangle - |11\\rangle', upToScalar: true }),
      'upToScalar: a two-legged Z spider is 3i(|00⟩ + |11⟩) up to a number (not up to a phase), but not |00⟩ − |11⟩');
    DocumentStore.clear();
  }
  // white dots (PQP ch. 8): fusion, a thin wire through a dot, and copying a basis state — each kept only if the numbers agree
  {
    const evD = d => { try { return evaluateDiagram(diagramToIR(d)).tensor; } catch { return null; } };
    const dot = (d, x, y, ins, outs) => { const n = addN(d, NT.DOT, x, y, { inputs: ins.length, outputs: outs.length }); n.legThick = { in: ins, out: outs }; return n; };
    const tryRule = (d, ids, id) => {
      const r = rulesFor(d, ids).find(x => x.id === id); if (!r) return 'not offered';
      const before = evD(d), res = applyRewrite(d, r), after = evD(d);
      return res.ok && before && after && Tensor.equal(before, after, 1e-9) ? 'ok' : `failed: ${res.why || 'numbers differ'}`;
    };
    const out = {};
    // measure, then copy the bit (thin wire between)
    let d = new DiagramDocument('f1'); let a = dot(d, 0, 100, [true], [false, false]), b = dot(d, 0, 0, [false], [false, true]); w(d, a, 0, b, 0);
    out['fuse (thin wire)'] = tryRule(d, [a.id, b.id], 'fuse');
    out['fused dot keeps its legs'] = (() => { const n = [...d.nodes.values()].find(x => x.type === NT.DOT); return n && JSON.stringify(n.legThick) === JSON.stringify({ in: [true], out: [false, false, true] }) ? 'ok' : JSON.stringify(n && n.legThick); })();
    // encode, then measure (thick wire between): Thm 8.72
    d = new DiagramDocument('f2'); a = dot(d, 0, 100, [false], [true, false]); b = dot(d, 0, 0, [true], [false]); w(d, a, 0, b, 0);
    out['fuse (thick wire)'] = tryRule(d, [a.id, b.id], 'fuse');
    d = new DiagramDocument('id'); a = dot(d, 0, 0, [false], [false]);
    out['thin dot is a wire'] = tryRule(d, [a.id], 'identity');
    d = new DiagramDocument('deco'); a = dot(d, 0, 0, [true], [true]);
    out['thick dot is not offered as a wire'] = rulesFor(d, [a.id]).some(x => x.id === 'identity') ? 'offered' : 'ok';
    d = new DiagramDocument('copy'); a = dot(d, 0, 0, [false], [false, true]); const k = addN(d, NT.STATE, 0, 60, { inputs: 0, outputs: 1, label: '1' }); w(d, k, 0, a, 0);
    out['copy 1 onto a thin and a thick leg'] = tryRule(d, [a.id, k.id], 'copy');
    const bad = Object.entries(out).filter(([, v]) => v !== 'ok');
    assert(!bad.length, `White dots: fusion along thin and thick wires, a thin dot as a wire, and copying a basis state, each exact${bad.length ? ': ' + bad.map(([k2, v]) => `${k2} ${v}`).join('; ') : ''}`);
  }
  // strict proofs: fusing phase-free spiders or white dots holds in every theory with spiders; with phases it does not
  {
    const strictFuse = (label, kind = NT.Z_SPIDER) => {
      const p = DocumentStore.add(new ProofDocument('strict fuse ' + label)); p.strict = true;
      const d0 = new DiagramDocument('f'); const a = addN(d0, kind, 0, 100, { inputs: 1, outputs: 1, label }), b = addN(d0, kind, 0, 0, { inputs: 1, outputs: 1, label });
      if (kind === NT.DOT) { a.legThick = { in: [false], out: [false] }; b.legThick = { in: [false], out: [false] }; }
      w(d0, a, 0, b, 0);
      p.insertDiagram(d0); p.duplicateStep(0);
      const d1 = p.steps[1].diagram, ids = [...d1.nodes.keys()];
      const ok = applyRewrite(d1, rulesFor(d1, ids).find(x => x.id === 'fuse')).ok;
      p.setOps(1, [{ op: 'rewrite', rule: 'fuse', sel: [0, 1] }]);
      return ok && p.checkStep(1);
    };
    const plain = strictFuse(''), dots = strictFuse('', NT.DOT), phased = strictFuse('π/2');
    assert(plain.status === 'ok' && dots.status === 'ok' && phased.status === 'fail' && /linear maps/.test(phased.hint),
      `Strict: fusing phase-free spiders or white dots is allowed, fusing π/2 phases is not (${phased.hint})`);
  }
  {
    const start = currentPalette().key;
    setPalette('cvd');
    const cvd = [NT.Z_SPIDER.color, NT.X_SPIDER.color, NT.HADAMARD.color];
    setPalette('classic');
    assert(JSON.stringify(cvd) === JSON.stringify(['#2b88cc', '#d55e00', '#f0e442']) && NT.Z_SPIDER.color === '#6a9955' && textOn('#f0e442') !== '#fff' && textOn('#cca700') === '#fff',
      'Palette: the color-blind-safe set recolours Z, X and H, and back; an H on light yellow is written in dark ink');
    setPalette(start);
  }
  assert(EditorRegistry.canonical('Stabili' + 'ser View') === 'Stabilizer View' && EditorRegistry.canonical('Optimi' + 'ser') === 'Optimizer',
    'Saved layouts that name the Stabiliser View or the Optimiser (British spelling) open the renamed editors');
  {
    const n = q => searchRules(q).map(r => r.id).join();
    const brit = ['col' + 'our', 'neighb' + 'our', 'gr' + 'ey'], us = ['color', 'neighbor', 'gray'];
    assert(brit.every((b, k) => n(b) === n(us[k])) && n('color') !== '' && n('raise') === n('raise'),
      'Rule Reference search: British spellings find the same rules as American ones (the rules are written in American spelling)');
  }
  const tall = new CircuitDocument('tall', 3);
  tall._edit(() => { tall.columns = [[{ gate: 'ctrl' }, { gate: 'ctrl' }, { gate: 'X' }], [{ gate: 'measure' }, null, null], [{ gate: 'X' }, null, null]]; });
  tall.controlStyle = 'hbox';
  assert(circuitToIR(tall).diagnostics.some(d => /^Step 3:/.test(d.message || d.text || String(d))), 'After a tall H-box step, a message still names the circuit’s own step (3, not 4)');
}

log('\n=== M2a: Scratchpad — matrices, powers, commutators and exponentials in Dirac LaTeX; the calculator ===');
{
  const ev = t => evalDirac(parseDirac(t));
  const M = rows => Tensor.fromRows(rows.map(r => r.map(x => (Array.isArray(x) ? x : [x, 0]))));
  const eq = (a, b) => a && b && Tensor.equal(a, b, 1e-9);
  const I2 = Tensor.identity(2), X = M([[0, 1], [1, 0]]), Y = M([[0, [0, -1]], [[0, 1], 0]]), Z = M([[1, 0], [0, -1]]);
  assert(eq(ev('\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}'), M([[1, 2], [3, 4]])) && eq(ev('\\begin{bmatrix} i & \\frac{1}{2} \\end{bmatrix}'), M([[[0, 1], 0.5]])),
    'Matrices: pmatrix and bmatrix, entries any expression');
  assert(eq(ev('\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}^{-1}'), M([[-2, 1], [1.5, -0.5]])) && eq(ev('H^2'), I2) && eq(ev('X^{-1}'), X)
    && Math.abs(ev('\\det \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}').get(0, 0)[0] + 2) < 1e-12,
    'Inverse, powers and the determinant');
  assert(eq(ev('[X, Y]'), Tensor.scale([0, 2], Z)) && eq(ev('\\{X, Y\\}'), Tensor.zeros(2, 2)) && eq(ev('\\{X, X\\}'), Tensor.scale([2, 0], I2)),
    'Commutator [X, Y] = 2iZ and anticommutators {X, Y} = 0, {X, X} = 2I');
  assert(eq(ev('e^{-i \\pi X/2}'), Tensor.scale([0, -1], X)) && eq(ev('e^{i \\pi Z}'), Tensor.scale([-1, 0], I2))
    && Math.abs(ev('\\cos(\\pi/3)').get(0, 0)[0] - 0.5) < 1e-12,
    'Matrix exponentials (e^{-iπX/2} = −iX, e^{iπZ} = −I) and cos of a number');
  let threw = false; try { ev('(|0\\rangle\\langle 0|)^{-1}'); } catch (e) { threw = /no inverse/.test(e.message); }
  assert(threw, 'A singular matrix has no inverse, and says so');
  // eigenvalues of any square matrix
  const evs = m => MF.eigenvalues(m).map(z => z.map(x => +x.toFixed(9)));
  assert(JSON.stringify(evs(X)) === '[[1,0],[-1,0]]' && JSON.stringify(evs(ev('S'))) === '[[1,0],[0,1]]' && JSON.stringify(evs(ev('T \\otimes Z'))).includes('[0.707106781,0.707106781]'),
    'Eigenvalues of X, S and T ⊗ Z (complex ones too)');
  // the calculator
  const lines = ['A := \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}', '|\\psi\\rangle := \\frac{1}{\\sqrt{2}}(|0\\rangle + i|1\\rangle)', '\\theta := \\pi/4'];
  const defs = SM.definitionsBefore(lines, 3);
  assert(SM.runOperation('evaluate', 'H|0\\rangle', defs).line === 'H|0\\rangle = \\frac{1}{\\sqrt{2}}|0\\rangle + \\frac{1}{\\sqrt{2}}|1\\rangle'
    && SM.runOperation('evaluate', 'H', defs).line === 'H = \\frac{1}{\\sqrt{2}}\\begin{pmatrix} 1 & 1 \\\\ 1 & -1 \\end{pmatrix}',
    'Scratchpad: H|0⟩ is written as a ket, H as a matrix with its factor 1/√2 taken out');
  assert(SM.runOperation('det', 'A', defs).line === '\\det A = -1' && /1,\\ -1/.test(SM.runOperation('eigenvalues', 'A', defs).line)
    && /\(0,\\ 1,\\ 0\)/.test(SM.runOperation('bloch', '|\\psi\\rangle', defs).line),
    '…definitions carry to the lines below: det A, eigenvalues of A, the Bloch vector of |ψ⟩ = (|0⟩ + i|1⟩)/√2 is (0, 1, 0)');
  assert(/P\(00\) = \\frac\{1\}\{2\},\\ P\(11\) = \\frac\{1\}\{2\}/.test(SM.runOperation('probabilities', 'CNOT (H \\otimes I)|00\\rangle', defs).line),
    '…CNOT and iZ are read as physicists write them: a Bell state measures 00 or 11 with probability 1/2');
  const v = c => SM.checkEquation(c, new SM.Defs()).verdict;
  assert(v(['XY', 'iZ']) === 'true' && v(['XY', 'Z']) === 'up-to' && v(['HZ', 'X']) === 'false' && v(['HXH', 'Z', 'SXS^\\dagger S^\\dagger S^\\dagger \\cdot i']) !== 'unknown',
    '…equations: XY = iZ is true, XY = Z is true up to a factor, HZ = X is false');
  assert(v(['e^{i\\alpha Z}', '\\cos\\alpha I + i\\sin\\alpha Z']) === 'true' && v(['e^{i\\alpha Z}', '\\cos\\alpha I + \\sin\\alpha Z']) === 'false'
    && v(['U^\\dagger U', 'I']) === 'unknown',
    '…an identity in α is checked at random values; an undefined operator U must be defined first');
  assert(JSON.stringify(SM.operationsFor(ev('|0\\rangle')).map(o => o.id)) === JSON.stringify(['evaluate', 'matrix', 'norm', 'normalize', 'probabilities', 'bloch', 'transpose', 'dagger'])
    && SM.operationsFor(ev('X')).some(o => o.id === 'eigenvalues') && !SM.operationsFor(ev('X')).some(o => o.id === 'bloch'),
    '…the operations offered fit the value: a qubit ket has a Bloch vector, a matrix has eigenvalues');
  assert(JSON.stringify([SM.readLine('A := X').kind, SM.readLine('a = b = c').sides, SM.readLine('A \\coloneqq X').kind, SM.readLine('H|0\\rangle').kind]) === JSON.stringify(['def', ['a', 'b', 'c'], 'def', 'expr']),
    '…a line is a definition (:=), an equation (any number of sides) or an expression');
}

// === LY1: Layers of the ∘/⊗ view, with the wires passing through as identities ===
{
  log('\nLY1: Layers, with their identities');
  // H on the left wire, then a Z spider joining it to a second, open input; and an X(π) on a wire of its own
  const d = new DiagramDocument('L');
  const h = addN(d, NT.HADAMARD, 100, 300), z = addN(d, NT.Z_SPIDER, 160, 200, { inputs: 2, outputs: 1, label: 'π/2' });
  const x = addN(d, NT.X_SPIDER, 300, 300, { label: 'π' });
  w(d, h, 0, z, 0);
  const L = structureLayers(d.nodes, d.wires);
  assert(L.length === 2 && L[0].pieces.length === 2 && L[1].pieces.length === 1, 'Two layers: H ⊗ X(π), then the Z spider');
  assert(L[0].through.length === 1 && L[1].through.length === 1 && Math.abs(L[1].through[0].x - x.getOutputPort(0).x) < 1e-9,
    'The Z spider’s open input passes through layer 1, and X(π)’s open output through layer 2: one identity each');
  const T = k => evaluateDiagram(layerIR(d, k).ir).tensor;
  const t1 = T(0), t2 = T(1);
  assert(t1.rows === 8 && t1.cols === 8 && t2.rows === 4 && t2.cols === 8, 'Layer 1 is 3 wires → 3 wires (H ⊗ 1 ⊗ X); layer 2 is 3 wires → 2 (Z spider ⊗ 1)');
  const whole = evaluateDiagram(d.toIR()).tensor;
  assert(Tensor.equal(Tensor.mul(t2, t1), whole), 'Layer 2 ∘ layer 1 is the whole diagram');
  const subj = subjectOf(d, { layers: [1, 1] });
  assert(subj.layer && subj.layer.identities === 1 && /^Layer 2 of 2: 1 piece ⊗ 1 identity$/.test(subj.what), 'Selecting a layer: its matrix, with a note of its identities');
  assert(subjectOf(d, { layers: [5, 5] }).none, 'A layer that is gone: nothing to show');
  const both = subjectOf(d, { layers: [0, 1] });
  assert(both.layer.parts.length === 2 && Tensor.equal(both.ir.evaluated.tensor, whole) && Tensor.equal(both.layer.parts[1].tensor, t2)
    && /^Layers 1–2 of 2/.test(both.what), 'Two adjacent layers: their product, with each layer’s own matrix');
  // a wire from layer 1 to layer 3 passes through layer 2
  const e = new DiagramDocument('M');
  const a = addN(e, NT.Z_SPIDER, 100, 400, { inputs: 0, outputs: 2 }), b = addN(e, NT.HADAMARD, 80, 300), c = addN(e, NT.HADAMARD, 80, 200);
  const top = addN(e, NT.X_SPIDER, 100, 100, { inputs: 2, outputs: 0 });
  w(e, a, 0, b, 0); w(e, b, 0, c, 0); w(e, c, 0, top, 0); w(e, a, 1, top, 1);
  const M = structureLayers(e.nodes, e.wires);
  assert(M.length === 4 && M[1].through.length === 1 && M[2].through.length === 1 && M[1].through[0].wire, 'A wire skipping two layers is an identity in each');
  const prod = [0, 1, 2, 3].map(k => evaluateDiagram(layerIR(e, k).ir).tensor).reduce((acc, t) => Tensor.mul(t, acc));
  assert(Tensor.equal(prod, evaluateDiagram(e.toIR()).tensor), '…and the four layers compose to the whole');
}

// === CR1: Circuit readouts, registers and slices ===
{
  log('\nCR1: Readouts, registers and slices');
  const c = new CircuitDocument('bell', 3);
  c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' }); c.setCell(2, 2, { gate: 'X' });
  assert(outputDensity(c).open.join() === '0,1,2', 'With open inputs it is a map: no readout');
  for (const q of [0, 1, 2]) c.setInput(q, '0');
  const { rho } = outputDensity(c);
  const p = q => wireDistribution(rho, 3, [q])[1];
  assert(Math.abs(p(0) - 0.5) < 1e-9 && Math.abs(p(1) - 0.5) < 1e-9 && Math.abs(p(2) - 1) < 1e-9, 'Readout: P(1) is 1/2 on each half of the Bell pair, 1 after X');
  const reg = wireDistribution(rho, 3, [0, 1]);
  assert(Math.abs(reg[0] - 0.5) < 1e-9 && Math.abs(reg[3] - 0.5) < 1e-9 && reg[1] < 1e-9 && reg[2] < 1e-9, 'A register of the pair reads 0 or 3, half the time each');
  const m = new CircuitDocument('m', 1); m.setInput(0, '+'); m.setCell(0, 0, { gate: 'measure' });
  const rm = outputDensity(m).rho;
  assert(Math.abs(rm.get(0, 1)[0]) < 1e-12 && Math.abs(rm.get(0, 0)[0] - 0.5) < 1e-9, 'A measurement dephases its wire');
  // registers follow the wires
  const r = c.addRegister(0, 1);
  assert(r.label === 'a' && c.registerOf(1) === c.register(r.id), 'A register of wires 0–1, named a');
  let threw = false; try { c.addRegister(1, 2); } catch { threw = true; }
  assert(threw, 'Registers do not overlap');
  c.addQubit(1);
  assert(c.register(r.id).q0 === 0 && c.register(r.id).q1 === 2, 'A wire added inside a register joins it');
  c.removeQubit(1); c.removeQubit(1);
  assert(c.register(r.id).q1 === 0, 'Removing its wires shrinks it');
  c.undo();
  assert(c.nQubits === 3 && c.register(r.id).q1 === 1 && CircuitDocument.fromJSON(c.toJSON()).registers.length === 1, 'Undo brings it back; it is saved with the circuit');
  // slices keep their steps, and show their matrix step by step
  const x = c.addSlice(1, 2);
  assert(x.label === 'L1', 'A slice of steps 2–3, named L1');
  c.insertCell(0, 1, { gate: 'Z' }); c.insertCell(0, 2, { gate: 'Z' }); c.undo();   // a step inserted before it: it moves with its steps
  assert(c.slice(x.id).start === 2 && c.slice(x.id).end === 3, 'A slice keeps its steps as steps are inserted before it');
  c.undo();
  const subj = subjectOf(c, { steps: [1, 2] });
  assert(subj.layer.parts.length === 2 && subj.layer.parts[0].tensor.rows === 8 && subj.layer.parts[1].identities === 2,
    'Selecting a slice: each step a matrix on all three wires (an idle wire is the identity)');
  const whole = evaluateDiagram(c.stepsCircuit(1, 2).toIR()).tensor;
  assert(Tensor.equal(subj.ir.evaluated.tensor, whole), '…and their product is what the steps do together');
  c.removeSlice(x.id);
  assert(!c.slices.length, 'Removing a slice leaves the gates');
}

// === ID1: The identity gate, a placeholder ===
{
  log('\nID1: The identity gate');
  const c = new CircuitDocument('id', 2);
  c.setInput(0, '0'); c.setInput(1, '0');
  c.setCell(0, 0, { gate: 'H' }); c.setCell(0, 1, { gate: 'id' });
  c.setCell(1, 1, { gate: 'id' });                     // a step with nothing but an identity
  c.setCell(2, 0, { gate: 'ctrl' }); c.setCell(2, 1, { gate: 'X' });
  assert(c.columns.length === 3, 'A step holding only an identity is kept (a placeholder)');
  const U = circuitTensor(c), D = evaluateDiagram(c.toIR()).tensor;
  assert(Tensor.equal(U, D) && Math.abs(U.get(0, 0)[0] - Math.SQRT1_2) < 1e-9 && Math.abs(U.get(3, 0)[0] - Math.SQRT1_2) < 1e-9,
    'It does nothing: H, identities, then a CNOT still make the Bell state, as matrix and as diagram');
  const { latex } = circuitToDirac(c);
  assert(!/id/.test(latex), `Dirac leaves it out: ${latex}`);
  assert(Tensor.equal(evaluateDiagram(c.stepsCircuit(1, 1).toIR()).tensor, Tensor.identity(4)), 'Its step, as a slice: the identity on both wires');
  const k = new CircuitDocument('k', 2); k.setCell(0, 0, { gate: 'X' }); k.setCell(0, 1, { gate: 'id' });
  assert(whyNotClassical(k) === null && !Stab.tableauOf(k).why, 'The Boolean and Stabilizer Views read straight past it');
  assert(!zxOptimise(c).why, 'The Optimizer too');
}

// === EX3: Exporting readouts, registers and slices ===
{
  log('\nEX3: Exporting readouts, registers and slices');
  const c = new CircuitDocument('ex', 4);
  for (const q of [0, 1, 2, 3]) c.setInput(q, '0');
  c.setCell(0, 0, { gate: 'H' }); c.setCell(0, 1, { gate: 'H' });
  c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'ctrl' }); c.setCell(1, 2, { gate: 'X' });
  c.setCell(2, 2, { gate: 'T' }); c.setCell(2, 3, { gate: 'id' });
  c.setCell(3, 3, { gate: 'H' }); c.setCell(4, 3, { gate: 'measure' });
  c.setOutput(2, 'discard');
  c.addRegister(0, 1); c.addSlice(1, 3);
  const r = readoutOf(c);
  assert(r.wires.map(w => w.q).join() === '2,3' && Math.abs(r.wires[1].p1 - 0.5) < 1e-9 && registerHeading(r.registers[0]) === 'a: 4 values · 25% each',
    'The readout: wires outside registers one by one (q3 is 1 half the time), the register as one number');
  const one = quantikz(c, '\\textwidth', [], { readout: true, marks: true });
  assert((one.match(/\\gategroup/g) || []).length === 2 && /wires=2,steps=5/.test(one) && /wires=4,steps=3/.test(one),
    'Quantikz: the register boxed over every step, the slice over its three');
  assert(/\\rstick\[2\]\{\$a\$: 4 values, 25\\% each\}/.test(one) && /\\rstick\{\$\|1\\rangle\$ 50\\%\}/.test(one) && !/rstick\{\$\|1\\rangle\$ 25/.test(one),
    '…the readouts as right-hand labels (a register’s over its wires; none on a discarded wire)');
  assert(!/font=/.test(one), '…with no font= in a label style (quantikz expands those, and they break)');
  const wrapped = quantikz(c, '\\textwidth', [2], { readout: true, marks: true });
  assert((wrapped.match(/\\gategroup/g) || []).length === 4 && /wires=4,steps=1/.test(wrapped) && /wires=4,steps=2/.test(wrapped),
    'Wrapped: the register again in each row, the slice split where the row breaks');
  const plain = quantikz(c, '\\textwidth', [], { readout: false, marks: false });
  assert(!/gategroup|50\\%/.test(plain), 'Both can be left out');
}

// === EX4: A readout for the effect a wire ends in ===
{
  log('\nEX4: A readout for the effect a wire ends in');
  const c = new CircuitDocument('effects', 3);
  for (const q of [0, 1, 2]) c.setInput(q, '0');
  c.setCell(0, 0, { gate: 'H' }); c.setCell(0, 2, { gate: 'H' });
  c.setCell(1, 0, { gate: 'ctrl' }); c.setCell(1, 1, { gate: 'X' });    // q0, q1 a Bell pair; q2 is |+⟩
  c.setOutput(0, '0'); c.setOutput(1, '0'); c.setOutput(2, '-');
  let r = readoutOf(c);
  const [w0, w1, w2] = r.wires;
  assert(w0.bra === '0' && Math.abs(w0.p - 0.5) < 1e-9 && readoutOutcome(w0) === '⟨0|', 'A wire ending in ⟨0| reads out its chance of 0: ⟨0| 50%');
  assert(w2.bra === '-' && Math.abs(w2.p) < 1e-9 && Math.abs(w2.p1 - 0.5) < 1e-9 && readoutOutcome(w2) === '⟨−|',
    'A |+⟩ wire ending in ⟨−| reads ⟨−| 0%, though its chance of 1 is 50%');
  assert(Math.abs(r.joint) < 1e-9, 'Together with ⟨−| on |+⟩, the post-selection never succeeds');
  c.setOutput(2, 'open'); r = readoutOf(c);
  assert(Math.abs(r.joint - 0.5) < 1e-9 && Math.abs(r.wires[0].p * r.wires[1].p - 0.25) < 1e-9,
    'A Bell pair with ⟨0| ⟨0|: 50% each, and 50% together, not the product 25%');
  assert(!r.wires[2].bra && readoutOutcome(r.wires[2]) === '|1⟩' && r.wires[2].p === r.wires[2].p1, 'An open output reads out |1⟩, as before');
  c.setOutput(1, 'open'); assert(readoutOf(c).joint === null, 'With one post-selected wire there is no joint chance to give');
  c.setOutput(2, '+');
  const tex = quantikz(c, '\\textwidth', [], { readout: true });
  assert(/\\rstick\{\$\\langle \+\|\$ \\quad 100\\%\}/.test(tex) && (tex.match(/langle \+/g) || []).length === 1,
    'Quantikz writes the effect once, then its chance: ⟨+| 100%');
}

// === DA1: A circuit written as amplitudes of basis states ===
{
  log('\nDA1: A circuit written as amplitudes');
  const mk = (n, f) => { const c = new CircuitDocument('a', n); for (let q = 0; q < n; q++) c.setInput(q, '0'); f(c); return c; };
  const ok = (c, latex) => SyncController.check(c, latex).exact;
  const h = mk(2, c => c.setCell(0, 0, { gate: 'H' }));
  const a = circuitAmplitudes(h);
  assert(a.latex === '\\frac{1}{\\sqrt{2}}(|00\\rangle + |10\\rangle)' && ok(h, a.latex) && /00 50\.0%, 10 50\.0%/.test(a.info),
    'H on the top wire: 1/√2(|00⟩ + |10⟩), the size taken out, with the outcomes’ chances');
  const ph = mk(2, c => { c.setCell(0, 0, { gate: 'H' }); c.setCell(0, 1, { gate: 'H' }); c.setCell(1, 1, { gate: 'T' }); c.setCell(2, 0, { gate: 'S' }); });
  const b = circuitAmplitudes(ph);
  assert(/e\^\{i\\pi\/4\}\|01/.test(b.latex) && /\+ i\|10/.test(b.latex) && /e\^\{3i\\pi\/4\}\|11/.test(b.latex) && ok(ph, b.latex),
    'Phases as e^{iπk/d}, i and −');
  const hth = mk(1, c => { c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'T' }); c.setCell(2, 0, { gate: 'H' }); });
  const t = circuitAmplitudes(hth);
  assert(/\\frac\{2\+\\sqrt\{2\}\}\{4\}/.test(t.latex) && ok(hth, t.latex), 'H T H: exact (2 + √2)/4 parts, which Verify confirms');
  const xz = mk(1, c => { c.setCell(0, 0, { gate: 'X' }); c.setCell(1, 0, { gate: 'Z' }); });
  assert(circuitAmplitudes(xz).latex === '-|1\\rangle' && ok(xz, '-|1\\rangle'), 'One basis state with a sign: −|1⟩');
  const le = mk(2, c => { c.setCell(0, 0, { gate: 'H' }); c.tensorOrder = 'little-endian'; });
  assert(circuitAmplitudes(le).latex === '\\frac{1}{\\sqrt{2}}(|00\\rangle + |01\\rangle)', 'Top wire last: the top qubit is the last digit');
  const ry = mk(1, c => c.setCell(0, 0, { gate: 'RY', param: '0.3' }));
  assert(/0\.9888/.test(circuitAmplitudes(ry).latex) && /rounded/.test(circuitAmplitudes(ry).info), 'An angle with no exact form: decimals, and a note saying so');
  const open = mk(1, c => { c.setInput(0, 'open'); c.setCell(0, 0, { gate: 'H' }); });
  const m = mk(1, c => { c.setCell(0, 0, { gate: 'H' }); c.setCell(1, 0, { gate: 'measure' }); });
  assert(!circuitAmplitudes(open).latex && /every input/.test(circuitAmplitudes(open).info) && !circuitAmplitudes(m).latex && /mixture/.test(circuitAmplitudes(m).info),
    'None for an open input (an operator) or a measurement (a mixture), with the reason');
}

{
  log('\nPD: A spider’s phase on its rim');
  const sp = (type, label) => { const n = new DiagramNode(type, 0, 0); n.label = label; return n; };
  const ang = l => sp(NT.Z_SPIDER, l).phaseAngle();
  const near = (a, b) => a !== null && Math.abs(a - b) < 1e-9;
  assert(ang('') === null && ang('0') === null && ang('2π') === null && ang('α') === null && ang('α+π') === null,
    'No arc for phase 0 (however written) or a symbolic phase');
  assert(near(ang('π/4'), Math.PI / 4) && near(ang('π'), Math.PI) && near(ang('-π/2'), -Math.PI / 2) && near(ang('3π/2'), -Math.PI / 2)
    && near(sp(NT.X_SPIDER, '7π/4').phaseAngle(), -Math.PI / 4),
    'The arc runs to the phase in (−π, π]: 3π/2 and −π/2 sweep the same quarter, clockwise');
  assert(sp(NT.H_BOX, 'π/2').phaseAngle() === null && sp(NT.MORPHISM, 'π').phaseAngle() === null, 'Only Z and X spiders have a phase arc');
  assert(phaseColor(0) === 'hsl(0, 80%, 55%)' && phaseColor(Math.PI) === 'hsl(180, 80%, 55%)' && phaseColor(-Math.PI / 2) === 'hsl(270, 80%, 55%)',
    'Its color is the Amplitude Viewer’s hue for the phase');
  const up = o => screenPolar(o, 0, 0, Math.PI / 2, 1);
  const scr = (o, p) => ({ x: o.a * p.x + o.c * p.y, y: o.b * p.x + o.d * p.y });     // world → screen direction
  assert(['pqp', 'topdown', 'circuit', 'algebraic'].every(k => { const s = scr(ORIENTATIONS[k], up(ORIENTATIONS[k])); return Math.abs(s.x) < 1e-9 && Math.abs(s.y + 1) < 1e-9; }),
    'π/2 points up the screen in every view orientation');
  // the label for the pointer in screen direction (sx, sy) (y up), in view o
  const label = (o, sx, sy, fine) => { const p = screenPolar(ORIENTATIONS[o], 0, 0, Math.atan2(sy, sx), 10);
    return DiagramCanvas.prototype._phaseLabelAt.call({ orientation: ORIENTATIONS[o] }, { x: 0, y: 0 }, p.x, p.y, fine); };
  assert(label('pqp', 1, 0.1) === '' && label('pqp', 0.1, 1) === 'π/2' && label('pqp', -1, 0.05) === 'π' && label('pqp', -1, -0.05) === 'π'
    && label('pqp', 1, -1) === '-π/4' && label('circuit', 0.05, 1) === 'π/2',
    'Dragging the bead snaps to π/4, into (−π, π]: right is no label, up is π/2, left is π, lower right −π/4');
  assert(label('pqp', Math.cos(0.7), Math.sin(0.7), true) === '5π/24' && label('pqp', Math.cos(0.7), Math.sin(0.7)) === 'π/4',
    'Shift: finer, to π/24');
}

log('\n=== CORE: the playground (core/) and the Quantum Pictural Playground kept apart ===');
if (typeof process !== 'undefined' && process.versions && process.versions.node) {
  const { coreViolations } = await import('../core/tools/check-core.mjs');
  const v = coreViolations();
  assert(v.length === 0, `nothing under core/ imports from outside it (core/tools/check-core.mjs)${v.length ? `: ${v.slice(0, 3).map(x => `${x.file} → ${x.imports}`).join('; ')}` : ''}`);
}
{
  const Kinds = await import('../core/js/workbooks/DocumentKinds.js');
  const App = (await import('../core/js/App.js')).default;
  assert(Kinds.kinds().map(k => k.kind).join() === 'circuit,diagram,proof,sum' && App.workbookFormat === 'qpp-workbook',
    'the app registered its document kinds, in the order they open, and its workbook format');
  const W = await import('../core/js/workbooks/Workbook.js');
  assert(W.summaryText({ circuits: 1, diagrams: 2, proofs: 0, sums: 1 }) === '1 circuit · 2 diagrams · 1 mix/superposition', 'listings name the app’s kinds in its words');
  const G = await import('../core/js/exercises/Grader.js');
  assert(['choice', 'diagram', 'proof', 'goal', 'formula'].every(k => G.checkKinds().includes(k)), 'the core grades choices; the app registered its own kinds of check');
}

log('\n=== DC: Reading a diagram as a circuit ===');
{
  const snake = (box) => {
    const d = new DiagramDocument('snake');
    const cap = addN(d, NT.CAP, 100, 100), cup = addN(d, NT.CUP, 160, 260);
    if (box) { const f = addN(d, NT.MORPHISM, 120, 180, { label: box }); w(d, cup, 0, f, 0); w(d, f, 0, cap, 1); }
    else w(d, cup, 0, cap, 1);
    d.fitBends();
    return d;
  };
  const gates = c => c.columns.map(col => col.map(x => (x ? (x.gate === 'BOX' ? x.param : x.gate) : '')).join(',')).join(' | ');
  const sn = snake();
  const r = diagramToCircuit(sn);
  assert(r.circuit.nQubits === 3 && r.circuit.inputs.join() === 'open,0,0' && r.circuit.outputs.join() === '0,0,open',
    'A snake as drawn: its input, and a Bell pair from |00⟩; the cap post-selects ⟨00|, the third wire is the output');
  assert(gates(r.circuit) === ',H, | ,ctrl,X | ctrl,X, | H,,', `…H and CNOT make the pair, CNOT and H undo one (${gates(r.circuit)})`);
  const k = checkReading(sn, r);
  assert(k.status === 'ok' && Math.abs(C.abs(k.scalar) - 2) < 1e-9 && chanceText(k.chance.every) === '1/4', 'The diagram is 2 × the circuit, and post-selection works 1/4 of the time, whatever the input');
  const sf = snake('f'), rf = diagramToCircuit(sf), kf = checkReading(sf, rf);
  assert(rf.circuit.columns.some(c => c.some(x => x && x.gate === 'BOX' && x.param === 'f')) && kf.status === 'ok' && kf.symbols.includes('f'),
    'f on the middle leg is a named box on the Bell pair’s qubit, checked for random f');
  const t = diagramToCircuit(sf, { reading: 'taut' });
  assert(t.circuit.nQubits === 1 && gates(t.circuit) === 'fᵀ' && checkReading(sf, t).status === 'ok' && C.eq(checkReading(sf, t).scalar, C.ONE),
    'Pulled taut: one wire with fᵀ on it, exactly the diagram');
  const c = diagramToCircuit(sn, { reading: 'correct' }), kc = checkReading(sn, c);
  assert(c.circuit.outputs.join() === 'discard,discard,open' && c.circuit.columns.some(col => col.filter(x => x && x.gate === 'measure').length === 2),
    'Measure and correct: the cap’s two qubits are measured');
  assert(kc.status === 'ok' && kc.deterministic && chanceText(kc.chance.every) === '1', '…and the corrections make every outcome give the diagram: teleportation, no post-selection');
  const cf = diagramToCircuit(sf, { reading: 'correct' });
  assert(!cf.correct && cf.notes.some(n => /no Pauli gate, or one-qubit Clifford gate/.test(n)), 'With f between the cap and the output, no correction exists: the cap stays post-selected, and the note says why');
  const snakeWith = phase => { const d = new DiagramDocument('t'); const cp = addN(d, NT.CAP, 100, 100), cu = addN(d, NT.CUP, 160, 260), t = addN(d, NT.Z_SPIDER, 120, 180, { label: phase });
    w(d, cu, 0, t, 0); w(d, t, 0, cp, 1); d.fitBends(); return d; };
  const st = snakeWith('π/4'), ct = diagramToCircuit(st, { reading: 'correct' });
  assert(ct.correct && checkReading(st, ct).deterministic && ct.notes.some(n => /Clifford gate, controlled by the outcome/.test(n))
    && ct.circuit.columns.flat().some(x => x && (x.gate === 'S' || x.gate === 'Sdg')),
    'A T in the middle of the snake: no Pauli corrects it, but a Clifford gate does (T X T† is S X up to a phase), so every outcome is still corrected');
  const s8 = snakeWith('π/8'), c8 = diagramToCircuit(s8, { reading: 'correct' });
  assert(!c8.correct && c8.notes.some(n => /could not be corrected/.test(n)), 'With π/8 in the middle, not even a Clifford gate corrects it: the cap stays post-selected');
  const sh = new DiagramDocument('H'); const cap = addN(sh, NT.CAP, 100, 100), cup = addN(sh, NT.CUP, 160, 260), h = addN(sh, NT.HADAMARD, 120, 180);
  w(sh, cup, 0, h, 0); w(sh, h, 0, cap, 1); sh.fitBends();
  const ch = diagramToCircuit(sh, { reading: 'correct' });
  assert(checkReading(sh, ch).deterministic, 'An H in the middle is Clifford: its correction is found (X and Z swap roles)');
  const cn = new DiagramDocument('cnot'); const z = addN(cn, NT.Z_SPIDER, 100, 150, { inputs: 1, outputs: 2 }), x = addN(cn, NT.X_SPIDER, 170, 150, { inputs: 2, outputs: 1 });
  w(cn, z, 1, x, 0);
  const rc = diagramToCircuit(cn);
  assert(rc.circuit.nQubits === 3 && checkReading(cn, rc).status === 'ok', 'Spiders: a copy is a CNOT onto a new |0⟩, a merge a CNOT post-selected on ⟨0| — the ZX CNOT reads back');
  const big = new DiagramDocument('big'); addN(big, NT.MORPHISM, 100, 100, { label: 'g', inputs: 2, outputs: 2 });
  assert(/one wire/.test(diagramToCircuit(big).why), 'A box on two wires: not read yet, with the reason');
  const th = snake(); [...th.nodes.values()][0].thick = true;
  assert(/doubled/.test(diagramToCircuit(th).why), 'The doubled picture: not read yet');
  // the named box itself
  assert(boxName('f†').flip.v && !boxName('f†').flip.h && boxName('fᵀ').flip.h && boxName('U^\\dagger').text === 'U†' && gateText({ gate: 'BOX', param: 'g*' }) === 'g*',
    'A named box: †, ᵀ and * turn it; ^\\dagger is †');
  const nb = new CircuitDocument('nb', 1); nb.setCell(0, 0, { gate: 'BOX', param: 'f' }); nb.setCell(1, 0, { gate: 'BOX', param: 'f†' });
  assert(checkStep(nb.toIR(), circuitToIR({ nQubits: 1, inputs: ['open'], outputs: ['open'], columns: [[{ gate: 'BOX', param: 'f' }], [{ gate: 'BOX', param: 'f†' }]] }), '=').status === 'ok'
    && /f/.test(nb.generateDirac().latex), 'A circuit with named boxes has an IR (checked by random values) and a Dirac form');
  const cb = new CircuitDocument('cb', 2); cb.setCell(0, 0, { gate: 'ctrl' }); cb.setCell(0, 1, { gate: 'BOX', param: 'U' });
  assert(cb.toIR().diagnostics.some(d => /cannot be controlled/.test(d.message)), 'A controlled named box: an error, not a wrong matrix');
  // kept in step with the diagram, in the store
  const d = snake(); DocumentStore.add(d);
  const circ = circuitFromDiagram(d);
  assert(circ.fromDiagram === d.id && circ.nQubits === 3 && /diagram = 2 × circuit/.test(readingText(circ.readingInfo, circ)), `The reading is a circuit of the workbook, and says what it means (${readingText(circ.readingInfo, circ)})`);
  setReading(circ, 'taut');
  assert(circ.nQubits === 1 && circ.reading === 'taut', 'Choosing “pulled taut” reads it again');
  const wb = captureWorkbook({ name: 'r' }, null);
  const { idMap } = openWorkbookDocuments(wb);
  const back = DocumentStore.get(idMap.get(circ.id));
  assert(back && back.fromDiagram === idMap.get(d.id) && back.reading === 'taut', 'A workbook keeps the reading and its diagram');
  const copy = copyReading(back);
  assert(!copy.fromDiagram && copy.nQubits === back.nQubits, 'Copy to edit: an ordinary circuit');
  DocumentStore.clear();
}

{
  log('\nTA: A box as a tensor, an axis per leg');
  const d = new DiagramDocument('t');
  const c = addN(d, NT.Z_SPIDER, 100, 200, { inputs: 1, outputs: 2 }), t = addN(d, NT.X_SPIDER, 160, 200, { inputs: 2, outputs: 1 });
  w(d, c, 1, t, 0);
  const sj = subjectOf(d, { nodeIds: [c.id, t.id] });
  const legs = legsOf(sj.ir);
  assert(legs.map(l => l.name).join(',') === 'out 1,out 2,in 1,in 2' && new Set(legs.map(l => l.color)).size === 4,
    'CNOT has four legs, outputs then inputs left to right, each in its own color');
  assert(legs[0].port && legs[0].port.nodeId === c.id && legs[0].port.dir === 'out' && legs[1].port.nodeId === t.id && legs[2].port.nodeId === c.id && legs[3].port.nodeId === t.id && legs[3].port.port === 1,
    'Each leg knows its port in the diagram, even for a selection (worked out on a copy)');
  const { tensor: T } = evaluateDiagram(sj.ir);
  const all = [0, 1].flatMap(a => [0, 1].flatMap(b => [0, 1].flatMap(x => [0, 1].map(y => [a, b, x, y]))));
  assert(all.every(idx => { const { row, col } = rowCol(2, 2, idx); return row === 2 * idx[0] + idx[1] && col === 2 * idx[2] + idx[3] && entryAt(T, 2, 2, idx) === T.get(row, col); }),
    'An entry’s multi-index: the output legs’ digits are its row, the input legs’ its column (first leg first)');
  assert(all.filter(idx => Math.abs(entryAt(T, 2, 2, idx)[0]) > 1e-9).map(i => i.join('')).sort().join() === '0000,0101,1011,1110',
    'CNOT’s nonzero entries sit where the output digits are (control, target ⊕ control) of the input digits');
  const ket = addN(d, NT.X_SPIDER, 300, 200, { inputs: 0, outputs: 1 });
  const kl = legsOf(subjectOf(d, { nodeIds: [ket.id] }).ir);
  assert(kl.length === 1 && kl[0].dir === 'out', 'A ket: one leg (0 in, 1 out), so an array with one axis, of length 2');
}

{
  log('\nRW: Rewrites for PQS-style proofs (bent wires, unfusing)');
  const apply = (d, ids, id) => { const r = rulesFor(d, ids).find(x => x.id === id); return r ? applyRewrite(d, r) : { ok: false, why: 'does not apply' }; };
  const kinds = d => [...d.nodes.values()].map(n => n.type.key).sort().join(',');
  // (id) with both legs outputs: a cup
  const d1 = new DiagramDocument('id'); const z1 = addN(d1, NT.Z_SPIDER, 100, 150, { inputs: 0, outputs: 2 });
  const a1 = addN(d1, NT.IDENTITY, 80, 80), b1 = addN(d1, NT.IDENTITY, 120, 80); w(d1, z1, 0, a1, 0); w(d1, z1, 1, b1, 0);
  const r1 = apply(d1, [z1.id], 'identity');
  assert(r1.ok && r1.relation === '=' && kinds(d1) === 'cup,identity,identity', 'Remove identity: a phase-free spider with both legs outputs is a cup (PQS Remark 3.2.2)');
  const d1b = new DiagramDocument('idx'); const x1 = addN(d1b, NT.X_SPIDER, 100, 150, { inputs: 2, outputs: 0 });
  assert(apply(d1b, [x1.id], 'identity').ok && kinds(d1b) === 'cap', '…and an X spider with both legs inputs is a cap');
  // fuse through a cap
  const d2 = new DiagramDocument('fuse'); const p = addN(d2, NT.Z_SPIDER, 80, 150, { label: 'α' }), q = addN(d2, NT.Z_SPIDER, 140, 150, { label: 'β' });
  const cap = addN(d2, NT.CAP, 110, 100); w(d2, p, 0, cap, 0); w(d2, q, 0, cap, 1); d2.fitBends();
  // (an unrelated cup elsewhere is not between them)
  const e1 = addN(d2, NT.IDENTITY, 300, 80), e2 = addN(d2, NT.IDENTITY, 340, 80), cu2 = addN(d2, NT.CUP, 320, 160); w(d2, cu2, 0, e1, 0); w(d2, cu2, 1, e2, 0);
  const plain = new DiagramDocument('plain'); const pp = addN(plain, NT.Z_SPIDER, 80, 150), qq = addN(plain, NT.Z_SPIDER, 80, 80), cu3 = addN(plain, NT.CUP, 200, 160);
  const g1 = addN(plain, NT.IDENTITY, 180, 80), g2 = addN(plain, NT.IDENTITY, 220, 80); w(plain, pp, 0, qq, 0); w(plain, cu3, 0, g1, 0); w(plain, cu3, 1, g2, 0);
  assert(apply(plain, [pp.id, qq.id], 'fuse').ok, 'A cup elsewhere in the diagram does not get in the way of an ordinary fusion');
  const r2 = apply(d2, [p.id], 'fuse');
  const f2 = [...d2.nodes.values()].filter(n => n.type.key === 'z-spider');
  assert(r2.ok && f2.length === 1 && [...d2.nodes.values()].filter(n => n.type.key === 'cap').length === 0 && f2[0].inputs === 2 && f2[0].outputs === 0 && /α/.test(f2[0].label) && /β/.test(f2[0].label),
    'Fuse spiders: two Z spiders joined through a cap are one, with both phases');
  // π-copy through a bent X(π)
  const d3 = new DiagramDocument('pi'); const s3 = addN(d3, NT.Z_SPIDER, 100, 200, { label: 'α', inputs: 1, outputs: 2 });
  const x3 = addN(d3, NT.X_SPIDER, 130, 120, { label: 'π', inputs: 2, outputs: 0 }), o3 = addN(d3, NT.IDENTITY, 160, 200);
  const t3 = addN(d3, NT.IDENTITY, 70, 100);
  w(d3, s3, 1, x3, 0); w(d3, o3, 0, x3, 1); w(d3, s3, 0, t3, 0);
  const r3 = apply(d3, [x3.id, s3.id], 'picopy');
  assert(r3.ok && kinds(d3).split(',').includes('cap') && [...d3.nodes.values()].some(n => n.type.key === 'z-spider' && n.label === '-α'),
    'π-copy: an X(π) with both legs inputs copies through Z(α), which becomes Z(−α); the wire stays bent, a cap');
  // unfuse the phase
  const d4 = new DiagramDocument('un'); const z4 = addN(d4, NT.Z_SPIDER, 100, 150, { label: 'π/4' });
  const r4 = apply(d4, [z4.id], 'unfuse-phase');
  assert(r4.ok && r4.relation === '=' && [...d4.nodes.values()].filter(n => n.type.key === 'z-spider').map(n => n.label || '0').sort().join() === '0,π/4',
    'Unfuse the phase: Z(π/4) is a phase-free Z spider joined to a one-legged Z(π/4) (sp backwards)');
  // unfuse legs
  const d5 = new DiagramDocument('legs'); const z5 = addN(d5, NT.X_SPIDER, 100, 150, { label: 'π/2', inputs: 1, outputs: 3 });
  const ws5 = [0, 1, 2].map(i => { const n = addN(d5, NT.IDENTITY, 60 + 40 * i, 80); w(d5, z5, i, n, 0); return n; });
  const r5 = apply(d5, [z5.id, ws5[1].id, ws5[2].id], 'unfuse-legs');
  const sp5 = [...d5.nodes.values()].filter(n => n.type.key === 'x-spider');
  assert(r5.ok && r5.relation === '=' && sp5.length === 2 && sp5.some(n => n.label === 'π/2' && n.inputs + n.outputs === 3) && sp5.some(n => !n.label && n.inputs + n.outputs === 3),
    'Unfuse these legs: two of the spider’s legs move onto a new phase-free spider, joined to it by one wire');
  const d6 = new DiagramDocument('one'); const z6 = addN(d6, NT.Z_SPIDER, 100, 150), n6 = addN(d6, NT.IDENTITY, 100, 80); w(d6, z6, 0, n6, 0);
  assert(apply(d6, [z6.id, n6.id], 'unfuse-legs').ok && [...d6.nodes.values()].filter(n => n.type.key === 'z-spider').length === 2,
    '…and with one leg, an identity spider is put on it ((id) backwards)');
  assert(ruleById('unfuse-phase').pqs === 'sp' && ruleById('unfuse-legs').pqs === 'sp' && ruleById('copy').pqs === 'sc',
    'The Rule Reference lists both unfusings under (sp), and the copy rule under (sc)');
}

{
  log('\nBV: Measurement outcomes as phases (for all a ∈ {0, 1})');
  assert(phaseWith('aπ', { a: '1' }) === 'π' && phaseWith('aπ', { a: '0' }) === '' && phaseWith('aπ/2', { a: '1' }) === 'π/2'
    && phaseWith('aπ+bπ', { a: '1', b: '1' }) === '' && phaseWith('-aπ+α', { a: '1' }) === 'α+π',
    'aπ with a = 1 is π, with a = 0 nothing; aπ/2, aπ + bπ and aπ + α work out the same way');
  assert(phaseWith('α', { a: '1' }) === 'α' && phaseWith('π/4', { a: '0' }) === 'π/4', 'Phases without the variable are left as they are');
  // a proof that holds only because a is 0 or 1: X(aπ) twice is the identity, for every a ∈ {0, 1}; not for a random real a
  const p = DocumentStore.add(new ProofDocument('outcome'));
  p.addEmptyStep(); const d0 = p.steps[0].diagram;
  const x1 = addN(d0, NT.X_SPIDER, 100, 200, { label: 'aπ' }), x2 = addN(d0, NT.X_SPIDER, 100, 120, { label: 'aπ' });
  w(d0, x1, 0, x2, 0);
  p.addEmptyStep(); addN(p.steps[1].diagram, NT.IDENTITY, 100, 160); p.steps[1].relation = '=';
  const without = p.checkStep(1);
  p.setForAll(['a']);
  const withA = p.checkStep(1);
  assert(without.status !== 'ok' && withA.status === 'ok' && /every value of a/.test(withA.hint),
    'X(aπ) X(aπ) = 1 fails for a random phase, and holds for every a ∈ {0, 1} once a is a for-all variable');
  DocumentStore.clear();
}

{
  log('\nPT: Partial traces in the Dirac Formula Editor');
  const ev = latex => evalDirac(parseDirac(latex));
  const I2 = Tensor.identity(2);
  const X = Tensor.fromRows([[[0, 0], [1, 0]], [[1, 0], [0, 0]]]);
  assert(Tensor.equal(ev('\\mathrm{Tr}_{2}(\\mathrm{SWAP})'), I2, 1e-9) && Tensor.equal(ev('\\mathrm{Tr}_{1}(\\mathrm{SWAP})'), I2, 1e-9),
    'Tr₂(SWAP) = 1: a swap with one wire fed back is a plain wire (yanking, PQS §2.1.7)');
  assert(Tensor.equal(ev('\\mathrm{Tr}_1(\\mathrm{CNOT})'), Tensor.add(I2, X), 1e-9) && Tensor.equal(ev('\\mathrm{Tr}_{2}(\\mathrm{CNOT})'), Tensor.scale([2, 0], Tensor.fromRows([[[1, 0], [0, 0]], [[0, 0], [0, 0]]])), 1e-9),
    'Tr₁(CNOT) = 1 + X and Tr₂(CNOT) = 2|0⟩⟨0|: each wire of CNOT fed back');
  const full = ev('\\mathrm{Tr}_{1,2}(\\mathrm{SWAP})');
  assert(full.rows === 1 && Math.abs(full.get(0, 0)[0] - 2) < 1e-9, 'Tr_{1,2} traces both wires: tr(SWAP) = 2');
  let threw = false; try { ev('\\mathrm{Tr}_{3}(\\mathrm{CNOT})'); } catch (e) { threw = /input wire/.test(e.message); }
  assert(threw, 'A wire the matrix does not have is an error that says how many it has');
}

{
  log('\nWL: Wire labels');
  const d = new DiagramDocument('wl'); const a = addN(d, NT.MORPHISM, 100, 200, { label: 'f' }), b = addN(d, NT.MORPHISM, 100, 100, { label: 'g' });
  w(d, a, 0, b, 0); d.wires[0].label = 'x';
  const back = DiagramDocument.fromJSON(JSON.parse(JSON.stringify(d.toJSON())));
  const clone = d.cloneKeepingIds();
  assert(back.wires[0].label === 'x' && clone.wires[0].label === 'x', 'A wire’s name survives saving, copying and undo snapshots');
  const plain = new DiagramDocument('p'); const a2 = addN(plain, NT.MORPHISM, 100, 200, { label: 'f' }), b2 = addN(plain, NT.MORPHISM, 100, 100, { label: 'g' }); w(plain, a2, 0, b2, 0);
  assert(checkStep(d.toIR(), plain.toIR(), '=').status === 'ok', 'It is not part of the maths: a named wire is the same diagram');
}

{
  log('\nFU: A formula check that asks for a partial trace');
  DocumentStore.clear();
  const d = DocumentStore.create('diagram', 'sw'); const sw = addN(d, NT.SWAP, 100, 150);
  const ok = (text, uses) => gradeExercise([{ kind: 'formula', doc: 'sw', uses }], { store: DocumentStore, formulas: [{ docId: d.id, text }] }).passed === 1;
  assert(ok('\\mathrm{SWAP}', ['SWAP']) && !ok('\\mathrm{SWAP}', ['Tr']) && ok('\\mathrm{SWAP}'),
    'uses: [\'Tr\'] turns down a formula with no partial trace, even a right one; without it, any right formula passes');
  DocumentStore.clear();
}

{
  log('\nOR: Rewrites with measurement outcomes (aπ, a ∈ {0, 1})');
  DocumentStore.clear();
  setProofLookup(id => DocumentStore.get(id));
  const p = DocumentStore.add(new ProofDocument('outcomes'));
  p.setForAll(['a']);
  p.addEmptyStep(); const d = p.steps[0].diagram;
  const z1 = addN(d, NT.Z_SPIDER, 100, 220, { label: 'aπ' }), z2 = addN(d, NT.Z_SPIDER, 100, 140, { label: 'aπ' }); w(d, z1, 0, z2, 0);
  const fr = rulesFor(d, [z1.id, z2.id]).find(r => r.id === 'fuse'), fres = applyRewrite(d, fr);
  const fz = [...d.nodes.values()].filter(n => n.type.key === 'z-spider');
  assert(fres.ok && fz.length === 1 && !fz[0].label, 'Fusing Z(aπ) with Z(aπ) gives Z(0): 2aπ = 0, since a is 0 or 1');
  p.addEmptyStep(); const e = p.steps[1].diagram;
  const s = addN(e, NT.Z_SPIDER, 100, 140, { label: 'π/4', inputs: 1, outputs: 1 }), x = addN(e, NT.X_SPIDER, 100, 220, { label: 'aπ' });
  w(e, x, 0, s, 0);
  const pr = rulesFor(e, [x.id, s.id]).find(r => r.id === 'picopy');
  const pres = pr && applyRewrite(e, pr);
  const zs = [...e.nodes.values()].find(n => n.type.key === 'z-spider'), xs = [...e.nodes.values()].filter(n => n.type.key === 'x-spider');
  assert(pres && pres.ok && zs.label === '-aπ/2+π/4' && xs.length === 1 && xs[0].label === 'aπ',
    'π-copy of X(aπ) through Z(π/4): Z(π/4 − aπ/2), as PQS writes it, with X(aπ) on the other leg — checked for a = 0 and a = 1');
  const q = DocumentStore.add(new ProofDocument('no outcomes')); q.addEmptyStep(); const f = q.steps[0].diagram;
  const s2 = addN(f, NT.Z_SPIDER, 100, 140, { label: 'π/4' }), x2 = addN(f, NT.X_SPIDER, 100, 220, { label: 'aπ' }); w(f, x2, 0, s2, 0);
  assert(!rulesFor(f, [x2.id, s2.id]).some(r => r.id === 'picopy'), 'Without a as a for-all variable, X(aπ) is an arbitrary phase, and π-copy does not apply');
  setProofLookup(() => null);
  DocumentStore.clear();
}

// === Summary ===
log(`\n${'='.repeat(40)}`);
log(`${passed} passed, ${failed} failed`, failed ? 'fail' : 'pass');

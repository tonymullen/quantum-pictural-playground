/**
 * SyncController — Manages the sync state between a diagram document
 * and a Dirac expression.
 *
 * States: 'synced' | 'stale-diagram' | 'stale-dirac' | 'not-equivalent' | 'unavailable'
 *
 * Sync semantics (from spec):
 *   - Explicit or debounced, never per-keystroke rewriting.
 *   - Never silently overwrite student-authored content.
 *   - Generated content is marked as generated.
 *   - A sync action is a single undoable step.
 */
import Config from './Config.js';
import diagramToIR from './DiagramToIR.js';
import contractIR from './ContractIR.js';
import diagramToDirac from './DiagramToDirac.js';
import { verify, verifyStatusDisplay } from './Verify.js';
import parseDirac, { ParseError } from './DiracParser.js';
import evalDirac, { DiracEvalError, evalProcess } from './DiracEval.js';
import { evaluateDiagram } from './ProcessDirac.js';
import C from './Complex.js';
import { seededRandom, diagramSymbols, evaluateWithRandomSymbols, symbolValues } from './ProofCheck.js';

/**
 * @typedef {'synced'|'stale-diagram'|'stale-dirac'|'not-equivalent'|'unavailable'} SyncState
 */

/** IR for any linked document (diagram, circuit, …). */
const docToIR = doc => (typeof doc.toIR === 'function' ? doc.toIR() : diagramToIR(doc));

export default class SyncController {
  /**
   * @param {{ onChange: Function, offChange: Function, toIR?: Function,
   *           generateDirac?: Function }} doc — a diagram or circuit document
   */
  constructor(doc) {
    this.doc = doc;
    this.diracLatex = '';         // current Dirac-side LaTeX
    this.diracAuthored = false;   // true if student has edited the Dirac text
    this.diracGenerated = false;  // true if current text was auto-generated
    this.state = 'unavailable';
    this.lastVerifyResult = null;
    this.lastIR = null;

    /** @type {Set<Function>} */
    this._listeners = new Set();
    this._debounceTimer = null;

    // Subscribe to diagram changes
    this._onDocChange = () => this._onDiagramChanged();
    this.doc.onChange(this._onDocChange);
  }

  /**
   * Verify `latex` against `doc` once, as the Dirac editor's Verify would
   * (used by the exercise grader). `exact` is true only for equality on the
   * nose, not up to a number.
   * @returns {{ status: string, hint?: string, scalar?: object, exact: boolean }}
   */
  static check(doc, latex) {
    const sc = new SyncController(doc);
    try {
      sc.diracLatex = latex;
      sc.verifyNow();
      const r = sc.lastVerifyResult || { status: 'unavailable', hint: 'Nothing to check' };
      const exact = r.status === 'equivalent' && (!r.scalar || C.eq(r.scalar, C.ONE, Config.numericTolerance));
      return { ...r, exact };
    } finally { sc.destroy(); }
  }

  /** Subscribe to sync-state changes. */
  onStateChange(fn) { this._listeners.add(fn); }
  offStateChange(fn) { this._listeners.delete(fn); }
  _notify() { for (const fn of this._listeners) fn(this); }

  /** Switch to a different diagram document. */
  setDocument(doc) {
    this.doc.offChange(this._onDocChange);
    this.doc = doc;
    this.doc.onChange(this._onDocChange);
    this.state = 'unavailable';
    this.lastVerifyResult = null;
    this._notify();
  }

  /** Called when the diagram side changes. */
  _onDiagramChanged() {
    // Any previous result is now outdated (including "unavailable" ones)
    if (this.lastVerifyResult || this.state === 'synced' || this.state === 'not-equivalent') {
      this.state = 'stale-diagram';
      this._notify();
    }
    // Debounced auto-verify
    clearTimeout(this._debounceTimer);
    this._debounceTimer = setTimeout(() => this.verifyNow(), Config.debounceMs);
  }

  /** Called when the Dirac side changes (from the editor). */
  onDiracChanged(latex, authored = true) {
    this.diracLatex = latex;
    if (authored) {
      this.diracAuthored = true;
      this.diracGenerated = false;
    }
    // Any previous result is now outdated (including "unavailable" ones)
    if (this.lastVerifyResult || this.state === 'synced' || this.state === 'not-equivalent') {
      this.state = 'stale-dirac';
      this._notify();
    }
    clearTimeout(this._debounceTimer);
    this._debounceTimer = setTimeout(() => this.verifyNow(), Config.debounceMs);
  }

  /**
   * Run verification now.
   * Builds IR from diagram, evaluates tensor (if possible),
   * compares against the Dirac tensor (when available).
   */
  verifyNow() {
    clearTimeout(this._debounceTimer);

    // Build IR from diagram
    const ir = docToIR(this.doc);
    this.lastIR = ir;

    if (!ir.isValid) {
      this.state = 'unavailable';
      this.lastVerifyResult = {
        status: 'unavailable',
        hint: 'Diagram has errors: ' + ir.diagnostics.filter(d => d.severity === 'error').map(d => d.message).join('; ')
      };
      this._notify();
      return;
    }

    // Contract diagram to tensor
    // (summing over any Σ indices; a doubled diagram gives its process in the doubled picture)
    const { tensor: diagTensor, symbolic, reason } = evaluateDiagram(ir);

    if (!diagTensor && symbolic) {
      // Boxes, states or phases named by symbols (f, ψ, α): check by random substitution
      this._verifySymbolic(ir);
      this._notify();
      return;
    }
    if (!diagTensor) {
      this.state = 'unavailable';
      this.lastVerifyResult = { status: 'unavailable', hint: reason || 'Could not evaluate diagram' };
      this._notify();
      return;
    }

    this.lastDiagramTensor = diagTensor;

    if (!this.diracLatex) {
      this.state = 'unavailable';
      this.lastVerifyResult = {
        status: 'unavailable',
        hint: 'Enter a Dirac expression to verify against the diagram, or click Generate'
      };
      this._notify();
      return;
    }

    // Parse and evaluate the Dirac expression
    let diracTensor = null;
    try {
      const ast = parseDirac(this.diracLatex);
      if (ir.doubled && ir.boundaryKinds) {
        // A quantum process: familiar (ρ ↦ …, a density operator) or PQP (doubled) notation
        const r = evalProcess(ast, ir.boundaryKinds);
        diracTensor = r.tensor;
        if (r.leak) {
          this.state = 'not-equivalent';
          this.lastVerifyResult = { status: 'not-equivalent', hint: r.hint };
          this._notify();
          return;
        }
      } else if (ast.type === 'map') {
        throw new DiracEvalError('ρ ↦ … describes a quantum process, but this diagram is a linear map (no thick wires) — write it as an operator');
      } else diracTensor = evalDirac(ast);
    } catch (e) {
      if (e instanceof ParseError) {
        this.state = 'unavailable';
        this.lastVerifyResult = {
          status: 'unavailable',
          hint: `Parse error at position ${e.pos}: ${e.message}`
        };
        this._notify();
        return;
      }
      // Concrete but ill-typed expression (e.g. dimension mismatch)
      this.state = e instanceof DiracEvalError ? 'not-equivalent' : 'unavailable';
      this.lastVerifyResult = e instanceof DiracEvalError
        ? { status: 'not-equivalent', hint: e.message }
        : { status: 'unavailable', hint: `Error: ${e.message}` };
      this._notify();
      return;
    }

    if (!diracTensor) {
      this.state = 'unavailable';
      this.lastVerifyResult = {
        status: 'unavailable',
        hint: 'Expression contains symbolic operators that cannot be evaluated numerically'
      };
      this._notify();
      return;
    }

    // Compare diagram tensor vs Dirac tensor
    this.lastVerifyResult = verify(diagTensor, diracTensor);
    this.state = this.lastVerifyResult.status === 'equivalent' ? 'synced' : 'not-equivalent';
    this._notify();
  }

  /**
   * Verify against a diagram with symbols, as the proof checker does: each
   * symbol gets a random value, the same in the diagram and the formula, and
   * the comparison is repeated with fresh values. A pass on every trial means
   * they agree as functions of the symbols (with overwhelming probability);
   * one failure is a definite counterexample.
   */
  _verifySymbolic(ir, trials = 3) {
    const set = (state, hint, extra = {}) => {
      this.state = state;
      this.lastVerifyResult = { status: state === 'synced' ? 'equivalent' : state, hint, ...extra };
    };
    this.lastDiagramTensor = null;
    if (!this.diracLatex) {
      set('unavailable', 'Enter a Dirac expression to verify against the diagram, or click Generate');
      return;
    }
    let ast;
    try { ast = parseDirac(this.diracLatex); }
    catch (e) {
      if (e instanceof ParseError) { set('unavailable', `Parse error at position ${e.pos}: ${e.message}`); return; }
      throw e;
    }
    const names = diagramSymbols(ir);
    const rand = seededRandom(12345);
    let first = null;
    for (let k = 0; k < trials; k++) {
      const values = new Map();
      const d = evaluateWithRandomSymbols(ir, values, rand);
      if (!d.tensor) { set('unavailable', d.reason || 'Could not evaluate diagram'); return; }
      const symbols = symbolValues(values);
      let t;
      try {
        if (ir.doubled && ir.boundaryKinds) {
          const r = evalProcess(ast, ir.boundaryKinds, { symbols });
          if (r.leak) { set('not-equivalent', r.hint); return; }
          t = r.tensor;
        } else if (ast.type === 'map') {
          throw new DiracEvalError('ρ ↦ … describes a quantum process, but this diagram is a linear map (no thick wires) — write it as an operator');
        } else t = evalDirac(ast, { symbols });
      } catch (e) {
        if (e instanceof DiracEvalError) { set('not-equivalent', e.message); return; }
        set('unavailable', `Error: ${e.message}`); return;
      }
      if (!t) {
        const absent = [...symbols.missing];
        set('unavailable', absent.length
          ? `The formula uses ${absent.join(', ')}, which ${absent.length === 1 ? 'is' : 'are'} not in the diagram, so there is nothing to check ${absent.length === 1 ? 'it' : 'them'} against`
          : 'Expression contains symbolic operators that cannot be evaluated numerically');
        return;
      }
      const r = verify(d.tensor, t);
      if (r.status !== 'equivalent') {
        set('not-equivalent', r.hint && r.hint.startsWith('Shape') ? r.hint
          : `Not equal (a random choice of ${names.join(', ')} tells them apart)`);
        return;
      }
      if (!first) first = r;
      else if (!C.eq(first.scalar, r.scalar, Config.numericTolerance)) {
        // (Two numbers always differ by a factor, so for a scalar diagram just say they differ.)
        const scalarDiagram = d.tensor.rows === 1 && d.tensor.cols === 1;
        set('not-equivalent', scalarDiagram
          ? `Not equal (a random choice of ${names.join(', ')} tells them apart)`
          : `They differ by a factor that depends on ${names.join(', ')}, so they are not equal even up to a number`);
        return;
      }
    }
    const how = `for random values of ${names.join(', ')} (${trials} checks)`;
    const exact = C.eq(first.scalar, C.ONE, Config.numericTolerance);
    set('synced', exact ? `Equal ${how}` : `${first.hint} ${how}`, { scalar: first.scalar, symbols: names });
  }

  /**
   * Generate a Dirac expression from the current diagram.
   * Returns the generation result and updates the sync state.
   */
  generateDirac() {
    const result = typeof this.doc.generateDirac === 'function'
      ? this.doc.generateDirac() : diagramToDirac(this.doc);
    this.lastGenerateResult = result;
    if (result.tensor) this.lastDiagramTensor = result.tensor;
    this.lastIR = result.ir;
    return result;
  }

  /** Get display info for the current state. */
  getStatusDisplay() {
    // Stale states take precedence over the (now outdated) last result
    if (this.state === 'stale-diagram')
      return { icon: '⟳', cls: 'verify-stale', text: 'Diagram changed — re-checking…' };
    if (this.state === 'stale-dirac')
      return { icon: '⟳', cls: 'verify-stale', text: 'Expression changed — re-checking…' };
    if (this.lastVerifyResult) {
      return verifyStatusDisplay(this.lastVerifyResult);
    }
    switch (this.state) {
      case 'synced':
        return { icon: '✓', cls: 'verify-ok', text: 'Synced' };
      case 'not-equivalent':
        return { icon: '✗', cls: 'verify-fail', text: 'Not equivalent' };
      default:
        return { icon: '—', cls: 'verify-unknown', text: 'No expression to verify' };
    }
  }

  destroy() {
    this.doc.offChange(this._onDocChange);
    clearTimeout(this._debounceTimer);
  }
}

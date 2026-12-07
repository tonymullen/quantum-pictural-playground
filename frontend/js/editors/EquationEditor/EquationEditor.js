/**
 * EquationEditor — Compose and check diagrammatic proofs.
 *
 *   ┌ doc bar: proof · ＋ New · ＋ Step · Insert… · 🗑 · step inspector ┐
 *   │ strip:  [D₁] ≈✓ [D₂] =✓ [D₃] …         (click a step to edit it) │
 *     (drag a step left or right to move it; Alt+← / → moves the selected one)
 *   │ embedded Diagram Editor for the selected step                     │
 *   └ summary: D₁ ≈ D₃ ✓                                                ┘
 *
 * Steps are copies (never live links): "＋ Step" duplicates the selected
 * step — the usual way to make the next step of a proof — and "Insert…"
 * copies in a diagram (or a circuit's generated diagram) from elsewhere.
 * Each step is checked against the previous one as soon as either changes
 * (ProofCheck: exact, or by random substitution for symbolic f, ψ, α).
 *
 * Beyond a chain of equations (ProofDocument): the form of proof (equation,
 * contradiction, cases, witness) and a strict switch (every step a rule of
 * every process theory, checked picture for picture); hypotheses H₁ … used
 * as rules on a selection (Use →, ←); premises a contradiction ends in;
 * lines L₁, L₂ … (a chain each, or one that follows from another line or
 * proof); and the rule box names a rule from the Rule Reference (📖).
 * What the tools do to a step is recorded on it (its ops), so a strict
 * proof can replay it.
 */
import { renameButton, renameInPlace, renameBlockedBy } from '../../ui/InlineRename.js';
import { namesUsedBy } from '../../core/ExerciseGrader.js';
import Session from '../../workbooks/WorkbookSession.js';
import ProofDocument, { ASSUMPTIONS, FORMS } from './ProofDocument.js';
import { RULES, ruleById, strictAllows } from '../../core/RuleBook.js';
import { applyEquation, equationsOf, equationKey } from './ProofLogic.js';
import DocumentStore from '../DocumentStore.js';
import DiagramEditor from '../DiagramEditor/DiagramEditor.js';
import DiagramNode, { NODE_TYPES, uprightText } from '../DiagramEditor/DiagramNode.js';
import DiagramWire from '../DiagramEditor/DiagramWire.js';
import DiagramDocument from '../DiagramEditor/DiagramDocument.js';
import { drawSigma } from '../DiagramEditor/DiagramCanvas.js';
import { derivedDiagram } from '../CircuitEditor/CircuitDiagramLink.js';
import { orient } from '../../core/FlowDirection.js';
import { rulesFor, applyRewrite, setProofLookup } from '../DiagramEditor/Rewrites.js';
import { exportButton } from '../../export/ExportHub.js';
import { proofSource } from '../../export/Sources.js';

const SUB = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
const THUMB_W = 112, THUMB_H = 78;

// a step's rewrites are checked under its proof's assumptions ("V unitary")
setProofLookup(id => DocumentStore.get(id));

export default class EquationEditor {
  static get typeName() { return 'Proof Editor'; }
  /** Its panel's ▴ folds the tools away (css/layout.css: .tools-folded). */
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.container = containerEl;
    this.selected = 0;
    this.el = document.createElement('div');
    this.el.className = 'equation-editor';
    this.container.appendChild(this.el);

    this._buildDocBar();
    this.assumeEl = document.createElement('div');
    this.assumeEl.className = 'equation-assumptions';
    this.el.appendChild(this.assumeEl);
    this.givenEl = document.createElement('div');
    this.givenEl.className = 'equation-given';
    this.el.appendChild(this.givenEl);
    this.partsEl = document.createElement('div');
    this.partsEl.className = 'equation-parts';
    this.el.appendChild(this.partsEl);
    // a rule picked in the Rule Reference names the open step's rule
    this._onRulePick = e => {
      const i = this.selected, st = this.proof && this.proof.steps[i];
      if (!st || i < 1 || this.proof.isLocked(i)) return;
      this.proof.setNote(i, e.detail.name);
    };
    window.addEventListener('qpp:rule-pick', this._onRulePick);
    this._onStepAsk = () => this._announceStep();
    window.addEventListener('qpp:proof-step-ask', this._onStepAsk);
    this.stripEl = document.createElement('div');
    this.stripEl.className = 'equation-strip';
    this.stripEl.tabIndex = 0;
    this.stripEl.addEventListener('keydown', e => this._onStripKey(e));
    window.addEventListener('pointermove', this._stepMM = e => this._onStepDragMove(e));
    window.addEventListener('pointerup', this._stepMU = () => this._onStepDragEnd()); window.addEventListener('pointercancel', this._stepMU);
    this.el.appendChild(this.stripEl);

    this.editorWrap = document.createElement('div');
    this.editorWrap.className = 'equation-step-editor';
    this.el.appendChild(this.editorWrap);

    this.summaryEl = document.createElement('div');
    this.summaryEl.className = 'equation-summary';
    this.el.appendChild(this.summaryEl);

    let proof = (st.proofId && DocumentStore.get(st.proofId)) || DocumentStore.list('proof')[0];
    if (!proof) proof = this._createEmptyProof();
    this._onProofChange = () => this._scheduleRender();
    this._setProof(proof);
    if (Number.isInteger(st.selected)) { this.selected = st.selected; this.render(); }

    this._onStoreChange = () => { this._refreshProofSelect(); this._refreshInsertSelect(); };
    DocumentStore.onListChange(this._onStoreChange);
    // whether ✎ is allowed depends on the open workbook (an exercise's documents keep their names)
    this._onSessionRename = () => this._refreshRenameBtn();
    Session.onChange(this._onSessionRename);
  }

  /** The open step, for the Rule Reference's "Use for Dₖ". */
  _announceStep() {
    const p = this.proof, i = this.selected;
    window.dispatchEvent(new CustomEvent('qpp:proof-step', { detail: p ? {
      proofName: p.name, step: `D${SUB(i + 1)}`, editable: i >= 1 && !!p.steps[i] && !p.isLocked(i) } : null }));
  }

  /* ---------------- Documents ---------------- */

  /** Panel state for workbooks. */
  getState() { return { proofId: this.proof && this.proof.id, selected: this.selected }; }

  _createEmptyProof() {
    const p = DocumentStore.add(new ProofDocument(`Proof ${DocumentStore.list('proof').length + 1}`));
    p.addEmptyStep();
    p._undoStack = [];
    return p;
  }

  _setProof(proof) {
    if (this.proof) this.proof.offChange(this._onProofChange);
    this.proof = proof;
    this.editing = null;
    this.proof.onChange(this._onProofChange);
    this.selected = proof.steps.length - 1;   // continue from the end of the proof
    this._refreshProofSelect();
    this._refreshInsertSelect();
    this.render();
  }

  _newProof() { this._setProof(this._createEmptyProof()); this._rename(true); }

  /** Name (a new proof) or rename the open one, in place of the proof menu. */
  _rename(isNew = false) {
    const p = this.proof;
    if (!p || renameBlockedBy(Session.current.exercise, p.name, namesUsedBy)) return;
    renameInPlace(this.proofSelectEl, { value: p.name, kind: 'proof', select: isNew,
      taken: n => DocumentStore.list('proof').some(q => q !== p && q.name === n),
      onCommit: n => { p.rename(n); this._refreshProofSelect(); } });
  }

  /* ---------------- UI ---------------- */

  _buildDocBar() {
    const bar = document.createElement('div');
    bar.className = 'diagram-toolbar doc-bar';
    const span = (t, cls = 'circuit-dim') => { const s = document.createElement('span'); s.className = cls; s.textContent = t; return s; };
    const btn = (t, title, fn) => {
      const b = document.createElement('button');
      b.className = 'diagram-tool-btn circuit-text-btn'; b.textContent = t; b.title = title;
      b.addEventListener('click', fn); return b;
    };
    this.proofSelectEl = document.createElement('select');
    this.proofSelectEl.className = 'editor-type-select';
    this.proofSelectEl.addEventListener('change', () => {
      const p = DocumentStore.get(this.proofSelectEl.value); if (p) this._setProof(p);
    });
    this.insertSelectEl = document.createElement('select');
    this.insertSelectEl.className = 'editor-type-select equation-insert';
    this.insertSelectEl.title = 'Copy a diagram (or a circuit\'s diagram) in as the next step';
    this.insertSelectEl.addEventListener('change', () => this._insertChosen());

    bar.append(span('Proof:'), this.proofSelectEl,
      this.renameBtn = renameButton({ title: 'Rename this proof', onClick: () => this._rename() }),
      btn('＋ New', 'Start a new proof (then name it)', () => this._newProof()),
      btn('＋ Step', 'Duplicate the selected step as the next step (then edit it)', () => this._duplicate()),
      btn('⟿ Taut step', 'Add the selected step pulled taut as the next step: watch the wires straighten, then Apply', () => this._tautStep()),
      this.insertSelectEl,
      btn('🗑', 'Delete the selected step (Del)', () => this._deleteStep()),
      // on a touch screen, in place of Alt+← / →: one group, so the two never wrap apart
      Object.assign(document.createElement('span'), { className: 'equation-step-move touch-only' }),
      exportButton(() => this.proof && proofSource(this.proof, this.stepEditor ? this.stepEditor.canvas.orientation : null, this),
        { title: 'Export the whole proof — its steps side by side — as PNG, JPEG, PDF or TikZ (opens Export Options)' }));

    const moveGroup = bar.querySelector('.equation-step-move');
    moveGroup.append(btn('◀', 'Move the selected step left', () => this._nudgeStep(-1)), btn('▶', 'Move the selected step right', () => this._nudgeStep(1)));
    this.inspEl = document.createElement('div');
    this.inspEl.className = 'diagram-inspector';
    this.inspTextEl = span('', 'insp-type');
    this.updateBtn = btn('↻ Update', 'Replace this step with a fresh copy of the diagram it was inserted from', () => {
      if (this.proof.updateFromSource(this.selected)) this.render();
    });
    this.applyBtn = btn('⇡ Apply', 'Overwrite the diagram this step came from with this step (undoable there)', () => {
      const src = this.proof.sourceOf(this.selected);
      if (this.proof.applyToSource(this.selected)) this._toast(`Copied D${this.selected + 1} into “${src.name}”`);
    });
    this.saveBtn = btn('⇣ Save as diagram', 'Save a standalone copy of the selected step, for the Diagram Editor', () => {
      const d = this.proof.saveAsNewDiagram(this.selected);
      this._toast(`Saved as diagram “${d.name}”`);
    });
    this.inspEl.append(this.inspTextEl, this.updateBtn, this.applyBtn, this.saveBtn);
    bar.appendChild(this.inspEl);
    this.el.appendChild(bar);
  }

  /** ✎ is off for a proof the open exercise refers to by name. */
  _refreshRenameBtn() {
    if (!this.renameBtn) return;
    const why = this.proof && renameBlockedBy(Session.current.exercise, this.proof.name, namesUsedBy);
    this.renameBtn.disabled = !!why;
    this.renameBtn.title = why || 'Rename this proof';
  }

  _refreshProofSelect() {
    const s = this.proofSelectEl;
    s.innerHTML = '';
    for (const p of DocumentStore.list('proof')) {
      const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; s.appendChild(o);
    }
    if (this.proof) s.value = this.proof.id;
    this._refreshRenameBtn();
  }

  _refreshInsertSelect() {
    const s = this.insertSelectEl;
    s.innerHTML = '';
    const head = document.createElement('option');
    head.value = ''; head.textContent = 'Insert…';
    s.appendChild(head);
    const groups = [
      ['Diagrams', DocumentStore.list('diagram').filter(d => !d.ownerProof)],
      ['Circuits (their PQP diagram)', DocumentStore.list('circuit')],
      ['Steps of other proofs', DocumentStore.list('diagram').filter(d => d.ownerProof && d.ownerProof !== (this.proof && this.proof.id))],
    ];
    for (const [label, docs] of groups) {
      if (!docs.length) continue;
      const g = document.createElement('optgroup'); g.label = label;
      for (const d of docs) {
        const o = document.createElement('option'); o.value = d.id; o.textContent = DocumentStore.displayName(d); g.appendChild(o);
      }
      s.appendChild(g);
    }
    s.value = '';
  }

  /* ---------------- Actions ---------------- */

  _duplicate() {
    const at = this.proof.steps.length
      ? this.proof.duplicateStep(this.selected)
      : this.proof.addEmptyStep();
    this.selected = at;
    this.render();
  }

  /**
   * The next step is this one pulled taut: duplicate it, play the preview on
   * the copy; Apply keeps it (noted "pull taut"), Cancel takes it away.
   */
  _tautStep() {
    if (!this.proof.steps.length) return;
    const base = this.selected;
    this._duplicate();
    const at = this.selected;
    const cv = this.stepEditor.canvas;
    const done = () => { cv.hooks.onPullTaut = cv.hooks.onPullTautCancel = null; };
    const undo = () => { done(); this.proof.removeStep(at); this.selected = base; this.render(); };
    cv.hooks.onPullTaut = () => { done(); this.proof.setRelation(at, '='); this.proof.setNote(at, 'pull taut (yanking)'); };
    cv.hooks.onPullTautCancel = undo;
    requestAnimationFrame(() => {
      cv.previewPullTaut();
      if (!cv._taut) undo();             // already taut (the canvas said so): no new step
    });
  }

  /**
   * Is step i still an unchanged copy of the step before it (made by ＋ Step,
   * not edited, no rule named)? Then a rewrite can use it rather than add another.
   */
  _untouchedCopy(i) {
    const p = this.proof, st = p.steps[i], prev = p.steps[i - 1];
    if (!st || !prev || p.isLocked(i) || (st.note || '').trim()) return false;
    const sig = d => [[...d.nodes.values()].map(n => [n.type.key, n.label || '', n.flip ? `${!!n.flip.v}${!!n.flip.h}` : '', !!n.thick, n.inputs, n.outputs].join('|')).sort().join(';'),
      d.wires.length, (d.sumIndices || []).join(',')].join('#');
    return sig(st.diagram) === sig(prev.diagram);
  }

  /**
   * A rewrite on the selected nodes: the next step is this one with it applied
   * (noted with the rule) — or, if this step is an untouched copy of the one
   * before, the rewrite is applied to it, so no step is left over.
   */
  _rewriteStep(ruleId, ids) {
    if (this.editing) return false;          // editing a hypothesis's side: the rewrite changes it in place
    const from = this.proof.steps[this.selected];
    if (!from) return false;
    if (this._untouchedCopy(this.selected)) {
      const d = from.diagram, at = this.selected;
      const order0 = [...d.nodes.keys()];
      const rule = rulesFor(d, ids).find(r => r.id === ruleId);
      d.pushUndo();
      const res = rule ? applyRewrite(d, rule) : { ok: false, why: 'That rewrite does not apply' };
      if (!res.ok) { d.undo(); this.stepEditor.canvas._showToast(res.why, 'warn'); return true; }
      for (const n of d.nodes.values()) n.selected = res.nodes.some(m => m.id === n.id);
      this.proof.setRelation(at, res.relation);
      this.proof.setNote(at, rule.name[0].toLowerCase() + rule.name.slice(1) + (res.scalar ? ` (× ${res.scalar})` : ''));
      this.proof.addOp(at, { op: 'rewrite', rule: ruleId, sel: ids.map(id => order0.indexOf(id)) });
      d.commit();
      this.render();
      return true;
    }
    // the copy keeps the node order, so the selection maps across by position
    const order = [...from.diagram.nodes.keys()];
    const base = this.selected;
    this._duplicate();
    const at = this.selected, d = this.proof.steps[at].diagram, keys = [...d.nodes.keys()];
    const mapped = ids.map(id => keys[order.indexOf(id)]).filter(Boolean);
    const rule = rulesFor(d, mapped).find(r => r.id === ruleId);
    const res = rule ? applyRewrite(d, rule) : { ok: false, why: 'That rewrite does not apply' };
    if (!res.ok) {
      this.proof.removeStep(at); this.selected = base; this.render();
      this.stepEditor.canvas._showToast(res.why, 'warn');
      return true;
    }
    d._undoStack = [];
    for (const n of d.nodes.values()) n.selected = res.nodes.some(m => m.id === n.id);
    this.proof.setRelation(at, res.relation);
    this.proof.setOps(at, [{ op: 'rewrite', rule: ruleId, sel: mapped.map(id => keys.indexOf(id)) }]);
    // (only the first letter lower-cased: "remove identity (V unitary)" keeps its V)
    this.proof.setNote(at, rule.name[0].toLowerCase() + rule.name.slice(1) + (res.scalar ? ` (× ${res.scalar})` : ''));
    d.commit();
    this.render();
    return true;
  }

  /**
   * Use a hypothesis (or an earlier line) on the selection in the open step:
   * the next step is this one with that side replaced by the other (or, if
   * this step is an untouched copy, it is changed in place).
   */
  _useEquation(eqId, dir) {
    const p = this.proof, i = this.selected, st = p.steps[i];
    const eq = equationsOf(p).find(e => e.id === eqId);
    if (this.editing) { this._toast('Use a hypothesis in a step: click a step first'); return; }
    if (!st || !eq) return;
    const sel = [...st.diagram.nodes.values()].filter(n => n.selected).map(n => n.id);
    if (!sel.length) { this._toast(`Select the pieces that are ${dir === '←' ? 'the right' : 'the left'} side of ${eqId}, then Use`); return; }
    const inPlace = this._untouchedCopy(i);
    const base = i;
    const order = [...st.diagram.nodes.keys()];
    let at = i, d = st.diagram, ids = sel;
    if (!inPlace) {
      this._duplicate();
      at = this.selected; d = p.steps[at].diagram;
      const keys = [...d.nodes.keys()];
      ids = sel.map(id => keys[order.indexOf(id)]).filter(Boolean);
    }
    const posOf = [...d.nodes.keys()];
    d.pushUndo();
    const why = applyEquation(d, ids, eq, dir);
    if (why) {
      d.undo();
      if (!inPlace) { p.removeStep(at); this.selected = base; }
      this.render();
      this._toast(why);
      return;
    }
    if (!inPlace) d._undoStack = [];
    const op = { op: 'hyp', eq: eqId, dir, sel: ids.map(id => posOf.indexOf(id)), key: equationKey(eq) };
    if (inPlace) p.addOp(at, op); else p.setOps(at, [op]);
    p.setRelation(at, eq.relation === '≈' ? '≈' : '=');
    p.setNote(at, `by ${eq.kind === 'line' ? 'line' : 'hypothesis'} ${eqId}${dir === '←' ? ' (right to left)' : ''}`);
    d.commit();
    this.render();
  }

  /** A tool changed the open step (a slide, an unfold, pull taut …): record it, so a strict proof can replay it. */
  _onCanvasOp(op) {
    const p = this.proof, i = this.selected;
    if (this.editing || !p || i < 1 || !p.steps[i] || p.isLocked(i)) return;
    p.addOp(i, op);
    const rule = { slide: 'slide', unfold: null, fold: 'fold', taut: 'taut' }[op.op];
    const st = p.steps[i];
    if (op.op === 'unfold') {
      const flipped = (st.ops || []).some(o => o.op === 'flip');
      if (!st.note.trim()) p.setNote(i, ruleById(flipped ? 'adjoint' : 'fold').name);
    } else if (rule && !st.note.trim()) p.setNote(i, ruleById(rule).name);
    if (op.op !== 'flip') p.setRelation(i, '=');
  }

  _insertChosen() {
    const doc = DocumentStore.get(this.insertSelectEl.value);
    this.insertSelectEl.value = '';
    if (!doc) return;
    const src = doc.kind === 'circuit' ? derivedDiagram(doc) : doc;
    this.selected = this.proof.insertDiagram(src, this.proof.steps.length ? this.selected + 1 : 0);
    this.render();
  }

  _deleteStep() {
    if (this.proof.isLocked(this.selected)) { this._toast('This step is given by the exercise — it stays'); return; }
    if (this.proof.steps.length <= 1) { this._toast('A proof keeps at least one step'); return; }
    this.proof.removeStep(this.selected);
    this.selected = Math.min(this.selected, this.proof.steps.length - 1);
    this.render();
  }

  _onStripKey(e) {
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this._deleteStep(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.altKey) {
      // move the selected step one place along
      e.preventDefault();
      const to = this.selected + (e.key === 'ArrowLeft' ? -1 : 1);
      if (to >= 0 && to < this.proof.steps.length) this._moveStepTo(this.selected, to);
    }
    else if (e.key === 'ArrowLeft') { this.selected = Math.max(0, this.selected - 1); this.render(); }
    else if (e.key === 'ArrowRight') { this.selected = Math.min(this.proof.steps.length - 1, this.selected + 1); this.render(); }
    else if (e.key === 'z' && mod && !e.shiftKey) { e.preventDefault(); if (this.proof.undo()) this._clampAndRender(); }
    else if ((e.key === 'z' && mod && e.shiftKey) || (e.key === 'y' && mod)) { e.preventDefault(); if (this.proof.redo()) this._clampAndRender(); }
  }

  _clampAndRender() {
    this.selected = Math.max(0, Math.min(this.selected, this.proof.steps.length - 1));
    this.render();
  }

  /* ---------------- Rendering ---------------- */

  _scheduleRender() {
    if (this._pending) return;
    this._pending = requestAnimationFrame(() => { this._pending = null; this.render(); });
  }

  render() {
    const p = this.proof;
    if (!p) return;
    this.selected = Math.max(0, Math.min(this.selected, p.steps.length - 1));
    const check = p.checkAll();
    this._renderAssumptions();
    this._renderGiven();
    this._renderParts();
    this._renderStrip(check);
    this._renderSummary(check);
    this._renderInspector();
    this._showSelectedStep();
    this._announceStep();
  }

  _renderStrip(check) {
    const strip = this.stripEl;
    strip.innerHTML = '';
    const p = this.proof;
    const orientation = this.stepEditor ? this.stepEditor.canvas.orientation : null;
    p.steps.forEach((st, i) => {
      if (i > 0) strip.appendChild(this._relationEl(i, check.results[i]));
      const card = document.createElement('div');
      card.className = 'equation-card' + (i === this.selected && !this.editing ? ' selected' : '');
      card.title = 'Click to edit this step';
      const cv = document.createElement('canvas');
      card.appendChild(cv);
      const cap = document.createElement('div');
      cap.className = 'equation-card-caption';
      const src = p.sourceOf(i);
      cap.textContent = `D${SUB(i + 1)}` + (p.isLocked(i) ? ' · given' : '');
      if (p.isLocked(i)) card.classList.add('locked');
      if (src) card.title = `Copy of “${DocumentStore.displayName(src)}” — click to edit this step`;
      card.appendChild(cap);
      card.title += ' · drag it left or right to move it (Alt+← / →)';
      card.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.isPrimary === false) return;
        e.preventDefault();
        // the strip is redrawn below, replacing this card; a finger's events stay with the element they
        // began on, so hand them to the strip, which stays
        try { this.stripEl.setPointerCapture(e.pointerId); } catch { /* not supported */ }
        this._stepDrag = { from: i, sx: e.clientX, sy: e.clientY, moved: false, to: null };
        this.selected = i; this.editing = null; this.render(); this.stripEl.focus({ preventScroll: true });
      });
      strip.appendChild(card);
      drawThumbnail(cv, st.diagram, orientation);
    });
  }

  /* ---- Dragging a step left or right ---- */

  _onStepDragMove(e) {
    if (e && e.isPrimary === false) return;   // a second finger: not a drag of its own
    const d = this._stepDrag;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      const card = this.stripEl.querySelectorAll('.equation-card')[d.from];
      d.ghost = document.createElement('div');
      d.ghost.className = 'equation-drag-ghost';
      d.ghost.textContent = `D${SUB(d.from + 1)}`;
      if (card) card.classList.add('dragging');
      document.body.appendChild(d.ghost);
      d.marker = document.createElement('div');
      d.marker.className = 'equation-drop-marker';
      this.stripEl.appendChild(d.marker);
    }
    d.ghost.style.left = `${e.clientX + 10}px`; d.ghost.style.top = `${e.clientY + 10}px`;
    // scroll the strip when near its ends
    const sr = this.stripEl.getBoundingClientRect();
    if (e.clientX < sr.left + 30) this.stripEl.scrollLeft -= 12;
    else if (e.clientX > sr.right - 30) this.stripEl.scrollLeft += 12;
    // where it would go: before the first card whose middle is right of the pointer
    const cards = [...this.stripEl.querySelectorAll('.equation-card')];
    let ins = cards.length;
    for (let k = 0; k < cards.length; k++) { const r = cards[k].getBoundingClientRect(); if (e.clientX < r.left + r.width / 2) { ins = k; break; } }
    const to = ins > d.from ? ins - 1 : ins;
    d.to = to;
    const ok = to !== d.from && this._canMove(d.from, to);
    // the marker: in the gap the step would go into
    const ref = ins < cards.length ? cards[ins].getBoundingClientRect() : cards[cards.length - 1].getBoundingClientRect();
    const x = (ins < cards.length ? ref.left - 6 : ref.right + 4) - sr.left + this.stripEl.scrollLeft;
    Object.assign(d.marker.style, { left: `${x}px`, display: to === d.from ? 'none' : 'block' });
    d.marker.classList.toggle('refused', !ok);
  }

  _onStepDragEnd() {
    const d = this._stepDrag;
    this._stepDrag = null;
    if (!d || !d.moved) return;
    d.ghost.remove(); d.marker.remove();
    if (d.to === null || d.to === d.from) { this.render(); return; }
    this._moveStepTo(d.from, d.to);
  }

  /** May step `from` move to `to`? (An exercise's given first and last steps stay where they are.) */
  _canMove(from, to) {
    const p = this.proof;
    if (p.isLocked(from)) return false;
    return !(p._endsLocked() && (to <= 0 || to >= p.steps.length - 1));
  }

  /** Move the selected step one place left (−1) or right (+1). */
  _nudgeStep(dir) {
    if (!this.proof) return;
    const to = this.selected + dir;
    if (to >= 0 && to < this.proof.steps.length) this._moveStepTo(this.selected, to);
  }

  _moveStepTo(from, to) {
    if (!this._canMove(from, to)) { this._toast('The given first and last steps stay where they are'); this.render(); return; }
    this.proof.moveStep(from, to);
    this.selected = to;
    this.render();
  }

  _relationEl(i, result) {
    const st = this.proof.steps[i];
    const box = document.createElement('div');
    box.className = 'equation-relation';
    const rel = document.createElement('select');
    rel.className = 'equation-rel-select';
    rel.title = '= exactly equal · ≈ equal up to a nonzero scalar';
    for (const r of this.proof.form === 'witness' ? ['≈', '=', '≠'] : ['≈', '=']) { const o = document.createElement('option'); o.value = r; o.textContent = r; rel.appendChild(o); }
    rel.value = st.relation;
    rel.addEventListener('pointerdown', e => e.stopPropagation());
    rel.addEventListener('change', () => this.proof.setRelation(i, rel.value));
    const badge = document.createElement('div');
    const cls = result.status === 'ok' ? 'ok' : result.status === 'fail' ? 'fail' : 'unknown';
    badge.className = `equation-badge ${cls}`;
    badge.textContent = cls === 'ok' ? '✓' : cls === 'fail' ? '✗' : '?';
    badge.title = result.hint;
    // A textarea so a long rule wraps onto several lines; Enter still ends editing.
    const note = document.createElement('textarea');
    note.className = 'equation-note';
    note.rows = 1;
    note.placeholder = 'rule…';
    note.value = st.note;
    note.title = this.proof.strict ? 'The rule this step uses (a strict proof checks the step by what the tools did, not by this name)'
      : 'The rule used in this step — type, or pick one from the Rule Reference (📖)';
    note.setAttribute('list', 'qpp-rule-names');
    ensureRuleList();
    const fit = () => { note.style.height = 'auto'; if (note.scrollHeight) note.style.height = `${note.scrollHeight}px`; };
    note.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); note.blur(); } });
    note.addEventListener('input', fit);
    note.addEventListener('change', () => this.proof.setNote(i, note.value.replace(/\s+/g, ' ').trim()));
    const book = document.createElement('button');
    book.className = 'equation-book'; book.textContent = '📖'; book.type = 'button';
    book.title = 'Rule Reference: look up a rule and name it here';
    book.addEventListener('pointerdown', e => e.stopPropagation());
    book.addEventListener('click', () => { this.selected = i; this.render(); window.dispatchEvent(new CustomEvent('qpp:open-rules', { detail: { owner: this } })); });
    if (st.ops && st.ops.length) badge.title += ` · made with: ${st.ops.map(o => o.op === 'rewrite' ? o.rule : o.op === 'hyp' ? `${o.eq} ${o.dir}` : o.op).join(', ')}`;
    box.append(rel, badge, note, book);
    requestAnimationFrame(fit);   // scrollHeight is 0 until the box is in the document
    return box;
  }

  /** "Assume: Φ causal ✕  U unitary ✕   [symbol] [property] Assume" — PQP's "for causal Φ …". */
  _renderAssumptions() {
    const el = this.assumeEl, p = this.proof;
    el.innerHTML = '';
    // the form of proof and the strict switch (an exercise sets these)
    const given = !!p.goal;
    const form = document.createElement('select'); form.className = 'editor-type-select equation-form';
    for (const [k, v] of Object.entries(FORMS)) { const o = document.createElement('option'); o.value = k; o.textContent = k[0].toUpperCase() + k.slice(1); o.title = v; form.appendChild(o); }
    form.value = p.form; form.disabled = given;
    form.title = (given ? 'Set by the exercise · ' : '') + FORMS[p.form];
    form.addEventListener('change', () => p.setForm(form.value));
    const strict = document.createElement('label'); strict.className = 'equation-strict' + (p.strict ? ' on' : '');
    const sb = document.createElement('input'); sb.type = 'checkbox'; sb.checked = p.strict; sb.disabled = given;
    sb.addEventListener('change', () => p.setStrict(sb.checked));
    strict.append(sb, document.createTextNode(' Strict'));
    strict.title = (given ? 'Set by the exercise · ' : '') + 'Strict: every step is a rule that holds in every process theory, applied with the Playground and checked picture for picture — no numbers';
    const fa = document.createElement('input'); fa.className = 'equation-forall'; fa.placeholder = '—';
    fa.value = p.forAll.join(', '); fa.disabled = given && p.forAll.length > 0;
    fa.title = 'For every basis value of these variables: a state or effect labelled with them is checked for each value (0, 1) — a proof by cases done all at once';
    fa.addEventListener('keydown', e => e.stopPropagation());
    fa.addEventListener('change', () => p.setForAll(fa.value.split(/[\s,]+/)));
    const faLab = document.createElement('span'); faLab.className = 'circuit-dim'; faLab.textContent = 'for all';
    el.append(form, strict, faLab, fa);
    const sep = document.createElement('span'); sep.className = 'equation-sep'; el.appendChild(sep);
    const lab = document.createElement('span'); lab.className = 'circuit-dim'; lab.textContent = 'Assume:'; el.appendChild(lab);
    const entries = Object.entries(p.assumptions);
    if (!entries.length) { const n = document.createElement('span'); n.className = 'equation-dim'; n.textContent = 'nothing'; el.appendChild(n); }
    for (const [sym, prop] of entries) {
      const chip = document.createElement('span');
      chip.className = 'equation-chip';
      chip.title = `${sym} is ${ASSUMPTIONS[prop]}`;
      chip.append(`${sym} ${prop}`);
      const x = document.createElement('button'); x.textContent = '✕'; x.title = 'Drop this assumption';
      x.addEventListener('click', () => p.setAssumption(sym, null));
      chip.appendChild(x);
      el.appendChild(chip);
    }
    const syms = p.symbols().filter(s => !p.assumptions[s]);
    if (!syms.length) return;
    const sel = document.createElement('select'); sel.className = 'editor-type-select';
    for (const s of syms) { const o = document.createElement('option'); o.value = s; o.textContent = s; sel.appendChild(o); }
    const prop = document.createElement('select'); prop.className = 'editor-type-select';
    for (const [k, v] of Object.entries(ASSUMPTIONS)) { const o = document.createElement('option'); o.value = k; o.textContent = k; o.title = v; prop.appendChild(o); }
    const add = document.createElement('button'); add.className = 'diagram-tool-btn circuit-text-btn'; add.textContent = 'Assume';
    add.title = 'Every check then uses random values satisfying this';
    add.addEventListener('click', () => p.setAssumption(sel.value, prop.value));
    el.append(sel, prop, add);
  }

  /** Hypotheses H₁ … (Use → / ←), proved lines as equations, and a contradiction's premises. */
  _renderGiven() {
    const el = this.givenEl, p = this.proof;
    el.innerHTML = '';
    const eqs = equationsOf(p);
    const show = eqs.length || p.premises.length || p.form === 'contradiction';
    el.hidden = !show;
    if (!show) return;
    const lab = document.createElement('span'); lab.className = 'circuit-dim';
    lab.textContent = p.form === 'contradiction' ? 'Suppose:' : 'Given:';
    el.appendChild(lab);
    if (!eqs.length) { const n = document.createElement('span'); n.className = 'equation-dim'; n.textContent = 'nothing yet'; el.appendChild(n); }
    // supposed (or given) first; then what follows from them by a cited result ("So: H₃, from H₁ by …")
    const byOf = eq => (p.hypotheses.find(h => h.id === eq.id) || {}).by;
    for (const eq of eqs.filter(e => !byOf(e))) el.appendChild(this._equationChip(eq, true));
    if (!p.goal || p.form === 'contradiction') el.appendChild(this._addEquationMenu('hyp'));
    if (eqs.some(byOf)) {
      // one group, so "So:" never wraps away from what it introduces
      const group = document.createElement('span'); group.className = 'equation-so';
      const so = document.createElement('span'); so.className = 'circuit-dim'; so.textContent = 'So:';
      so.title = 'Equations that follow from the ones above by a result already proved (cited on each)';
      group.appendChild(so);
      for (const eq of eqs.filter(byOf)) group.appendChild(this._equationChip(eq, true));
      el.appendChild(group);
    }
    if (p.premises.length || p.form === 'contradiction') {
      const cl = document.createElement('span'); cl.className = 'circuit-dim'; cl.textContent = 'Cannot hold:';
      const items = p.premises.map(q => this._equationChip({ id: q.id, lhs: q.lhs, rhs: q.rhs, relation: '=', name: q.name, text: q.text, given: q.given }, false));
      items.push(this._addEquationMenu('premise'));
      // the label and the first premise wrap as one: "Cannot hold:" never ends a line on its own
      const lead = document.createElement('span'); lead.className = 'equation-keep';
      lead.append(cl, items.shift());
      el.append(lead, ...items);
    }
  }

  /**
   * ＋ Suppose… / ＋ Cannot hold…: a new equation with two blank sides to draw
   * (click a side to edit it), or its sides copied from two of your diagrams.
   */
  _addEquationMenu(kind) {
    const p = this.proof;
    const add = document.createElement('select'); add.className = 'editor-type-select equation-add-eq';
    const docs = DocumentStore.list('diagram').filter(d => !d.ownerProof);
    const pending = this._pendingLhs && this._pendingLhs.kind === kind ? this._pendingLhs.doc : null;
    const head = document.createElement('option'); head.value = '';
    head.textContent = pending ? `Right side for “${pending.name}”…` : kind === 'hyp' ? '＋ Suppose…' : '＋ Cannot hold…';
    add.appendChild(head);
    const blank = document.createElement('option'); blank.value = '*blank';
    blank.textContent = 'Blank: draw both sides here'; add.appendChild(blank);
    if (docs.length) {
      const g = document.createElement('optgroup'); g.label = pending ? 'Right side from a diagram' : 'Left side from a diagram (then the right)';
      for (const d of docs) { const o = document.createElement('option'); o.value = d.id; o.textContent = d.name; g.appendChild(o); }
      add.appendChild(g);
    }
    add.title = kind === 'hyp'
      ? 'Suppose an equation: blank (draw its sides here: click a side to edit it), or copied from two of your diagrams'
      : 'An equation that cannot hold, for a contradiction to end in: its symbols stand for any box, state or effect';
    add.addEventListener('change', () => {
      const v = add.value; add.value = '';
      const blankDoc = () => new DiagramDocument('side');
      let id = null;
      if (v === '*blank') {
        this._pendingLhs = null;
        id = kind === 'hyp' ? p.addHypothesis(blankDoc(), blankDoc()) : p.addPremise('Cannot hold', blankDoc(), blankDoc(), '');
      } else {
        const d = DocumentStore.get(v);
        if (!d) return;
        if (!pending) { this._pendingLhs = { kind, doc: d }; this._toast(`Left side: “${d.name}” — now pick the right side`); this.render(); return; }
        this._pendingLhs = null;
        id = kind === 'hyp' ? p.addHypothesis(pending, d) : p.addPremise('Cannot hold', pending, d, '');
      }
      // open its left side for drawing
      this.editing = { kind, id, side: 'lhs' };
      this.render();
    });
    return add;
  }

  /** An equation as two thumbnails: H₁: [lhs] = [rhs], with Use → and ← when it can be used. Click a side to edit it. */
  _equationChip(eq, usable) {
    const p = this.proof;
    const kind = usable ? (p.hypotheses.some(h => h.id === eq.id) ? 'hyp' : 'line') : 'premise';
    const own = kind === 'hyp' ? p.hypotheses.find(h => h.id === eq.id) : kind === 'premise' ? p.premises.find(q => q.id === eq.id) : null;
    const editable = !!own && !own.given;
    const chip = document.createElement('span');
    chip.className = 'equation-hyp' + (usable ? '' : ' premise') + (this.editing && this.editing.id === eq.id ? ' editing' : '');
    const t = document.createElement('b'); t.textContent = eq.id.replace(/\d+/, d => SUB(d)); chip.appendChild(t);
    const by = own && kind === 'hyp' ? own.by : null;
    const orientation = this.stepEditor ? this.stepEditor.canvas.orientation : null;
    for (const [k, d, side] of [[0, eq.lhs, 'lhs'], [1, eq.rhs, 'rhs']]) {
      if (k === 1) { const r = document.createElement('span'); r.textContent = usable ? eq.relation : '≠'; r.className = 'equation-hyp-rel'; chip.appendChild(r); }
      const cv = document.createElement('canvas');
      if (own) {
        cv.className = 'equation-side' + (this.editing && this.editing.id === eq.id && this.editing.side === side ? ' on' : '');
        cv.title = `${editable ? 'Edit' : 'Show'} ${eq.id}'s ${side === 'lhs' ? 'left' : 'right'} side below${own.given ? ' (given: read-only)' : ''} · click a step to go back`;
        cv.addEventListener('click', () => { this.editing = { kind, id: eq.id, side }; this.render(); });
      }
      chip.appendChild(cv);
      drawThumbnail(cv, d, orientation, { width: 64, height: 46 });
    }
    if (by) { const n = document.createElement('span'); n.className = 'equation-dim equation-hyp-by'; n.textContent = by.replace(/H(\d+)/g, (_, d) => 'H' + SUB(d)); chip.appendChild(n); }
    chip.title = usable
      ? `${eq.id}${by ? ` (${by})` : ''}: select the pieces that are one side of it in a step, then Use → (left side → right side) or ← (right → left)`
      : `${eq.name}${eq.text ? ` — ${eq.text}` : ''}: an equation that cannot hold. Its symbols stand for any box, state or effect (the same symbol for the same one). A contradiction ends in it.`;
    if (usable) {
      for (const dir of ['→', '←']) {
        const b = document.createElement('button'); b.className = 'numbers-btn'; b.textContent = `Use ${dir}`;
        b.title = dir === '→' ? `Replace the selected ${eq.id} left side by its right side` : `Replace the selected ${eq.id} right side by its left side`;
        b.addEventListener('click', () => this._useEquation(eq.id, dir));
        chip.appendChild(b);
      }
      const line = document.createElement('button'); line.className = 'numbers-btn'; line.textContent = '＋ Line from it';
      line.title = `A new line that starts from ${eq.id}'s left side (then Use ${eq.id} → on it)`;
      line.addEventListener('click', () => {
        const k = p.addPart({ steps: [DiagramDocument.copyOf(eq.lhs)] });
        p.openPart(k); this.selected = 0; this.editing = null; this.render();
      });
      chip.appendChild(line);
    } else if (editable) {
      const input = (value, ph, title, set) => {
        const i = document.createElement('input'); i.className = 'equation-premise-input'; i.value = value; i.placeholder = ph; i.title = title;
        i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); });
        i.addEventListener('change', () => set(i.value.trim()));
        return i;
      };
      chip.append(input(eq.name, 'name', 'What this premise is called (the summary says it when a line reaches it)', v => p.setPremise(eq.id, { name: v || 'Cannot hold' })),
        input(eq.text || '', 'why it cannot hold', 'Why it cannot hold (shown when you hover it)', v => p.setPremise(eq.id, { text: v })));
    } else {
      const n = document.createElement('span'); n.className = 'equation-dim'; n.textContent = eq.name; chip.appendChild(n);
    }
    if (editable) {
      const x = document.createElement('button'); x.className = 'numbers-btn'; x.textContent = '✕';
      x.title = kind === 'hyp' ? 'Drop this supposition' : 'Remove this premise';
      x.addEventListener('click', () => {
        if (this.editing && this.editing.id === eq.id) this.editing = null;
        if (kind === 'hyp') p.removeHypothesis(eq.id); else p.removePremise(eq.id);
        this.render();
      });
      chip.appendChild(x);
    }
    return chip;
  }

  /** The hypothesis or premise side being edited, if any: { doc, readOnly, label }. */
  _editedSide() {
    const e = this.editing, p = this.proof;
    if (!e) return null;
    const own = e.kind === 'premise' ? p.premises.find(q => q.id === e.id) : p.hypotheses.find(h => h.id === e.id);
    if (!own) { this.editing = null; return null; }
    return { doc: own[e.side], readOnly: !!own.given, label: `${e.id.replace(/\d+/, d => SUB(d))} · ${e.side === 'lhs' ? 'left' : 'right'} side${own.given ? ' (given: read-only)' : ''}` };
  }

  /** The proof's lines as tabs (shown once there is more than one), and ＋ Line. */
  _renderParts() {
    const el = this.partsEl, p = this.proof;
    el.innerHTML = '';
    const many = p.parts.length > 1 || p.form === 'cases' || p.hypotheses.length || p.form === 'contradiction';
    el.hidden = !many && !p.parts[0].from;
    const tab = (k) => {
      const part = p.parts[k];
      const b = document.createElement('button');
      b.className = 'equation-part' + (k === p.active ? ' on' : '');
      const c = part.from ? { status: part.why ? 'fail' : p.checkAll(k).status } : p.checkAll(k);
      // the claim proved by another line is ✓ too, and says by which
      const via = k === 0 && p.goal && p.form === 'equation' ? p._lineProvingClaim(p.goal.relation) : -1;
      const mark = via > 0 ? ` ✓ by L${SUB(via + 1)}` : c.status === 'ok' ? ' ✓' : c.status === 'fail' ? ' ✗' : '';
      const name = part.case !== undefined ? part.label : `L${SUB(k + 1)}`;
      const from = part.from ? (part.from.rule === 'cite' ? ` · ${part.from.proof}, renamed` : ` · from L${SUB(part.from.line + 1)}: ${(ruleById(part.from.rule) || {}).name || part.from.rule}`) : '';
      b.textContent = `${name}${k === 0 && p.goal && p.form !== 'contradiction' ? ' · the claim' : ''}${from}${mark}`;
      b.title = part.why ? part.why : (part.from ? 'Worked out from what it follows from' : 'A chain of steps');
      b.addEventListener('click', () => { p.openPart(k); this.selected = p.steps.length - 1; this.editing = null; this.render(); });
      if (k > 0 && part.case === undefined) {
        const x = document.createElement('span'); x.className = 'equation-part-x'; x.textContent = '✕'; x.title = 'Remove this line';
        x.addEventListener('click', e => { e.stopPropagation(); p.removePart(k); this.render(); });
        b.appendChild(x);
      }
      return b;
    };
    p.parts.forEach((_, k) => el.appendChild(tab(k)));
    const add = document.createElement('select'); add.className = 'editor-type-select';
    add.innerHTML = '';
    const opt = (v, t, title) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (title) o.title = title; add.appendChild(o); };
    opt('', '＋ Line…');
    opt('new', 'A new line (a chain of steps)');
    opt('nozero', 'From a line: no zero-divisors (λ f = 0 ⇒ f = 0)');
    opt('dagger-eq', 'From a line: the adjoint of both sides');
    opt('cite', 'From another proof, renamed…');
    if (!p.goal || p.form === 'cases') opt('cases', 'Split into cases on a variable…');
    add.addEventListener('change', () => { const v = add.value; add.value = ''; this._addLine(v); });
    el.appendChild(add);
  }

  _addLine(kind) {
    const p = this.proof;
    const ask = (q, dflt = '') => { const r = window.prompt ? window.prompt(q, dflt) : null; return r === null ? null : String(r).trim(); };
    const lines = p.parts.map((x, k) => k).filter(k => p.parts[k].case === undefined);
    const pickLine = () => {
      const valid = lines.filter(k => { const e = p.partEnds(k); return e && e.valid; });
      if (!valid.length) { this._toast('First prove a line it can follow from'); return null; }
      if (valid.length === 1) return valid[0];
      const r = ask(`From which line? (${valid.map(k => k + 1).join(', ')})`, String(valid[valid.length - 1] + 1));
      const k = r === null ? null : Number(r) - 1;
      return valid.includes(k) ? k : null;
    };
    try {
      if (kind === 'new') { p.addPart({}); }
      else if (kind === 'nozero') {
        const k = pickLine(); if (k === null) return;
        const nums = [...new Set(p.parts[k].steps.flatMap(s => [...s.diagram.nodes.values()].filter(n => n.type.key === 'scalar' && n.label && n.label !== '0').map(n => n.label)))];
        const lam = nums.length === 1 ? nums[0] : ask(`Which number λ to cancel? (${nums.join(', ')})`, nums[0] || '');
        if (!lam) return;
        p.addPart({ from: { rule: 'nozero', line: k, scalar: lam } });
      } else if (kind === 'dagger-eq') {
        const k = pickLine(); if (k === null) return;
        p.addPart({ from: { rule: 'dagger-eq', line: k } });
      } else if (kind === 'cite') {
        const others = DocumentStore.list('proof').filter(q => q !== p);
        if (!others.length) { this._toast('There is no other proof to cite'); return; }
        const name = others.length === 1 ? others[0].name : ask(`Which proof? (${others.map(q => q.name).join(' · ')})`, others[0].name);
        if (!name) return;
        const r = ask('Rename its symbols — for example  U → V†, V → U†  (empty: as they are)', '');
        if (r === null) return;
        const rename = {};
        for (const pair of r.split(',').map(x => x.trim()).filter(Boolean)) {
          const m = /^(\S+)\s*(?:→|->|=)\s*(\S+)$/.exec(pair);
          if (!m) { this._toast(`Could not read “${pair}” (write U → V†)`); return; }
          rename[m[1]] = m[2];
        }
        p.addPart({ from: { rule: 'cite', proof: name, rename } });
      } else if (kind === 'cases') {
        const v = ask('Split into cases on which variable? (one letter: i, j, …)', 'i');
        if (!v) return;
        p.splitCases(v);
      } else return;
    } catch (e) { this._toast(e.message); return; }
    this.selected = Math.max(0, p.steps.length - 1);
    this.render();
  }

  _renderSummary(check) {
    const n = this.proof.steps.length;
    const el = this.summaryEl;
    el.className = 'equation-summary';
    const part = this.proof.part;
    if (part.from && part.why) { el.classList.add('fail'); el.textContent = `✗ This line does not follow: ${part.why}`; return; }
    const goal = this.proof.goalStatus();
    if (goal) {
      el.classList.add(goal.solved ? 'ok' : check.status === 'fail' ? 'fail' : 'goal');
      el.textContent = goal.message;
      return;
    }
    if (check.status === 'empty') { el.textContent = 'Add a step (＋ Step duplicates this one) to start the proof'; return; }
    const claim = `D${SUB(1)} ${check.relation} D${SUB(n)}`;
    if (check.status === 'ok') {
      el.classList.add('ok');
      el.textContent = `✓ ${claim} — every step checks`;
    } else {
      const i = check.firstBad;
      el.classList.add(check.status === 'fail' ? 'fail' : 'unknown');
      el.textContent = `${check.status === 'fail' ? '✗' : '?'} ${claim} not established — step D${SUB(i)} → D${SUB(i + 1)}: ${check.results[i].hint}`;
    }
  }

  _renderInspector() {
    const side = this._editedSide();
    if (side) {
      this.inspTextEl.textContent = `Editing ${side.label} · click a step to go back`;
      this.updateBtn.hidden = this.applyBtn.hidden = this.saveBtn.hidden = true;
      return;
    }
    this.saveBtn.hidden = false;
    const st = this.proof.steps[this.selected];
    if (!st) { this.inspTextEl.textContent = ''; this.updateBtn.hidden = this.applyBtn.hidden = true; return; }
    const src = this.proof.sourceOf(this.selected);
    // (the selected card already says which step is open: only say where it came from)
    this.inspTextEl.textContent = src ? `D${SUB(this.selected + 1)}: copy of “${DocumentStore.displayName(src)}”` : '';
    this.inspTextEl.title = this.inspTextEl.textContent;
    this.updateBtn.hidden = !src || this.proof.isLocked(this.selected);
    if (this.proof.isLocked(this.selected)) this.inspTextEl.textContent = `D${SUB(this.selected + 1)} is given (read-only)`;
    this.applyBtn.hidden = !this.proof.canApplyToSource(this.selected);
  }

  _showSelectedStep() {
    const side = this._editedSide();
    const st = side ? { diagram: side.doc } : this.proof.steps[this.selected];
    if (!st) return;
    this._showLock(side ? side.readOnly : this.proof.isLocked(this.selected));
    if (!this.stepEditor) {
      this.stepEditor = new DiagramEditor(this.editorWrap, { doc: st.diagram, embedded: true });
      // A rewrite in a proof makes the next step (the selected one stays as it was)
      this.stepEditor.canvas.hooks.onRewriteRequest = (ruleId, ids) => this._rewriteStep(ruleId, ids);
      this.stepEditor.canvas.hooks.onOp = op => this._onCanvasOp(op);
      requestAnimationFrame(() => this.stepEditor.canvas.fitToContent());
      // Thumbnails follow the step editor's view orientation
      this.stepEditor.viewSelectEl.addEventListener('change', () => this.render());
    } else if (this.stepEditor.currentDocId !== st.diagram.id) {
      this.stepEditor.showDocument(st.diagram);
      this.stepEditor.canvas.fitToContent();
    }
  }

  /** A given step (an exercise's start or goal) is shown but cannot be edited: a cover over its editor. */
  _showLock(locked) {
    // (the step's caption says "given"; trying to edit it says why it can't be)
    this.editorWrap.classList.toggle('locked-step', locked);
    if (this.stepEditor) {
      const cv = this.stepEditor.canvas;
      if (!!cv.givenStep !== locked) {
        cv.givenStep = locked;
        if (!locked) cv.draw();
        this.stepEditor._refreshDerivedNote();
        this.stepEditor._refreshInspector();
      }
    }
    if (locked && this.stepEditor) requestAnimationFrame(() => this.stepEditor && this.stepEditor.canvas.fitToContent());
  }

  _toast(msg) {
    const el = document.createElement('div');
    el.className = 'circuit-toast';
    el.textContent = msg;
    this.el.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  onResize() { if (this.stepEditor) this.stepEditor.onResize(); }

  destroy() {
    window.removeEventListener('qpp:rule-pick', this._onRulePick);
    window.removeEventListener('qpp:proof-step-ask', this._onStepAsk);
    window.removeEventListener('pointermove', this._stepMM);
    window.removeEventListener('pointerup', this._stepMU); window.removeEventListener('pointercancel', this._stepMU);
    if (this._stepDrag && this._stepDrag.ghost) this._stepDrag.ghost.remove();
    if (this.proof) this.proof.offChange(this._onProofChange);
    DocumentStore.offListChange(this._onStoreChange);
    Session.offChange(this._onSessionRename);
    if (this._pending) cancelAnimationFrame(this._pending);
    if (this.stepEditor) this.stepEditor.destroy();
    this.el.remove();
  }
}

/** One <datalist> of rule names for every rule box (typing one picks it). */
function ensureRuleList() {
  if (typeof document === 'undefined' || document.getElementById('qpp-rule-names')) return;
  const dl = document.createElement('datalist');
  dl.id = 'qpp-rule-names';
  for (const r of RULES) { if (r.kind === 'inference') continue; const o = document.createElement('option'); o.value = r.name; o.label = r.ref; dl.appendChild(o); }
  document.body.appendChild(dl);
}

/**
 * Draw a diagram, fitted, into a small canvas (in the given view orientation).
 * opts: { width, height, maxZoom } — the textbook's figures draw larger.
 */
export function drawThumbnail(cv, doc, orientation, { width = THUMB_W, height = THUMB_H, maxZoom = 1 } = {}) {
  const THUMB_W = width, THUMB_H = height;
  const dpr = window.devicePixelRatio || 1;
  cv.width = THUMB_W * dpr; cv.height = THUMB_H * dpr;
  cv.style.width = THUMB_W + 'px'; cv.style.height = THUMB_H + 'px';
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#1e1e1e'; ctx.fillRect(0, 0, THUMB_W, THUMB_H);
  if (!doc.nodes.size) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('empty', THUMB_W / 2, THUMB_H / 2);
    return;
  }
  doc.refreshLegs();
  const o = orientation || { a: 1, b: 0, c: 0, d: 1 };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of doc.nodes.values()) {
    const p = orient(o, n.x, n.y), pad = n.radius + 14;
    x0 = Math.min(x0, p.x - pad); x1 = Math.max(x1, p.x + pad);
    y0 = Math.min(y0, p.y - pad); y1 = Math.max(y1, p.y + pad);
  }
  const z = Math.min(maxZoom, (THUMB_W - 8) / (x1 - x0), (THUMB_H - 8) / (y1 - y0));
  const sums = doc.sumIndices || [];
  const shift = sums.length ? 10 : 0;          // room for Σᵢ on the left
  ctx.save();
  ctx.translate(THUMB_W / 2 + shift - ((x0 + x1) / 2) * z, THUMB_H / 2 - ((y0 + y1) / 2) * z);
  ctx.scale(z, z);
  ctx.transform(o.a, o.b, o.c, o.d, 0, 0);
  ctx.__orient = o;
  for (const w of doc.wires) w.draw(ctx, doc.nodes);
  for (const n of doc.nodes.values()) {
    const sel = n.selected; n.selected = false;
    n.draw(ctx);
    n.selected = sel;
  }
  ctx.restore();
  if (sums.length) drawSigma(ctx, THUMB_W / 2 + shift - ((x1 - x0) / 2) * z - 2, THUMB_H / 2, sums, 18);
}

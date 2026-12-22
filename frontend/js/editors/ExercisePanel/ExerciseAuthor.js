/**
 * ExerciseAuthor — the Exercise Area while an instructor writes an exercise
 * of their own (Session.current.exercise.draft).
 *
 *   ✎ Writing an exercise                      [Preview as a student]
 *   Title, level, statement, you're done when, not checked by the computer
 *   Checks         one card each: what it checks, its label; ＋ Add a check
 *   Starter        what students get: Save the workbook as it is now as the
 *                  starter · Put the starter back
 *   Try the checks on this workbook (your answer: they should pass) and on
 *                  the starter (they should not)
 *   Assign         to one of your classes; Update where it is assigned
 *   Stop making this an exercise
 *
 * The workbook itself keeps the author's own work (the model answer); only
 * the starter is assigned. See core/ExerciseAuthoring.js.
 */
import Session from '../../../core/js/workbooks/WorkbookSession.js';
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import Account from '../../../core/js/lib/Account.js';
import { renderMiniMarkup } from '../../../core/js/lib/MiniMarkup.js';
import { gradeExercise, patternsInLayout, codesInLayout } from '../../core/ExerciseGrader.js';
import {
  CHECK_KINDS, MATRIX_PROPERTIES, newCheck, hasDefaultLabel, captureFormula, captureNodes, nodesText,
  applyGoals, assignmentWorkbook, starterStore, starterSummary,
} from '../../core/ExerciseAuthoring.js';

const LEVEL_NAMES = { 1: '★ Warm-up', 2: '★★ Practice', 3: '★★★ Challenge' };

/** Elements, briefly. */
function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
/** Typing in the form is not a shortcut for the editors around it. */
const keepKeys = el => { el.addEventListener('keydown', e => e.stopPropagation()); return el; };

export default class ExerciseAuthor {
  /** @param {import('../../../core/js/editors/ExercisePanel/ExercisePanel.js').default} panel */
  constructor(panel) {
    this.panel = panel;
    this.trial = null;          // { here, starter } — the last "Try the checks"
    this.messages = new Map();  // per check index (capture errors) and 'assign'
    this.classes = null;        // the classes I teach, once loaded
  }

  get ex() { return Session.current.exercise; }

  /** Change the draft (the form keeps its focus: the panel does not re-render for its own edits). */
  update(patch, { rerender = false } = {}) {
    this.panel._quiet = !rerender;
    Session.setExercise({ ...this.ex, ...patch });
    this.panel._quiet = false;
    this.trial = null;
    if (rerender) this.panel.render();
  }

  setCheck(i, patch, opts) {
    const checks = this.ex.checks.slice();
    const before = checks[i];
    const next = { ...before, ...patch };
    if (hasDefaultLabel(before)) next.label = CHECK_KINDS[next.kind].label(next);
    checks[i] = next;
    this.update({ checks }, opts);
    if (next.kind === 'goal') applyGoals(DocumentStore.list('proof'), checks);
  }

  render(el) {
    const ex = this.ex;
    const head = h('div', 'exercise-head');
    head.append(h('span', 'exercise-number', '✎ Writing an exercise'), h('span', 'exercise-level', 'draft — students see it once you assign it'));
    const prev = h('button', 'wb-btn exercise-author-preview', 'Preview as a student');
    prev.title = 'See the Exercise Area as students will (Submit tries the checks; nothing is recorded)';
    prev.addEventListener('click', () => { this.panel._preview = true; this.panel.render(); });
    head.appendChild(prev);
    el.appendChild(head);
    el.appendChild(this._intro());
    el.appendChild(this._text());
    el.appendChild(this._checks());
    el.appendChild(this._starter());
    el.appendChild(this._try());
    el.appendChild(this._assign());
    const stop = h('button', 'wb-btn exercise-author-stop', 'Stop making this an exercise');
    stop.title = 'Make this a plain workbook again (the statement, checks and starter are dropped)';
    stop.addEventListener('click', () => confirmClick(stop, 'Drop the statement, checks and starter? Click again',
      () => { Session.setExercise(null); }));
    el.appendChild(stop);
  }

  _intro() {
    const p = h('p', 'exercise-dim exercise-author-intro');
    p.textContent = 'Set up what students start from and save it as the starter. Then solve it yourself in this workbook: '
      + 'the checks can capture their answers from yours. Try the checks on both, then assign it to a class.';
    return p;
  }

  /* ---- Title, level, statement ---- */

  _text() {
    const ex = this.ex;
    const box = h('div', 'exercise-author-section');
    const row = h('div', 'exercise-author-row');
    const title = keepKeys(h('input', 'exercise-author-title'));
    title.placeholder = 'Title';
    title.value = ex.title || '';
    title.addEventListener('input', () => this.update({ title: title.value }));
    const level = h('select', 'exercise-author-level');
    for (const [v, name] of Object.entries(LEVEL_NAMES)) { const o = h('option', null, name); o.value = v; level.appendChild(o); }
    level.value = String(ex.level || 1);
    level.addEventListener('change', () => this.update({ level: Number(level.value) }));
    row.append(title, level);
    box.appendChild(row);

    box.appendChild(this._label('The task', 'Students read this. **bold**, *italic*, `code`, and lines starting “- ” make a list.'));
    const st = keepKeys(h('textarea', 'exercise-author-statement'));
    st.rows = 6;
    st.value = ex.statement || '';
    const preview = h('div', 'exercise-statement exercise-author-statement-preview');
    const show = () => { preview.innerHTML = renderMiniMarkup(st.value || ''); preview.hidden = !st.value.trim(); };
    st.addEventListener('input', () => { show(); this.update({ statement: st.value }); });
    show();
    box.append(st, preview);

    box.appendChild(this._label('You’re done when'));
    const done = keepKeys(h('input', 'exercise-author-done'));
    done.placeholder = 'e.g. Submit says every check passes';
    done.value = ex.done || '';
    done.addEventListener('input', () => this.update({ done: done.value }));
    box.appendChild(done);

    box.appendChild(this._label('Not checked by the computer', 'One per line: parts you will read yourself (explanations, “why”).'));
    const un = keepKeys(h('textarea', 'exercise-author-ungraded'));
    un.rows = 2;
    un.value = (ex.ungraded || []).join('\n');
    un.addEventListener('input', () => this.update({ ungraded: un.value.split('\n').map(s => s.trim()).filter(Boolean) }));
    box.appendChild(un);
    return box;
  }

  _label(text, note) {
    const l = h('div', 'exercise-author-label', text);
    if (note) l.appendChild(h('span', 'exercise-author-note', ` ${note}`));
    return l;
  }

  /* ---- Checks ---- */

  /** The documents a check can name: diagrams of the student's (not proof steps, not generated), circuits, proofs. */
  _docs() {
    return DocumentStore.list().filter(d => !(d.kind === 'diagram' && (d.ownerProof || d.derivedFrom)));
  }

  _checks() {
    const ex = this.ex;
    const box = h('div', 'exercise-author-section');
    box.appendChild(h('h4', 'exercise-author-h', `Checks (${ex.checks.length})`));
    if (!ex.checks.length) box.appendChild(h('p', 'exercise-dim', 'No checks yet: without any, students get no Submit button.'));
    ex.checks.forEach((c, i) => box.appendChild(this._checkCard(c, i)));
    const add = h('select', 'exercise-author-add');
    const first = h('option', null, '＋ Add a check…'); first.value = ''; add.appendChild(first);
    for (const [k, v] of Object.entries(CHECK_KINDS)) { const o = h('option', null, v.menu); o.value = k; add.appendChild(o); }
    add.addEventListener('change', () => {
      if (!add.value) return;
      const c = newCheck(add.value, this._docs());
      const checks = [...ex.checks, c];
      this.update({ checks }, { rerender: true });
      applyGoals(DocumentStore.list('proof'), checks);
    });
    box.appendChild(add);
    return box;
  }

  _checkCard(c, i) {
    const card = h('div', 'exercise-author-check');
    const top = h('div', 'exercise-author-row');
    top.appendChild(h('span', 'exercise-author-kind', `${i + 1}. ${CHECK_KINDS[c.kind] ? CHECK_KINDS[c.kind].menu : c.kind}`));
    const up = h('button', 'classes-x', '↑'); up.title = 'Move up'; up.disabled = i === 0;
    up.addEventListener('click', () => { const cs = this.ex.checks.slice(); [cs[i - 1], cs[i]] = [cs[i], cs[i - 1]]; this.update({ checks: cs }, { rerender: true }); });
    const x = h('button', 'classes-x', '✕'); x.title = 'Remove this check';
    x.addEventListener('click', () => { const cs = this.ex.checks.filter((_, k) => k !== i); this.messages.delete(i); this.update({ checks: cs }, { rerender: true }); });
    top.append(up, x);
    card.appendChild(top);

    const label = keepKeys(h('input', 'exercise-author-check-label'));
    label.value = c.label || '';
    label.title = 'What students see next to ✓ or ✗';
    label.addEventListener('input', () => { const cs = this.ex.checks.slice(); cs[i] = { ...cs[i], label: label.value }; this.update({ checks: cs }); });
    const lrow = h('div', 'exercise-author-field');
    lrow.append(h('span', null, 'Students see'), label);
    card.appendChild(lrow);

    const body = h('div', 'exercise-author-check-body');
    const fields = FIELDS[c.kind];
    if (fields) fields.call(this, body, c, i);
    else body.appendChild(h('p', 'exercise-dim', 'This kind of check can only be kept as it is (it came from another exercise).'));
    card.appendChild(body);
    const msg = this.messages.get(i);
    if (msg) card.appendChild(h('p', `exercise-author-msg ${msg.kind}`, msg.text));
    return card;
  }

  /** A menu of documents of the given kinds; the check's `key` field names one. */
  _docSelect(c, i, key, kinds, { blank = false } = {}) {
    const sel = h('select');
    const docs = this._docs().filter(d => kinds.includes(d.kind));
    const names = docs.map(d => d.name);
    if (blank) { const o = h('option', null, '— any —'); o.value = ''; sel.appendChild(o); }
    for (const n of names) { const o = h('option', null, n); o.value = n; sel.appendChild(o); }
    if (c[key] && !names.includes(c[key])) { const o = h('option', null, `${c[key]} (missing)`); o.value = c[key]; sel.appendChild(o); }
    sel.value = c[key] || '';
    sel.addEventListener('change', () => this.setCheck(i, { [key]: sel.value || undefined }, { rerender: true }));
    return sel;
  }

  _field(body, label, ...els) {
    const row = h('div', 'exercise-author-field');
    row.append(h('span', null, label), ...els);
    body.appendChild(row);
    return row;
  }

  _number(c, i, key, { min = 0, blank = false } = {}) {
    const n = keepKeys(h('input', 'exercise-author-num'));
    n.type = 'number'; n.min = String(min);
    n.value = c[key] ?? '';
    if (blank) n.placeholder = 'any';
    n.addEventListener('change', () => {
      const v = n.value === '' ? undefined : Math.max(min, Math.round(Number(n.value)));
      this.setCheck(i, { [key]: v });
    });
    return n;
  }

  _checkbox(text, checked, onChange) {
    const lab = h('label', 'exercise-author-check-opt');
    const b = h('input'); b.type = 'checkbox'; b.checked = !!checked;
    b.addEventListener('change', () => onChange(b.checked));
    lab.append(b, ` ${text}`);
    return lab;
  }

  /* ---- Starter ---- */

  _starter() {
    const ex = this.ex;
    const box = h('div', 'exercise-author-section');
    box.appendChild(h('h4', 'exercise-author-h', 'Starter: what students get'));
    if (ex.starter) {
      const when = new Date(ex.starter.savedAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      box.appendChild(h('p', null, `Saved ${when}: ${starterSummary(ex.starter)}, with the panels as they were then.`));
    } else {
      box.appendChild(h('p', 'exercise-dim', 'No starter saved yet. Until there is one, assigning sends this workbook as it is — answer and all.'));
    }
    const row = h('div', 'exercise-author-row');
    const save = h('button', 'wb-btn', 'Save the workbook as it is now as the starter');
    save.title = 'Students start from exactly these documents and panels';
    save.addEventListener('click', () => {
      const go = () => {
        const wb = Session.capture();
        this.update({ starter: { documents: wb.documents, layout: wb.layout, savedAt: new Date().toISOString() } }, { rerender: true });
      };
      if (ex.starter) confirmClick(save, 'Replace the saved starter with the workbook as it is now? Click again', go); else go();
    });
    row.appendChild(save);
    if (ex.starter) {
      const back = h('button', 'wb-btn', 'Put the starter back');
      back.title = 'Replace this workbook’s documents with the starter (your answer in them is lost)';
      back.addEventListener('click', () => confirmClick(back, 'Replace this workbook with the starter (your answer is lost)? Click again', () => {
        const keep = { origin: Session.current.origin, storeId: Session.current.storeId, name: Session.current.name, exercise: this.ex };
        Session.openJSON({ ...Session.capture(), documents: keep.exercise.starter.documents, layout: keep.exercise.starter.layout },
          { origin: keep.origin, storeId: keep.storeId });
        Session.current = { ...Session.current, name: keep.name };
        Session.setExercise(keep.exercise);
      }));
      row.appendChild(back);
    }
    box.appendChild(row);
    return box;
  }

  /* ---- Try the checks ---- */

  _try() {
    const ex = this.ex;
    const box = h('div', 'exercise-author-section');
    box.appendChild(h('h4', 'exercise-author-h', 'Try the checks'));
    const btn = h('button', 'exercise-submit', 'Try them');
    btn.title = 'Run every check on this workbook and on the starter';
    btn.disabled = !ex.checks.length;
    btn.addEventListener('click', () => this.tryChecks());
    box.appendChild(btn);
    const t = this.trial;
    if (t) {
      const grid = h('div', 'exercise-author-trial');
      grid.appendChild(this._trialColumn('On this workbook (your answer: each should pass)', t.here, true));
      if (t.starter) grid.appendChild(this._trialColumn('On the starter (each should fail)', t.starter, false));
      else grid.appendChild(h('p', 'exercise-dim', 'Save a starter to try the checks on it too.'));
      box.appendChild(grid);
    }
    return box;
  }

  /** Grade the draft's checks on this workbook and on its starter (used by tests and drives too). */
  tryChecks() {
    const ex = this.ex;
    const formulas = this.panel.constructor.writtenFormulas();
    applyGoals(DocumentStore.list('proof'), ex.checks);
    const here = gradeExercise(ex.checks, { store: DocumentStore, formulas, patterns: this.panel.constructor.writtenPatterns(), codes: this.panel.constructor.writtenCodes() });
    const st = starterStore(ex);
    const starter = st ? gradeExercise(ex.checks, { store: st, formulas: [], patterns: patternsInLayout(ex.starter.layout), codes: codesInLayout(ex.starter.layout) }) : null;
    this.trial = { here, starter };
    this.panel.render();
    return this.trial;
  }

  _trialColumn(title, g, wantPass) {
    const col = h('div', 'exercise-author-trial-col');
    const good = g.results.filter(r => r.ok === wantPass).length;
    col.appendChild(h('div', 'exercise-author-trial-head ' + (good === g.total ? 'solved' : 'open'),
      `${title}: ${g.passed} of ${g.total} pass`));
    const ul = h('ul', 'exercise-grade-list');
    for (const r of g.results) {
      const li = h('li', (r.ok === wantPass ? 'ok' : 'fail'));
      li.append(h('span', 'exercise-grade-mark', r.ok ? '✓' : '✗'), h('span', 'exercise-grade-label', r.label));
      if (r.detail) li.append(h('span', 'exercise-grade-detail', ` — ${r.detail}`));
      if (r.ok !== wantPass) li.append(h('span', 'exercise-author-warn', wantPass ? '  ⚠ your answer does not pass this' : '  ⚠ students would pass this without doing anything'));
      ul.appendChild(li);
    }
    col.appendChild(ul);
    return col;
  }

  /* ---- Assign ---- */

  _assign() {
    const ex = this.ex;
    const box = h('div', 'exercise-author-section');
    box.appendChild(h('h4', 'exercise-author-h', 'Assign it'));
    if (!Account.user) { box.appendChild(h('p', 'exercise-dim', 'Log in (as a teacher) to assign it to a class.')); return box; }
    if (!(Account.user.roles || []).includes('instructor')) { box.appendChild(h('p', 'exercise-dim', 'Only teacher accounts can assign exercises to a class.')); return box; }
    const msg = this.messages.get('assign');
    if (msg) box.appendChild(h('p', `exercise-author-msg ${msg.kind}`, msg.text));
    if (!ex.title || !ex.title.trim()) box.appendChild(h('p', 'exercise-dim', 'Give it a title first.'));

    for (const a of ex.assigned || []) {
      const row = h('div', 'exercise-author-row');
      row.appendChild(h('span', null, `${a.number} in ${a.className}`));
      const upd = h('button', 'wb-btn', 'Update');
      upd.title = 'Send the statement, checks and starter as they are now (students’ saved work is not changed; Start over gives them the new starter)';
      upd.addEventListener('click', () => this._send('PUT', a));
      row.appendChild(upd);
      box.appendChild(row);
    }

    if (!this.classes) {
      this.classes = [];
      Account.api('GET', '/classes').then(cs => { this.classes = cs.filter(c => c.role === 'instructor'); this.panel.render(); },
        e => { this.messages.set('assign', { kind: 'error', text: e.message }); this.panel.render(); });
    }
    const left = this.classes.filter(c => !(ex.assigned || []).some(a => a.classId === c.id));
    if (left.length) {
      const row = h('div', 'exercise-author-row');
      const sel = h('select');
      for (const c of left) { const o = h('option', null, c.name); o.value = c.id; sel.appendChild(o); }
      const go = h('button', 'exercise-submit', 'Assign');
      go.disabled = !ex.title || !ex.title.trim();
      go.addEventListener('click', () => this._send('POST', { classId: sel.value }));
      row.append(h('span', null, 'To'), sel, go);
      box.appendChild(row);
    } else if (!(ex.assigned || []).length) {
      box.appendChild(h('p', 'exercise-dim', 'You have no classes yet: create one in 👥 Classes.'));
    }
    if (Session.current.origin !== 'mine')
      box.appendChild(h('p', 'exercise-dim', 'Keep this workbook (▤ Workbooks ▸ Save a copy…) so you can come back to update the exercise.'));
    return box;
  }

  async _send(method, target) {
    this.messages.delete('assign');
    try {
      const workbook = assignmentWorkbook(Session.capture(this.ex.title.trim()));
      const assigned = (this.ex.assigned || []).slice();
      if (method === 'POST') {
        const a = await Account.api('POST', '/assignments', { classId: target.classId, workbook });
        const cls = this.classes.find(c => c.id === target.classId);
        assigned.push({ id: a.id, classId: a.classId, className: cls ? cls.name : '', number: a.number });
        this.messages.set('assign', { kind: 'ok', text: `Assigned as ${a.number} in ${cls ? cls.name : 'the class'}. Its students find it in 👥 Classes.` });
      } else {
        try {
          await Account.api('PUT', `/assignments/${target.id}`, { workbook });
          this.messages.set('assign', { kind: 'ok', text: `Updated ${target.number} in ${target.className}.` });
        } catch (e) {
          if (!/No such assignment/.test(e.message)) throw e;
          assigned.splice(assigned.findIndex(a => a.id === target.id), 1);
          this.messages.set('assign', { kind: 'error', text: `${target.number} in ${target.className} was withdrawn; assign it again to bring it back.` });
        }
      }
      this.update({ assigned }, { rerender: true });
      if (Session.canSave) await Session.save();
    } catch (e) { this.messages.set('assign', { kind: 'error', text: e.message }); }
    this.panel.render();
  }
}

/** A second click confirms (the app has no dialogs). */
export function confirmClick(btn, question, action) {
  if (btn.dataset.armed) { action(); return; }
  btn.dataset.armed = '1';
  const was = btn.textContent;
  btn.textContent = question;
  btn.classList.add('armed');
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = was; btn.classList.remove('armed'); } }, 4000);
}

/**
 * Each check kind's fields (called with `this` = the ExerciseAuthor).
 * @type {Object<string, (body: HTMLElement, c: object, i: number) => void>}
 */
const FIELDS = {
  diagram(body, c, i) {
    this._field(body, 'Diagram', this._docSelect(c, i, 'doc', ['diagram', 'circuit']));
    const eq = keepKeys(h('input', 'exercise-author-latex'));
    eq.value = c.equals || '';
    eq.placeholder = 'a Dirac formula (LaTeX), or capture it from the diagram';
    eq.spellcheck = false;
    eq.addEventListener('change', () => this.setCheck(i, { equals: eq.value.trim() }));
    const cap = h('button', 'wb-btn', 'Capture from the diagram');
    cap.title = 'Use the diagram’s value as it is now (draw your answer in it first)';
    cap.addEventListener('click', () => {
      const doc = this._docs().find(d => d.name === c.doc);
      const r = captureFormula(doc);
      if (r.error) this.messages.set(i, { kind: 'error', text: r.error });
      else { this.messages.set(i, { kind: 'ok', text: `Captured from “${c.doc}” as it is now.` }); this.setCheck(i, { equals: r.latex }, { rerender: true }); return; }
      this.panel.render();
    });
    this._field(body, 'Equals', eq, cap);
    const pieces = this._checkbox('…and is built from the same pieces as now', !!c.nodes, on => {
      const doc = this._docs().find(d => d.name === c.doc);
      this.setCheck(i, { nodes: on ? captureNodes(doc) || undefined : undefined }, { rerender: true });
    });
    pieces.title = 'So a diagram with the same value made another way does not count';
    body.appendChild(pieces);
    if (c.nodes) body.appendChild(h('div', 'exercise-author-note', `Pieces: ${nodesText(c.nodes) || 'none'}`));
  },

  goal(body, c, i) {
    this._field(body, 'Proof', this._docSelect(c, i, 'proof', ['proof']));
    this._field(body, 'Steps of their own, at least', this._number(c, i, 'minSteps', { min: 1 }));
    body.appendChild(this._checkbox('every step must claim = (not ≈)', c.relation === '=', on => this.setCheck(i, { relation: on ? '=' : undefined })));
    // the way it is done: one of their steps must have these pieces in it (e.g. a cup, for a snake)
    const has = Object.entries(c.stepHas || {});
    const way = h('div', 'exercise-author-props');
    const PIECES = { cup: 'cup', cap: 'cap', swap: 'swap', morphism: 'box', state: 'state', effect: 'effect', 'z-spider': 'Z spider', 'x-spider': 'X spider', hadamard: 'H', scalar: 'number' };
    const write = list => {
      const o = {}; for (const [t, n] of list) if (t && n > 0) o[t] = n;
      this.setCheck(i, { stepHas: Object.keys(o).length ? o : undefined, stepHint: undefined }, { rerender: true });
    };
    has.forEach(([type, n], k) => {
      const num = keepKeys(h('input', 'exercise-author-num')); num.type = 'number'; num.min = '1'; num.value = n;
      num.addEventListener('change', () => { const l = has.slice(); l[k] = [type, Math.max(1, Math.round(Number(num.value) || 1))]; write(l); });
      const t = h('select');
      for (const [v, name] of Object.entries(PIECES)) { const o = h('option', null, name); o.value = v; t.appendChild(o); }
      t.value = type;
      t.addEventListener('change', () => { const l = has.slice(); l[k] = [t.value, n]; write(l); });
      const x = h('button', 'classes-x', '✕'); x.title = 'Drop this';
      x.addEventListener('click', () => write(has.filter((_, j) => j !== k)));
      const row = h('span', 'exercise-author-check-opt'); row.append(num, t, x);
      way.appendChild(row);
    });
    const more = h('button', 'wb-btn', has.length ? '＋' : '＋ Require a piece in one of their steps');
    more.title = 'So the proof must go a given way: e.g. at least 1 cup, for a proof through a snake';
    more.addEventListener('click', () => write([...has, ['cup', 1]]));
    way.appendChild(more);
    this._field(body, 'One of their steps has, at least', way);
    body.appendChild(h('div', 'exercise-author-note',
      'The proof’s first and last steps are given and locked for students; they fill in the steps between and name each rule. '
      + 'Save the starter with the proof as just those two steps.'));
  },

  proof(body, c, i) {
    this._field(body, 'Proof', this._docSelect(c, i, 'proof', ['proof']));
    this._field(body, 'Steps, at least', this._number(c, i, 'minSteps', { min: 2, blank: true }));
    body.appendChild(this._checkbox('every step names its rule', c.notes, on => this.setCheck(i, { notes: on || undefined })));
    body.appendChild(this._checkbox('every step must claim = (not ≈)', c.relation === '=', on => this.setCheck(i, { relation: on ? '=' : undefined })));
  },

  formula(body, c, i) {
    this._field(body, 'For the diagram', this._docSelect(c, i, 'doc', ['diagram', 'circuit']));
    const t = h('select');
    for (const [v, text] of [['', 'written any way'], ['true', 'written with ⊗'], ['false', 'written without ⊗']]) { const o = h('option', null, text); o.value = v; t.appendChild(o); }
    t.value = c.tensor === undefined ? '' : String(c.tensor);
    t.addEventListener('change', () => this.setCheck(i, { tensor: t.value === '' ? undefined : t.value === 'true' }));
    this._field(body, 'Formula', t);
    body.appendChild(h('div', 'exercise-author-note', 'Students write it in a Dirac Formula Editor showing that diagram (or keep it with ＋ Save Formula); it must equal the diagram exactly.'));
  },

  matrix(body, c, i) {
    this._field(body, 'Diagram', this._docSelect(c, i, 'doc', ['diagram', 'circuit']));
    const props = h('div', 'exercise-author-props');
    for (const [k, name] of Object.entries(MATRIX_PROPERTIES)) {
      props.appendChild(this._checkbox(name, (c.is || []).includes(k), on => {
        const is = new Set(c.is || []); on ? is.add(k) : is.delete(k);
        this.setCheck(i, { is: [...is] });
      }));
    }
    this._field(body, 'It is', props);
    this._field(body, 'Rank', this._number(c, i, 'rank', { min: 0, blank: true }));
    body.appendChild(h('div', 'exercise-author-note', 'Every box in it needs numbers (from the Numbers Editor), not just a symbol.'));
  },

  circuit(body, c, i) {
    this._field(body, 'Circuit', this._docSelect(c, i, 'doc', ['circuit']));
    this._field(body, 'Columns of gates, at least', this._number(c, i, 'minColumns', { min: 1 }));
  },

  choice(body, c, i) {
    const q = keepKeys(h('textarea', 'exercise-author-text'));
    q.rows = 2; q.value = c.question || '';
    q.placeholder = 'The question (MiniMarkup: **bold**, $math$)';
    q.addEventListener('change', () => this.setCheck(i, { question: q.value.trim() }));
    this._field(body, 'Question', q);
    const opts = keepKeys(h('textarea', 'exercise-author-text'));
    opts.rows = Math.max(3, (c.options || []).length);
    opts.value = (c.options || []).join('\n');
    opts.placeholder = 'One option per line';
    opts.addEventListener('change', () => {
      const options = opts.value.split('\n').map(x => x.trim()).filter(Boolean);
      const keep = (Array.isArray(c.answer) ? c.answer : [c.answer]).filter(k => k < options.length);
      this.setCheck(i, { options, answer: Array.isArray(c.answer) ? keep : (keep[0] ?? 0) }, { rerender: true });
    });
    this._field(body, 'Options', opts);
    // which are right: one ticked is a single-answer question; more is "tick all that apply"
    const right = h('div', 'exercise-author-props');
    const marked = new Set(Array.isArray(c.answer) ? c.answer : [c.answer]);
    (c.options || []).forEach((o, k) => right.appendChild(this._checkbox(o || `option ${k + 1}`, marked.has(k), on => {
      const m = new Set(marked); on ? m.add(k) : m.delete(k);
      const list = [...m].sort((a, b) => a - b);
      if (!list.length) return;
      this.setCheck(i, { answer: list.length === 1 ? list[0] : list }, { rerender: true });
    })));
    this._field(body, 'Right answer(s)', right);
    const ex = keepKeys(h('textarea', 'exercise-author-text'));
    ex.rows = 2; ex.value = c.explain || '';
    ex.placeholder = 'Shown once it is answered right: why it is right';
    ex.addEventListener('change', () => this.setCheck(i, { explain: ex.value.trim() || undefined }));
    this._field(body, 'Explanation', ex);
    body.appendChild(h('div', 'exercise-author-note', 'Students answer in the Exercise Area; Submit marks it. More than one right answer makes it “tick all that apply”.'));
  },

  newProof(body, c, i) {
    const s = h('select');
    for (const [v, text] of [['false', 'with at least one concrete piece (a basis state, H, a spider, a number)'], ['true', 'with symbols only (f, ψ, …) and wires']]) { const o = h('option', null, text); o.value = v; s.appendChild(o); }
    s.value = String(!!c.symbolic);
    s.addEventListener('change', () => this.setCheck(i, { symbolic: s.value === 'true' }));
    this._field(body, 'A proof', s);
    const ex = h('div', 'exercise-author-note', `It must not be one of the proofs there were when this check was added: ${(c.exclude || []).join(', ') || 'none'}.`);
    const re = h('button', 'wb-btn', 'Use the proofs there are now');
    re.addEventListener('click', () => this.setCheck(i, { exclude: DocumentStore.list('proof').map(p => p.name) }, { rerender: true }));
    body.append(ex, re);
  },
};

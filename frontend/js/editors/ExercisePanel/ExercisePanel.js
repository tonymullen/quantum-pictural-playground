/**
 * ExercisePanel — the textbook exercise this workbook is a starter for.
 *
 *   ┌ Exercise 3.4 · ★★ Practice ─────────────────────────────┐
 *   │ Up to a number                                           │
 *   │ statement …                                              │
 *   │ You're done when: …                                      │
 *   │ Proof “…”: ✓ Solved / what is still missing              │
 *   │ [Submit]  3 of 4 checks pass  ✓ … ✗ … (what is missing)  │
 *   │ Not checked by the computer: …                           │
 *   │ 📖 Read it in the textbook — the hints are there          │
 *   └──────────────────────────────────────────────────────────┘
 *
 * The exercise comes with the workbook (Session.current.exercise) and stays
 * with any copy saved from it. Proofs with a goal (ProofDocument.goal) show
 * their progress live; solving one is logged (Activity).
 *
 * Exercises with `checks` get a Submit button: the grader (ExerciseGrader)
 * runs them on the work as it is now and says, for each, whether it passes
 * and if not what is still missing. `ungraded` lists the parts it cannot
 * check. Each submission is logged.
 */
import Session from '../../workbooks/WorkbookSession.js';
import DocumentStore from '../DocumentStore.js';
import Activity from '../../core/Activity.js';
import { renderMiniMarkup } from '../../core/MiniMarkup.js';
import { gradeExercise } from '../../core/ExerciseGrader.js';

export const LEVELS = { 1: '★ Warm-up', 2: '★★ Practice', 3: '★★★ Challenge' };

export default class ExercisePanel {
  static get typeName() { return 'Exercise Area'; }

  constructor(containerEl) {
    this.container = containerEl;
    this.el = document.createElement('div');
    this.el.className = 'exercise-panel';
    this.container.appendChild(this.el);
    this._grade = null;          // the last submission's results, kept until the exercise changes
    this._gradeFor = null;
    this._onChange = () => { if (this._grade) this._grade.stale = true; this._schedule(); };
    Session.onChange(this._onChange);
    DocumentStore.onAnyChange(this._onChange);
    DocumentStore.onListChange(this._onChange);
    this.render();
  }

  getState() { return {}; }

  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
  }

  render() {
    const ex = Session.current.exercise;
    const el = this.el;
    el.innerHTML = '';
    if (!ex) {
      el.appendChild(this._p('This workbook is not a textbook exercise. The exercises are in ▤ Workbooks ▸ Demos ▸ Textbook, one folder per chapter.', 'exercise-dim'));
      return;
    }
    const head = document.createElement('div');
    head.className = 'exercise-head';
    head.append(this._span(`Exercise ${ex.number}`, 'exercise-number'), this._span(LEVELS[ex.level] || '', `exercise-level level-${ex.level}`));
    el.appendChild(head);
    if (ex.title) { const h = document.createElement('h3'); h.textContent = ex.title; el.appendChild(h); }
    const body = document.createElement('div');
    body.className = 'exercise-statement';
    body.innerHTML = renderMiniMarkup(ex.statement || '');
    el.appendChild(body);
    if (ex.done) {
      const done = document.createElement('div');
      done.className = 'exercise-done';
      done.innerHTML = `<span class="exercise-done-label">You're done when:</span> ${renderMiniMarkup(ex.done).replace(/^<p>|<\/p>$/g, '')}`;
      el.appendChild(done);
    }
    // Live progress of the proofs that are this exercise's goals
    for (const p of DocumentStore.list('proof')) {
      const st = p.goalStatus && p.goalStatus();
      if (!st) continue;
      const row = this._p(`${p.name}: ${st.message}`, 'exercise-status ' + (st.solved ? 'solved' : 'open'));
      el.appendChild(row);
      const key = `${ex.id}\u0000${p.id}`;
      if (st.solved && !ExercisePanel._solved.has(key)) {
        ExercisePanel._solved.add(key);
        Activity.log('exercise-solved', { exercise: ex.id, proof: p.name });
      } else if (!st.solved) ExercisePanel._solved.delete(key);
    }
    if (ex.checks && ex.checks.length) this._renderSubmit(ex);
    if (ex.book && /^textbook\/[\w./#-]+$/.test(ex.book)) {
      const a = document.createElement('a');
      a.className = 'exercise-book'; a.href = ex.book; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '📖 Read it in the textbook — the hints are there';
      a.addEventListener('click', () => Activity.log('exercise-book-opened', { exercise: ex.id }));
      el.appendChild(a);
    }
  }

  /** The Submit button, the last submission's results, and what is not auto-graded. */
  _renderSubmit(ex) {
    if (this._gradeFor !== ex.id) { this._grade = null; this._gradeFor = ex.id; }
    const box = document.createElement('div');
    box.className = 'exercise-grade';
    const bar = document.createElement('div');
    bar.className = 'exercise-grade-bar';
    const btn = document.createElement('button');
    btn.className = 'exercise-submit';
    btn.textContent = this._grade ? 'Submit again' : 'Submit';
    btn.title = 'Check your work against this exercise';
    btn.addEventListener('click', () => this.submit());
    bar.appendChild(btn);
    const g = this._grade;
    if (g) {
      const all = g.passed === g.total;
      bar.appendChild(this._span(all ? `✓ All ${g.total} checks pass` : `${g.passed} of ${g.total} checks pass`,
        'exercise-grade-score ' + (all ? 'solved' : 'open')));
      if (g.stale) bar.appendChild(this._span('· changed since', 'exercise-dim'));
    }
    box.appendChild(bar);
    if (g) {
      const ul = document.createElement('ul');
      ul.className = 'exercise-grade-list';
      for (const r of g.results) {
        const li = document.createElement('li');
        li.className = r.ok ? 'ok' : 'fail';
        li.append(this._span(r.ok ? '✓' : '✗', 'exercise-grade-mark'), this._span(r.label, 'exercise-grade-label'));
        if (r.detail) li.append(this._span(r.ok ? ` (${r.detail})` : ` — ${r.detail}`, 'exercise-grade-detail'));
        ul.appendChild(li);
      }
      box.appendChild(ul);
    }
    if (ex.ungraded && ex.ungraded.length) {
      const u = document.createElement('div');
      u.className = 'exercise-ungraded';
      u.appendChild(this._span('Not checked by the computer: ', 'exercise-dim'));
      u.appendChild(document.createTextNode(ex.ungraded.join('; ')));
      box.appendChild(u);
    }
    this.el.appendChild(box);
  }

  /** Grade the work as it is now (also used by tests and drives). */
  submit() {
    const ex = Session.current.exercise;
    if (!ex || !ex.checks) return null;
    const g = gradeExercise(ex.checks, { store: DocumentStore, formulas: ExercisePanel.writtenFormulas() });
    this._grade = { ...g, stale: false };
    this._gradeFor = ex.id;
    Activity.log('exercise-submitted', { exercise: ex.id, passed: g.passed, total: g.total,
      failed: g.results.filter(r => !r.ok).map(r => r.label) });
    this.render();
    return g;
  }

  /**
   * What the student has written in Dirac Formula Editors: each editor's own
   * expression (if they typed it, not Generate) for its linked document, and
   * every saved formula (not tied to a document).
   */
  static writtenFormulas() {
    const out = [];
    const walk = n => {
      if (!n) return;
      if (n.type === 'split') { n.children.forEach(walk); return; }
      const st = n.state;
      if (n.editorType !== 'Dirac Formula Editor' || !st) return;
      if (st.authored && st.text) out.push({ docId: st.docId || null, text: st.text });
      for (const f of st.formulas || []) out.push({ docId: null, text: f });
    };
    walk(Session._layout && Session._layout.serialize());
    return out;
  }

  _p(text, cls) { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; }
  _span(text, cls) { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; }

  onResize() {}

  destroy() {
    Session.offChange(this._onChange);
    DocumentStore.offAnyChange(this._onChange);
    DocumentStore.offListChange(this._onChange);
    if (this._raf) cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

/** Exercises already logged as solved in this tab (so re-renders don't log twice). */
ExercisePanel._solved = new Set();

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
 *
 * Signed in, it also shows what the server has recorded for this exercise
 * (solved when, the last submission and what it still lacked) and that the
 * work is being saved by itself, with Start over to get the starter back.
 */
import Session from '../../workbooks/WorkbookSession.js';
import DocumentStore from '../DocumentStore.js';
import Activity from '../../core/Activity.js';
import { renderMiniMarkup } from '../../core/MiniMarkup.js';
import { gradeExercise } from '../../core/ExerciseGrader.js';
import Account from '../../core/Account.js';
import MyProgress from '../../core/MyProgress.js';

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
    this._onProgress = () => this._schedule();
    MyProgress.onChange(this._onProgress);
    Account.onChange(this._onProgress);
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
    if (Session.current.origin === 'view') this._renderViewing();
    else this._renderRecord(ex);
    if (ex.checks && ex.checks.length) this._renderSubmit(ex);
    if (Session.current.origin !== 'view') this._renderWork(ex);
    if (ex.book && /^textbook\/[\w./#-]+$/.test(ex.book)) {
      const a = document.createElement('a');
      a.className = 'exercise-book'; a.href = ex.book; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '📖 Read it in the textbook — the hints are there';
      a.addEventListener('click', () => Activity.log('exercise-book-opened', { exercise: ex.id }));
      el.appendChild(a);
    }
  }

  /** An instructor is reading a student's work. */
  _renderViewing() {
    const v = Session.current.viewing || {};
    const box = document.createElement('div');
    box.className = 'exercise-viewing';
    box.appendChild(this._p(`You are looking at ${v.student || 'a student'}’s work${v.savedAt ? `, as saved ${new Date(v.savedAt).toLocaleString()}` : ''}. It is read-only: your changes are not saved to it (Save a copy… keeps them in your own workbooks). Submit checks it without recording anything.`, 'exercise-viewing-note'));
    const back = document.createElement('button');
    back.className = 'wb-btn';
    back.textContent = '← Back to the class';
    back.addEventListener('click', () => window.dispatchEvent(new Event('qpp:show-classes')));
    box.appendChild(back);
    this.el.appendChild(box);
  }

  /** What the server has recorded for this exercise (signed in): solved, or the last submission. */
  _renderRecord(ex) {
    if (!Account.user) return;
    if (this._recordFor !== ex.id) { this._recordFor = ex.id; MyProgress.refresh(); }   // e.g. hints opened in the book since
    const e = MyProgress.get(ex.id);
    if (!e || (!e.submissions && !e.solvedAt)) return;
    const when = iso => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const box = document.createElement('div');
    box.className = 'exercise-record ' + (e.solvedAt ? 'solved' : 'open');
    const last = e.lastSubmission;
    if (e.solvedAt) {
      box.appendChild(this._span(`✓ Solved ${when(e.solvedAt)}`, 'exercise-record-head'));
      if (e.total) box.appendChild(this._span(` · every check passed (${e.total} of ${e.total})`, 'exercise-dim'));
      if (last && last.passed < last.total) box.appendChild(this._p(`Your last submission (${when(last.at)}) passed ${last.passed} of ${last.total}; it still counts as solved.`, 'exercise-dim'));
    } else if (last) {
      box.appendChild(this._span(`Last submitted ${when(last.at)}: ${last.passed} of ${last.total} checks`, 'exercise-record-head'));
      if (last.failed.length) {
        const ul = document.createElement('ul');
        ul.className = 'exercise-record-missing';
        for (const f of last.failed) { const li = document.createElement('li'); li.textContent = f; ul.appendChild(li); }
        box.appendChild(this._p('Still missing then:', 'exercise-dim'));
        box.appendChild(ul);
      }
    }
    if (e.hints && e.hints.length) box.appendChild(this._p(`Hints opened: ${e.hints.join(', ')}`, 'exercise-dim'));
    this.el.appendChild(box);
  }

  /** Signed in: the work saves itself (and Start over). Signed out: say how to keep it. */
  _renderWork(ex) {
    const box = document.createElement('div');
    box.className = 'exercise-work';
    if (!Account.reachable) { return; }
    if (!Account.user) {
      box.appendChild(this._p('Log in to keep your work on this exercise and your progress.', 'exercise-dim'));
      this.el.appendChild(box);
      return;
    }
    const a = Session.autosave, c = Session.current;
    const time = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    let text;
    if (a.state === 'saving' || a.state === 'pending') text = 'Saving your work…';
    else if (a.state === 'error') text = `Could not save your work: ${a.error}`;
    else if (c.origin === 'mine') text = `Your work is saved by itself in My Workbooks as “${c.name}”${a.at ? ` (saved ${time(a.at)})` : ''}.`;
    else text = 'Your work will be saved by itself to My Workbooks as soon as you change something.';
    box.appendChild(this._p(text, 'exercise-work-note' + (a.state === 'error' ? ' error' : '')));
    if (c.origin === 'mine') {
      const btn = document.createElement('button');
      btn.className = 'wb-btn exercise-start-over';
      btn.textContent = 'Start over';
      btn.title = 'Replace your work with the exercise’s starter (your recorded progress is kept)';
      btn.addEventListener('click', () => {
        if (!btn.dataset.armed) {
          btn.dataset.armed = '1'; btn.textContent = 'Replace your work with the starter? Click again';
          btn.classList.add('armed');
          setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Start over'; btn.classList.remove('armed'); } }, 4000);
          return;
        }
        Session.startOver().catch(e => console.error(e));
      });
      box.appendChild(btn);
    }
    this.el.appendChild(box);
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
    if (Session.current.origin === 'view') { this.render(); return g; }   // checking a student's work: not your own submission
    Activity.log('exercise-submitted', { exercise: ex.id, passed: g.passed, total: g.total,
      failed: g.results.filter(r => !r.ok).map(r => r.label) });
    MyProgress.noteSubmission(ex.id, g);
    this.render();
    return g;
  }

  /**
   * What the student has written in Dirac Formula Editors: each editor's own
   * expression (if they typed it, not Generate) for its linked document, and
   * every saved formula (each saved for the document it was written for).
   */
  static writtenFormulas() {
    const out = [];
    const walk = n => {
      if (!n) return;
      if (n.type === 'split') { n.children.forEach(walk); return; }
      const st = n.state;
      if (n.editorType !== 'Dirac Formula Editor' || !st) return;
      if (st.authored && st.text) out.push({ docId: st.docId || null, text: st.text });
      for (const f of st.formulas || []) out.push(typeof f === 'string' ? { docId: null, text: f } : { docId: f.docId || null, text: f.text });
    };
    walk(Session._layout && Session._layout.serialize());
    return out;
  }

  _p(text, cls) { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; }
  _span(text, cls) { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; }

  onResize() {}

  destroy() {
    Session.offChange(this._onChange);
    MyProgress.offChange(this._onProgress);
    Account.offChange(this._onProgress);
    DocumentStore.offAnyChange(this._onChange);
    DocumentStore.offListChange(this._onChange);
    if (this._raf) cancelAnimationFrame(this._raf);
    this.el.remove();
  }
}

/** Exercises already logged as solved in this tab (so re-renders don't log twice). */
ExercisePanel._solved = new Set();

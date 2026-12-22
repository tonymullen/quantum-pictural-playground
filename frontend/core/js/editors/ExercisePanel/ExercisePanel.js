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
 *
 * Teachers can write exercises of their own: "Make this workbook an
 * exercise" (or "Make my own version" of one) turns the Exercise Area into
 * an authoring form (ExerciseAuthor) for the draft, which they then assign to
 * a class. Assignments show as "Assignment A1 · class".
 */
import Session from '../../workbooks/WorkbookSession.js';
import DocumentStore from '../DocumentStore.js';
import Activity from '../../lib/Activity.js';
import { renderMiniMarkup } from '../../lib/MiniMarkup.js';
import { gradeExercise, patternsInLayout, codesInLayout } from '../../../../js/core/ExerciseGrader.js';
import Account from '../../lib/Account.js';
import MyProgress from '../../lib/MyProgress.js';
import ExerciseAuthor, { confirmClick } from '../../../../js/editors/ExercisePanel/ExerciseAuthor.js';
import { newDraft, draftFrom, applyGoals } from '../../../../js/core/ExerciseAuthoring.js';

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
    this.author = new ExerciseAuthor(this);
    this._preview = false;       // an author looking at their draft as students will
    this._quiet = false;         // the authoring form's own edits: no re-render (it keeps its focus)
    this._onChange = () => { if (this._grade) this._grade.stale = true; if (!this._quiet) this._schedule(); };
    Session.onChange(this._onChange);
    // a re-render waits while someone types in the panel (it would take their cursor away)
    this.el.addEventListener('focusout', () => { if (this._deferred) { this._deferred = false; setTimeout(() => this._schedule(), 0); } });
    this._onProgress = () => this._schedule();
    MyProgress.onChange(this._onProgress);
    Account.onChange(this._onProgress);
    DocumentStore.onAnyChange(this._onChange);
    DocumentStore.onListChange(this._onChange);
    this.render();
  }

  getState() { return {}; }

  _schedule() {
    const a = document.activeElement;
    // (a radio or tick box keeps its focus across a re-render — see render — so it need not wait)
    if (a && this.el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !(a.dataset && a.dataset.choice)) { this._deferred = true; return; }
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
  }

  render() {
    // a question's option that had the keyboard focus gets it back after the re-render
    const a = document.activeElement;
    const refocus = a && this.el.contains(a) && a.dataset && a.dataset.choice ? { q: a.dataset.choice, k: a.dataset.opt } : null;
    this._render();
    if (refocus) {
      const b = [...this.el.querySelectorAll('input[data-choice]')].find(x => x.dataset.choice === refocus.q && x.dataset.opt === refocus.k);
      if (b) b.focus({ preventScroll: true });
    }
  }

  _render() {
    const ex = Session.current.exercise;
    const el = this.el;
    el.innerHTML = '';
    if (!ex) {
      this._preview = false;
      el.appendChild(this._p('This workbook is not an exercise. The textbook’s exercises are in ▤ Workbooks ▸ Demos ▸ Textbook, one folder per chapter; your class’s assignments are in 👥 Classes.', 'exercise-dim'));
      if (this._teacher()) {
        const b = document.createElement('button');
        b.className = 'wb-btn exercise-make';
        b.textContent = '✎ Make this workbook an exercise';
        b.title = 'Write a statement and checks for it, then assign it to one of your classes';
        b.addEventListener('click', () => Session.setExercise(newDraft(Session.current.name === 'Untitled workbook' ? '' : Session.current.name)));
        el.appendChild(b);
      }
      return;
    }
    if (ex.draft && !this._preview) { this.author.render(el); return; }
    if (ex.draft) {
      const bar = document.createElement('div');
      bar.className = 'exercise-viewing';
      bar.appendChild(this._p('Preview: this is what students will see. Submit tries the checks on this workbook; nothing is recorded.', 'exercise-viewing-note'));
      const back = document.createElement('button');
      back.className = 'wb-btn';
      back.textContent = '← Back to writing';
      back.addEventListener('click', () => { this._preview = false; this._grade = null; this.render(); });
      bar.appendChild(back);
      el.appendChild(bar);
    }
    if (Session.current.preview) {
      el.appendChild(this._p(`Preview of ${ex.number} as your students see it. Nothing here is saved or recorded.`, 'exercise-viewing exercise-viewing-note'));
    }
    const head = document.createElement('div');
    head.className = 'exercise-head';
    const number = ex.draft ? 'Exercise' : /^a-/.test(ex.id || '') ? `Assignment ${ex.number}` : `Exercise ${ex.number}`;
    head.append(this._span(number, 'exercise-number'), this._span(LEVELS[ex.level] || '', `exercise-level level-${ex.level}`));
    if (ex.className) head.appendChild(this._span(ex.className, 'exercise-level'));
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
      if (!this._records()) continue;
      if (st.solved && !ExercisePanel._solved.has(key)) {
        ExercisePanel._solved.add(key);
        Activity.log('exercise-solved', { exercise: ex.id, proof: p.name });
      } else if (!st.solved) ExercisePanel._solved.delete(key);
    }
    if (Session.current.origin === 'view') this._renderViewing();
    else if (this._records()) this._renderRecord(ex);
    if ((ex.checks || []).some(c => c.kind === 'choice')) this._renderQuestions(ex);
    if (ex.checks && ex.checks.length) this._renderSubmit(ex);
    if (this._records()) this._renderWork(ex);
    if (ex.book && /^textbook\/[\w./#-]+$/.test(ex.book)) {
      const a = document.createElement('a');
      a.className = 'exercise-book'; a.href = ex.book; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '📖 Read it in the textbook — the hints are there';
      a.addEventListener('click', () => Activity.log('exercise-book-opened', { exercise: ex.id }));
      el.appendChild(a);
    }
    if (this._teacher() && !ex.draft && Session.current.origin !== 'view') {
      const own = document.createElement('button');
      own.className = 'wb-btn exercise-make';
      own.textContent = '✎ Make my own version';
      own.title = 'Turn this into a draft of your own — the same statement and checks, with this workbook as its starter — to change and assign to a class';
      own.addEventListener('click', () => confirmClick(own, 'Make this workbook your own draft (it stops being this exercise)? Click again', () => {
        const wb = Session.capture();
        // (a textbook goal keeps its step count and relation on the proof: the draft's goal checks carry them)
        const proofs = DocumentStore.list('proof');
        const checks = (ex.checks || []).map(c => {
          const g = c.kind === 'goal' && (proofs.find(p => p.name === c.proof) || {}).goal;
          return g ? { ...c, minSteps: g.minSteps || 1, ...(g.relation ? { relation: g.relation } : {}) } : c;
        });
        const draft = draftFrom({ ...ex, checks }, { documents: wb.documents, layout: wb.layout, savedAt: new Date().toISOString() });
        // (a demo, an assignment, or one's work on an exercise is not saved over: the draft starts unsaved)
        const inPlace = Session.current.origin === 'mine' && !ex.id;
        Session.current = { ...Session.current, preview: false, name: `${ex.title || 'Exercise'} (my version)`,
          ...(inPlace ? {} : { origin: 'new', storeId: null }) };
        Session.setExercise(draft);
        applyGoals(DocumentStore.list('proof'), draft.checks);
      }));
      el.appendChild(own);
    }
  }

  /** Is the open workbook someone's own work on a real exercise (so it is recorded and saves itself)? */
  _records() {
    const ex = Session.current.exercise, c = Session.current;
    return !!(ex && ex.id && !ex.draft && c.origin !== 'view' && !c.preview);
  }

  _teacher() { return !!(Account.user && (Account.user.roles || []).includes('instructor')); }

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

  /**
   * The exercise's multiple-choice questions: a radio group per question (tick
   * boxes for "tick all that apply"), answered here and kept with the work.
   * After Submit each shows ✓ or ✗ — until its answer is changed — with the
   * explanation once right, and a hint when wrong (try again: Submit again).
   */
  _renderQuestions(ex) {
    const qs = ex.checks.filter(c => c.kind === 'choice');
    const box = document.createElement('div');
    box.className = 'exercise-questions';
    const head = document.createElement('h4');
    head.className = 'exercise-questions-head';
    head.textContent = qs.length === 1 ? 'Question' : `Questions (${qs.length})`;
    box.appendChild(head);
    const answers = ex.answers || {};
    const readOnly = Session.current.origin === 'view';
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    qs.forEach(c => {
      const multi = Array.isArray(c.answer);
      const given = answers[c.id];
      const picked = new Set((Array.isArray(given) ? given : given === undefined ? [] : [given]).map(Number));
      const g = this._grade && this._grade.results.find(r => r.id === c.id);
      // the mark from the last Submit holds only while the answer is the one that was submitted
      const graded = g && same(this._grade.answers[c.id], given) && picked.size ? g : null;
      const fs = document.createElement('fieldset');
      fs.className = 'exercise-question' + (graded ? (graded.ok ? ' ok' : ' fail') : '');
      const legend = document.createElement('legend');
      legend.className = 'exercise-question-text';
      if (graded) legend.appendChild(this._span(graded.ok ? '✓ ' : '✗ ', 'exercise-question-mark'));
      const qt = document.createElement('span');
      qt.innerHTML = renderMiniMarkup(c.question || c.label || '').replace(/^<p>|<\/p>$/g, '');
      legend.appendChild(qt);
      if (multi) legend.appendChild(this._span(' (tick all that apply)', 'exercise-dim'));
      fs.appendChild(legend);
      const name = `q-${ex.id || 'draft'}-${c.id}`;
      (c.options || []).forEach((opt, k) => {
        const lab = document.createElement('label');
        lab.className = 'exercise-option' + (picked.has(k) ? ' picked' : '');
        const inp = document.createElement('input');
        inp.type = multi ? 'checkbox' : 'radio';
        inp.name = name;
        inp.checked = picked.has(k);
        inp.disabled = readOnly;
        inp.dataset.choice = c.id; inp.dataset.opt = String(k);
        inp.addEventListener('change', () => {
          if (multi) {
            const next = new Set(picked); inp.checked ? next.add(k) : next.delete(k);
            Session.setAnswer(c.id, [...next]);
          } else if (inp.checked) Session.setAnswer(c.id, k);
        });
        const text = document.createElement('span');
        text.className = 'exercise-option-text';
        text.innerHTML = renderMiniMarkup(String(opt)).replace(/^<p>|<\/p>$/g, '');
        lab.append(inp, text);
        fs.appendChild(lab);
      });
      if (graded && graded.ok && c.explain) {
        const why = document.createElement('div');
        why.className = 'exercise-question-explain';
        why.innerHTML = renderMiniMarkup(c.explain).replace(/^<p>|<\/p>$/g, '');
        fs.appendChild(why);
      } else if (graded && !graded.ok && graded.detail) {
        fs.appendChild(this._p(graded.detail + ' — change your answer and Submit again.', 'exercise-question-hint'));
      }
      box.appendChild(fs);
    });
    this.el.appendChild(box);
  }

  /** Grade the work as it is now (also used by tests and drives). */
  submit() {
    const ex = Session.current.exercise;
    if (!ex || !ex.checks) return null;
    const answers = { ...(ex.answers || {}) };
    const g = gradeExercise(ex.checks, { store: DocumentStore, formulas: ExercisePanel.writtenFormulas(), answers, patterns: ExercisePanel.writtenPatterns(), codes: ExercisePanel.writtenCodes() });
    this._grade = { ...g, stale: false, answers };
    this._gradeFor = ex.id;
    if (!this._records()) { this.render(); return g; }   // a student's work, a preview, a draft: not your own submission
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

  /** The patterns in the session's Pattern Editors (for a 'pattern' check). */
  static writtenPatterns() { return patternsInLayout(Session._layout && Session._layout.serialize()); }
  /** The codes in the session's Code Editors (for a 'code' check). */
  static writtenCodes() { return codesInLayout(Session._layout && Session._layout.serialize()); }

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

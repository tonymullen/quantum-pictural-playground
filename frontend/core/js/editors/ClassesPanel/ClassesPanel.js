/**
 * ClassesPanel — classrooms (backend /api/classes).
 *
 *   Join a class         [code] Join                    (not shown to teachers)
 *   Your classes         one card each; click to open it
 *     as a student       its assignments (Open), its instructors; Leave
 *     as an instructor   how students join (with the class code / added by
 *                        email), the code and New code, Add students by
 *                        email, its assignments (Preview, Withdraw; they are
 *                        written in the Exercise Area), the roster and
 *                        invitations, and each student's progress through
 *                        the exercises
 *   Teach a class        [name] Create                   (teachers only; you become its instructor)
 *
 * An instructor drills into a student by clicking their name: every textbook
 * exercise, chapter by chapter, with its status, when it was solved, the
 * submissions and best score, what the last submission still lacked, the
 * hints opened, and Open their work (their saved copy, read-only). The panel
 * remembers where it was, so it comes back there after reading their work.
 *
 * Signed out (or with no server) it says what is needed instead.
 */
import App from '../../App.js';
import Account from '../../lib/Account.js';
import Session from '../../workbooks/WorkbookSession.js';
import MyProgress from '../../lib/MyProgress.js';
import { LEVELS } from '../ExercisePanel/ExercisePanel.js';

/** Where the panel was (the class and student shown), kept while the page is open. */
const remembered = { open: null, student: null };

const STATUS = { solved: '✓', attempted: '◐', opened: '·' };

/** An exercise id as its number, as the app reads it ("pqp03-ex05" → "3.5"; App.exerciseNumber), or as it is. */
export function exerciseLabel(id) {
  return App.exerciseNumber(id) || id;
}

export default class ClassesPanel {
  static get typeName() { return 'Classes'; }
  /** Classes only visits a panel, like the Workbook Browser: closing it brings back what it covered. */
  static get transient() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.container = containerEl;
    this.el = document.createElement('div');
    this.el.className = 'classes-panel';
    this.container.appendChild(this.el);
    this.open = st.open || remembered.open || null;   // the class shown in full
    this.student = remembered.student;                 // the student shown in full (instructors)
    this.studentDetail = null;
    this.catalogue = null;                             // the textbook's exercises (from the demos index)
    this.classes = null;                  // my classes (summaries), once loaded
    this.detail = null;                   // the open class: details (+ progress for instructors)
    this.message = null;                  // { text, kind: 'ok'|'error' }
    this._onAccount = () => { this.classes = null; this.detail = null; this.refresh(); };
    Account.onChange(this._onAccount);
    this.refresh();
  }

  getState() { return this.open ? { open: this.open } : {}; }

  /* ---- Data ---- */

  async refresh() {
    this.render();
    if (!Account.user) return;
    try {
      this.classes = await Account.api('GET', '/classes');
      if (this.open && !this.classes.some(c => c.id === this.open)) this.open = null;
      await this._loadDetail();
    } catch (e) { this._say(e.message, 'error'); }
    this.render();
  }

  async _loadDetail() {
    this.detail = null; this.studentDetail = null;
    remembered.open = this.open; remembered.student = this.student;
    if (!this.open) return;
    const d = await Account.api('GET', `/classes/${this.open}`);
    if (d.role === 'instructor') {
      d.progress = (await Account.api('GET', `/classes/${this.open}/progress`)).students;
      if (this.student && d.students.some(s => s.id === this.student)) {
        this.studentDetail = await Account.api('GET', `/classes/${this.open}/students/${this.student}`);
        if (!this.catalogue) {
          try { this.catalogue = (await Session.stores.demo.list()).filter(i => i.exercise); } catch { this.catalogue = []; }
        }
      } else this.student = remembered.student = null;
    }
    this.detail = d;
  }

  /** Show one student (or, with null, the whole class again). */
  async _showStudent(id) {
    this.student = id;
    this.studentDetail = null;
    this.render();
    try { await this._loadDetail(); } catch (e) { this._say(e.message, 'error'); }
    this.render();
  }

  /** Run an API action, show its message, reload. */
  async _do(fn, ok) {
    this.message = null;
    try {
      const out = await fn();
      if (ok) this._say(typeof ok === 'function' ? ok(out) : ok, 'ok');
    } catch (e) { this._say(e.message, 'error'); }
    await this.refresh();
  }

  _say(text, kind) { this.message = text ? { text, kind } : null; }

  /* ---- Rendering ---- */

  render() {
    const el = this.el;
    el.innerHTML = '';
    const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    this._h = h;
    el.appendChild(h('h2', 'classes-title', 'Classes'));
    if (!Account.reachable) {
      el.appendChild(h('p', 'classes-dim', 'Classes need the Playground’s server, and it is not running (or not set up for this site).'));
      return;
    }
    if (!Account.user) {
      el.appendChild(h('p', 'classes-dim', 'Log in to join a class, or to teach one.'));
      const b = h('button', 'wb-btn', 'Log in');
      b.addEventListener('click', () => window.dispatchEvent(new Event('qpp:login')));
      el.appendChild(b);
      return;
    }
    if (this.message) el.appendChild(h('p', `classes-msg ${this.message.kind}`, this.message.text));

    // Join (students; teachers create classes instead)
    const teacher = (Account.user.roles || []).includes('instructor');
    if (!teacher) {
      el.appendChild(this._form('Join a class', 'Class code', 'Join', async code => {
        const c = await Account.api('POST', '/classes/join', { code });
        this.open = c.id;
        return `You joined “${c.name}”`;
      }, { upper: true }));
    }

    // My classes
    el.appendChild(h('h3', null, 'Your classes'));
    if (!this.classes) el.appendChild(h('p', 'classes-dim', 'Loading…'));
    else if (!this.classes.length) el.appendChild(h('p', 'classes-dim', teacher ? 'None yet: create one below.' : 'None yet: join one with a code from your instructor.'));
    else {
      const list = h('div', 'classes-list');
      for (const c of this.classes) list.appendChild(this._card(c));
      el.appendChild(list);
    }

    // Teach (teachers only: accounts with the instructor role)
    if (!teacher) {
      if (!this.classes || !this.classes.some(c => c.role === 'instructor'))
        el.appendChild(h('p', 'classes-dim classes-teach-note', 'Teaching a class? Teacher accounts can create classes; ask the Playground’s administrator to make yours one.'));
      return;
    }
    el.appendChild(this._form('Teach a class', 'Class name', 'Create', async name => {
      const c = await Account.api('POST', '/classes', { name, enrollment: 'code' });
      this.open = c.id;
      return `Created “${c.name}”. Students join with the code ${c.joinCode}, or switch to adding them by email.`;
    }));
  }

  /** A one-field form: heading, input, button → action(value) → message. */
  _form(title, placeholder, label, action, { upper = false } = {}) {
    const h = this._h;
    const f = h('form', 'classes-form');
    f.appendChild(h('h3', null, title));
    const row = h('div', 'classes-row');
    const input = h('input'); input.placeholder = placeholder; input.spellcheck = false;
    if (upper) input.addEventListener('input', () => { input.value = input.value.toUpperCase(); });
    input.addEventListener('keydown', e => e.stopPropagation());
    const btn = h('button', 'wb-btn', label); btn.type = 'submit';
    row.append(input, btn);
    f.appendChild(row);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value.trim();
      if (v) this._do(() => action(v), out => out);
    });
    return f;
  }

  _card(c) {
    const h = this._h;
    const open = this.open === c.id;
    const card = h('div', `classes-card${open ? ' open' : ''}`);
    const head = h('div', 'classes-card-head');
    head.append(h('span', 'classes-card-name', c.name), h('span', `classes-role ${c.role}`, c.role === 'instructor' ? 'Instructor' : 'Student'));
    if (c.role === 'instructor' && c.joinCode) head.appendChild(h('span', 'classes-code-small', c.joinCode));
    head.addEventListener('click', async () => {
      this.open = open ? null : c.id;
      this.student = null;
      this.detail = null;
      this.render();
      try { await this._loadDetail(); } catch (e) { this._say(e.message, 'error'); }
      this.render();
    });
    card.appendChild(head);
    if (open) card.appendChild(this.detail && this.detail.id === c.id
      ? (c.role === 'instructor' ? this._instructorView(this.detail) : this._studentView(this.detail))
      : h('p', 'classes-dim', 'Loading…'));
    return card;
  }

  /** "A1" for this class's assignments, "3.5" for the textbook's. */
  _label(id, d = this.detail) {
    const a = d && (d.assignments || []).find(x => x.exerciseId === id);
    return a ? a.number : exerciseLabel(id);
  }

  /** Open a workbook in place of the current one, unless that would lose unsaved changes. */
  async _openWorkbook(fn) {
    const c = Session.current;
    if (Session.dirty && c.origin !== 'view' && !c.preview && !Session.autosaves) {
      this._say('Your open workbook has unsaved changes: save it first (or Save a copy…)', 'error');
      this.render();
      return;
    }
    try { await fn(); } catch (e) { this._say(e.message, 'error'); this.render(); }
  }

  _studentView(d) {
    const h = this._h, box = h('div', 'classes-body');
    const as = d.assignments || [];
    if (as.length) {
      const sec = h('div', 'classes-section');
      sec.appendChild(h('h4', null, `Assignments (${as.length})`));
      const ul = h('ul', 'classes-assignments');
      for (const a of as) {
        const e = MyProgress.get(a.exerciseId);
        const li = h('li');
        li.append(h('b', null, `${a.number} `), document.createTextNode(a.title), h('span', 'classes-dim', ` ${LEVELS[a.level] || ''}`));
        if (e) li.appendChild(h('span', `classes-assign-status ${e.status}`, e.status === 'solved' ? ' ✓ solved' : e.status === 'attempted' ? ' ◐ submitted' : ' · opened'));
        const open = h('button', 'wb-btn', e ? 'Continue' : 'Open');
        open.title = 'Open it (your work saves itself in My Workbooks)';
        open.addEventListener('click', () => this._openWorkbook(() => Session.open('assignment', a.id)));
        li.appendChild(open);
        ul.appendChild(li);
      }
      sec.appendChild(ul);
      box.appendChild(sec);
    }
    box.appendChild(h('p', null, `Instructor${d.instructors.length === 1 ? '' : 's'}: ${d.instructors.map(i => i.displayName).join(', ') || '—'}`));
    box.appendChild(h('p', 'classes-dim', 'Your progress through the textbook’s exercises and this class’s assignments, and your saved work on them, are shared with your instructors.'));
    const leave = h('button', 'wb-btn classes-danger', 'Leave this class');
    leave.addEventListener('click', () => this._confirm(leave, 'Leave? (You can rejoin with the code)',
      () => this._do(async () => { await Account.api('POST', `/classes/${d.id}/leave`); this.open = null; }, `You left “${d.name}”`)));
    box.appendChild(leave);
    return box;
  }

  _instructorView(d) {
    if (this.student) return this._studentView1(d);
    const h = this._h, box = h('div', 'classes-body');

    // How students join
    const how = h('div', 'classes-section');
    how.appendChild(h('h4', null, 'How students join'));
    for (const [v, text] of [['code', 'With the class code'], ['email', 'Only by me, by email']]) {
      const lab = h('label', 'classes-radio');
      const r = h('input'); r.type = 'radio'; r.name = `enroll-${d.id}`; r.checked = d.enrollment === v;
      r.addEventListener('change', () => this._do(() => Account.api('PATCH', `/classes/${d.id}`, { enrollment: v }),
        v === 'code' ? 'Students can now join with the code' : 'The code is off: add students by email'));
      lab.append(r, text);
      how.appendChild(lab);
    }
    if (d.enrollment === 'code') {
      const row = h('div', 'classes-row');
      row.append(h('span', 'classes-code', d.joinCode));
      const again = h('button', 'wb-btn', 'New code');
      again.title = 'Make a new code; the old one stops working';
      again.addEventListener('click', () => this._confirm(again, 'The old code will stop working. New code?',
        () => this._do(() => Account.api('POST', `/classes/${d.id}/code`), out => `The new code is ${out.joinCode}`)));
      row.append(again);
      how.appendChild(row);
      how.appendChild(h('p', 'classes-dim', 'Students enter this code in Classes ▸ Join a class.'));
    }
    box.appendChild(how);

    // Add by email
    const add = h('form', 'classes-section');
    add.appendChild(h('h4', null, 'Add students by email'));
    const ta = h('textarea', 'classes-emails');
    ta.placeholder = 'one or more addresses, separated by commas, spaces or new lines';
    ta.addEventListener('keydown', e => e.stopPropagation());
    const addBtn = h('button', 'wb-btn', 'Add'); addBtn.type = 'submit';
    add.append(ta, addBtn);
    add.appendChild(h('p', 'classes-dim', 'Someone who has not logged in yet is invited, and joins the class when they first log in.'));
    add.addEventListener('submit', e => {
      e.preventDefault();
      if (!ta.value.trim()) return;
      this._do(() => Account.api('POST', `/classes/${d.id}/students`, { emails: ta.value }), r => [
        r.added.length && `Added ${r.added.join(', ')}`,
        r.invited.length && `Invited ${r.invited.join(', ')} (they join when they first log in)`,
        r.already.length && `Already in the class: ${r.already.join(', ')}`,
        r.invalid.length && `Not email addresses: ${r.invalid.join(', ')}`,
      ].filter(Boolean).join('. '));
    });
    box.appendChild(add);

    box.appendChild(this._assignmentsSection(d));

    // Roster and progress
    const roster = h('div', 'classes-section');
    roster.appendChild(h('h4', null, `Students (${d.students.length})`));
    if (!d.students.length && !d.invites.length) roster.appendChild(h('p', 'classes-dim', 'No students yet.'));
    if (d.students.length) roster.appendChild(this._progressTable(d));
    if (d.invites.length) {
      roster.appendChild(h('p', 'classes-subhead', `Invited, not yet logged in (${d.invites.length})`));
      const ul = h('ul', 'classes-invites');
      for (const inv of d.invites) {
        const li = h('li', null, inv.email);
        const x = h('button', 'classes-x', '✕'); x.title = 'Withdraw the invitation';
        x.addEventListener('click', () => this._do(() => Account.api('DELETE', `/classes/${d.id}/invites/${encodeURIComponent(inv.email)}`), `Withdrew the invitation to ${inv.email}`));
        li.appendChild(x);
        ul.appendChild(li);
      }
      roster.appendChild(ul);
    }
    box.appendChild(roster);

    const others = d.instructors.filter(i => i.id !== Account.user.id);
    if (others.length) box.appendChild(h('p', 'classes-dim', `Also teaching: ${others.map(i => i.displayName).join(', ')}`));
    return box;
  }

  /** The class's assignments, for its instructor: Preview, Withdraw; how to write one. */
  _assignmentsSection(d) {
    const h = this._h, sec = h('div', 'classes-section');
    const as = d.assignments || [];
    sec.appendChild(h('h4', null, `Assignments (${as.length})`));
    if (as.length) {
      const ul = h('ul', 'classes-assignments');
      for (const a of as) {
        const solved = (d.progress || []).filter(s => s.progress[a.exerciseId] && s.progress[a.exerciseId].status === 'solved').length;
        const li = h('li');
        li.append(h('b', null, `${a.number} `), document.createTextNode(a.title),
          h('span', 'classes-dim', ` ${LEVELS[a.level] || ''} · solved by ${solved} of ${d.students.length} · set ${new Date(a.assignedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`));
        if (a.hidden) {
          const tag = h('span', 'classes-role admin-warn', 'hidden');
          tag.title = 'The administrator has hidden it: your students don’t see it for now';
          li.append(document.createTextNode(' '), tag);
        }
        const pv = h('button', 'wb-btn', 'Preview');
        pv.title = 'Open it as your students see it (nothing is saved or recorded)';
        pv.addEventListener('click', () => this._openWorkbook(() => Session.open('assignment', a.id, { preview: true })));
        const x = h('button', 'wb-btn classes-danger', 'Withdraw');
        x.title = 'Students no longer see it; their work and progress on it are kept';
        x.addEventListener('click', () => this._confirm(x, `Withdraw ${a.number}?`,
          () => this._do(() => Account.api('DELETE', `/assignments/${a.id}`), `Withdrew ${a.number}`)));
        li.append(pv, x);
        ul.appendChild(li);
      }
      sec.appendChild(ul);
    }
    sec.appendChild(h('p', 'classes-dim', 'To set one: write it in any workbook — in its Exercise Area, ✎ Make this workbook an exercise (or ✎ Make my own version of a textbook exercise) — then Assign it there. Its students find it here.'));
    return sec;
  }

  /** Students × exercises: ✓ solved, ◐ attempted (best score), · opened. */
  _progressTable(d) {
    const h = this._h;
    const byEmail = new Map((d.progress || []).map(s => [s.id, s.progress]));
    // the textbook's exercises in order, then the class's assignments in theirs
    const order = id => { const a = (d.assignments || []).findIndex(x => x.exerciseId === id); return a >= 0 ? `~${String(a).padStart(4, '0')}` : id; };
    const exIds = [...new Set((d.progress || []).flatMap(s => Object.keys(s.progress)))].sort((x, y) => order(x).localeCompare(order(y)));
    const wrap = h('div', 'classes-table-wrap');
    const t = h('table', 'classes-table');
    const head = h('tr');
    head.append(h('th', null, 'Student'), h('th', 'num', 'Solved'));
    for (const id of exIds) {
      const a = (d.assignments || []).find(x => x.exerciseId === id);
      const th = h('th', 'ex', this._label(id, d)); th.title = a ? `${a.number} ${a.title}` : id; head.appendChild(th);
    }
    head.appendChild(h('th'));
    t.appendChild(head);
    for (const s of d.students) {
      const p = byEmail.get(s.id) || {};
      const tr = h('tr');
      const who = h('td', 'who');
      const name = h('button', 'classes-student-link', s.displayName);
      name.title = `${s.displayName}’s progress, exercise by exercise`;
      name.addEventListener('click', () => this._showStudent(s.id));
      who.append(name, h('span', 'classes-dim', ` ${s.email || ''}`));
      tr.append(who, h('td', 'num', String(Object.values(p).filter(e => e.status === 'solved').length)));
      for (const id of exIds) {
        const e = p[id];
        const td = h('td', `ex ${e ? e.status : ''}`, e ? STATUS[e.status] : '');
        if (e) td.title = [`${this._label(id, d)}: ${e.status}`,
          e.submissions ? `${e.submissions} submission${e.submissions === 1 ? '' : 's'}, best ${e.bestPassed}/${e.total}` : 'not submitted',
          e.hints.length ? `hints opened: ${e.hints.join(', ')}` : 'no hints',
          e.lastActiveAt ? `last active ${new Date(e.lastActiveAt).toLocaleString()}` : ''].filter(Boolean).join('\n');
        tr.appendChild(td);
      }
      const x = h('button', 'classes-x', '✕'); x.title = `Remove ${s.email || s.displayName} from the class`;
      x.addEventListener('click', () => this._confirm(x, `Remove ${s.displayName}?`,
        () => this._do(() => Account.api('DELETE', `/classes/${d.id}/members/${s.id}`), `Removed ${s.email || s.displayName}`)));
      const td = h('td'); td.appendChild(x); tr.appendChild(td);
      t.appendChild(tr);
    }
    wrap.appendChild(t);
    if (exIds.length) {
      const key = h('p', 'classes-dim', '✓ solved (every check passed) · ◐ submitted, not yet all passing · · opened. ' + (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Hover') + ' a mark for details.');
      wrap.appendChild(key);
    } else wrap.appendChild(h('p', 'classes-dim', 'No exercise activity yet.'));
    return wrap;
  }

  /** One student, for their instructor: every exercise, chapter by chapter. */
  _studentView1(d) {
    const h = this._h, box = h('div', 'classes-body');
    const back = h('button', 'wb-btn classes-back', `← All students in ${d.name}`);
    back.addEventListener('click', () => this._showStudent(null));
    box.appendChild(back);
    const sd = this.studentDetail;
    if (!sd) { box.appendChild(h('p', 'classes-dim', 'Loading…')); return box; }
    const day = iso => iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—';
    const when = iso => iso ? new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';

    const head = h('div', 'classes-student-head');
    head.append(h('span', 'classes-card-name', sd.student.displayName), h('span', 'classes-dim', ` ${sd.student.email || ''}`));
    box.appendChild(head);
    box.appendChild(h('p', 'classes-dim', `Joined ${day(sd.joinedAt)} · last seen ${when(sd.student.lastSeenAt)}`));

    const catalogue = (this.catalogue || []).slice();
    // exercises with activity that the catalog does not list (e.g. from a newer book) still show
    for (const a of d.assignments || []) catalogue.push({ id: a.exerciseId, name: a.title, exercise: { number: a.number } });
    for (const id of Object.keys(sd.progress)) if (!catalogue.some(c => c.id === id)) catalogue.push({ id, name: id, exercise: { number: exerciseLabel(id) } });
    const entries = catalogue.map(c => ({ c, e: sd.progress[c.id] || null, w: sd.work.find(w => w.exerciseId === c.id) || null }));
    const solved = entries.filter(x => x.e && x.e.status === 'solved').length;
    const tried = entries.filter(x => x.e && x.e.status === 'attempted').length;
    const hints = entries.reduce((n, x) => n + (x.e ? x.e.hints.length : 0), 0);
    box.appendChild(h('p', 'classes-student-summary',
      `Solved ${solved} of ${catalogue.length} · ${tried} submitted, not yet solved · ${hints} hint${hints === 1 ? '' : 's'} opened`));

    // chapter by chapter
    const chapterOf = id => (/^a-/.test(id) ? 'A' : App.exerciseChapter(id) ?? null);   // A: the class's own assignments
    const rank = ch => (ch === 'A' ? 98 : ch ?? 99);
    const chapters = [...new Set(entries.map(x => chapterOf(x.c.id)))].sort((a, b) => rank(a) - rank(b));
    for (const ch of chapters) {
      box.appendChild(h('h4', null, ch === 'A' ? 'This class’s assignments' : ch ? `Chapter ${ch}` : 'Other'));
      const wrap = h('div', 'classes-table-wrap');
      const t = h('table', 'classes-table classes-student-table');
      const hr = h('tr');
      for (const col of ['Exercise', 'Status', 'Submissions', 'Hints', 'Last active', '']) hr.appendChild(h('th', null, col));
      t.appendChild(hr);
      for (const { c, e, w } of entries.filter(x => chapterOf(x.c.id) === ch)) {
        const tr = h('tr', e ? e.status : 'none');
        const title = /^a-/.test(c.id) ? c.name : (c.name || '').replace(/^\d+\.\d+\s*/, '');
        const ex = h('td', 'exname'); ex.append(h('b', null, c.exercise.number + ' '), document.createTextNode(title));
        const st = h('td', `status ${e ? e.status : ''}`);
        if (!e) st.textContent = '— not started';
        else if (e.status === 'solved') st.textContent = `✓ Solved ${day(e.solvedAt)}`;
        else if (e.status === 'attempted') {
          st.textContent = `◐ ${e.lastSubmission ? `${e.lastSubmission.passed} of ${e.lastSubmission.total}` : 'submitted'}`;
          if (e.lastSubmission && e.lastSubmission.failed.length) {
            const miss = h('div', 'classes-missing', `Still missing: ${e.lastSubmission.failed.join('; ')}`);
            st.appendChild(miss);
          }
        } else st.textContent = '· opened';
        const subs = h('td', 'num', e && e.submissions ? `${e.submissions} (best ${e.bestPassed}/${e.total})` : '—');
        const hn = h('td', 'num', e && e.hints.length ? e.hints.join(', ') : '—');
        if (e && e.hints.length) hn.title = 'Which hints they opened';
        const la = h('td', null, e ? when(e.lastActiveAt) : '—');
        const act = h('td');
        if (w) {
          const b = h('button', 'wb-btn', 'Open their work');
          b.title = `${sd.student.displayName}’s saved work on ${c.exercise.number}, as saved ${when(w.savedAt)} (read-only)`;
          b.addEventListener('click', () => this._openWork(sd, w));
          act.appendChild(b);
        }
        tr.append(ex, st, subs, hn, la, act);
        t.appendChild(tr);
      }
      wrap.appendChild(t);
      box.appendChild(wrap);
    }
    return box;
  }

  /** Open a student's saved work on an exercise, read-only, in place of the current workbook. */
  async _openWork(sd, w) {
    try {
      if (Session.dirty && Session.current.origin !== 'view') {
        this._say('Your open workbook has unsaved changes: save it first (or Save a copy…), then open the student’s work', 'error');
        this.render();
        return;
      }
      const { workbook, savedAt } = await Account.api('GET', `/classes/${this.open}/students/${sd.student.id}/work/${w.workbookId}`);
      Session.viewStudentWork(workbook, { student: sd.student.displayName, savedAt });
    } catch (e) { this._say(e.message, 'error'); this.render(); }
  }

  /** A second click confirms (the app has no dialogs): the button asks first. */
  _confirm(btn, question, action) {
    if (btn.dataset.armed) { action(); return; }
    btn.dataset.armed = '1';
    const was = btn.textContent;
    btn.textContent = question;
    btn.classList.add('armed');
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = was; btn.classList.remove('armed'); } }, 4000);
  }

  onResize() {}

  destroy() {
    Account.offChange(this._onAccount);
    this.el.remove();
  }
}

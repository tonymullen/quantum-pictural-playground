/**
 * ClassesPanel — classrooms (backend /api/classes).
 *
 *   Join a class         [code] Join                    (not shown to teachers)
 *   Your classes         one card each; click to open it
 *     as a student       its instructors; Leave
 *     as an instructor   how students join (with the class code / added by
 *                        email), the code and New code, Add students by
 *                        email, the roster and invitations, and each
 *                        student's progress through the exercises
 *   Teach a class        [name] Create                   (teachers only; you become its instructor)
 *
 * Signed out (or with no server) it says what is needed instead.
 */
import Account from '../../core/Account.js';

const STATUS = { solved: '✓', attempted: '◐', opened: '·' };

/** "pqp03-ex05" → "3.5" (other ids as they are). */
export function exerciseLabel(id) {
  const m = /^pqp(\d\d)-ex(\d\d)$/.exec(id);
  return m ? `${Number(m[1])}.${Number(m[2])}` : id;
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
    this.open = st.open || null;          // the class shown in full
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
    this.detail = null;
    if (!this.open) return;
    const d = await Account.api('GET', `/classes/${this.open}`);
    if (d.role === 'instructor') d.progress = (await Account.api('GET', `/classes/${this.open}/progress`)).students;
    this.detail = d;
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

  _studentView(d) {
    const h = this._h, box = h('div', 'classes-body');
    box.appendChild(h('p', null, `Instructor${d.instructors.length === 1 ? '' : 's'}: ${d.instructors.map(i => i.displayName).join(', ') || '—'}`));
    box.appendChild(h('p', 'classes-dim', 'Your progress through the textbook’s exercises is shared with your instructors.'));
    const leave = h('button', 'wb-btn classes-danger', 'Leave this class');
    leave.addEventListener('click', () => this._confirm(leave, 'Leave? (You can rejoin with the code)',
      () => this._do(async () => { await Account.api('POST', `/classes/${d.id}/leave`); this.open = null; }, `You left “${d.name}”`)));
    box.appendChild(leave);
    return box;
  }

  _instructorView(d) {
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

  /** Students × exercises: ✓ solved, ◐ attempted (best score), · opened. */
  _progressTable(d) {
    const h = this._h;
    const byEmail = new Map((d.progress || []).map(s => [s.id, s.progress]));
    const exIds = [...new Set((d.progress || []).flatMap(s => Object.keys(s.progress)))].sort();
    const wrap = h('div', 'classes-table-wrap');
    const t = h('table', 'classes-table');
    const head = h('tr');
    head.append(h('th', null, 'Student'), h('th', 'num', 'Solved'));
    for (const id of exIds) { const th = h('th', 'ex', exerciseLabel(id)); th.title = id; head.appendChild(th); }
    head.appendChild(h('th'));
    t.appendChild(head);
    for (const s of d.students) {
      const p = byEmail.get(s.id) || {};
      const tr = h('tr');
      const who = h('td', 'who'); who.append(h('span', null, s.displayName), h('span', 'classes-dim', ` ${s.email || ''}`));
      tr.append(who, h('td', 'num', String(Object.values(p).filter(e => e.status === 'solved').length)));
      for (const id of exIds) {
        const e = p[id];
        const td = h('td', `ex ${e ? e.status : ''}`, e ? STATUS[e.status] : '');
        if (e) td.title = [`${exerciseLabel(id)}: ${e.status}`,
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
      const key = h('p', 'classes-dim', '✓ solved (every check passed) · ◐ submitted, not yet all passing · · opened. Hover a mark for details.');
      wrap.appendChild(key);
    } else wrap.appendChild(h('p', 'classes-dim', 'No exercise activity yet.'));
    return wrap;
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

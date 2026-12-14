/**
 * AdminPanel — the administrator's overview (backend /api/admin). Only an
 * account with users.admin = true (set in the database by hand) sees it: the
 * app bar's 🛡 Admin opens it, and it is kept out of the panels' editor menu.
 *
 *   Overview     how many users, teachers, students, classes, exercises, invitations
 *   People       every account: its classes (and its role in each), whether it is a
 *                teacher; make it a teacher or a student, put it in a class or take it
 *                out (moving it is both), and a link to set a new password
 *   Classes      every class: instructors and students; add someone (by email: an
 *                account, or an invitation if there is none yet), remove or move them
 *   Exercises    every teacher-made exercise: hide it from students or show it, withdraw
 *                or restore it, move it or copy it to another class
 *   Invitations  invite someone to teach (a link to pass on: the app sends no email);
 *                the invitations not yet taken up, and withdrawing them
 */
import Account from '../../core/Account.js';

const TABS = [['overview', 'Overview'], ['people', 'People'], ['classes', 'Classes'], ['exercises', 'Exercises'], ['invites', 'Invitations']];
const when = iso => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—');

/** An element: el('div', 'cls', 'text' | [children]). */
function el(tag, cls, content) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (Array.isArray(content)) e.append(...content.filter(Boolean));
  else if (content != null) e.textContent = content;
  return e;
}
const button = (text, onClick, { title = '', cls = 'wb-btn admin-btn' } = {}) => {
  const b = el('button', cls, text);
  if (title) b.title = title;
  b.addEventListener('click', onClick);
  return b;
};
/** A <select> of choices [[value, label]], with a first, empty "placeholder" option. */
const select = (placeholder, choices, onPick) => {
  const s = el('select', 'admin-select');
  s.append(new Option(placeholder, ''), ...choices.map(([v, t]) => new Option(t, v)));
  s.addEventListener('change', () => { if (s.value) { const v = s.value; s.value = ''; onPick(v); } });
  return s;
};

export default class AdminPanel {
  static get typeName() { return 'Admin'; }
  static get transient() { return true; }
  static get hiddenFromMenu() { return true; }

  constructor(containerEl) {
    this.container = containerEl;
    this.el = el('div', 'admin-panel');
    this.container.appendChild(this.el);
    this.tab = 'overview';
    this.data = {};              // what each tab has loaded
    this.query = '';
    this.filter = 'all';
    this.message = null;         // { text, kind, link? }
    this._onAccount = () => { this.data = {}; this.render(); };
    Account.onChange(this._onAccount);
    this.render();
  }

  /** Load what the tab shows (and the classes, which every tab's menus use). */
  async load(force = false) {
    const need = { overview: ['overview'], people: ['users', 'classes'], classes: ['classes', 'users'],
      exercises: ['assignments', 'classes'], invites: ['invites'] }[this.tab];
    const missing = need.filter(k => force || !this.data[k]);
    if (!missing.length) return;
    const path = { overview: '/admin/overview', users: '/admin/users', classes: '/admin/classes', assignments: '/admin/assignments', invites: '/admin/invites' };
    const got = await Promise.all(missing.map(k => Account.api('GET', path[k])));
    missing.forEach((k, i) => { this.data[k] = got[i]; });
  }

  /** Do something on the server, then say so and show the fresh lists. */
  async act(fn, ok) {
    try {
      const r = await fn();
      this.message = { text: typeof ok === 'function' ? ok(r) : ok, kind: 'ok', link: r && r.link ? r.link : null };
      this.data = {};
      Account.refresh();           // if it was my own account (made myself a teacher), the app follows at once
    } catch (e) { this.message = { text: e.message, kind: 'error' }; }
    this.render();
  }

  async render() {
    const seq = this._seq = (this._seq || 0) + 1;
    this.el.innerHTML = '';
    if (!Account.reachable) { this.el.append(el('p', 'classes-dim', 'There is no server.')); return; }
    if (!Account.user || !Account.user.admin) { this.el.append(el('p', 'classes-dim', 'Only the administrator can see this panel.')); return; }
    const tabs = el('div', 'admin-tabs', TABS.map(([k, t]) => {
      const b = button(t, () => { this.tab = k; this.message = null; this.render(); }, { cls: 'admin-tab' + (k === this.tab ? ' on' : '') });
      return b;
    }));
    tabs.append(el('span', 'admin-spacer'), button('↻', () => { this.data = {}; this.render(); }, { title: 'Reload', cls: 'classes-x admin-reload' }));
    this.el.append(tabs);
    if (this.message) this.el.append(this._messageEl());
    const body = el('div', 'admin-body', [el('p', 'classes-dim', 'Loading…')]);
    this.el.append(body);
    try { await this.load(); } catch (e) {
      if (seq === this._seq) body.replaceChildren(el('p', 'classes-msg error', e.message));
      return;
    }
    if (seq !== this._seq) return;      // a later render is on its way
    body.replaceChildren(...this[`_${this.tab}`]());
  }

  _messageEl() {
    const m = this.message;
    const box = el('div', `classes-msg ${m.kind}`, [el('span', null, m.text)]);
    if (m.link) {
      const input = el('input', 'admin-link');
      input.readOnly = true; input.value = m.link;
      input.addEventListener('focus', () => input.select());
      const copy = button('Copy', async () => {
        try { await navigator.clipboard.writeText(m.link); copy.textContent = 'Copied'; } catch { input.select(); }
      });
      box.append(el('div', 'classes-row admin-link-row', [input, copy]),
        el('div', 'admin-small', 'Send this link to them yourself: the app sends no email. It works once.'));
    }
    box.append(button('✕', () => { this.message = null; this.render(); }, { cls: 'classes-x admin-msg-x', title: 'Dismiss' }));
    return box;
  }

  /* ---- Overview ---- */
  _overview() {
    const o = this.data.overview;
    const tile = (n, label, tab) => {
      const t = el('button', 'admin-tile', [el('span', 'admin-tile-n', String(n)), el('span', 'admin-tile-label', label)]);
      if (tab) t.addEventListener('click', () => { this.tab = tab; this.render(); });
      return t;
    };
    return [
      el('div', 'admin-tiles', [
        tile(o.users, 'accounts', 'people'), tile(o.teachers, 'teachers', 'people'), tile(o.students, 'students in classes', 'people'),
        tile(o.classes, 'classes', 'classes'), tile(o.assignments, `teacher exercises${o.hiddenAssignments ? ` (${o.hiddenAssignments} hidden)` : ''}`, 'exercises'),
        tile(o.invites, 'invitations to teach', 'invites'), tile(o.classInvites, 'class invitations waiting'),
      ]),
      el('p', 'classes-dim admin-note', 'You are the administrator because your account has admin: true in the database. ' +
        'Teachers can create classes and assign their own exercises; everyone else is a student in the classes they join.'),
    ];
  }

  /* ---- People ---- */
  _people() {
    const search = el('input', 'admin-search');
    search.type = 'search'; search.placeholder = 'Search names and emails'; search.value = this.query;
    search.addEventListener('input', () => { this.query = search.value; this._refreshList(); });
    search.addEventListener('keydown', e => e.stopPropagation());
    const filter = el('select', 'admin-select');
    for (const [v, t] of [['all', 'Everyone'], ['teachers', 'Teachers'], ['students', 'Students'], ['none', 'In no class'], ['nopw', 'No password yet']]) filter.append(new Option(t, v));
    filter.value = this.filter;
    filter.addEventListener('change', () => { this.filter = filter.value; this._refreshList(); });
    this._count = el('span', 'classes-dim');
    this._list = this._peopleList();
    return [el('div', 'classes-row admin-toolbar', [search, filter, this._count]), this._list];
  }

  /** The people the search and filter leave, as a table (and their count beside the search). */
  _peopleList() {
    const q = this.query.trim().toLowerCase(), users = this.data.users;
    const keep = u => this.filter === 'all' || (this.filter === 'teachers' ? u.teacher
      : this.filter === 'students' ? !u.teacher && u.classes.length > 0 : this.filter === 'none' ? !u.classes.length : !u.hasPassword);
    const shown = users.filter(u => (!q || (u.email || '').includes(q) || (u.displayName || '').toLowerCase().includes(q)) && keep(u));
    this._count.textContent = `${shown.length} of ${users.length}`;
    const table = el('table', 'admin-table');
    table.append(el('thead', null, [el('tr', null, ['Person', 'Role', 'Classes', 'Last seen', ''].map(h => el('th', null, h)))]),
      el('tbody', null, shown.map(u => this._personRow(u, this.data.classes))));
    return el('div', 'admin-scroll', [table, shown.length ? null : el('p', 'classes-dim', 'Nobody matches.')]);
  }

  _refreshList() {
    const fresh = this._peopleList();
    this._list.replaceWith(fresh);
    this._list = fresh;
  }

  _personRow(u, classes) {
    const who = el('td', null, [el('div', 'admin-name', u.displayName || '—'), el('div', 'admin-small', u.email || '(no email)')]);
    const badges = el('td', null, [
      u.admin ? el('span', 'classes-role instructor', 'admin') : null,
      el('span', `classes-role${u.teacher ? ' instructor' : ''}`, u.teacher ? 'teacher' : 'student'),
      u.hasPassword ? null : el('span', 'classes-role admin-warn', 'no password'),
    ]);
    const inClasses = el('td', 'admin-chips', u.classes.map(c => {
      const chip = el('span', `admin-chip ${c.role}`, [el('span', null, `${c.name}${c.role === 'instructor' ? ' (teaches)' : ''}`)]);
      chip.append(button('✕', () => this.act(() => Account.api('DELETE', `/admin/classes/${c.id}/members/${u.id}`), `${u.email} left ${c.name}`),
        { cls: 'classes-x', title: `Take ${u.email} out of ${c.name}` }));
      return chip;
    }));
    const notIn = classes.filter(c => !u.classes.some(k => k.id === c.id));
    if (notIn.length) inClasses.append(select('＋ class…', notIn.map(c => [c.id, c.name]),
      id => this.act(() => Account.api('POST', `/admin/classes/${id}/members`, { userId: u.id, role: 'student' }),
        `${u.email} is a student in ${classes.find(c => c.id === id).name}`)));
    const actions = el('td', 'admin-actions', [
      button(u.teacher ? 'Make student' : 'Make teacher', () => this.act(
        () => Account.api('PATCH', `/admin/users/${u.id}`, { teacher: !u.teacher }),
        `${u.email} is ${u.teacher ? 'no longer a teacher (their classes are kept)' : 'a teacher: they can create classes'}`),
      { title: u.teacher ? 'They can no longer create classes; classes they teach are kept' : 'They can create classes and assign exercises' }),
      u.email ? button(u.hasPassword ? 'Reset link' : 'Set-up link', () => this.act(
        () => Account.api('POST', `/admin/users/${u.id}/reset-link`), `A link for ${u.email} to set a password:`),
      { title: 'A link for them to set a new password (send it yourself)' }) : null,
    ]);
    return el('tr', null, [who, badges, inClasses, el('td', 'admin-small', when(u.lastSeenAt)), actions]);
  }

  /* ---- Classes ---- */
  _classes() {
    const classes = this.data.classes;
    if (!classes.length) return [el('p', 'classes-dim', 'No classes yet. Teachers create them in the 👥 Classes panel.')];
    return [el('div', 'classes-list', classes.map(c => {
      const others = classes.filter(k => k.id !== c.id);
      const person = (p, role) => el('li', null, [
        el('span', 'admin-name', p.displayName), el('span', 'admin-small', p.email || ''),
        others.length && role === 'student' ? select('Move to…', others.map(k => [k.id, k.name]), id => this.act(async () => {
          await Account.api('POST', `/admin/classes/${id}/members`, { userId: p.id, role });
          await Account.api('DELETE', `/admin/classes/${c.id}/members/${p.id}`);
        }, `${p.email} moved to ${others.find(k => k.id === id).name}`)) : null,
        button('✕', () => this.act(() => Account.api('DELETE', `/admin/classes/${c.id}/members/${p.id}`), `${p.email} left ${c.name}`),
          { cls: 'classes-x', title: 'Take them out of this class' }),
      ]);
      const email = el('input', 'admin-email');
      email.type = 'email'; email.placeholder = 'email address';
      email.addEventListener('keydown', e => e.stopPropagation());
      const role = el('select', 'admin-select');
      role.append(new Option('as a student', 'student'), new Option('as an instructor', 'instructor'));
      const add = button('Add', () => this.act(() => Account.api('POST', `/admin/classes/${c.id}/members`, { email: email.value, role: role.value }),
        r => (r.invited ? `${r.invited} has no account yet: invited — they join ${c.name} when they create one` : `Added to ${c.name}`)));
      return el('div', 'classes-card open', [
        el('div', 'classes-card-head', [el('span', 'classes-card-name', c.name),
          el('span', 'classes-dim', `${c.students.length} student${c.students.length === 1 ? '' : 's'}${c.invited ? ` · ${c.invited} invited` : ''} · ${c.assignments} exercise${c.assignments === 1 ? '' : 's'} · ${c.enrollment === 'code' ? 'join code' : 'by email'} · since ${when(c.createdAt)}`)]),
        el('div', 'classes-body', [
          el('div', 'classes-subhead', 'Instructors'), el('ul', 'classes-invites', c.instructors.map(p => person(p, 'instructor'))),
          el('div', 'classes-subhead', 'Students'),
          c.students.length ? el('ul', 'classes-invites', c.students.map(p => person(p, 'student'))) : el('p', 'classes-dim', 'None yet.'),
          el('div', 'classes-row', [email, role, add]),
        ]),
      ]);
    }))];
  }

  /* ---- Exercises ---- */
  _exercises() {
    const list = this.data.assignments, classes = this.data.classes;
    if (!list.length) return [el('p', 'classes-dim', 'No teacher has assigned an exercise yet.')];
    const table = el('table', 'admin-table');
    table.append(el('thead', null, [el('tr', null, ['Exercise', 'Class', 'Author', 'Students see it', ''].map(h => el('th', null, h)))]));
    table.append(el('tbody', null, list.map(a => {
      const status = a.removed ? 'withdrawn' : a.hidden ? 'hidden' : 'yes';
      const others = classes.filter(c => c.id !== a.classId).map(c => [c.id, c.name]);
      const named = id => (classes.find(c => c.id === id) || {}).name;
      return el('tr', a.removed ? 'admin-faded' : null, [
        el('td', null, [el('div', 'admin-name', `${a.number} ${a.title}`), el('div', 'admin-small', `level ${a.level} · updated ${when(a.updatedAt)}`)]),
        el('td', null, a.className || '—'),
        el('td', 'admin-small', a.author ? a.author.email : '—'),
        el('td', null, [el('span', `classes-role${status === 'yes' ? ' instructor' : ' admin-warn'}`, status)]),
        el('td', 'admin-actions', [
          a.removed ? null : button(a.hidden ? 'Show' : 'Hide', () => this.act(() => Account.api('PATCH', `/admin/assignments/${a.id}`, { hidden: !a.hidden }),
            a.hidden ? `${a.title}: students see it again` : `${a.title}: hidden from students (its instructors still see it)`),
          { title: a.hidden ? 'Students see it again' : 'Students no longer see it; their work is kept' }),
          button(a.removed ? 'Restore' : 'Withdraw', () => this.act(() => Account.api('PATCH', `/admin/assignments/${a.id}`, { removed: !a.removed }),
            a.removed ? `${a.title} is back in ${a.className}` : `${a.title} is withdrawn`)),
          others.length ? select('Move to…', others, id => this.act(() => Account.api('POST', `/admin/assignments/${a.id}/move`, { classId: id }),
            r => `${a.title} moved to ${named(id)}, as ${r.number} (students’ work on it is kept)`)) : null,
          select('Copy to…', classes.map(c => [c.id, c.name]), id => this.act(() => Account.api('POST', `/admin/assignments/${a.id}/copy`, { classId: id }),
            r => `A copy of ${a.title} is in ${named(id)}, as ${r.number}`)),
        ]),
      ]);
    })));
    return [el('div', 'admin-scroll', [table])];
  }

  /* ---- Invitations ---- */
  _invites() {
    const email = el('input', 'admin-email');
    email.type = 'email'; email.placeholder = 'their email address';
    email.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') invite.click(); });
    const invite = button('Invite to teach', () => this.act(() => Account.api('POST', '/admin/invites', { email: email.value }),
      r => (r.granted ? `${r.email} already has an account: it is now a teacher’s` : `An invitation for ${r.email}. They create their account from this link:`)));
    const list = this.data.invites;
    return [
      el('h3', null, 'Invite a teacher'),
      el('p', 'classes-dim', 'You get a link to send them; it works once, for that email address. Someone who already has an account simply becomes a teacher. To put students in classes, use People or Classes.'),
      el('div', 'classes-row', [email, invite]),
      el('h3', null, 'Waiting to be taken up'),
      list.length ? el('ul', 'classes-invites', list.map(i => el('li', null, [
        el('span', 'admin-name', i.email), el('span', 'admin-small', `sent ${when(i.createdAt)}, until ${when(i.expiresAt)}`),
        button('New link', () => this.act(() => Account.api('POST', '/admin/invites', { email: i.email }), `A new link for ${i.email} (the old one no longer works):`)),
        button('Withdraw', () => this.act(() => Account.api('DELETE', `/admin/invites/${i.id}`), `The invitation for ${i.email} is withdrawn`)),
      ]))) : el('p', 'classes-dim', 'None.'),
    ];
  }

  onResize() {}
  getState() { return {}; }
  destroy() { Account.offChange(this._onAccount); this.el.remove(); }
}

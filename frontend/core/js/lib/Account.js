/**
 * Account — the backend, and who is signed in to it.
 *
 *   await Account.connect(baseUrl)      is there a server? who am I? (at startup)
 *   Account.reachable                   a server answered
 *   Account.user                        { id, displayName, email } or null (signed out)
 *   await Account.login(email, password)
 *   await Account.register({ email, password, displayName, token })   a new account (token: an invitation link's)
 *   await Account.changePassword(current, password)
 *   await Account.linkInfo(token)        what an invitation or reset link is for: { kind, email, role, hasAccount }
 *   await Account.resetPassword(token, password)
 *   await Account.logout()
 *   await Account.api('GET', '/classes')   any API call, with the login cookie
 *   await Account.refresh()             ask again who I am: a new role (made a teacher) shows at once
 *   Account.watch()                     refresh when the page comes back into view, and every minute
 *   Account.onChange(fn)                fn(Account) after connecting, logging in or out, or a change to the user
 *
 * The login is a session cookie set by the server (HttpOnly: this page never
 * sees it); requests carry it with credentials: 'include'. Without a server
 * the app works as before, with everything kept in this browser.
 */
const Account = {
  baseUrl: null,
  reachable: false,
  user: null,
  _listeners: new Set(),

  onChange(fn) { this._listeners.add(fn); },
  offChange(fn) { this._listeners.delete(fn); },
  _notify() { for (const fn of this._listeners) { try { fn(this); } catch (e) { console.error(e); } } },

  /** Ask the server who is signed in. Resolves to the user or null; never throws. */
  async connect(baseUrl, { timeoutMs = 2000 } = {}) {
    this.baseUrl = baseUrl ? baseUrl.replace(/\/$/, '') : null;
    this.reachable = false; this.user = null;
    if (this.baseUrl) {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctl && setTimeout(() => ctl.abort(), timeoutMs);
      try {
        const r = await fetch(`${this.baseUrl}/me`, { cache: 'no-store', credentials: 'include', signal: ctl && ctl.signal });
        if (r.ok) { this.reachable = true; this.user = (await r.json()).user || null; }
      } catch { /* no server */ } finally { if (timer) clearTimeout(timer); }
    }
    this._notify();
    return this.user;
  },

  /**
   * Ask the server who is signed in now, and tell the listeners only if that
   * changed (a role given or taken away, a new name, a session that ended).
   * Never throws.
   */
  async refresh() {
    if (!this.baseUrl || !this.reachable) return this.user;
    try {
      const r = await fetch(`${this.baseUrl}/me`, { cache: 'no-store', credentials: 'include' });
      if (!r.ok) return this.user;
      const user = (await r.json()).user || null;
      if (JSON.stringify(user) !== JSON.stringify(this.user)) { this.user = user; this._notify(); }
    } catch { /* the server is away for now: keep what we know */ }
    return this.user;
  },

  /** Keep the user fresh: when the page is shown again, and every minute while it is in view. */
  watch(everyMs = 60e3) {
    if (this._watching || typeof document === 'undefined') return;
    this._watching = true;
    const tick = () => { if (document.visibilityState === 'visible' && this.user) this.refresh(); };
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    setInterval(tick, everyMs);
  },

  async login(email, password) {
    const { user } = await this.api('POST', '/auth/login', { email, password });
    this.user = user;
    this._notify();
    return user;
  },

  async register({ email, password, displayName, token }) {
    const { user } = await this.api('POST', '/auth/register', { email, password, displayName, token: token || undefined });
    this.user = user;
    this._notify();
    return user;
  },

  async changePassword(current, password) {
    await this.api('POST', '/auth/password', { current, password });
  },

  linkInfo(token) { return this.api('GET', `/auth/link/${encodeURIComponent(token)}`); },

  async resetPassword(token, password) {
    const { user } = await this.api('POST', '/auth/reset', { token, password });
    this.user = user;
    this._notify();
    return user;
  },

  async logout() {
    try { await this.api('POST', '/auth/logout'); } finally { this.user = null; this._notify(); }
  },

  /** Call the API. Throws an Error with the server's message (and .status) on failure. */
  async api(method, path, body) {
    if (!this.baseUrl) throw new Error('There is no server');
    let r;
    try {
      r = await fetch(this.baseUrl + path, {
        method, cache: 'no-store', credentials: 'include',
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch { throw new Error('Could not reach the server — check that it is running'); }
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!r.ok) {
      const err = new Error((data && data.error) || `Server error (${r.status})`);
      err.status = r.status;
      if (r.status === 401 && this.user) { this.user = null; this._notify(); }   // the session ended
      throw err;
    }
    return data;
  },
};

export default Account;

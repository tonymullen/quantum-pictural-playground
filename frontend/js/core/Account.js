/**
 * Account — the backend, and who is signed in to it.
 *
 *   await Account.connect(baseUrl)      is there a server? who am I? (at startup)
 *   Account.reachable                   a server answered
 *   Account.user                        { id, displayName, email } or null (signed out)
 *   await Account.login(email, password)
 *   await Account.logout()
 *   await Account.api('GET', '/classes')   any API call, with the login cookie
 *   Account.onChange(fn)                fn(Account) after connecting, logging in or out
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

  async login(email, password) {
    const { user } = await this.api('POST', '/auth/login', { email, password });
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

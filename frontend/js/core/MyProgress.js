/**
 * MyProgress — the signed-in student's recorded progress through the
 * exercises (backend GET /api/progress), so the Exercise Area can show what
 * was already done: solved, last submission, hints.
 *
 *   MyProgress.get('pqp03-ex05')   → entry or null  ({ status, solvedAt, lastSubmission, … }; see backend/src/progress.js)
 *   MyProgress.noteSubmission(id, grade)   update at once after a Submit (the server catches up a moment later)
 *   MyProgress.onChange(fn)
 *
 * It reloads when the login changes. Signed out it is empty.
 */
import Account from './Account.js';

const MyProgress = {
  entries: {},
  loaded: false,
  _listeners: new Set(),
  _seq: 0,

  onChange(fn) { this._listeners.add(fn); },
  offChange(fn) { this._listeners.delete(fn); },
  _notify() { for (const fn of this._listeners) { try { fn(this); } catch (e) { console.error(e); } } },

  get(id) { return (id && this.entries[id]) || null; },

  async refresh() {
    const seq = ++this._seq;
    if (!Account.user) { this.entries = {}; this.loaded = false; this._notify(); return; }
    try {
      const { progress } = await Account.api('GET', '/progress');
      if (seq !== this._seq) return;              // a newer refresh (or a logout) won
      this.entries = progress || {};
      this.loaded = true;
    } catch { /* keep what we had */ }
    this._notify();
  },

  /** Reflect a Submit right away; then reload once the activity has reached the server. */
  noteSubmission(id, { passed, total, results }) {
    if (!Account.user || !id) return;
    const now = new Date().toISOString();
    const prev = this.entries[id] || { hints: [], submissions: 0, goalsSolved: [], firstSeenAt: now };
    const solved = total > 0 && passed === total;
    this.entries[id] = { ...prev, status: prev.solvedAt || solved ? 'solved' : 'attempted',
      submissions: (prev.submissions || 0) + 1, bestPassed: Math.max(prev.bestPassed || 0, passed), total,
      lastSubmission: { at: now, passed, total, failed: results.filter(r => !r.ok).map(r => r.label) },
      solvedAt: prev.solvedAt || (solved ? now : null), lastActiveAt: now };
    this._notify();
    clearTimeout(this._later);
    this._later = setTimeout(() => this.refresh(), 3000);
  },
};

Account.onChange(() => MyProgress.refresh());

export default MyProgress;

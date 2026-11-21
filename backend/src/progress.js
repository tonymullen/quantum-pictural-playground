/**
 * /api/progress — a student's progress through the textbook's exercises,
 * kept on their user document (users.progress), one entry per exercise.
 *
 *   GET  /api/progress          → { progress: { <exercise id>: Entry } }
 *   POST /api/progress/events   { events: [Event] } → { accepted, ignored }
 *
 * The app and the textbook already record what a student does as activity
 * events (frontend/js/core/Activity.js); they send them here, and each one is
 * folded into the summary:
 *
 *   exercise-opened / starter-opened   firstSeenAt, lastActiveAt
 *   hint-opened { hint }               hints: the hint numbers opened
 *   exercise-submitted { passed, total, failed }
 *                                      submissions, bestPassed, total,
 *                                      lastSubmission; solvedAt the first time
 *                                      every check passes
 *   exercise-solved { proof }          goalsSolved: goal proofs seen solved
 *   exercise-book-opened               lastActiveAt
 *
 * Entry = { status: 'opened'|'attempted'|'solved', firstSeenAt, lastActiveAt,
 *           hints: [n], submissions, bestPassed, total, lastSubmission:
 *           { at, passed, total, failed: [label] }, solvedAt, goalsSolved: [name] }
 *
 * Times are the server's (when the event arrives), not the browser's.
 * Scores are as the browser's grader reported them; re-grading the submitted
 * work on the server (with the app's own checker) can come later.
 *
 * Other event types are accepted and ignored, so the browser can send
 * everything it logs.
 */
import express from 'express';

/** Exercise ids become field names under `progress`, so they are restricted to safe characters. */
const EXERCISE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MAX_EVENTS = 200;
const str = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
const count = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : null);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/**
 * The exercise an event is about, or null. A starter opened from the book
 * names its workbook, which for an exercise starter is the exercise's id.
 */
function exerciseOf(ev) {
  const id = ev.type === 'starter-opened' ? ev.workbook : ev.exercise;
  return typeof id === 'string' && EXERCISE_ID.test(id) ? id : null;
}

/**
 * Fold events into one MongoDB update on the user document.
 * @returns {{ update: object, accepted: number, ignored: number }}
 */
export function progressUpdate(events, now = new Date()) {
  const set = {}, min = {}, max = {}, inc = {}, addToSet = {};
  const add = (path, v) => { (addToSet[path] ||= { $each: [] }).$each.push(v); };
  let accepted = 0, ignored = 0;
  for (const ev of events) {
    const ex = ev && typeof ev === 'object' ? exerciseOf(ev) : null;
    const known = ex && ['exercise-opened', 'starter-opened', 'hint-opened', 'exercise-submitted', 'exercise-solved', 'exercise-book-opened'].includes(ev.type);
    if (!known) { ignored++; continue; }
    const p = `progress.${ex}`;
    min[`${p}.firstSeenAt`] = now;
    max[`${p}.lastActiveAt`] = now;
    if (ev.type === 'hint-opened') {
      const h = count(ev.hint, 50);
      if (h) add(`${p}.hints`, h);
    } else if (ev.type === 'exercise-submitted') {
      const total = count(ev.total, 100), passed = count(ev.passed, 100);
      if (total === null || passed === null || passed > total) { ignored++; continue; }
      inc[`${p}.submissions`] = (inc[`${p}.submissions`] || 0) + 1;
      max[`${p}.bestPassed`] = Math.max(max[`${p}.bestPassed`] ?? 0, passed);
      set[`${p}.total`] = total;
      set[`${p}.lastSubmission`] = { at: now, passed, total,
        failed: (Array.isArray(ev.failed) ? ev.failed : []).slice(0, 30).map(f => str(f, 300)) };
      if (total > 0 && passed === total) min[`${p}.solvedAt`] = now;
    } else if (ev.type === 'exercise-solved') {
      const name = str(ev.proof, 200);
      if (name) add(`${p}.goalsSolved`, name);
    }
    accepted++;
  }
  const update = {};
  for (const [op, o] of [['$set', set], ['$min', min], ['$max', max], ['$inc', inc], ['$addToSet', addToSet]])
    if (Object.keys(o).length) update[op] = o;
  return { update, accepted, ignored };
}

/** An entry as the client sees it, with its status worked out. */
export function publicEntry(e) {
  const iso = d => (d instanceof Date ? d.toISOString() : d ?? null);
  return {
    status: e.solvedAt ? 'solved' : e.submissions ? 'attempted' : 'opened',
    firstSeenAt: iso(e.firstSeenAt), lastActiveAt: iso(e.lastActiveAt),
    hints: [...(e.hints || [])].sort((a, b) => a - b),
    submissions: e.submissions || 0, bestPassed: e.bestPassed ?? null, total: e.total ?? null,
    lastSubmission: e.lastSubmission ? { ...e.lastSubmission, at: iso(e.lastSubmission.at) } : null,
    solvedAt: iso(e.solvedAt), goalsSolved: e.goalsSolved || [],
  };
}

export function progressRouter({ db }) {
  const users = db.collection('users');
  const r = express.Router();
  const wrap = fn => (req, res, next) => fn(req, res).catch(next);

  r.get('/', wrap(async (req, res) => {
    const u = await users.findOne({ _id: req.user._id }, { projection: { progress: 1 } });
    const out = {};
    for (const [id, e] of Object.entries((u && u.progress) || {})) out[id] = publicEntry(e);
    res.json({ progress: out });
  }));

  r.post('/events', wrap(async (req, res) => {
    const events = req.body && req.body.events;
    if (!Array.isArray(events)) throw new HttpError(400, 'events must be a list');
    if (events.length > MAX_EVENTS) throw new HttpError(413, `At most ${MAX_EVENTS} events at a time`);
    const { update, accepted, ignored } = progressUpdate(events);
    if (Object.keys(update).length) await users.updateOne({ _id: req.user._id }, update);
    res.json({ accepted, ignored });
  }));

  return r;
}

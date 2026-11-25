/**
 * /api/classes — classrooms: instructors, students, and how students join.
 *
 * Only teachers (users with the 'instructor' role, granted with
 * `npm run teacher -- <email>`) can create classes; whoever creates a class is
 * its instructor. Within a class, roles are memberships, so a teacher can
 * also be a student in someone else's class.
 * Each class chooses how students join (`enrollment`):
 *   'code'   students type the class's join code (instructors can also add
 *            them by email)
 *   'email'  only instructors add students, by email; there is no code
 * An email that has not signed in yet is kept as an invitation and becomes a
 * membership when that person first logs in (auth.js).
 *
 *   GET    /api/classes                          → [{ id, name, role, enrollment, joinCode? }]  my classes
 *   POST   /api/classes            { name, enrollment }       → 201 { id }       teachers only; I become its instructor
 *   POST   /api/classes/join       { code }                   → { id, name }     join as a student
 *   GET    /api/classes/:id                      → the class and its assignments; instructors also get the roster and invitations
 *   PATCH  /api/classes/:id        { name?, enrollment? }     (instructor)
 *   POST   /api/classes/:id/code                 → { joinCode }  a new code (instructor)
 *   POST   /api/classes/:id/students { emails }  → { added, invited, already, invalid }  (instructor)
 *   DELETE /api/classes/:id/members/:userId      remove a student (instructor)
 *   DELETE /api/classes/:id/invites/:email       withdraw an invitation (instructor)
 *   POST   /api/classes/:id/leave                a student leaves
 *   GET    /api/classes/:id/progress             → { students: [{ id, displayName, email, progress }] }  (instructor)
 *   GET    /api/classes/:id/students/:userId     → { student, joinedAt, progress, work: [{ exerciseId, workbookId, name, savedAt }] }  (instructor)
 *   GET    /api/classes/:id/students/:userId/work/:workbookId → { workbook }  a student's saved work on an exercise, to read (instructor)
 *
 * Instructors see a student's exercise work only (workbooks that are a
 * textbook exercise's copy, or this class's assignments'); the student's
 * other workbooks stay private, and so do their progress and work on other
 * classes' assignments.
 *
 * A class you are not in is a 404, so ids reveal nothing; a student asking
 * for an instructor's route gets 403.
 */
import crypto from 'node:crypto';
import express from 'express';
import { ObjectId } from 'mongodb';
import { normalEmail, HttpError, isInstructor } from './auth.js';
import { publicEntry } from './progress.js';
import { classAssignments, assignmentOfExercise } from './assignments.js';

const ENROLLMENT = new Set(['code', 'email']);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I
const MAX_EMAILS = 500;

export const newJoinCode = () => Array.from(crypto.randomBytes(6), b => CODE_CHARS[b % CODE_CHARS.length]).join('');

const oid = id => {
  if (!ObjectId.isValid(id) || String(new ObjectId(id)) !== id) throw new HttpError(404, 'No such class');
  return new ObjectId(id);
};
const className = n => {
  const s = typeof n === 'string' ? n.trim() : '';
  if (!s || s.length > 120) throw new HttpError(400, 'A class needs a name (up to 120 characters)');
  return s;
};
const person = u => ({ id: String(u._id), displayName: u.displayName, email: u.email || null });

export function classesRouter({ db }) {
  const classes = db.collection('classes'), members = db.collection('memberships');
  const users = db.collection('users'), invites = db.collection('invites');
  const r = express.Router();
  const wrap = fn => (req, res, next) => fn(req, res).catch(next);

  /** The class and my role in it; 404 if I am not in it, 403 if `role` is required and I lack it. */
  async function mine(req, role = null) {
    const _id = oid(req.params.id);
    const m = await members.findOne({ classId: _id, userId: req.user._id });
    const c = m && await classes.findOne({ _id });
    if (!c) throw new HttpError(404, 'No such class');
    if (role && m.role !== role) throw new HttpError(403, 'Only the class’s instructors can do that');
    return { c, role: m.role };
  }

  /** A fresh join code no other class has. */
  async function uniqueCode() {
    for (let k = 0; k < 20; k++) {
      const code = newJoinCode();
      if (!await classes.findOne({ joinCode: code })) return code;
    }
    throw new Error('Could not make a unique join code');
  }

  const summary = (c, role) => ({ id: String(c._id), name: c.name, role, enrollment: c.enrollment,
    ...(role === 'instructor' && c.enrollment === 'code' ? { joinCode: c.joinCode } : {}) });

  r.get('/', wrap(async (req, res) => {
    const ms = await members.find({ userId: req.user._id }).toArray();
    const cs = await classes.find({ _id: { $in: ms.map(m => m.classId) } }).sort({ createdAt: 1 }).toArray();
    const role = new Map(ms.map(m => [String(m.classId), m.role]));
    res.json(cs.map(c => summary(c, role.get(String(c._id)))));
  }));

  r.post('/', wrap(async (req, res) => {
    if (!isInstructor(req.user)) throw new HttpError(403, 'Only teachers can create classes — ask an administrator to make your account a teacher');
    const { name, enrollment = 'code' } = req.body || {};
    if (!ENROLLMENT.has(enrollment)) throw new HttpError(400, 'enrollment must be "code" or "email"');
    const now = new Date();
    const doc = { name: className(name), enrollment, joinCode: await uniqueCode(), createdBy: req.user._id, createdAt: now };
    const { insertedId } = await classes.insertOne(doc);
    await members.insertOne({ classId: insertedId, userId: req.user._id, role: 'instructor', joinedAt: now });
    res.status(201).json({ id: String(insertedId), ...summary({ ...doc, _id: insertedId }, 'instructor') });
  }));

  r.post('/join', wrap(async (req, res) => {
    const code = typeof (req.body || {}).code === 'string' ? req.body.code.trim().toUpperCase().replace(/[\s-]/g, '') : '';
    const c = code && await classes.findOne({ joinCode: code, enrollment: 'code' });
    if (!c) throw new HttpError(404, 'No class has that code (check it with your instructor)');
    const m = await members.findOne({ classId: c._id, userId: req.user._id });
    if (!m) await members.insertOne({ classId: c._id, userId: req.user._id, role: 'student', joinedAt: new Date() });
    res.json({ id: String(c._id), name: c.name, role: m ? m.role : 'student' });
  }));

  r.get('/:id', wrap(async (req, res) => {
    const { c, role } = await mine(req);
    const ms = await members.find({ classId: c._id }).toArray();
    const people = await users.find({ _id: { $in: ms.map(m => m.userId) } }).toArray();
    const byId = new Map(people.map(u => [String(u._id), u]));
    const withRole = want => ms.filter(m => m.role === want && byId.has(String(m.userId)))
      .map(m => ({ ...person(byId.get(String(m.userId))), joinedAt: m.joinedAt.toISOString() }))
      .sort((a, b) => (a.email || '').localeCompare(b.email || ''));
    const out = { ...summary(c, role), instructors: withRole('instructor').map(({ id, displayName }) => ({ id, displayName })),
      assignments: await classAssignments(db, c._id) };
    if (role === 'instructor') {
      out.instructors = withRole('instructor');
      out.students = withRole('student');
      out.invites = (await invites.find({ classId: c._id }).sort({ email: 1 }).toArray())
        .map(i => ({ email: i.email, invitedAt: i.invitedAt.toISOString() }));
    }
    res.json(out);
  }));

  r.patch('/:id', wrap(async (req, res) => {
    const { c } = await mine(req, 'instructor');
    const { name, enrollment } = req.body || {};
    const set = {};
    if (name !== undefined) set.name = className(name);
    if (enrollment !== undefined) {
      if (!ENROLLMENT.has(enrollment)) throw new HttpError(400, 'enrollment must be "code" or "email"');
      set.enrollment = enrollment;
    }
    await classes.updateOne({ _id: c._id }, { $set: set });
    res.json(summary({ ...c, ...set }, 'instructor'));
  }));

  r.post('/:id/code', wrap(async (req, res) => {
    const { c } = await mine(req, 'instructor');
    const joinCode = await uniqueCode();
    await classes.updateOne({ _id: c._id }, { $set: { joinCode } });
    res.json({ joinCode });
  }));

  r.post('/:id/students', wrap(async (req, res) => {
    const { c } = await mine(req, 'instructor');
    const raw = (req.body || {}).emails;
    const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\s,;]+/) : [];
    if (list.length > MAX_EMAILS) throw new HttpError(413, `At most ${MAX_EMAILS} at a time`);
    const out = { added: [], invited: [], already: [], invalid: [] };
    for (const s of list) {
      if (!String(s).trim()) continue;
      const email = normalEmail(s);
      if (!email) { out.invalid.push(String(s).slice(0, 100)); continue; }
      const u = await users.findOne({ email });
      if (u) {
        const r2 = await members.updateOne({ classId: c._id, userId: u._id },
          { $setOnInsert: { role: 'student', joinedAt: new Date(), addedBy: req.user._id } }, { upsert: true });
        (r2.upsertedCount ? out.added : out.already).push(email);
      } else {
        const r2 = await invites.updateOne({ classId: c._id, email },
          { $setOnInsert: { role: 'student', invitedAt: new Date(), addedBy: req.user._id } }, { upsert: true });
        (r2.upsertedCount ? out.invited : out.already).push(email);
      }
    }
    res.json(out);
  }));

  r.delete('/:id/members/:userId', wrap(async (req, res) => {
    const { c } = await mine(req, 'instructor');
    if (!ObjectId.isValid(req.params.userId)) throw new HttpError(404, 'No such student');
    const { deletedCount } = await members.deleteOne({ classId: c._id, userId: new ObjectId(req.params.userId), role: 'student' });
    if (!deletedCount) throw new HttpError(404, 'No such student in this class');
    res.status(204).end();
  }));

  r.delete('/:id/invites/:email', wrap(async (req, res) => {
    const { c } = await mine(req, 'instructor');
    const { deletedCount } = await invites.deleteOne({ classId: c._id, email: normalEmail(req.params.email) });
    if (!deletedCount) throw new HttpError(404, 'No such invitation');
    res.status(204).end();
  }));

  r.post('/:id/leave', wrap(async (req, res) => {
    const { c, role } = await mine(req);
    if (role !== 'student') throw new HttpError(400, 'Instructors cannot leave their own class');
    await members.deleteOne({ classId: c._id, userId: req.user._id });
    res.status(204).end();
  }));

  /** Which exercise ids an instructor of class `c` may see: the textbook's and the class's own assignments'. */
  async function visibleIn(c) {
    const own = new Set((await classAssignments(db, c._id)).map(a => a.exerciseId));
    return id => !assignmentOfExercise(id) || own.has(id);
  }
  const progressIn = (u, visible) => {
    const progress = {};
    for (const [id, e] of Object.entries(u.progress || {})) if (visible(id)) progress[id] = publicEntry(e);
    return progress;
  };

  /** A student of this class (instructors only): their user record, or 404. */
  async function studentOf(req) {
    const { c } = await mine(req, 'instructor');
    if (!ObjectId.isValid(req.params.userId) || String(new ObjectId(req.params.userId)) !== req.params.userId) throw new HttpError(404, 'No such student');
    const userId = new ObjectId(req.params.userId);
    const m = await members.findOne({ classId: c._id, userId, role: 'student' });
    const u = m && await users.findOne({ _id: userId }, { projection: { displayName: 1, email: 1, progress: 1, lastSeenAt: 1 } });
    if (!u) throw new HttpError(404, 'No such student in this class');
    return { c, m, u };
  }

  r.get('/:id/students/:userId', wrap(async (req, res) => {
    const { c, m, u } = await studentOf(req);
    const visible = await visibleIn(c);
    const progress = progressIn(u, visible);
    const rows = await db.collection('workbooks').find({ ownerId: u._id, deletedAt: null, exerciseId: { $type: 'string' } },
      { projection: { name: 1, exerciseId: 1, updatedAt: 1 }, sort: { updatedAt: -1 } }).toArray();
    const seen = new Set(), work = [];
    for (const w of rows) {                       // the newest copy of each exercise
      if (seen.has(w.exerciseId) || !visible(w.exerciseId)) continue;
      seen.add(w.exerciseId);
      work.push({ exerciseId: w.exerciseId, workbookId: String(w._id), name: w.name, savedAt: w.updatedAt.toISOString() });
    }
    res.json({ student: { ...person(u), lastSeenAt: u.lastSeenAt ? u.lastSeenAt.toISOString() : null },
      joinedAt: m.joinedAt.toISOString(), progress, work });
  }));

  r.get('/:id/students/:userId/work/:workbookId', wrap(async (req, res) => {
    const { c, u } = await studentOf(req);
    const visible = await visibleIn(c);
    const wid = req.params.workbookId;
    if (!ObjectId.isValid(wid) || String(new ObjectId(wid)) !== wid) throw new HttpError(404, 'No such work');
    const w = await db.collection('workbooks').findOne({ _id: new ObjectId(wid), ownerId: u._id, deletedAt: null, exerciseId: { $type: 'string' } });
    if (!w || !visible(w.exerciseId)) throw new HttpError(404, 'No such work');
    res.json({ workbook: JSON.parse(w.content), savedAt: w.updatedAt.toISOString() });
  }));

  r.get('/:id/progress', wrap(async (req, res) => {
    const { c } = await mine(req, 'instructor');
    const ms = await members.find({ classId: c._id, role: 'student' }).toArray();
    const people = await users.find({ _id: { $in: ms.map(m => m.userId) } }, { projection: { displayName: 1, email: 1, progress: 1 } }).toArray();
    const visible = await visibleIn(c);
    res.json({ students: people.map(u => ({ ...person(u), progress: progressIn(u, visible) })).sort((a, b) => (a.email || '').localeCompare(b.email || '')) });
  }));

  return r;
}

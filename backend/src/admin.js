/**
 * /api/admin — the administrator's view of everyone (users.admin: true, set in
 * the database by hand; every route here answers 403 to anyone else).
 *
 *   GET    /overview                        counts: users, teachers, students, classes, assignments, invitations
 *   GET    /users                           every user, with their classes: [{ id, email, displayName, admin,
 *                                           teacher, hasPassword, createdAt, lastSeenAt, classes: [{ id, name, role }] }]
 *   PATCH  /users/:id  { teacher }          make an account a teacher (it may create classes), or not
 *   POST   /users/:id/reset-link            → { link, expiresAt }: a link to set a new password, to pass on
 *   GET    /classes                         every class: [{ id, name, enrollment, createdAt, instructors, students, assignments }]
 *   POST   /classes/:id/members  { userId | email, role }   put someone in a class, as 'student' or 'instructor';
 *                                           an email without an account is invited (they join when they sign up)
 *   DELETE /classes/:id/members/:userId     take someone out of a class
 *   GET    /assignments                     every teacher-made exercise: [{ ...Summary, className, author, removed }]
 *   PATCH  /assignments/:id  { hidden?, removed? }   hide it from students (or show it), withdraw it (or restore it)
 *   POST   /assignments/:id/move  { classId }        to another class (numbered there anew; students' work is kept)
 *   POST   /assignments/:id/copy  { classId }        a copy in a class (a new exercise, with no work yet)
 *   GET    /invites                         invitations to teach, not yet taken up
 *   POST   /invites  { email }              invite someone to teach → { link, expiresAt } (an existing account
 *                                           just becomes a teacher: { granted: true })
 *   DELETE /invites/:id                     withdraw an invitation
 *
 * The app sends no email: links are shown to the administrator to pass on.
 */
import express from 'express';
import { ObjectId } from 'mongodb';
import { HttpError, objectId, wrap } from './http.js';
import { normalEmail, isInstructor, isAdmin, createLink } from './auth.js';
import { assignmentSummary, starterOf } from './assignments.js';

const ROLES = new Set(['student', 'instructor']);
const iso = d => (d ? d.toISOString() : null);

export function adminRouter({ db, config }) {
  const users = db.collection('users'), classes = db.collection('classes'), members = db.collection('memberships');
  const assignments = db.collection('assignments'), invites = db.collection('invites'), links = db.collection('links');
  const r = express.Router();

  const userById = async id => {
    const u = await users.findOne({ _id: objectId(id, 'user') });
    if (!u) throw new HttpError(404, 'No such user');
    return u;
  };
  const classById = async id => {
    const c = await classes.findOne({ _id: objectId(id, 'class') });
    if (!c) throw new HttpError(404, 'No such class');
    return c;
  };
  const assignmentById = async id => {
    const a = await assignments.findOne({ _id: objectId(id, 'assignment') });
    if (!a) throw new HttpError(404, 'No such assignment');
    return a;
  };

  r.get('/overview', wrap(async (req, res) => {
    const [nUsers, teachers, studentIds, nClasses, live, hidden, teacherInvites] = await Promise.all([
      users.countDocuments({}), users.countDocuments({ roles: 'instructor' }),
      members.distinct('userId', { role: 'student' }), classes.countDocuments({}),
      assignments.countDocuments({ removedAt: null }), assignments.countDocuments({ removedAt: null, hidden: true }),
      links.countDocuments({ kind: 'invite', expiresAt: { $gt: new Date() } }),
    ]);
    res.json({ users: nUsers, teachers, students: studentIds.length, classes: nClasses,
      assignments: live, hiddenAssignments: hidden, invites: teacherInvites, classInvites: await invites.countDocuments({}) });
  }));

  r.get('/users', wrap(async (req, res) => {
    const all = await users.find({}, { projection: { progress: 0 } }).sort({ email: 1 }).limit(5000).toArray();
    const ms = await members.find({}).toArray();
    const cs = new Map((await classes.find({}, { projection: { name: 1 } }).toArray()).map(c => [String(c._id), c.name]));
    const byUser = new Map();
    for (const m of ms) {
      const k = String(m.userId);
      if (!byUser.has(k)) byUser.set(k, []);
      if (cs.has(String(m.classId))) byUser.get(k).push({ id: String(m.classId), name: cs.get(String(m.classId)), role: m.role });
    }
    res.json(all.map(u => ({ id: String(u._id), email: u.email || null, displayName: u.displayName, admin: isAdmin(u),
      teacher: isInstructor(u), hasPassword: !!u.passwordHash, createdAt: iso(u.createdAt), lastSeenAt: iso(u.lastSeenAt),
      classes: byUser.get(String(u._id)) || [] })));
  }));

  r.patch('/users/:id', wrap(async (req, res) => {
    const u = await userById(req.params.id);
    const { teacher } = req.body || {};
    if (typeof teacher !== 'boolean') throw new HttpError(400, 'Say whether the account is a teacher: { teacher: true | false }');
    await users.updateOne({ _id: u._id }, teacher ? { $addToSet: { roles: 'instructor' } } : { $pull: { roles: 'instructor' } });
    res.json({ id: String(u._id), teacher });
  }));

  r.post('/users/:id/reset-link', wrap(async (req, res) => {
    const u = await userById(req.params.id);
    if (!u.email) throw new HttpError(400, 'That account has no email address');
    const { link, expiresAt } = await createLink(db, config, { kind: 'reset', email: u.email, userId: u._id, createdBy: req.user._id });
    res.json({ link, expiresAt });
  }));

  r.get('/classes', wrap(async (req, res) => {
    const cs = await classes.find({}).sort({ createdAt: 1 }).toArray();
    const ms = await members.find({}).toArray();
    const people = new Map((await users.find({ _id: { $in: [...new Set(ms.map(m => String(m.userId)))].map(id => new ObjectId(id)) } },
      { projection: { email: 1, displayName: 1 } }).toArray()).map(u => [String(u._id), u]));
    const counts = new Map((await assignments.aggregate([{ $match: { removedAt: null } }, { $group: { _id: '$classId', n: { $sum: 1 } } }]).toArray())
      .map(g => [String(g._id), g.n]));
    const pending = new Map((await invites.aggregate([{ $group: { _id: '$classId', n: { $sum: 1 } } }]).toArray()).map(g => [String(g._id), g.n]));
    res.json(cs.map(c => {
      const mine = ms.filter(m => String(m.classId) === String(c._id));
      const who = m => { const u = people.get(String(m.userId)); return u ? { id: String(u._id), email: u.email || null, displayName: u.displayName } : null; };
      return { id: String(c._id), name: c.name, enrollment: c.enrollment, createdAt: iso(c.createdAt),
        instructors: mine.filter(m => m.role === 'instructor').map(who).filter(Boolean),
        students: mine.filter(m => m.role === 'student').map(who).filter(Boolean),
        invited: pending.get(String(c._id)) || 0, assignments: counts.get(String(c._id)) || 0 };
    }));
  }));

  r.post('/classes/:id/members', wrap(async (req, res) => {
    const c = await classById(req.params.id);
    const { userId, email: raw, role = 'student' } = req.body || {};
    if (!ROLES.has(role)) throw new HttpError(400, 'role must be "student" or "instructor"');
    let u = null;
    if (userId) u = await userById(userId);
    else {
      const email = normalEmail(raw);
      if (!email) throw new HttpError(400, 'Give a user or an email address');
      u = await users.findOne({ email });
      if (!u) {
        await invites.updateOne({ classId: c._id, email },
          { $set: { role, invitedAt: new Date(), addedBy: req.user._id } }, { upsert: true });
        return res.json({ invited: email });
      }
    }
    // already in the class: their role there changes
    await members.updateOne({ classId: c._id, userId: u._id },
      { $set: { role }, $setOnInsert: { joinedAt: new Date(), addedBy: req.user._id } }, { upsert: true });
    res.json({ added: String(u._id), role });
  }));

  r.delete('/classes/:id/members/:userId', wrap(async (req, res) => {
    const c = await classById(req.params.id);
    const u = await userById(req.params.userId);
    const { deletedCount } = await members.deleteOne({ classId: c._id, userId: u._id });
    if (!deletedCount) throw new HttpError(404, 'They are not in that class');
    res.status(204).end();
  }));

  r.get('/assignments', wrap(async (req, res) => {
    const all = await assignments.find({}, { projection: { content: 0 } }).sort({ createdAt: -1 }).toArray();
    const cs = new Map((await classes.find({}, { projection: { name: 1 } }).toArray()).map(c => [String(c._id), c.name]));
    const authors = new Map((await users.find({ _id: { $in: all.map(a => a.createdBy).filter(Boolean) } },
      { projection: { email: 1, displayName: 1 } }).toArray()).map(u => [String(u._id), u]));
    res.json(all.map(a => {
      const u = authors.get(String(a.createdBy));
      return { ...assignmentSummary(a), className: cs.get(String(a.classId)) || null, removed: !!a.removedAt,
        author: u ? { id: String(u._id), email: u.email || null, displayName: u.displayName } : null };
    }));
  }));

  r.patch('/assignments/:id', wrap(async (req, res) => {
    const a = await assignmentById(req.params.id);
    const { hidden, removed } = req.body || {};
    const set = { updatedAt: new Date() };
    if (hidden !== undefined) {
      if (typeof hidden !== 'boolean') throw new HttpError(400, 'hidden must be true or false');
      set.hidden = hidden;
    }
    if (removed !== undefined) {
      if (typeof removed !== 'boolean') throw new HttpError(400, 'removed must be true or false');
      set.removedAt = removed ? (a.removedAt || new Date()) : null;
    }
    await assignments.updateOne({ _id: a._id }, { $set: set });
    const b = { ...a, ...set };
    res.json({ ...assignmentSummary(b), removed: !!b.removedAt });
  }));

  /** The next number in a class (A1, A2, …; never reused). */
  const nextNumber = async classId => {
    const { value } = await classes.findOneAndUpdate({ _id: classId }, { $inc: { assignmentSeq: 1 } },
      { returnDocument: 'after', includeResultMetadata: true });
    return { seq: value.assignmentSeq, number: `A${value.assignmentSeq}` };
  };

  r.post('/assignments/:id/move', wrap(async (req, res) => {
    const a = await assignmentById(req.params.id);
    const c = await classById((req.body || {}).classId);
    if (String(c._id) === String(a.classId)) throw new HttpError(400, 'It is already in that class');
    const { seq, number } = await nextNumber(c._id);
    // the same exercise (its id, so students' saved work and progress stay with it), numbered in its new class
    const wb = starterOf(JSON.parse(a.content), { id: a._id, number, className: c.name });
    const set = { classId: c._id, seq, number, content: JSON.stringify(wb), updatedAt: new Date() };
    await assignments.updateOne({ _id: a._id }, { $set: set });
    res.json({ ...assignmentSummary({ ...a, ...set }), className: c.name, removed: !!a.removedAt });
  }));

  r.post('/assignments/:id/copy', wrap(async (req, res) => {
    const a = await assignmentById(req.params.id);
    const c = await classById((req.body || {}).classId);
    const _id = new ObjectId();
    const { seq, number } = await nextNumber(c._id);
    const wb = starterOf(JSON.parse(a.content), { id: _id, number, className: c.name });
    const now = new Date();
    const doc = { _id, classId: c._id, seq, number, title: a.title, level: a.level, content: JSON.stringify(wb),
      createdBy: a.createdBy, copiedFrom: a._id, hidden: !!a.hidden, createdAt: now, updatedAt: now, removedAt: null };
    await assignments.insertOne(doc);
    res.status(201).json({ ...assignmentSummary(doc), className: c.name, removed: false });
  }));

  r.get('/invites', wrap(async (req, res) => {
    const ls = await links.find({ kind: 'invite', expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).toArray();
    res.json(ls.map(l => ({ id: l._id, email: l.email, role: l.role, createdAt: iso(l.createdAt), expiresAt: iso(l.expiresAt) })));
  }));

  r.post('/invites', wrap(async (req, res) => {
    const email = normalEmail((req.body || {}).email);
    if (!email) throw new HttpError(400, 'Enter an email address');
    const u = await users.findOne({ email });
    if (u && u.passwordHash) {
      await users.updateOne({ _id: u._id }, { $addToSet: { roles: 'instructor' } });
      return res.json({ granted: true, email });
    }
    const { id, link, expiresAt } = await createLink(db, config, { kind: 'invite', email, role: 'teacher', createdBy: req.user._id });
    res.status(201).json({ id, email, link, expiresAt });
  }));

  r.delete('/invites/:id', wrap(async (req, res) => {
    const { deletedCount } = await links.deleteOne({ _id: String(req.params.id), kind: 'invite' });
    if (!deletedCount) throw new HttpError(404, 'No such invitation');
    res.status(204).end();
  }));

  return r;
}

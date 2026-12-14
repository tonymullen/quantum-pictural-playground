/**
 * /api/assignments — exercises an instructor wrote, assigned to one of their
 * classes.
 *
 * An instructor writes an exercise in a workbook of their own (the Exercise
 * Area's authoring form; the workbook keeps their model answer too). Assigning
 * it sends only the starter: a workbook whose `exercise` is the statement and
 * the checks. The server stamps the exercise with its id (`a-<assignment id>`,
 * the id progress and the students' saved work are keyed by) and its number in
 * the class (A1, A2, …), and keeps that snapshot. Students open it from the
 * class; their work then saves itself and their submissions are recorded like
 * a textbook exercise's.
 *
 *   GET    /api/assignments?class=<id>          → [Summary]   (members of the class)
 *   POST   /api/assignments  { classId, workbook } → 201 Summary   (the class's instructors)
 *   GET    /api/assignments/:id                 → { ...Summary, workbook }   (members)
 *   PUT    /api/assignments/:id  { workbook }   → Summary   a new version of the starter (instructors);
 *                                                 students' saved work is not changed
 *   DELETE /api/assignments/:id                 → 204   withdraw it (instructors): students no longer
 *                                                 see it; their work and progress are kept
 *
 * Summary = { id, classId, exerciseId, number, title, level, assignedAt, updatedAt, hidden }
 *
 * hidden (set by the administrator): the class's instructors still see it, marked hidden; its
 * students don't, as if it were withdrawn, until it is shown again.
 *
 * Anyone not in the class gets 404, so ids reveal nothing; a student asking
 * for an instructor's route gets 403.
 */
import express from 'express';
import { ObjectId } from 'mongodb';
import { HttpError, objectId, wrap } from './http.js';
import { validateWorkbook } from './workbooks.js';

/** The exercise id of an assignment: what progress and saved work are keyed by. */
export const exerciseIdOf = assignmentId => `a-${assignmentId}`;
const ASSIGNMENT_EXERCISE = /^a-([0-9a-f]{24})$/;
/** The assignment an exercise id names, or null (a textbook exercise). */
export const assignmentOfExercise = id => { const m = ASSIGNMENT_EXERCISE.exec(id || ''); return m ? m[1] : null; };

/** Fields of the author's exercise that a student's copy does not carry. */
const AUTHOR_ONLY = ['draft', 'starter', 'assigned', 'book', 'chapter'];

const oid = (id, what = 'assignment') => objectId(id, what);

export const assignmentSummary = a => ({
  id: String(a._id), classId: String(a.classId), exerciseId: exerciseIdOf(a._id), number: a.number,
  title: a.title, level: a.level, assignedAt: a.createdAt.toISOString(), updatedAt: a.updatedAt.toISOString(),
  hidden: !!a.hidden,
});

/** A class's live assignments, in the order they were set (hidden ones only for its instructors). */
export async function classAssignments(db, classId, { includeHidden = false } = {}) {
  const rows = await db.collection('assignments').find({ classId, removedAt: null, ...(includeHidden ? {} : { hidden: { $ne: true } }) },
    { projection: { content: 0 }, sort: { seq: 1 } }).toArray();
  return rows.map(assignmentSummary);
}

/** Check the workbook is an exercise, and make the copy students get. */
export function starterOf(wb, { id, number, className }) {
  validateWorkbook(wb);
  const ex = wb.exercise;
  if (!ex || typeof ex !== 'object') throw new HttpError(400, 'This workbook is not an exercise (it has no exercise to assign)');
  const title = typeof ex.title === 'string' ? ex.title.trim() : '';
  if (!title || title.length > 200) throw new HttpError(400, 'The exercise needs a title (up to 200 characters)');
  if (ex.checks !== undefined && !Array.isArray(ex.checks)) throw new HttpError(400, 'checks must be a list');
  const exercise = { ...ex, title, level: [1, 2, 3].includes(ex.level) ? ex.level : 1,
    id: exerciseIdOf(id), number, className };
  for (const k of AUTHOR_ONLY) delete exercise[k];
  return { ...wb, exercise };
}

export function assignmentsRouter({ db }) {
  const col = db.collection('assignments'), classes = db.collection('classes'), members = db.collection('memberships');
  const r = express.Router();

  /** The class and my role in it (404 if I am not in it; 403 if I must be its instructor and am not). */
  async function classFor(req, classId, instructor) {
    const _id = oid(classId, 'class');
    const m = await members.findOne({ classId: _id, userId: req.user._id });
    const c = m && await classes.findOne({ _id });
    if (!c) throw new HttpError(404, 'No such class');
    if (instructor && m.role !== 'instructor') throw new HttpError(403, 'Only the class’s instructors can do that');
    return c;
  }

  /** The assignment, if I am in its class (and its instructor, if asked; a hidden one only for instructors). */
  async function assignment(req, instructor) {
    const a = await col.findOne({ _id: oid(req.params.id), removedAt: null });
    if (!a) throw new HttpError(404, 'No such assignment');
    try {
      await classFor(req, String(a.classId), instructor);
      if (a.hidden && !instructor) await classFor(req, String(a.classId), true);
    } catch (e) {
      if (e.status === 404 || (a.hidden && !instructor)) throw new HttpError(404, 'No such assignment');
      throw e;
    }
    return a;
  }

  r.get('/', wrap(async (req, res) => {
    const c = await classFor(req, req.query.class, false);
    const m = await members.findOne({ classId: c._id, userId: req.user._id });
    res.json(await classAssignments(db, c._id, { includeHidden: m.role === 'instructor' }));
  }));

  r.post('/', wrap(async (req, res) => {
    const { classId, workbook } = req.body || {};
    const c = await classFor(req, classId, true);
    const _id = new ObjectId();
    starterOf(workbook, { id: _id, number: '', className: c.name });      // refuse a bad one before it takes a number
    const { value: counted } = await classes.findOneAndUpdate({ _id: c._id }, { $inc: { assignmentSeq: 1 } },
      { returnDocument: 'after', includeResultMetadata: true });
    const seq = counted.assignmentSeq, number = `A${seq}`;
    const wb = starterOf(workbook, { id: _id, number, className: c.name });
    const now = new Date();
    const doc = { _id, classId: c._id, seq, number, title: wb.exercise.title, level: wb.exercise.level,
      content: JSON.stringify(wb), createdBy: req.user._id, createdAt: now, updatedAt: now, removedAt: null };
    await col.insertOne(doc);
    res.status(201).json(assignmentSummary(doc));
  }));

  r.get('/:id', wrap(async (req, res) => {
    const a = await assignment(req, false);
    res.json({ ...assignmentSummary(a), workbook: JSON.parse(a.content) });
  }));

  r.put('/:id', wrap(async (req, res) => {
    const a = await assignment(req, true);
    const c = await classes.findOne({ _id: a.classId });
    const wb = starterOf((req.body || {}).workbook, { id: a._id, number: a.number, className: c.name });
    const set = { title: wb.exercise.title, level: wb.exercise.level, content: JSON.stringify(wb), updatedAt: new Date() };
    await col.updateOne({ _id: a._id }, { $set: set });
    res.json(assignmentSummary({ ...a, ...set }));
  }));

  r.delete('/:id', wrap(async (req, res) => {
    const a = await assignment(req, true);
    await col.updateOne({ _id: a._id }, { $set: { removedAt: new Date() } });
    res.status(204).end();
  }));

  return r;
}

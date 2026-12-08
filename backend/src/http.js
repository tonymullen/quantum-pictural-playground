/**
 * http — small helpers every router uses.
 *
 *   HttpError(status, message)   an error the app's handler sends as { error } with that status
 *   objectId(id, what)           a request's id as an ObjectId, or 404 "No such <what>"
 *   wrap(fn)                     an async route handler whose errors go to the error handler
 */
import { ObjectId } from 'mongodb';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function objectId(id, what) {
  if (typeof id !== 'string' || !ObjectId.isValid(id) || String(new ObjectId(id)) !== id) throw new HttpError(404, `No such ${what}`);
  return new ObjectId(id);
}

export const wrap = fn => (req, res, next) => fn(req, res).catch(next);

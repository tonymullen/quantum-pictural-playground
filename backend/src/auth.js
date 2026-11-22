/**
 * Who is making the request: signing in, sessions, and req.user.
 *
 * AUTH_MODE=password (development, now): sign in with any email address and
 *   the development password (DEV_PASSWORD, default "password"). The first
 *   login creates the user. Refused when NODE_ENV=production.
 * AUTH_MODE=oauth (later): Google / GitHub. Only the login route changes: it
 *   ends, like this one, in createSession(), and findOrCreateUser links the
 *   login ({ provider, subject }) to a user.
 *
 * A session is a random token in an HttpOnly cookie; the database keeps only
 * its SHA-256 hash, with an expiry (a TTL index removes old ones).
 *
 *   POST /api/auth/login   { email, password } → { user }   (sets the cookie)
 *   POST /api/auth/logout  → 204                             (clears it)
 *
 * loadUser sets req.user (or null) on every request; requireUser answers 401
 * for routes that need someone signed in.
 */
import crypto from 'node:crypto';
import express from 'express';

export const COOKIE = 'qpp_session';
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{1,60}$/;
const hash = token => crypto.createHash('sha256').update(token).digest('hex');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** An email address as stored: trimmed and lower-cased; null if it is not one. */
export function normalEmail(s) {
  const e = typeof s === 'string' ? s.trim().toLowerCase() : '';
  return e.length <= 254 && EMAIL.test(e) ? e : null;
}

/** Find the user with this login, or create one (with a display name). */
export async function findOrCreateUser(db, { provider, subject, displayName, email = null }) {
  const now = new Date();
  return db.collection('users').findOneAndUpdate(
    { identities: { $elemMatch: { provider, subject } } },
    {
      $setOnInsert: { displayName: displayName || subject, email, identities: [{ provider, subject }], createdAt: now },
      $set: { lastSeenAt: now },
    },
    { upsert: true, returnDocument: 'after' },
  );
}

/** Classes this email was added to before the person had signed in become memberships now. */
async function acceptInvites(db, user) {
  if (!user.email) return;
  const invites = await db.collection('invites').find({ email: user.email }).toArray();
  for (const inv of invites) {
    await db.collection('memberships').updateOne(
      { classId: inv.classId, userId: user._id },
      { $setOnInsert: { role: inv.role || 'student', joinedAt: new Date(), addedBy: inv.addedBy || null } },
      { upsert: true });
  }
  if (invites.length) await db.collection('invites').deleteMany({ email: user.email });
}

/** Start a session for a user: store its hash, return the token for the cookie. */
async function createSession(db, user, config) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  await db.collection('sessions').insertOne({ _id: hash(token), userId: user._id, createdAt: now,
    expiresAt: new Date(now.getTime() + config.sessionDays * 86400e3) });
  return token;
}

function cookieOptions(config) {
  // Same-site in development (localhost:8765 → localhost:8080 is one site); a
  // frontend on another site needs SameSite=None, which browsers allow only with Secure.
  return `Path=/; HttpOnly; SameSite=${config.cookieSecure ? 'None; Secure' : 'Lax'}`;
}

function readCookie(req, name) {
  for (const part of (req.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

/** Sets req.user from the session cookie, or null. */
export function loadUser({ db }) {
  return async (req, res, next) => {
    try {
      req.user = null;
      const token = readCookie(req, COOKIE);
      if (token) {
        const s = await db.collection('sessions').findOne({ _id: hash(token), expiresAt: { $gt: new Date() } });
        if (s) {
          req.user = await db.collection('users').findOneAndUpdate({ _id: s.userId }, { $set: { lastSeenAt: new Date() } }, { returnDocument: 'after' });
          req.sessionHash = s._id;
        }
      }
      next();
    } catch (e) { next(e); }
  };
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Log in first' });
  next();
}

export function authRouter({ db, config }) {
  if (config.authMode !== 'password') throw new Error(`AUTH_MODE "${config.authMode}" is not implemented yet`);
  const r = express.Router();
  const wrap = fn => (req, res, next) => fn(req, res).catch(next);

  r.post('/login', wrap(async (req, res) => {
    const { email: raw, password } = req.body || {};
    const email = normalEmail(raw);
    if (!email) throw new HttpError(400, 'Enter an email address');
    if (password !== config.devPassword) throw new HttpError(401, 'Wrong password');
    const user = await findOrCreateUser(db, { provider: 'email', subject: email, email, displayName: email.split('@')[0] });
    await acceptInvites(db, user);
    const token = await createSession(db, user, config);
    res.set('Set-Cookie', `${COOKIE}=${token}; ${cookieOptions(config)}; Max-Age=${config.sessionDays * 86400}`);
    res.json({ user: publicUser(user) });
  }));

  r.post('/logout', wrap(async (req, res) => {
    if (req.sessionHash) await db.collection('sessions').deleteOne({ _id: req.sessionHash });
    res.set('Set-Cookie', `${COOKIE}=; ${cookieOptions(config)}; Max-Age=0`);
    res.status(204).end();
  }));

  return r;
}

/** Can this user create classes? (users.roles; granted with `npm run teacher -- <email>`) */
export const isInstructor = u => !!(u && Array.isArray(u.roles) && u.roles.includes('instructor'));

/** The user as the client sees it. */
export function publicUser(u) {
  return { id: String(u._id), displayName: u.displayName, email: u.email || null, roles: u.roles || [],
    providers: u.identities.map(i => i.provider) };
}

export { HttpError };

/**
 * Who is making the request: accounts, sessions, and req.user.
 *
 * An account is an email address and a password (stored as a salted scrypt
 * hash, src/passwords.js). Anyone can create one; the administrator can make
 * an account a teacher, or invite one with a link.
 *
 *   POST /api/auth/register  { email, password, displayName?, token? } → { user }   (sets the cookie)
 *        token: an invitation link's token (an invitation to teach makes the account a teacher)
 *   POST /api/auth/login     { email, password } → { user }                        (sets the cookie)
 *   POST /api/auth/logout    → 204                                                (clears it)
 *   POST /api/auth/password  { current, password } → { user }   change it (signed in); other sessions end
 *   GET  /api/auth/link/:token → { kind: 'invite'|'reset', email, role }        what a link is for
 *   POST /api/auth/reset     { token, password } → { user }   set a password from a reset link; signs in
 *
 * A session is a random token in an HttpOnly cookie; the database keeps only
 * its SHA-256 hash, with an expiry (a TTL index removes old ones). Links
 * (invitations, password resets) are kept the same way, in `links`.
 *
 * Failed logins are rate-limited per email address and per IP address.
 *
 * loadUser sets req.user (or null) on every request; requireUser answers 401
 * for routes that need someone signed in, requireAdmin 403 for the
 * administrator's (users.admin: true, set in the database by hand).
 */
import crypto from 'node:crypto';
import express from 'express';
import { HttpError, wrap } from './http.js';
import { hashPassword, verifyPassword, passwordProblem, DUMMY_HASH } from './passwords.js';

export const COOKIE = process.env.COOKIE_NAME || 'qpp_session';   // (persisted in browsers: changing it logs everyone out)
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{1,60}$/;
export const hash = token => crypto.createHash('sha256').update(token).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('base64url');

/** An email address as stored: trimmed and lower-cased; null if it is not one. */
export function normalEmail(s) {
  const e = typeof s === 'string' ? s.trim().toLowerCase() : '';
  return e.length <= 254 && EMAIL.test(e) ? e : null;
}

const displayNameOf = (raw, email) => {
  const s = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ').slice(0, 80) : '';
  return s || email.split('@')[0];
};

/** Find the user with this login, or create one without a password (the teacher script; invitations). */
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

/** Classes this email was added to before the person had an account become memberships now. */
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
  const token = newToken();
  const now = new Date();
  await db.collection('sessions').insertOne({ _id: hash(token), userId: user._id, createdAt: now,
    expiresAt: new Date(now.getTime() + config.sessionDays * 86400e3) });
  return token;
}

function cookieOptions(config) {
  // Same-site in development (localhost:8000 → localhost:8080 is one site); a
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

/**
 * A link for someone to follow: an invitation (to make an account, perhaps as
 * a teacher) or a password reset. Only the token's hash is stored; the link
 * itself is shown once, to whoever made it.
 * @returns {{ id, link, expiresAt }}
 */
export async function createLink(db, config, { kind, email, role = null, userId = null, createdBy = null }) {
  const token = newToken(), now = new Date();
  const doc = { _id: hash(token), kind, email, role, userId, createdBy, createdAt: now,
    expiresAt: new Date(now.getTime() + config.linkDays * 86400e3) };
  // one live link per purpose and person: a new one replaces the old
  await db.collection('links').deleteMany({ kind, email });
  await db.collection('links').insertOne(doc);
  return { id: doc._id, link: `${config.frontendUrl}?${kind}=${token}`, expiresAt: doc.expiresAt.toISOString() };
}

async function findLink(db, token, kind = null) {
  if (typeof token !== 'string' || !token) return null;
  const l = await db.collection('links').findOne({ _id: hash(token), expiresAt: { $gt: new Date() } });
  return l && (!kind || l.kind === kind) ? l : null;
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

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Log in first' });
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Only the administrator can do that' });
  next();
}

/**
 * Failed attempts, counted per key (an email, an IP) in a window; past the
 * limit, refused until the window ends. In memory: one server process.
 */
class Limiter {
  constructor(max, windowMs) { this.max = max; this.windowMs = windowMs; this.hits = new Map(); }
  _entry(key) {
    const now = Date.now();
    let e = this.hits.get(key);
    if (!e || e.until <= now) { e = { n: 0, until: now + this.windowMs }; this.hits.set(key, e); }
    if (this.hits.size > 10000) for (const [k, v] of this.hits) if (v.until <= now) this.hits.delete(k);
    return e;
  }
  blocked(key) { return this._entry(key).n >= this.max; }
  fail(key) { this._entry(key).n++; }
  clear(key) { this.hits.delete(key); }
}

export function authRouter({ db, config }) {
  const users = db.collection('users');
  const r = express.Router();
  const WINDOW = 15 * 60e3;
  const byEmail = new Limiter(10, WINDOW), byIp = new Limiter(100, WINDOW);
  const TOO_MANY = 'Too many tries — wait a few minutes and try again';
  const guard = (email, ip) => { if (byIp.blocked(ip) || (email && byEmail.blocked(email))) throw new HttpError(429, TOO_MANY); };
  const failed = (email, ip) => { byIp.fail(ip); if (email) byEmail.fail(email); };

  /** Sign this user in: a session, its cookie, and the user as the client sees it. */
  async function signIn(res, user) {
    await acceptInvites(db, user);
    const token = await createSession(db, user, config);
    res.set('Set-Cookie', `${COOKIE}=${token}; ${cookieOptions(config)}; Max-Age=${config.sessionDays * 86400}`);
    res.json({ user: publicUser(user) });
  }

  r.post('/register', wrap(async (req, res) => {
    const { email: raw, password, displayName, token } = req.body || {};
    const email = normalEmail(raw);
    if (!email) throw new HttpError(400, 'Enter an email address');
    guard(email, req.ip);
    const problem = passwordProblem(password);
    if (problem) throw new HttpError(400, problem);
    let invite = null;
    if (token) {
      invite = await findLink(db, token, 'invite');
      if (!invite) { failed(null, req.ip); throw new HttpError(400, 'That invitation has expired or was withdrawn — ask for a new one'); }
      if (invite.email !== email) throw new HttpError(400, `That invitation is for ${invite.email}`);
    }
    const existing = await users.findOne({ email });
    if (existing && existing.passwordHash) throw new HttpError(409, 'There is already an account with that email — log in instead');
    // An account set up for someone (by an invitation to a class, or the teacher script) is theirs to claim,
    // unless it can do more than a student's: then only with an invitation link or a reset link.
    if (existing && !invite && (isInstructor(existing) || isAdmin(existing))) {
      failed(email, req.ip);
      throw new HttpError(409, 'This account was set up for you — ask the administrator for a link to set its password');
    }
    const now = new Date();
    const set = { passwordHash: await hashPassword(password), displayName: displayNameOf(displayName, email), lastSeenAt: now };
    const user = await users.findOneAndUpdate({ email },
      { $set: set, $setOnInsert: { email, identities: [{ provider: 'email', subject: email }], createdAt: now },
        ...(invite && invite.role === 'teacher' ? { $addToSet: { roles: 'instructor' } } : {}) },
      { upsert: true, returnDocument: 'after' });
    if (invite) await db.collection('links').deleteOne({ _id: invite._id });
    await signIn(res.status(existing ? 200 : 201), user);
  }));

  r.post('/login', wrap(async (req, res) => {
    const { email: raw, password } = req.body || {};
    const email = normalEmail(raw);
    if (!email) throw new HttpError(400, 'Enter an email address');
    guard(email, req.ip);
    const user = await users.findOne({ email });
    const ok = await verifyPassword(typeof password === 'string' ? password : '', (user && user.passwordHash) || DUMMY_HASH);
    if (!user || !ok) {
      failed(email, req.ip);
      if (user && !user.passwordHash) throw new HttpError(401, 'This account has no password yet — create your account with this email to set one');
      throw new HttpError(401, 'Wrong email or password');
    }
    byEmail.clear(email);
    await users.updateOne({ _id: user._id }, { $set: { lastSeenAt: new Date() } });
    await signIn(res, user);
  }));

  r.post('/logout', wrap(async (req, res) => {
    if (req.sessionHash) await db.collection('sessions').deleteOne({ _id: req.sessionHash });
    res.set('Set-Cookie', `${COOKIE}=; ${cookieOptions(config)}; Max-Age=0`);
    res.status(204).end();
  }));

  r.post('/password', requireUser, wrap(async (req, res) => {
    const { current, password } = req.body || {};
    guard(req.user.email, req.ip);
    if (!(await verifyPassword(typeof current === 'string' ? current : '', req.user.passwordHash || DUMMY_HASH))) {
      failed(req.user.email, req.ip);
      throw new HttpError(401, 'Your current password is not right');
    }
    const problem = passwordProblem(password);
    if (problem) throw new HttpError(400, problem);
    await users.updateOne({ _id: req.user._id }, { $set: { passwordHash: await hashPassword(password) } });
    // every other login ends: a changed password locks out whoever else had it
    await db.collection('sessions').deleteMany({ userId: req.user._id, _id: { $ne: req.sessionHash } });
    res.json({ user: publicUser(req.user) });
  }));

  r.get('/link/:token', wrap(async (req, res) => {
    guard(null, req.ip);
    const l = await findLink(db, req.params.token);
    if (!l) { failed(null, req.ip); throw new HttpError(404, 'That link has expired or was withdrawn — ask for a new one'); }
    const user = await users.findOne({ email: l.email });
    res.json({ kind: l.kind, email: l.email, role: l.role || null, hasAccount: !!(user && user.passwordHash),
      expiresAt: l.expiresAt.toISOString() });
  }));

  r.post('/reset', wrap(async (req, res) => {
    const { token, password } = req.body || {};
    guard(null, req.ip);
    const l = await findLink(db, token, 'reset');
    if (!l) { failed(null, req.ip); throw new HttpError(400, 'That link has expired or was withdrawn — ask for a new one'); }
    const problem = passwordProblem(password);
    if (problem) throw new HttpError(400, problem);
    const user = await users.findOneAndUpdate({ email: l.email },
      { $set: { passwordHash: await hashPassword(password), lastSeenAt: new Date() } }, { returnDocument: 'after' });
    if (!user) throw new HttpError(400, 'That account no longer exists');
    await db.collection('links').deleteOne({ _id: l._id });
    await db.collection('sessions').deleteMany({ userId: user._id });   // whoever else was signed in is signed out
    byEmail.clear(user.email);
    await signIn(res, user);
  }));

  return r;
}

/** Can this user create classes? (users.roles; the administrator grants it, or `npm run teacher -- <email>`) */
export const isInstructor = u => !!(u && Array.isArray(u.roles) && u.roles.includes('instructor'));
/** The administrator: users.admin === true, set in the database by hand. */
export const isAdmin = u => !!(u && u.admin === true);

/** The user as the client sees it. */
export function publicUser(u) {
  return { id: String(u._id), displayName: u.displayName, email: u.email || null, roles: u.roles || [],
    admin: isAdmin(u), providers: (u.identities || []).map(i => i.provider) };
}

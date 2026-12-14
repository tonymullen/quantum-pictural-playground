/**
 * MongoDB connection and indexes.
 *
 * Collections (see backend/README.md for the full model):
 *   users        one per person; logins are `identities` (provider + subject), so
 *                one person can sign in with Google and GitHub alike; `progress`
 *                holds their progress through the textbook's exercises (progress.js)
 *   sessions     a login: the SHA-256 of the cookie's token, the user, an expiry
 *   links        an invitation or a password-reset link: the SHA-256 of its token,
 *                the email it is for, an expiry
 *   workbooks    one per saved workbook, owned by a user; `content` is the
 *                workbook JSON exactly as the app saves it (Workbook.js)
 *   classes      a classroom: name, how students join (enrollment), join code
 *   memberships  user × class, with a role: 'instructor' or 'student'
 *   invites      an email an instructor added before that person had signed in
 *   assignments  an instructor's own exercise set for a class: the starter
 *                workbook students get (`content`), its number (A1, …)
 */
import { MongoClient } from 'mongodb';

export async function connect(config) {
  const client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db(config.dbName);
  await ensureIndexes(db);
  return { client, db };
}

export async function ensureIndexes(db) {
  await db.collection('users').createIndexes([
    // a login (e.g. GitHub user 1234) belongs to exactly one user
    { key: { 'identities.provider': 1, 'identities.subject': 1 }, name: 'identity', unique: true },
  ]);
  await db.collection('users').createIndexes([
    // sign-in by email finds the person; instructors add students by email
    { key: { email: 1 }, name: 'email', unique: true, partialFilterExpression: { email: { $type: 'string' } } },
  ]);
  await db.collection('sessions').createIndexes([
    { key: { expiresAt: 1 }, name: 'expire', expireAfterSeconds: 0 },   // MongoDB removes expired sessions
  ]);
  await db.collection('links').createIndexes([
    { key: { expiresAt: 1 }, name: 'expire', expireAfterSeconds: 0 },
    { key: { kind: 1, email: 1 }, name: 'kind_email' },
  ]);
  await db.collection('sessions').createIndexes([
    { key: { userId: 1 }, name: 'user' },                              // ending a user's other sessions
  ]);
  await db.collection('classes').createIndexes([
    { key: { joinCode: 1 }, name: 'joinCode', unique: true },
  ]);
  await db.collection('memberships').createIndexes([
    { key: { classId: 1, userId: 1 }, name: 'class_user', unique: true },
    { key: { userId: 1 }, name: 'user' },
  ]);
  await db.collection('invites').createIndexes([
    { key: { classId: 1, email: 1 }, name: 'class_email', unique: true },
    { key: { email: 1 }, name: 'email' },
  ]);
  await db.collection('assignments').createIndexes([
    { key: { classId: 1, removedAt: 1, seq: 1 }, name: 'class_live' },
  ]);
  await db.collection('workbooks').createIndexes([
    // "My Workbooks": a user's live workbooks, newest first
    { key: { ownerId: 1, deletedAt: 1, updatedAt: -1 }, name: 'owner_recent' },
  ]);
}

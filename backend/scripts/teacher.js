/**
 * Make an account a teacher (it may then create classes), or stop it being one.
 *
 *   npm run teacher -- someone@example.edu            grant (creates the account if it has never logged in)
 *   npm run teacher -- someone@example.edu --revoke   revoke (their existing classes are kept)
 *   npm run teacher -- --list                         who are teachers
 *
 * Uses the same settings as the server (MONGODB_URI, DB_NAME).
 */
import { loadConfig } from '../src/config.js';
import { connect } from '../src/db.js';
import { findOrCreateUser, normalEmail } from '../src/auth.js';

const args = process.argv.slice(2);
const config = loadConfig();
const { client, db } = await connect(config);
const users = db.collection('users');
try {
  if (args.includes('--list')) {
    const ts = await users.find({ roles: 'instructor' }, { projection: { email: 1, displayName: 1 } }).sort({ email: 1 }).toArray();
    console.log(ts.length ? ts.map(u => `${u.email || '(no email)'}  ${u.displayName}`).join('\n') : 'No teachers yet');
  } else {
    const email = normalEmail(args.find(a => !a.startsWith('--')));
    if (!email) { console.error('Usage: npm run teacher -- <email> [--revoke] | --list'); process.exitCode = 2; }
    else if (args.includes('--revoke')) {
      const r = await users.updateOne({ email }, { $pull: { roles: 'instructor' } });
      console.log(r.matchedCount ? `${email} is no longer a teacher (db "${config.dbName}")` : `No account for ${email}`);
    } else {
      const u = await findOrCreateUser(db, { provider: 'email', subject: email, email, displayName: email.split('@')[0] });
      await users.updateOne({ _id: u._id }, { $addToSet: { roles: 'instructor' } });
      console.log(`${email} is a teacher (db "${config.dbName}", user ${u._id}): they can create classes when they log in`);
    }
  }
} finally { await client.close(); }

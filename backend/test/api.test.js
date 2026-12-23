/**
 * API tests against a real MongoDB (MONGODB_URI, default local), in a
 * throwaway database that is dropped afterwards.  Run: npm test
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadConfig } from '../src/config.js';
import { connect } from '../src/db.js';
import { createApp } from '../src/app.js';

const FRONTEND = 'https://frontend.example';
const config = loadConfig({ ...process.env, DB_NAME: `qpp_test_${Date.now().toString(36)}`, PORT: '0', ALLOWED_ORIGINS: FRONTEND });
let client, db, server, base;
const demo = JSON.parse(readFileSync(new URL('./fixtures/workbook.json', import.meta.url)));   // a sample workbook

before(async () => {
  ({ client, db } = await connect(config));
  server = createApp({ db, config }).listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await db.dropDatabase();
  await client.close();
});

/** Call the API as a given user: they create an account once (email + PW) and keep the cookie. */
const PW = 'correct horse battery';
const jars = new Map();
const call = async (cookie, method, path, body) => {
  const r = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null, headers: r.headers };
};
const cookieOf = r => (r.headers.get('set-cookie') || '').split(';')[0];
const login = async email => {
  let r = await call(null, 'POST', '/api/auth/register', { email, password: PW });
  if (r.status === 409) r = await call(null, 'POST', '/api/auth/login', { email, password: PW });
  assert.ok(r.status === 200 || r.status === 201, `sign in as ${email}: ${JSON.stringify(r.body)}`);
  return cookieOf(r);
};
const as = name => async (method, path, body) => {
  const email = name.includes('@') ? name : `${name}@example.edu`;
  if (!jars.has(email)) jars.set(email, await login(email));
  return call(jars.get(email), method, path, body);
};
const makeTeacher = email => db.collection('users').updateOne({ email }, { $addToSet: { roles: 'instructor' } });
const alice = as('alice'), bob = as('bob'), anon = (method, path, body) => call(null, method, path, body);

test('accounts: create one with an email and a password, log in, log out', async () => {
  assert.deepEqual((await anon('GET', '/api/me')).body, { user: null, authMode: 'accounts' }, 'signed out is not an error');
  assert.equal((await anon('GET', '/api/workbooks')).status, 401, 'but workbooks need a login');
  assert.equal((await anon('POST', '/api/auth/register', { email: 'not an email', password: PW })).status, 400);
  assert.match((await anon('POST', '/api/auth/register', { email: 'alice@example.edu', password: 'short' })).body.error, /at least 8/);
  assert.equal((await anon('POST', '/api/auth/login', { email: 'alice@example.edu', password: PW })).status, 401, 'no account yet');
  const r = await anon('POST', '/api/auth/register', { email: '  Alice@Example.EDU ', password: PW, displayName: ' Alice  Liddell ' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.email, 'alice@example.edu', 'emails are stored lower-cased');
  assert.equal(r.body.user.displayName, 'Alice Liddell');
  assert.equal(r.body.user.admin, false);
  assert.match(r.headers.get('set-cookie'), /qpp_session=.+; Path=\/; HttpOnly; SameSite=Lax/);
  const stored = await db.collection('users').findOne({ email: 'alice@example.edu' });
  assert.match(stored.passwordHash, /^scrypt\$/, 'only a hash of the password is kept');
  assert.ok(!stored.passwordHash.includes(PW));
  assert.equal((await anon('POST', '/api/auth/register', { email: 'alice@example.edu', password: PW })).status, 409, 'one account per email');
  assert.equal((await anon('POST', '/api/auth/login', { email: 'alice@example.edu', password: 'wrong password' })).body.error, 'Wrong email or password');
  const again = await anon('POST', '/api/auth/login', { email: 'ALICE@example.edu', password: PW });
  assert.equal(again.body.user.id, r.body.user.id, 'the same user each time');
  const cookie = cookieOf(r);
  assert.equal((await call(cookie, 'GET', '/api/me')).body.user.id, r.body.user.id);
  const session = await db.collection('sessions').findOne({});
  assert.notEqual(session._id, cookie.split('=')[1], 'only a hash of the session token is stored');
  // logging out ends that session only
  assert.equal((await call(cookie, 'POST', '/api/auth/logout')).status, 204);
  assert.equal((await call(cookie, 'GET', '/api/me')).body.user, null);
  assert.equal((await call(cookieOf(again), 'GET', '/api/me')).body.user.email, 'alice@example.edu', 'the other login still works');
  jars.set('alice@example.edu', cookieOf(again));
  assert.throws(() => loadConfig({ NODE_ENV: 'production', MONGODB_URI: 'mongodb://x' }), /ALLOWED_ORIGINS/);
  assert.throws(() => loadConfig({ NODE_ENV: 'production', ALLOWED_ORIGINS: 'https://x.example' }), /MONGODB_URI/);
});

test('accounts: changing the password ends other logins; too many wrong tries are refused for a while', async () => {
  const one = await login('dora@example.edu'), two = await login('dora@example.edu');
  assert.equal((await call(one, 'POST', '/api/auth/password', { current: 'nope nope nope', password: 'a new password' })).status, 401);
  assert.equal((await call(one, 'POST', '/api/auth/password', { current: PW, password: 'tiny' })).status, 400);
  assert.equal((await call(one, 'POST', '/api/auth/password', { current: PW, password: 'a new password' })).status, 200);
  assert.ok((await call(one, 'GET', '/api/me')).body.user, 'this login goes on');
  assert.equal((await call(two, 'GET', '/api/me')).body.user, null, 'the other one ended');
  assert.equal((await anon('POST', '/api/auth/login', { email: 'dora@example.edu', password: PW })).status, 401, 'the old password is gone');
  assert.equal((await anon('POST', '/api/auth/login', { email: 'dora@example.edu', password: 'a new password' })).status, 200);
  let last;
  for (let k = 0; k < 11; k++) last = await anon('POST', '/api/auth/login', { email: 'dora@example.edu', password: 'guess ' + k });
  assert.equal(last.status, 429, 'ten wrong guesses, then a pause');
  assert.equal((await anon('POST', '/api/auth/login', { email: 'dora@example.edu', password: 'a new password' })).status, 429, 'even the right one waits');
});

test('save, list, load, overwrite, delete', async () => {
  const created = await alice('POST', '/api/workbooks', { workbook: demo });
  assert.equal(created.status, 201);
  const { id } = created.body;
  assert.equal(created.body.revision, 1);

  const list = await alice('GET', '/api/workbooks');
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].name, demo.name);
  assert.deepEqual(list.body[0].summary, demo.summary, 'the summary is the app’s own (which documents count is its business)');
  assert.equal(list.body[0].content, undefined, 'listings carry no content');
  assert.equal(list.body[0].exerciseId, null, 'not an exercise');
  const ex = await alice('POST', '/api/workbooks', { workbook: { ...demo, name: '3.5 (my work)', exercise: { id: 'pqp03-ex05', number: '3.5' } } });
  assert.equal((await alice('GET', '/api/workbooks')).body.find(w => w.id === ex.body.id).exerciseId, 'pqp03-ex05', 'an exercise copy says which exercise it is');
  await alice('DELETE', `/api/workbooks/${ex.body.id}`);
  // a workbook with a mix (a sum document, from the Mix & Superpose Editor) saves too, and is counted
  const mix = { kind: 'sum', id: 'sum-0', data: { name: 'Mix', mode: 'mix', terms: [], params: {}, record: false } };
  const withMix = await alice('POST', '/api/workbooks', { workbook: { ...demo, name: 'With a mix', documents: [...demo.documents, mix], summary: { ...demo.summary, sums: 1 } } });
  assert.equal(withMix.status, 201, 'a workbook with a mix is a workbook');
  assert.equal((await alice('GET', '/api/workbooks')).body.find(w => w.id === withMix.body.id).summary.sums, 1, 'its mix is counted');
  await alice('DELETE', `/api/workbooks/${withMix.body.id}`);
  // a summary that is not a small object of counts: the documents are counted by kind instead
  const odd = await alice('POST', '/api/workbooks', { workbook: { ...demo, name: 'Odd summary', summary: { circuits: 'many' } } });
  const counts = {}; for (const d of demo.documents) counts[`${d.kind}s`] = (counts[`${d.kind}s`] || 0) + 1;
  assert.deepEqual((await alice('GET', '/api/workbooks')).body.find(w => w.id === odd.body.id).summary, counts, 'a malformed summary: counted by kind');
  await alice('DELETE', `/api/workbooks/${odd.body.id}`);
  // any kind of document an app has (a well-formed name) is kept; a malformed kind is not
  const other = await alice('POST', '/api/workbooks', { workbook: { ...demo, name: 'Another app', documents: [{ kind: 'network', id: 'n1', data: { layers: [] } }] } });
  assert.equal(other.status, 201, 'another kind of document is accepted');
  await alice('DELETE', `/api/workbooks/${other.body.id}`);
  assert.equal((await alice('POST', '/api/workbooks', { workbook: { ...demo, documents: [{ kind: 'Not a kind!', id: 'x', data: {} }] } })).status, 400, 'a malformed kind is refused');

  const loaded = await alice('GET', `/api/workbooks/${id}`);
  assert.deepEqual(loaded.body.workbook, demo, 'the workbook comes back exactly as saved');

  const renamed = { ...demo, name: 'My teleportation' };
  const put = await alice('PUT', `/api/workbooks/${id}`, { workbook: renamed, revision: 1 });
  assert.equal(put.status, 200);
  assert.equal(put.body.revision, 2);
  assert.equal((await alice('GET', '/api/workbooks')).body[0].name, 'My teleportation');

  const del = await alice('DELETE', `/api/workbooks/${id}`);
  assert.equal(del.status, 204);
  assert.equal((await alice('GET', '/api/workbooks')).body.length, 0);
  assert.equal((await alice('GET', `/api/workbooks/${id}`)).status, 404);
  assert.ok(await db.collection('workbooks').findOne({ deletedAt: { $ne: null } }), 'deleting keeps the data (soft delete)');
});

test('a stale save is refused (409), not silently overwritten', async () => {
  const { body: { id } } = await alice('POST', '/api/workbooks', { workbook: demo });
  assert.equal((await alice('PUT', `/api/workbooks/${id}`, { workbook: demo, revision: 1 })).status, 200);
  const stale = await alice('PUT', `/api/workbooks/${id}`, { workbook: { ...demo, name: 'Other tab' }, revision: 1 });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.revision, 2, 'and says which revision is current');
  assert.equal((await alice('PUT', `/api/workbooks/${id}`, { workbook: demo })).status, 400, 'revision is required');
});

test('users only ever see their own workbooks', async () => {
  const { body: { id } } = await alice('POST', '/api/workbooks', { workbook: { ...demo, name: 'Alice only' } });
  assert.ok(!(await bob('GET', '/api/workbooks')).body.some(w => w.id === id), 'not in Bob’s list');
  assert.equal((await bob('GET', `/api/workbooks/${id}`)).status, 404, 'Bob can’t load it (404, not 403)');
  assert.equal((await bob('PUT', `/api/workbooks/${id}`, { workbook: demo, revision: 1 })).status, 404, 'or overwrite it');
  assert.equal((await bob('DELETE', `/api/workbooks/${id}`)).status, 404, 'or delete it');
  assert.equal((await alice('GET', `/api/workbooks/${id}`)).status, 200, 'Alice still can');
});

test('bad input is refused with a reason', async () => {
  const r = await alice('POST', '/api/workbooks', { workbook: { ...demo, format: 'other' } });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /format/);
  assert.equal((await alice('POST', '/api/workbooks', { workbook: { ...demo, name: '  ' } })).status, 400);
  assert.equal((await alice('POST', '/api/workbooks', { workbook: { ...demo, documents: [{ kind: 'spaceship' }] } })).status, 400);
  assert.equal((await alice('GET', '/api/workbooks/not-an-id')).status, 404);
  const huge = { ...demo, description: 'x'.repeat(config.maxWorkbookBytes + 10) };
  assert.equal((await alice('POST', '/api/workbooks', { workbook: huge })).status, 413);
});

test('workbook keys MongoDB could not store as field names survive', async () => {
  const odd = { ...demo, documents: [...demo.documents, { kind: 'proof', id: 'p-odd', data: { name: 'odd', assumptions: { '$x.y': 'causal' }, steps: [] } }] };
  const { body: { id } } = await alice('POST', '/api/workbooks', { workbook: odd });
  const back = await alice('GET', `/api/workbooks/${id}`);
  assert.equal(back.body.workbook.documents.at(-1).data.assumptions['$x.y'], 'causal');
});

test('only the API is served: no files', async () => {
  for (const p of ['/', '/index.html', '/js/app.js', '/src/config.js', '/package.json']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 404, p);
    assert.match((await r.json()).error, /api/);
  }
});

test('CORS: the frontend’s origin may call the API, others may not', async () => {
  const pre = await fetch(base + '/api/workbooks', { method: 'OPTIONS', headers: {
    Origin: FRONTEND, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), FRONTEND);
  assert.equal(pre.headers.get('access-control-allow-credentials'), 'true');
  assert.match(pre.headers.get('access-control-allow-methods'), /PUT/);
  const get = await fetch(base + '/api/me', { headers: { Origin: FRONTEND } });
  assert.equal(get.headers.get('access-control-allow-origin'), FRONTEND);
  const other = await fetch(base + '/api/me', { headers: { Origin: 'https://elsewhere.example' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null, 'no CORS grant for other origins');
  const otherPre = await fetch(base + '/api/workbooks', { method: 'OPTIONS', headers: { Origin: 'https://elsewhere.example', 'Access-Control-Request-Method': 'POST' } });
  assert.equal(otherPre.status, 403);
  assert.throws(() => loadConfig({ NODE_ENV: 'production', AUTH_MODE: 'oauth' }), /ALLOWED_ORIGINS/);
});

test('progress: activity events are folded into the user document', async () => {
  const carol = as('carol');
  const empty = await carol('GET', '/api/progress');
  assert.deepEqual(empty.body, { progress: {} });

  const r = await carol('POST', '/api/progress/events', { events: [
    { type: 'starter-opened', workbook: 'pqp03-ex05', page: 'textbook' },
    { type: 'hint-opened', exercise: 'pqp03-ex05', hint: 2 },
    { type: 'hint-opened', exercise: 'pqp03-ex05', hint: 1 },
    { type: 'hint-opened', exercise: 'pqp03-ex05', hint: 2 },
    { type: 'exercise-submitted', exercise: 'pqp03-ex05', passed: 0, total: 1, failed: ['(b) The proof …'] },
    { type: 'demo-opened', workbook: 'pqp03-tour' },                 // not about an exercise: ignored
    { type: 'exercise-submitted', exercise: 'bad.id', passed: 1, total: 1 },   // unsafe id: ignored
    { type: 'exercise-opened', exercise: 'pqp03-ex07' },
  ] });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { accepted: 6, ignored: 2 });

  let p = (await carol('GET', '/api/progress')).body.progress;
  assert.deepEqual(Object.keys(p).sort(), ['pqp03-ex05', 'pqp03-ex07']);
  assert.equal(p['pqp03-ex05'].status, 'attempted');
  assert.deepEqual(p['pqp03-ex05'].hints, [1, 2], 'each hint counted once');
  assert.equal(p['pqp03-ex05'].submissions, 1);
  assert.deepEqual(p['pqp03-ex05'].lastSubmission.failed, ['(b) The proof …']);
  assert.equal(p['pqp03-ex07'].status, 'opened');

  // A passing submission solves it; a later worse one does not undo that
  await carol('POST', '/api/progress/events', { events: [
    { type: 'exercise-submitted', exercise: 'pqp03-ex05', passed: 1, total: 1, failed: [] }] });
  const solvedAt = (await carol('GET', '/api/progress')).body.progress['pqp03-ex05'].solvedAt;
  await carol('POST', '/api/progress/events', { events: [
    { type: 'exercise-submitted', exercise: 'pqp03-ex05', passed: 0, total: 1, failed: ['x'] },
    { type: 'exercise-solved', exercise: 'pqp03-ex07', proof: 'Substitute H H = 1' }] });
  p = (await carol('GET', '/api/progress')).body.progress;
  assert.equal(p['pqp03-ex05'].status, 'solved');
  assert.equal(p['pqp03-ex05'].solvedAt, solvedAt, 'solved at the first full pass');
  assert.equal(p['pqp03-ex05'].submissions, 3);
  assert.equal(p['pqp03-ex05'].bestPassed, 1);
  assert.equal(p['pqp03-ex05'].lastSubmission.passed, 0);
  assert.deepEqual(p['pqp03-ex07'].goalsSolved, ['Substitute H H = 1']);

  // It is stored on the user document, and only that user's
  const u = await db.collection('users').findOne({ email: 'carol@example.edu' });
  assert.equal(u.progress['pqp03-ex05'].submissions, 3);
  assert.deepEqual((await bob('GET', '/api/progress')).body, { progress: {} });

  // Malformed requests
  assert.equal((await carol('POST', '/api/progress/events', { events: 'no' })).status, 400);
  assert.equal((await carol('POST', '/api/progress/events', { events: Array(201).fill({}) })).status, 413);
});

test('classes: an instructor creates one; students join with its code', async () => {
  const prof = as('prof'), sam = as('sam'), tess = as('tess');
  assert.equal((await anon('GET', '/api/classes')).status, 401);
  // Only teachers create classes (the role is granted with `npm run teacher -- <email>`)
  const refused = await prof('POST', '/api/classes', { name: 'Quantum 101', enrollment: 'code' });
  assert.equal(refused.status, 403);
  assert.match(refused.body.error, /Only teachers/);
  assert.deepEqual((await prof('GET', '/api/me')).body.user.roles, []);
  await makeTeacher('prof@example.edu');
  assert.deepEqual((await prof('GET', '/api/me')).body.user.roles, ['instructor']);
  const made = await prof('POST', '/api/classes', { name: 'Quantum 101', enrollment: 'code' });
  assert.equal(made.status, 201);
  const { id, joinCode } = made.body;
  assert.match(joinCode, /^[A-HJ-NP-Z2-9]{6}$/, 'a six-character code without look-alike characters');
  assert.deepEqual((await prof('GET', '/api/classes')).body, [{ id, name: 'Quantum 101', role: 'instructor', enrollment: 'code', joinCode }]);

  const joined = await sam('POST', '/api/classes/join', { code: ` ${joinCode.toLowerCase().slice(0, 3)}-${joinCode.slice(3)} ` });
  assert.equal(joined.status, 200, 'codes are forgiving about case, spaces and dashes');
  assert.deepEqual(joined.body, { id, name: 'Quantum 101', role: 'student' });
  assert.equal((await sam('POST', '/api/classes/join', { code: joinCode })).status, 200, 'joining twice is harmless');
  assert.equal((await sam('POST', '/api/classes/join', { code: 'ZZZZZZ' })).status, 404);
  const asStudent = await sam('GET', `/api/classes/${id}`);
  assert.equal(asStudent.body.role, 'student');
  assert.equal(asStudent.body.joinCode, undefined, 'students do not see the code');
  assert.equal(asStudent.body.students, undefined, 'or the roster');
  assert.deepEqual(asStudent.body.instructors.map(i => i.displayName), ['prof']);
  for (const [m, p, b] of [['PATCH', '', { name: 'x' }], ['POST', '/code'], ['POST', '/students', { emails: ['a@b.cd'] }], ['GET', '/progress']])
    assert.equal((await sam(m, `/api/classes/${id}${p}`, b)).status, 403, `a student cannot ${m} ${p || '/'}`);
  assert.equal((await tess('GET', `/api/classes/${id}`)).status, 404, 'someone outside the class cannot see it');
  assert.equal((await sam('POST', '/api/classes', { name: 'Mine', enrollment: 'code' })).status, 403, 'a student cannot create a class');

  // A new code: the old one stops working
  const { body: { joinCode: code2 } } = await prof('POST', `/api/classes/${id}/code`);
  assert.notEqual(code2, joinCode);
  assert.equal((await tess('POST', '/api/classes/join', { code: joinCode })).status, 404);
  // Switching to email-only enrollment turns the code off
  assert.equal((await prof('PATCH', `/api/classes/${id}`, { enrollment: 'email' })).body.joinCode, undefined);
  assert.equal((await tess('POST', '/api/classes/join', { code: code2 })).status, 404, 'no joining by code in an email-only class');

  // The instructor sees the roster and each student's progress
  await sam('POST', '/api/progress/events', { events: [{ type: 'exercise-submitted', exercise: 'pqp03-ex01', passed: 1, total: 1, failed: [] }] });
  const roster = await prof('GET', `/api/classes/${id}`);
  assert.deepEqual(roster.body.students.map(s => s.email), ['sam@example.edu']);
  const prog = await prof('GET', `/api/classes/${id}/progress`);
  assert.equal(prog.body.students[0].progress['pqp03-ex01'].status, 'solved');

  // Drilling into one student: their progress and their exercise work (not their other workbooks)
  const samId = roster.body.students[0].id;
  const exWork = { ...demo, name: '3.1 (my work)', exercise: { id: 'pqp03-ex01', number: '3.1' } };
  const { body: { id: workId } } = await sam('POST', '/api/workbooks', { workbook: exWork });
  const { body: { id: privateId } } = await sam('POST', '/api/workbooks', { workbook: { ...demo, name: 'Private notes' } });
  const one = await prof('GET', `/api/classes/${id}/students/${samId}`);
  assert.equal(one.status, 200);
  assert.equal(one.body.student.email, 'sam@example.edu');
  assert.equal(one.body.progress['pqp03-ex01'].status, 'solved');
  assert.deepEqual(one.body.work.map(w => [w.exerciseId, w.workbookId]), [['pqp03-ex01', workId]], 'exercise work only');
  const opened = await prof('GET', `/api/classes/${id}/students/${samId}/work/${workId}`);
  assert.equal(opened.body.workbook.name, '3.1 (my work)');
  assert.equal((await prof('GET', `/api/classes/${id}/students/${samId}/work/${privateId}`)).status, 404, 'a student’s other workbooks stay private');
  assert.equal((await sam('GET', `/api/classes/${id}/students/${samId}`)).status, 403, 'students cannot use instructor routes');
  assert.equal((await prof('GET', `/api/classes/${id}/students/${(await prof('GET', '/api/me')).body.user.id}`)).status, 404, 'only students of the class');

  // A student leaves; an instructor cannot
  assert.equal((await sam('POST', `/api/classes/${id}/leave`)).status, 204);
  assert.equal((await sam('GET', `/api/classes/${id}`)).status, 404);
  assert.equal((await prof('POST', `/api/classes/${id}/leave`)).status, 400);
});

test('classes: an instructor adds students by email, before or after they first sign in', async () => {
  const prof = as('prof2');
  await prof('GET', '/api/me');
  await makeTeacher('prof2@example.edu');
  const { body: { id } } = await prof('POST', '/api/classes', { name: 'Pictures', enrollment: 'email' });
  await as('early')('GET', '/api/me');                                    // has signed in before
  const r = await prof('POST', `/api/classes/${id}/students`, { emails: 'Early@example.edu, later@example.edu\nnot-an-email' });
  assert.deepEqual(r.body, { added: ['early@example.edu'], invited: ['later@example.edu'], already: [], invalid: ['not-an-email'] });
  assert.deepEqual((await prof('POST', `/api/classes/${id}/students`, { emails: ['early@example.edu', 'later@example.edu'] })).body.already,
    ['early@example.edu', 'later@example.edu'], 'adding again changes nothing');
  let c = (await prof('GET', `/api/classes/${id}`)).body;
  assert.deepEqual(c.students.map(s => s.email), ['early@example.edu']);
  assert.deepEqual(c.invites.map(i => i.email), ['later@example.edu']);
  assert.equal(c.joinCode, undefined, 'an email-only class shows no code');

  // The invited person signs in for the first time: they are in the class
  const later = as('later');
  assert.deepEqual((await later('GET', '/api/classes')).body.map(k => [k.name, k.role]), [['Pictures', 'student']]);
  c = (await prof('GET', `/api/classes/${id}`)).body;
  assert.deepEqual(c.students.map(s => s.email), ['early@example.edu', 'later@example.edu']);
  assert.deepEqual(c.invites, [], 'the invitation became a membership');

  // Removing a student and withdrawing an invitation
  const early = c.students.find(s => s.email === 'early@example.edu');
  assert.equal((await prof('DELETE', `/api/classes/${id}/members/${early.id}`)).status, 204);
  assert.deepEqual((await as('early')('GET', '/api/classes')).body, []);
  await prof('POST', `/api/classes/${id}/students`, { emails: ['ghost@example.edu'] });
  assert.equal((await prof('DELETE', `/api/classes/${id}/invites/ghost@example.edu`)).status, 204);
  assert.deepEqual((await as('ghost')('GET', '/api/classes')).body, [], 'a withdrawn invitation does nothing');
  assert.equal((await prof('POST', '/api/classes', { name: ' ', enrollment: 'code' })).status, 400);
  assert.equal((await prof('POST', '/api/classes', { name: 'X', enrollment: 'telepathy' })).status, 400);
});

test('assignments: an instructor assigns their own exercise; students open it; progress and work stay in the class', async () => {
  const prof = as('prof3@example.edu'), sam = as('sam@example.edu'), tess = as('tess@example.edu');
  await prof('GET', '/api/me');
  await makeTeacher('prof3@example.edu');
  const a = (await prof('POST', '/api/classes', { name: 'Quantum 102' })).body;
  const other = (await prof('POST', '/api/classes', { name: 'Other class' })).body;
  await sam('POST', '/api/classes/join', { code: a.joinCode });
  await tess('POST', '/api/classes/join', { code: other.joinCode });

  const draft = { ...demo, name: 'My exercise (draft)', exercise: { draft: true, title: '  Teleport it  ', level: 2, statement: 'Do it.',
    checks: [{ kind: 'goal', proof: 'Teleportation', label: 'solved' }], starter: { documents: [], layout: {} }, assigned: [] } };
  assert.equal((await sam('POST', '/api/assignments', { classId: a.id, workbook: draft })).status, 403, 'students cannot assign');
  assert.equal((await tess('POST', '/api/assignments', { classId: a.id, workbook: draft })).status, 404, 'nor can outsiders');
  assert.equal((await prof('POST', '/api/assignments', { classId: a.id, workbook: { ...demo } })).status, 400, 'it must be an exercise');
  const made = await prof('POST', '/api/assignments', { classId: a.id, workbook: draft });
  assert.equal(made.status, 201);
  assert.equal(made.body.number, 'A1');
  assert.equal(made.body.title, 'Teleport it');
  assert.equal(made.body.exerciseId, `a-${made.body.id}`);
  const second = (await prof('POST', '/api/assignments', { classId: a.id, workbook: draft })).body;
  assert.equal(second.number, 'A2');

  // students see the class's assignments, and open the starter: stamped, without the author's fields
  const cls = (await sam('GET', `/api/classes/${a.id}`)).body;
  assert.deepEqual(cls.assignments.map(x => x.number), ['A1', 'A2']);
  const got = (await sam('GET', `/api/assignments/${made.body.id}`)).body;
  assert.equal(got.workbook.exercise.id, made.body.exerciseId);
  assert.equal(got.workbook.exercise.number, 'A1');
  assert.equal(got.workbook.exercise.className, 'Quantum 102');
  for (const k of ['draft', 'starter', 'assigned']) assert.equal(got.workbook.exercise[k], undefined, `no ${k}`);
  assert.equal((await tess('GET', `/api/assignments/${made.body.id}`)).status, 404, 'outsiders cannot open it');
  assert.equal((await tess('GET', `/api/assignments?class=${a.id}`)).status, 404);

  // a new version of the starter
  const upd = await prof('PUT', `/api/assignments/${made.body.id}`, { workbook: { ...draft, exercise: { ...draft.exercise, title: 'Teleport it again' } } });
  assert.equal(upd.status, 200);
  assert.equal((await sam('GET', `/api/assignments/${made.body.id}`)).body.workbook.exercise.title, 'Teleport it again');
  assert.equal((await sam('PUT', `/api/assignments/${made.body.id}`, { workbook: draft })).status, 403);

  // the student works on it: progress and saved work are keyed by its exercise id, and the instructor sees them
  const exId = made.body.exerciseId;
  await sam('POST', '/api/progress/events', { events: [{ type: 'exercise-submitted', exercise: exId, passed: 1, total: 1, failed: [] }] });
  const work = { ...got.workbook, name: 'Teleport it (my work)' };
  const saved = (await sam('POST', '/api/workbooks', { workbook: work })).body;
  assert.equal((await sam('GET', '/api/workbooks')).body.find(w => w.id === saved.id).exerciseId, exId);
  const me = (await sam('GET', '/api/me')).body.user;
  const prog = (await prof('GET', `/api/classes/${a.id}/progress`)).body.students.find(s => s.id === me.id);
  assert.equal(prog.progress[exId].status, 'solved');
  const detail = (await prof('GET', `/api/classes/${a.id}/students/${me.id}`)).body;
  assert.equal(detail.work.find(w => w.exerciseId === exId).workbookId, saved.id);
  assert.equal((await prof('GET', `/api/classes/${a.id}/students/${me.id}/work/${saved.id}`)).status, 200);

  // another class's instructor does not see work or progress on this class's assignments
  const prof4 = as('prof4@example.edu');
  await prof4('GET', '/api/me');
  await makeTeacher('prof4@example.edu');
  const c4 = (await prof4('POST', '/api/classes', { name: 'Elsewhere' })).body;
  await sam('POST', '/api/classes/join', { code: c4.joinCode });
  const d4 = (await prof4('GET', `/api/classes/${c4.id}/students/${me.id}`)).body;
  assert.equal(d4.progress[exId], undefined, 'not their assignment’s progress');
  assert.ok(!d4.work.some(w => w.exerciseId === exId), 'nor its work (textbook work stays visible)');
  assert.equal((await prof4('GET', `/api/classes/${c4.id}/students/${me.id}/work/${saved.id}`)).status, 404);

  // withdrawing it hides it; the student's progress stays
  assert.equal((await sam('DELETE', `/api/assignments/${made.body.id}`)).status, 403);
  assert.equal((await prof('DELETE', `/api/assignments/${made.body.id}`)).status, 204);
  assert.deepEqual((await sam('GET', `/api/classes/${a.id}`)).body.assignments.map(x => x.number), ['A2']);
  assert.equal((await sam('GET', `/api/assignments/${made.body.id}`)).status, 404);
  assert.equal((await sam('GET', '/api/progress')).body.progress[exId].status, 'solved');
});

test('invitations to teach, password-reset links, and claiming an account set up for you', async () => {
  const boss = as('boss');
  await boss('GET', '/api/me');
  assert.equal((await boss('GET', '/api/admin/overview')).status, 403, 'not the administrator yet');
  assert.equal((await anon('GET', '/api/admin/overview')).status, 401);
  await db.collection('users').updateOne({ email: 'boss@example.edu' }, { $set: { admin: true } });   // by hand, in the database
  assert.equal((await boss('GET', '/api/me')).body.user.admin, true);

  // an invitation to teach: a link, for that email only
  const inv = await boss('POST', '/api/admin/invites', { email: 'Newprof@Example.edu' });
  assert.equal(inv.status, 201);
  assert.match(inv.body.link, /^https:\/\/frontend\.example\/\?invite=[\w-]{40,}$/, 'the link points at the app');
  const token = inv.body.link.split('invite=')[1];
  assert.deepEqual((await boss('GET', '/api/admin/invites')).body.map(i => i.email), ['newprof@example.edu']);
  const info = (await anon('GET', `/api/auth/link/${token}`)).body;
  assert.deepEqual([info.kind, info.email, info.role, info.hasAccount], ['invite', 'newprof@example.edu', 'teacher', false]);
  assert.equal((await anon('POST', '/api/auth/register', { email: 'someone@example.edu', password: PW, token })).status, 400, 'not their invitation');
  const reg = await anon('POST', '/api/auth/register', { email: 'newprof@example.edu', password: PW, token });
  assert.equal(reg.status, 201);
  assert.deepEqual(reg.body.user.roles, ['instructor'], 'the invitation made them a teacher');
  assert.equal((await anon('GET', `/api/auth/link/${token}`)).status, 404, 'a link works once');
  assert.deepEqual((await boss('GET', '/api/admin/invites')).body, []);
  // inviting someone who already has an account just makes them a teacher
  const bob = as('bobby');
  await bob('GET', '/api/me');
  assert.deepEqual((await boss('POST', '/api/admin/invites', { email: 'bobby@example.edu' })).body, { granted: true, email: 'bobby@example.edu' });
  assert.deepEqual((await bob('GET', '/api/me')).body.user.roles, ['instructor']);

  // an account set up for someone (the teacher script, a class invitation) with no password yet:
  await db.collection('users').insertOne({ email: 'quiet@example.edu', displayName: 'quiet', identities: [{ provider: 'email', subject: 'quiet@example.edu' }], createdAt: new Date() });
  assert.match((await anon('POST', '/api/auth/login', { email: 'quiet@example.edu', password: PW })).body.error, /no password yet/);
  assert.equal((await anon('POST', '/api/auth/register', { email: 'quiet@example.edu', password: PW })).status, 200, 'a student’s is theirs to claim');
  // …but a teacher's needs a link from the administrator
  await db.collection('users').insertOne({ email: 'taught@example.edu', displayName: 'taught', roles: ['instructor'], identities: [{ provider: 'email', subject: 'taught@example.edu' }], createdAt: new Date() });
  assert.equal((await anon('POST', '/api/auth/register', { email: 'taught@example.edu', password: PW })).status, 409);
  const taught = await db.collection('users').findOne({ email: 'taught@example.edu' });
  const reset = await boss('POST', `/api/admin/users/${taught._id}/reset-link`);
  assert.match(reset.body.link, /\?reset=/);
  const rt = reset.body.link.split('reset=')[1];
  assert.equal((await anon('POST', '/api/auth/reset', { token: rt, password: 'short' })).status, 400);
  const done = await anon('POST', '/api/auth/reset', { token: rt, password: PW });
  assert.equal(done.status, 200);
  assert.equal(done.body.user.email, 'taught@example.edu');
  assert.equal((await anon('POST', '/api/auth/reset', { token: rt, password: PW })).status, 400, 'used up');
  assert.equal((await anon('POST', '/api/auth/login', { email: 'taught@example.edu', password: PW })).status, 200);
  // a teacher invitation can be withdrawn
  const again = await boss('POST', '/api/admin/invites', { email: 'maybe@example.edu' });
  assert.equal((await boss('DELETE', `/api/admin/invites/${again.body.id}`)).status, 204);
  assert.equal((await anon('GET', `/api/auth/link/${again.body.link.split('invite=')[1]}`)).status, 404);
});

test('the administrator: everyone at a glance; teachers, class places, and exercises moved, copied or hidden', async () => {
  const boss = as('boss'), prof = as('prof9'), stu = as('stu9'), other = as('stu10');
  await db.collection('users').updateOne({ email: 'boss@example.edu' }, { $set: { admin: true } });
  await prof('GET', '/api/me'); await stu('GET', '/api/me'); await other('GET', '/api/me');
  assert.equal((await prof('GET', '/api/admin/users')).status, 403);

  // make prof9 a teacher, from the user list
  let list = (await boss('GET', '/api/admin/users')).body;
  const id = email => list.find(u => u.email === email).id;
  assert.equal(list.find(u => u.email === 'prof9@example.edu').teacher, false);
  assert.equal((await boss('PATCH', `/api/admin/users/${id('prof9@example.edu')}`, { teacher: true })).status, 200);
  const c1 = (await prof('POST', '/api/classes', { name: 'Admin class 1' })).body;
  const c2 = (await prof('POST', '/api/classes', { name: 'Admin class 2' })).body;

  // place students in classes: an account by id, an email with no account yet (invited)
  assert.deepEqual((await boss('POST', `/api/admin/classes/${c1.id}/members`, { userId: id('stu9@example.edu'), role: 'student' })).body,
    { added: id('stu9@example.edu'), role: 'student' });
  assert.deepEqual((await boss('POST', `/api/admin/classes/${c1.id}/members`, { email: 'notyet@example.edu' })).body, { invited: 'notyet@example.edu' });
  assert.equal((await boss('POST', `/api/admin/classes/${c1.id}/members`, { email: 'x@example.edu', role: 'king' })).status, 400);
  assert.deepEqual((await stu('GET', '/api/classes')).body.map(c => c.name), ['Admin class 1']);
  // move stu9 to class 2: out of one, into the other
  assert.equal((await boss('DELETE', `/api/admin/classes/${c1.id}/members/${id('stu9@example.edu')}`)).status, 204);
  await boss('POST', `/api/admin/classes/${c2.id}/members`, { userId: id('stu9@example.edu') });
  assert.deepEqual((await stu('GET', '/api/classes')).body.map(c => c.name), ['Admin class 2']);
  const classes = (await boss('GET', '/api/admin/classes')).body;
  const k1 = classes.find(c => c.id === c1.id);
  assert.deepEqual([k1.instructors.map(p => p.email), k1.students, k1.invited], [['prof9@example.edu'], [], 1]);

  // exercises: prof9 assigns one in class 2
  const draft = { ...demo, name: 'Ex', exercise: { title: 'Hide me', level: 1, statement: 'Do it.', checks: [] } };
  const made = (await prof('POST', '/api/assignments', { classId: c2.id, workbook: draft })).body;
  let all = (await boss('GET', '/api/admin/assignments')).body;
  const mine = all.find(a => a.id === made.id);
  assert.deepEqual([mine.className, mine.author.email, mine.hidden, mine.removed], ['Admin class 2', 'prof9@example.edu', false, false]);
  // hidden: gone for students, marked for the instructor
  await boss('PATCH', `/api/admin/assignments/${made.id}`, { hidden: true });
  assert.deepEqual((await stu('GET', `/api/classes/${c2.id}`)).body.assignments, []);
  assert.equal((await stu('GET', `/api/assignments/${made.id}`)).status, 404);
  assert.equal((await prof('GET', `/api/classes/${c2.id}`)).body.assignments[0].hidden, true);
  await boss('PATCH', `/api/admin/assignments/${made.id}`, { hidden: false });
  assert.equal((await stu('GET', `/api/classes/${c2.id}`)).body.assignments.length, 1, 'shown again');
  // copied to class 1: a new exercise there, numbered there
  const copy = (await boss('POST', `/api/admin/assignments/${made.id}/copy`, { classId: c1.id })).body;
  assert.notEqual(copy.id, made.id);
  assert.deepEqual([copy.number, copy.className], ['A1', 'Admin class 1']);
  assert.equal((await prof('GET', `/api/assignments/${copy.id}`)).body.workbook.exercise.id, `a-${copy.id}`);
  // moved to class 1: the same exercise id, a new number, gone from class 2
  const moved = (await boss('POST', `/api/admin/assignments/${made.id}/move`, { classId: c1.id })).body;
  assert.deepEqual([moved.id, moved.number, moved.className], [made.id, 'A2', 'Admin class 1']);
  assert.deepEqual((await stu('GET', `/api/classes/${c2.id}`)).body.assignments, []);
  const wb = (await prof('GET', `/api/assignments/${made.id}`)).body.workbook.exercise;
  assert.deepEqual([wb.id, wb.number, wb.className], [`a-${made.id}`, 'A2', 'Admin class 1']);
  // withdrawn and restored
  await boss('PATCH', `/api/admin/assignments/${copy.id}`, { removed: true });
  assert.equal((await prof('GET', `/api/assignments/${copy.id}`)).status, 404);
  await boss('PATCH', `/api/admin/assignments/${copy.id}`, { removed: false });
  assert.equal((await prof('GET', `/api/assignments/${copy.id}`)).status, 200);

  const o = (await boss('GET', '/api/admin/overview')).body;
  assert.ok(o.users >= 4 && o.teachers >= 1 && o.classes >= 2 && o.assignments >= 2);
  list = (await boss('GET', '/api/admin/users')).body;
  assert.equal(list.find(u => u.email === 'boss@example.edu').admin, true);
  assert.ok(list.every(u => u.passwordHash === undefined), 'no password hashes leave the server');
});

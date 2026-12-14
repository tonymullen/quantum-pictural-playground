# Quantum Pictural Playground — backend

Users and their workbooks, in MongoDB, as a JSON API under `/api` — nothing
else is served. The frontend is deployed separately (any static host) and
calls the API across origins; list its origin(s) in `ALLOWED_ORIGINS` (CORS,
with credentials, for login cookies later).

```bash
cd backend
npm install
cp .env.example .env # then edit it: the MongoDB connection string, where the app is, …
npm start            # http://localhost:8080/api  (npm run dev restarts on changes)
npm test             # API tests, in a throwaway database that is dropped afterwards
```

Point the frontend at it in `frontend/config.js` (`apiBase`). Without a
backend the app still works: My Workbooks falls back to the browser's own
storage and says so.

The API's view of the workbook format (`src/workbookFormat.js`) mirrors the
app's `frontend/js/workbooks/Workbook.js`; keep `FORMAT`, `VERSION` and
`summarize` in step when the format changes. Nothing here imports frontend
code.

Settings come from the environment, or from **`backend/.env`** (copy `.env.example`; git ignores `.env`).
What is already set in the environment wins, so on a cloud host you set them in its dashboard and leave the file out.

| Setting | Default | |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017` | the database: a local server, or a cloud cluster's `mongodb+srv://…` string; required in production |
| `DB_NAME` | `qpp` | |
| `PORT` | `8080` | |
| `PUBLIC_API_URL` | | where browsers reach this API (logged at start; the frontend's `.env` names it as `API_BASE`) |
| `FRONTEND_URL` | the first `ALLOWED_ORIGINS` entry, or `http://localhost:8000/` | where the app is: invitation and password-reset links point there |
| `ALLOWED_ORIGINS` | `*` (development) | comma-separated frontend origins allowed to call the API; required in production |
| `SESSION_DAYS` | `30` | how long a login lasts |
| `LINK_DAYS` | `7` | how long an invitation or reset link works |
| `COOKIE_SECURE` | off | `1` when the frontend is on another site (HTTPS): the session cookie becomes `SameSite=None; Secure` |
| `TRUST_PROXY` | off | `1` behind one proxy or load balancer (most cloud hosts), so login rate limits see each client's address |
| `MAX_WORKBOOK_BYTES` | 2 MB | the demos are ~25 KB |
| `NODE_ENV` | | `production` refuses to start without `ALLOWED_ORIGINS` and `MONGODB_URI` |

## API

Every route except `/health`, `/me` and `/auth/*` needs someone signed in
(otherwise **401**), acts as that user (`req.user`), and only touches data
they may see. Someone else's workbook or class is a 404, never a 403, so ids
reveal nothing.

| | | |
|---|---|---|
| `GET /api/health` | | `{ ok: true }` (no user needed) |
| `GET /api/me` | | `{ user: { id, displayName, email, roles, admin, providers } or null, authMode: 'accounts' }`; signed out is not an error |
| `POST /api/auth/register` | `{ email, password, displayName?, token? }` | `201 { user }`, and sets the session cookie. **409** if the email has an account already. `token`: an invitation link's (an invitation to teach makes the account a teacher's) |
| `POST /api/auth/login` | `{ email, password }` | `{ user }`, and sets the session cookie. **401** "Wrong email or password" either way; **429** after 10 wrong tries for an email (or 100 from an address) in 15 minutes |
| `POST /api/auth/logout` | | `204`; ends this session |
| `POST /api/auth/password` | `{ current, password }` | change it; the user's other sessions end |
| `GET /api/auth/link/:token` | | what a link is for: `{ kind: 'invite' or 'reset', email, role, hasAccount, expiresAt }` |
| `POST /api/auth/reset` | `{ token, password }` | set a password from a reset link; all the user's sessions end, and this signs them in |
| `GET /api/workbooks` | | the user's workbooks, newest first, without content: `[{ id, name, description, summary, exerciseId, savedAt, revision }]`. `exerciseId` names the textbook exercise a workbook is the student's work on, so the app can reopen it |
| `GET /api/workbooks/:id` | | `{ id, revision, workbook }` |
| `POST /api/workbooks` | `{ workbook }` | `201 { id, revision: 1 }` |
| `PUT /api/workbooks/:id` | `{ workbook, revision }` | `{ id, revision }`. `revision` is the one you loaded: if it was saved elsewhere since, **409** (and the current revision), so a stale tab never overwrites newer work |
| `DELETE /api/workbooks/:id` | | `204`. Soft: the workbook is kept, marked deleted |
| `GET /api/progress` | | `{ progress: { <exercise id>: entry } }`: the user's progress through the textbook's exercises (below) |
| `POST /api/progress/events` | `{ events }` | `{ accepted, ignored }`. Activity events from the app and the textbook (up to 200 at a time), folded into the user's progress; events not about an exercise are ignored |
| `GET /api/classes` | | my classes: `[{ id, name, role, enrollment, joinCode? }]` (the code only for instructors of a code class) |
| `POST /api/classes` | `{ name, enrollment }` | `201`, teachers only (else **403**); I become its instructor. `enrollment`: `code` or `email` (below) |
| `POST /api/classes/join` | `{ code }` | join as a student (only a `code` class; codes ignore case, spaces and dashes) |
| `GET /api/classes/:id` | | the class, its instructors and its `assignments`; instructors also get `students` and `invites` |
| `PATCH /api/classes/:id` | `{ name?, enrollment? }` | instructors |
| `POST /api/classes/:id/code` | | a new join code; the old one stops working (instructors) |
| `POST /api/classes/:id/students` | `{ emails }` (a list, or text) | `{ added, invited, already, invalid }` (instructors) |
| `DELETE /api/classes/:id/members/:userId` | | remove a student (instructors) |
| `DELETE /api/classes/:id/invites/:email` | | withdraw an invitation (instructors) |
| `POST /api/classes/:id/leave` | | a student leaves |
| `GET /api/classes/:id/progress` | | each student's `progress` (instructors) |
| `GET /api/classes/:id/students/:userId` | | one student: `{ student, joinedAt, progress, work: [{ exerciseId, workbookId, name, savedAt }] }` (instructors) |
| `GET /api/classes/:id/students/:userId/work/:workbookId` | | `{ workbook, savedAt }`: the student's saved work on an exercise, to read (instructors). Only exercise copies; a student's other workbooks stay private |
| `GET /api/assignments?class=<id>` | | the class's assignments: `[{ id, classId, exerciseId, number, title, level, assignedAt, updatedAt }]` (members) |
| `POST /api/assignments` | `{ classId, workbook }` | `201` the new assignment (the class's instructors). The workbook must be an exercise; the server numbers it (A1, A2, …) and stamps its exercise id `a-<id>` |
| `GET /api/assignments/:id` | | the assignment and its starter `workbook` (members) |
| `PUT /api/assignments/:id` | `{ workbook }` | a new version of the starter (instructors). Students' saved work isn't changed; *Start over* gives them the new one |
| `DELETE /api/assignments/:id` | | `204`; withdraw it (instructors). Students no longer see it; their work and progress are kept |

**The administrator** (`/api/admin`, **403** for anyone else):

| | | |
|---|---|---|
| `GET /api/admin/overview` | | counts: `users, teachers, students, classes, assignments, hiddenAssignments, invites, classInvites` |
| `GET /api/admin/users` | | every user: `[{ id, email, displayName, admin, teacher, hasPassword, createdAt, lastSeenAt, classes: [{ id, name, role }] }]` |
| `PATCH /api/admin/users/:id` | `{ teacher }` | make an account a teacher, or not (their classes are kept) |
| `POST /api/admin/users/:id/reset-link` | | `{ link, expiresAt }`: a link to set a new password, to pass on |
| `GET /api/admin/classes` | | every class, with its instructors and students and how many are invited |
| `POST /api/admin/classes/:id/members` | `{ userId or email, role }` | put someone in a class as `student` or `instructor` (or change their role there); an email with no account is invited |
| `DELETE /api/admin/classes/:id/members/:userId` | | take someone out of a class |
| `GET /api/admin/assignments` | | every teacher-made exercise, with its class, author, `hidden` and `removed` |
| `PATCH /api/admin/assignments/:id` | `{ hidden?, removed? }` | hide it from students or show it; withdraw it or restore it |
| `POST /api/admin/assignments/:id/move` | `{ classId }` | to another class: numbered there anew; the same exercise id, so students' work and progress stay with it |
| `POST /api/admin/assignments/:id/copy` | `{ classId }` | a new exercise in that class, with no work yet |
| `GET /api/admin/invites` | | invitations to teach not yet taken up |
| `POST /api/admin/invites` | `{ email }` | `201 { id, email, link, expiresAt }`, or `{ granted: true }` if the email has an account (it just becomes a teacher's) |
| `DELETE /api/admin/invites/:id` | | withdraw it |

Instructors see progress and work on the textbook's exercises and on their own class's assignments, not on other
classes' assignments.

A student asking for an instructor's route gets **403**.

A `workbook` is exactly what the app saves (`frontend/js/workbooks/Workbook.js`,
`format: "qpp-workbook"`). The server checks its shape and recomputes its
summary with the app's own `summarize`. It imports the app's modules
directly; the core runs unchanged in Node, which is also how class progress
can later be checked with the same proof checker students see.

## Data model

**users**

```js
{ _id, displayName, email, passwordHash, roles: ['instructor']?, admin: true?, identities: [{ provider, subject }], createdAt, lastSeenAt,
  progress: { <exercise id>: { firstSeenAt, lastActiveAt, hints: [n], submissions, bestPassed, total,
                               lastSubmission: { at, passed, total, failed: [check label] },
                               solvedAt, goalsSolved: [proof name] } } }
```

A person is a user, with one account per email address (unique index). `passwordHash` is a salted scrypt hash
(`src/passwords.js`); an account made for someone before they signed up (a class invitation, the teacher script)
has none until they set one. `roles: ['instructor']` makes an account a **teacher**: it can create classes. Within a
class, roles are memberships, so the same person can teach one class and take another. `admin: true` makes it the
**administrator's** (below). `identities` records how the account signs in (`email` for now).

`progress` has one entry per textbook exercise (ids like `pqp03-ex05`), built from the activity events the app
and the textbook send (`src/progress.js`, `frontend/js/core/ProgressSync.js`):
- opening the exercise or its starter sets `firstSeenAt`;
- each hint opened is added to `hints`;
- each Submit counts in `submissions`, raises `bestPassed` and replaces `lastSubmission`;
- the first Submit where every check passes sets `solvedAt`;
- a goal proof seen solved is added to `goalsSolved`.

The API reports a `status` for each entry: `opened`, `attempted` or `solved`. Times are the server's. Scores are
as the browser's grader reported them; re-grading submitted work on the server, with the same checker, can come
later. Class progress for instructors will be a query over these entries.

**workbooks**

```js
{ _id, ownerId, name, description, summary: { circuits, diagrams, proofs }, exerciseId,
  format, version, content /* the workbook, as a JSON string */,
  revision, createdAt, updatedAt, deletedAt }
```

`content` is a JSON string because workbooks have user-chosen keys (proof
assumptions are keyed by symbol), which MongoDB field names can't always
hold. Whatever needs querying gets its own field.

**assignments** — an instructor's own exercise, set for one class:

```js
{ _id, classId, seq, number /* 'A1' */, title, level, content /* the starter workbook, as a JSON string */,
  createdBy, createdAt, updatedAt, removedAt }
```

The instructor writes the exercise in a workbook of their own (the Exercise Area's authoring form). That workbook
keeps their model answer and a saved *starter*; only the starter is sent here, with the statement and checks and
without the author's fields. Its exercise id `a-<_id>` is what students' progress entries and saved work are keyed
by, exactly like a textbook exercise's `pqp03-ex05`. `classes.assignmentSeq` counts the class's assignments, so
numbers are never reused.

**sessions** — `{ _id: sha256(token), userId, createdAt, expiresAt }`. The cookie holds the token; the
database only its hash. A TTL index removes expired sessions.

**links** — `{ _id: sha256(token), kind: 'invite' | 'reset', email, role, userId, createdBy, createdAt, expiresAt }`:
an invitation to make an account (`role: 'teacher'` for an invitation to teach) or a password reset. As with
sessions only the hash is kept, so a link is shown once, to whoever made it; a new one for the same email replaces
the old. A link works once and expires after `LINK_DAYS`.

**classes, memberships, invites**

```js
classes      { _id, name, enrollment: 'code' | 'email', joinCode, createdBy, createdAt }   // joinCode unique
memberships  { classId, userId, role: 'instructor' | 'student', joinedAt, addedBy? }     // unique (classId, userId)
invites      { classId, email, role: 'student', invitedAt, addedBy }                     // unique (classId, email)
```

Only **teachers** can create classes: accounts with `roles: ['instructor']`. Whoever creates a class is its
instructor. Within a class, roles are memberships, so a teacher can also take someone else's class. Make an account
a teacher from the command line, with the same `MONGODB_URI` and `DB_NAME` as the server:

```bash
npm run teacher -- someone@example.edu            # grant (creates the account if it has never logged in)
npm run teacher -- someone@example.edu --revoke   # revoke (their classes are kept)
npm run teacher -- --list
```
How students join is the instructor's choice (`enrollment`):
- **`code`**: students enter the class's six-character join code. Instructors can still add students by email.
- **`email`**: only instructors add students, by email, and there is no code.

Adding an email that has never signed in creates an **invite**. At that person's first login the invite becomes a
membership. An instructor's class page shows each student's `progress` (see users), so the class view is a query,
not a recomputation.

Still to come: due dates for assignments, co-instructors, and re-grading submissions on the server with the app's
own checker.

## Accounts and logging in

An account is an **email address and a password**. Anyone can create one (the app's *Create account*); it is a
student's until it is made a teacher's. Passwords are kept only as salted scrypt hashes, with Node's own crypto.
A login ends in a session: a random token in an HttpOnly cookie, `qpp_session`. Requests carry it with
`credentials: 'include'`. In development, the frontend at `localhost:8000` and the API at `localhost:8080` are one
site, so the cookie is `SameSite=Lax`; a frontend on another site needs `COOKIE_SECURE=1` (HTTPS).

Wrong passwords are rate-limited per email and per address (in memory, so per server process). Changing or
resetting a password ends the account's other sessions.

**The app sends no email.** So there is no self-service "forgot password": the administrator makes a reset link
(Admin ▸ People ▸ *Reset link*) and passes it on. Invitations to teach work the same way. An account set up for
someone without a password (by a class invitation, or `npm run teacher`) is claimed by creating an account with
that email, unless it is a teacher's or the administrator's: those need a link, so nobody can take one over by
signing up first.

**The administrator** is an account with `admin: true`, set in the database by hand (there is deliberately no
interface for it). With `mongosh`:

```js
use qpp
db.users.updateOne({ email: 'you@example.edu' }, { $set: { admin: true } })
```

Log out and in again (or reload) and the app bar shows **🛡 Admin**: every account, class and teacher-made exercise;
making accounts teachers, putting people in classes, hiding, withdrawing, moving and copying exercises, and
invitations to teach.

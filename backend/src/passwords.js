/**
 * Passwords, stored only as a salted scrypt hash (Node's own crypto; no
 * dependencies). A stored hash reads
 *
 *   scrypt$<N>$<r>$<p>$<salt, base64>$<hash, base64>
 *
 * so the cost can be raised later without breaking older hashes: each is
 * checked with the parameters it was made with.
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const N = 2 ** 15, R = 8, P = 1, KEYLEN = 64;
const MAXMEM = 128 * N * R * 2;          // what N = 2^15 needs, with room

export const MIN_PASSWORD = 8, MAX_PASSWORD = 200;

/** Why a new password won't do, or null. */
export function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters for the password`;
  if (pw.length > MAX_PASSWORD) return `Use at most ${MAX_PASSWORD} characters for the password`;
  return null;
}

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw.normalize('NFKC'), salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}

/** Does the password match the stored hash? (Constant-time comparison.) */
export async function verifyPassword(pw, stored) {
  const parts = typeof stored === 'string' ? stored.split('$') : [];
  if (parts.length !== 6 || parts[0] !== 'scrypt' || typeof pw !== 'string') return false;
  const [n, r, p] = parts.slice(1, 4).map(Number);
  const salt = Buffer.from(parts[4], 'base64'), want = Buffer.from(parts[5], 'base64');
  const key = await scrypt(pw.normalize('NFKC'), salt, want.length, { N: n, r, p, maxmem: 128 * n * r * 2 });
  return crypto.timingSafeEqual(key, want);
}

/** A hash no password matches: checked when there is no such account, so a wrong email takes as long as a wrong password. */
export const DUMMY_HASH = `scrypt$${N}$${R}$${P}$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(KEYLEN).toString('base64')}`;

/**
 * Write config.js (the app's deployment settings) from frontend/.env, or from
 * the environment: the static app can't read .env itself, so run this before
 * deploying (and after changing .env).
 *
 *   API_BASE   where the backend's API is, e.g. https://api.example.edu/api
 *              "none": never use a backend.  Empty or unset: on localhost, the
 *              backend's default address (http://localhost:8080/api); elsewhere none.
 *
 *   node tools/configure.mjs            (from frontend/)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const here = new URL('../', import.meta.url);
const envFile = new URL('.env', here);
if (existsSync(envFile)) process.loadEnvFile(envFile.pathname);   // what is already set wins
const raw = (process.env.API_BASE || '').trim();
const apiBase = raw === 'none' ? false : raw ? raw.replace(/\/$/, '') : null;
if (typeof apiBase === 'string' && !/^https?:\/\//.test(apiBase)) {
  console.error(`API_BASE must be an http(s) URL (or "none"): ${raw}`);
  process.exit(1);
}

const file = new URL('config.js', here);
const text = readFileSync(file, 'utf8');
const line = /^(\s*apiBase:\s*).*?,\s*$/m;
if (!line.test(text)) { console.error('config.js has no apiBase line to set'); process.exit(1); }
writeFileSync(file, text.replace(line, `$1${JSON.stringify(apiBase)},`));
console.log(`config.js: apiBase = ${JSON.stringify(apiBase)}`);

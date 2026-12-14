/**
 * Settings from backend/.env, when there is one (see .env.example).
 *
 * Variables already set in the environment win, so a cloud host's own
 * settings (its dashboard, its secrets) override the file, and the file can
 * be left out of a deployment altogether. Import this first, before
 * anything reads process.env.
 */
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../.env', import.meta.url));
try {
  process.loadEnvFile(file);   // Node ≥ 20.12; never overrides what is already set
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}

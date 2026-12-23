#!/usr/bin/env node
/**
 * Run tests/fixtures.js in Node (it is written for tests/test-fixtures.html in a browser).
 *
 *   node tests/run-node.mjs            failures and the summary
 *   node tests/run-node.mjs --all      every line
 *
 * A tiny stand-in for the DOM: the page's #out element, localStorage, and
 * window events. Then the asset-stamp check and the core's own tests
 * (core/tests/run.mjs). Exit code 1 if anything fails.
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const all = process.argv.includes('--all');
const out = { set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h || ''; } };
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], getContext: () => null });
globalThis.document = { getElementById: id => (id === 'out' ? out : null), createElement: el, createElementNS: el, body: el(), addEventListener() {} };
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.dispatchEvent = () => {};

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures.js');
await import(pathToFileURL(fixtures).href);
await new Promise(r => setTimeout(r, 300));
const text = out.innerHTML.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
let failed = false;
for (const l of text.split('\n')) {
  const bad = /^\s*✗/.test(l);          // a failing check (a passing one may mention ✗ in its message)
  if (bad) failed = true;
  if (all || bad || /passed, /.test(l)) console.log(l);
}
// The deployed pages must name every module by its current version (tools/stamp-assets.mjs):
// a stale stamp lets a browser pair a new module with an old one it cached
{
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'stamp-assets.mjs'), '--check'], { encoding: 'utf8' });
  if (r.status !== 0) { failed = true; console.log((r.stderr || r.stdout).trim()); }
  else if (all) console.log(r.stdout.trim());
}
// The core's own tests (core/tests/run.mjs), against its made-up app
{
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'core', 'tests', 'run.mjs')], { encoding: 'utf8' });
  const said = (r.stdout || '').trim() + (r.stderr ? `\n${r.stderr.trim()}` : '');
  if (r.status !== 0) failed = true;
  if (all || r.status !== 0) console.log(`core: ${said}`);
  else console.log(`core: ${said.split('\n').pop()}`);
}
process.exit(failed ? 1 : 0);

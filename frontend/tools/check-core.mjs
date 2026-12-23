/**
 * check-core — frontend/core/ is the playground itself, with nothing of the Quantum Pictural Playground in it:
 * nothing under core/ may import from outside core/ (core/README.md). Lists every import that does.
 *
 *   node tools/check-core.mjs            report, and exit 1 if there is any
 *   import { coreViolations } from …     the list, for the tests
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CORE = path.join(ROOT, 'core');

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(p)) : /\.m?js$/.test(e.name) ? [p] : [];
});

export function coreViolations() {
  const out = [];
  for (const f of walk(CORE)) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:(?:import|export)\s[^'"`;]*?from\s*|import\s*\(?\s*)(['"])(\.[^'"]+)\1/g)) {
      const target = path.resolve(path.dirname(f), m[2]);
      if (!target.startsWith(CORE + path.sep)) out.push({ file: path.relative(ROOT, f), imports: path.relative(ROOT, target) });
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const v = coreViolations();
  for (const x of v) console.log(`✗ ${x.file} imports ${x.imports}`);
  if (v.length) { console.log(`${v.length} imports from core/ to outside it`); process.exit(1); }
  console.log('✓ core/ imports nothing outside core/');
}

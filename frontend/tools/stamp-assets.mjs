#!/usr/bin/env node
/**
 * stamp-assets — give every stylesheet, entry script and JS module a version
 * that changes when the file does:  css/main.css?v=3f9c2a1b
 *
 *   node tools/stamp-assets.mjs           stamp index.html and the textbook pages
 *   node tools/stamp-assets.mjs --check   fail (exit 1) if any stamp is out of date
 *
 * Browsers, proxies and CDNs cache by URL. With a fixed URL, a browser that
 * cached the old file keeps using it after a deploy. Stamping only the entry
 * script is not enough: the modules it imports (js/workbooks/ShareLink.js …)
 * are fetched by their plain URLs, so a new app.js can meet an old module
 * ("doesn't provide an export named …"). So each page also gets an import
 * map that sends every module's URL to its stamped one:
 *
 *   <script type="importmap" data-stamp>{"imports": {"./js/core/Activity.js": "./js/core/Activity.js?v=…", …}}</script>
 *
 * No source file changes: imports keep their plain paths. An unchanged file
 * keeps its stamp, so after a deploy only what changed is fetched again.
 * Run this before deploying (and commit the result); the Node test runner
 * runs --check, so a stale stamp fails the tests.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const hash = abs => createHash('sha1').update(readFileSync(abs)).digest('hex').slice(0, 8);
const posix = p => p.split(path.sep).join('/');

/** Every .js file under a directory (relative to ROOT). */
function jsFiles(dir) {
  const out = [];
  const walk = d => {
    for (const e of readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = posix(path.join(d, e.name));
      if (e.isDirectory()) walk(rel);
      else if (e.name.endsWith('.js')) out.push(rel);
    }
  };
  walk(dir);
  return out.sort();
}

const MODULES = [...jsFiles('core/js'), ...jsFiles('js'), ...jsFiles('textbook/js')];   // core/: the playground's own (core/README.md)
const stamps = new Map(MODULES.map(f => [f, hash(path.join(ROOT, f))]));

/** The pages that load the app's modules. */
const PAGES = ['index.html', ...readdirSync(path.join(ROOT, 'textbook')).filter(f => f.endsWith('.html')).sort().map(f => `textbook/${f}`)];

let stale = 0;
for (const page of PAGES) {
  const abs = path.join(ROOT, page);
  const dir = path.dirname(page);
  const before = readFileSync(abs, 'utf8');
  let html = before;

  // 1. stylesheets and scripts the page links to (css/… js/… beside the page, or in core/ or above it)
  html = html.replace(/(href|src)="((?:\.\.\/)*(?:core\/)?(?:css|js)\/[^"?]+\.(?:css|js))(?:\?v=[^"]*)?"/g, (all, attr, file) =>
    `${attr}="${file}?v=${hash(path.join(ROOT, dir, file))}"`);

  // 2. the import map: every module, as this page's URLs reach it ("./js/…", "../js/…")
  if (/<script type="module"/.test(html)) {
    const imports = {};
    for (const f of MODULES) {
      let rel = posix(path.relative(dir, f));
      if (!rel.startsWith('.')) rel = `./${rel}`;
      imports[rel] = `${rel}?v=${stamps.get(f)}`;
    }
    const block = `<script type="importmap" data-stamp>${JSON.stringify({ imports })}</script>`;
    if (/<script type="importmap" data-stamp>[\s\S]*?<\/script>/.test(html)) {
      html = html.replace(/<script type="importmap" data-stamp>[\s\S]*?<\/script>/, block);
    } else {
      // an import map has to come before the first module script
      html = html.replace(/(\s*)(<script type="module")/, (m, ws, tag) => `${ws}<!-- module versions (tools/stamp-assets.mjs) -->${ws}${block}${ws}${tag}`);
    }
  }

  if (html !== before) {
    stale++;
    if (CHECK) console.error(`✗ ${page}: stamps out of date`);
    else { writeFileSync(abs, html); console.log(`${page}: re-stamped`); }
  }
}
if (CHECK) {
  if (stale) { console.error('Run: node tools/stamp-assets.mjs'); process.exit(1); }
  console.log(`✓ stamps up to date (${PAGES.length} pages, ${MODULES.length} modules)`);
} else if (!stale) console.log('Stamps already up to date');

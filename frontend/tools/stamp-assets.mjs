#!/usr/bin/env node
/**
 * stamp-assets — give index.html's stylesheets and entry script a version
 * that changes when the file does:  css/main.css?v=3f9c2a1b
 *
 *   node tools/stamp-assets.mjs
 *
 * Browsers, proxies and CDNs cache by URL. With a fixed ?v=2, a server that
 * caches keeps serving an old stylesheet after a deploy, even when the
 * browser's own cache is cleared. Run this before deploying (and commit the
 * result): an unchanged file keeps its stamp, so only what changed is fetched.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX = path.join(ROOT, 'index.html');
const hash = file => createHash('sha1').update(readFileSync(path.join(ROOT, file))).digest('hex').slice(0, 8);

let html = readFileSync(INDEX, 'utf8');
let changed = 0;
html = html.replace(/(href|src)="((?:css|js)\/[^"?]+\.(?:css|js))(?:\?v=[^"]*)?"/g, (all, attr, file) => {
  const out = `${attr}="${file}?v=${hash(file)}"`;
  if (out !== all) changed++;
  return out;
});
writeFileSync(INDEX, html);
console.log(`index.html: ${changed} link${changed === 1 ? '' : 's'} re-stamped`);

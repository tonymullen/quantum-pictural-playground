/**
 * The chapter builders, in book order: Part I (chNN.mjs, following PQP) and
 * Part II (pqsNN.mjs, following PQS). Used by build-demos.mjs and
 * feature-coverage.mjs.
 *
 * A chapter module's default export: { number, title, page, demos, exercises },
 * and for Part II also
 *   label   'S4' (how the book names it: PQS Chapter 4)
 *   prefix  'pqs' (its workbooks' ids: pqs04-ex01, …; Part I's are pqpNN-…)
 *   part    2
 *   order   where it comes in the book, after Part I (for sorting)
 */
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const pad = n => String(n).padStart(2, '0');

/** Load the chapters; `want(key)` filters by key ('6', 'S4'). */
export async function loadChapters(want = () => true) {
  const out = [];
  for (const [file, n] of [...Array.from({ length: 11 }, (_, i) => [`ch${pad(i + 3)}.mjs`, i + 3]), ...Array.from({ length: 12 }, (_, i) => [`pqs${pad(i + 1)}.mjs`, i + 1])]) {
    const f = path.join(HERE, file);
    if (!existsSync(f)) continue;
    const ch = (await import(pathToFileURL(f).href)).default;
    if (want(chapterKey(ch))) out.push(ch);
  }
  return out;
}

/** How a chapter is named and numbered: '6', 'S4'. */
export const chapterKey = ch => ch.label || String(ch.number);
/** Its workbooks' id prefix: pqp06, pqs04. */
export const chapterPrefix = ch => `${ch.prefix || 'pqp'}${pad(ch.number)}`;
/** Its folder in demos/textbook/: ch06, pqs04. */
export const chapterDir = ch => (ch.prefix ? `${ch.prefix}${pad(ch.number)}` : `ch${pad(ch.number)}`);
/** Its place in the book, for sorting. */
export const chapterOrder = ch => ch.order ?? ch.number;

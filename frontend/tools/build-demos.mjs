#!/usr/bin/env node
/**
 * build-demos — regenerate the Demo workbooks in demos/ from code.
 *
 *   node tools/build-demos.mjs
 *
 * Two collections, one Demos tree (demos/index.json lists both):
 *   Textbook ▸ Part I · … ▸ Chapter N · … ▸ Demos | Exercises    tools/textbook/chNN.mjs → demos/textbook/chNN/
 *   Software tour                                   tools/demos/software.mjs → demos/software/
 *
 *   node tools/build-demos.mjs --only 7 --out /tmp/ch07   one chapter, into another folder
 *     (to check a chapter being written without touching demos/; several can run at once)
 *
 * Chapters are the files tools/textbook/ch03.mjs … ch13.mjs that exist.
 * Each exercise's checks are also run once against its starter: a check
 * that cannot run (an unknown kind, an error) fails the build, and a check
 * naming a document the starter lacks is reported as a warning.
 *
 * Each workbook is built with the app's own document model and written as
 * workbook JSON (js/workbooks/Workbook.js). The build fails if a demo proof
 * does not check, or if an exercise's goal is not true (every goal set must
 * be provable). The JSON files are the data the app ships; edit these
 * scripts, not them.
 */
import '../js/QppSetup.js';                 // the app's document kinds and settings (core/js/App.js)
import { writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

import { DocumentStore } from './demo-kit.mjs';
import { captureWorkbook, openWorkbookDocuments } from '../core/js/workbooks/Workbook.js';
import { DEMOS as SOFTWARE } from './demos/software.mjs';
import { withQuestions } from './textbook/questions.mjs';
import { gradeExercise, namesUsedBy, patternsInLayout, codesInLayout } from '../js/core/ExerciseGrader.js';
import { loadChapters, chapterNumber, chapterPrefix, chapterDir } from './textbook/chapters.mjs';
import { PARTS } from '../textbook/js/chapters.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const pad = n => String(n).padStart(2, '0');
const arg = name => { const k = process.argv.indexOf(name); return k > 0 ? process.argv[k + 1] : null; };
const ONLY = arg('--only') ? arg('--only').split(',') : null;          // chapter keys: 6, S4
const OUT = arg('--out') ? path.resolve(arg('--out')) : path.join(HERE, '..', 'demos');
const CHAPTERS = await loadChapters(key => !ONLY || ONLY.includes(key));
const warnings = [];

/**
 * Give a workbook's generated ids (node-, wire-, doc-, proof-, circ-, sum- and
 * circuit group ids) stable names, numbered in order of first appearance, so
 * that rebuilding writes the same bytes. The app's counters run on across a
 * build, and a circuit group's id comes from the clock; opening a workbook
 * gives every document, node and wire a fresh id anyway (Workbook.js), so
 * the names written here only have to be consistent within the workbook.
 */
const COUNTED = /^(node|wire|doc|proof|circ|sum)-\d+$/, GROUP = /^g[0-9a-z]{8,}$/, GROUP_KEYS = new Set(['id', 'shownBookmark']);
function stableIds(wb) {
  const names = new Map(), count = {};
  const rename = (v, key) => {
    if (typeof v !== 'string') return v;
    const m = COUNTED.exec(v), prefix = m ? m[1] : (GROUP.test(v) && GROUP_KEYS.has(key) ? 'g' : null);
    if (!prefix) return v;
    if (!names.has(v)) { count[prefix] = (count[prefix] || 0) + 1; names.set(v, prefix === 'g' ? `g${count.g}` : `${prefix}-${count[prefix]}`); }
    return names.get(v);
  };
  const walk = (x, key) => {
    if (Array.isArray(x)) return x.map(y => walk(y, key));
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [rename(k, null), walk(y, k)]));
    return rename(x, key);
  };
  return walk(wb, null);
}

/** Build one workbook, check it, write it, and return its index entry. */
function build(item, { file, folder, exercise = null, book = null, mayFail = [] }) {
  DocumentStore.clear();
  const layout = item.build();
  const check = where => {
    for (const p of DocumentStore.list('proof')) {
      if (mayFail.includes(p.name)) continue;
      // a strict claim, a contradiction or a witness is the student's to prove (richProof checked what can be)
      if (exercise && p.goal && (p.strict || p.form !== 'equation' || p.hypotheses.length)) continue;
      const r = p.checkAll();
      if (r.status === 'ok' || (r.status === 'empty' && exercise)) continue;
      throw new Error(`${where} "${item.name}": proof "${p.name}" does not check`
        + (r.firstBad > 0 ? ` at D${r.firstBad + 1}: ${r.results[r.firstBad].hint}` : ''));
    }
  };
  check('Building');
  if (exercise && exercise.checks) {
    // every check must be able to run against the starter (it should not pass yet, but must not error)
    const g = gradeExercise(exercise.checks, { store: DocumentStore, formulas: [], answers: {}, patterns: patternsInLayout(layout), codes: codesInLayout(layout) });
    const broken = g.results.filter(r => /^(Could not check this|Unknown check)/.test(r.detail));
    if (broken.length) throw new Error(`"${item.name}": check “${broken[0].label}” cannot run: ${broken[0].detail}`);
    const have = new Set(DocumentStore.list().map(d => d.name));
    const missing = [...namesUsedBy(exercise.checks)].filter(nm => !have.has(nm));
    if (missing.length) warnings.push(`${item.name}: its checks name ${missing.map(m => `“${m}”`).join(', ')}, not in the starter (fine if the student makes it)`);
  }
  const captured = captureWorkbook({ name: item.name, description: item.description || '', exercise }, layout);
  delete captured.savedAt;   // demos are versioned with the app, not timestamped
  const wb = stableIds(captured);
  // Round trip: the written workbook must open, and its proofs must still check
  openWorkbookDocuments(JSON.parse(JSON.stringify(wb)));
  check('Reopening');
  const dest = path.join(OUT, file);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, JSON.stringify(wb, null, 1) + '\n');
  const entry = { id: item.id, name: wb.name, description: wb.description, summary: wb.summary, folder, file };
  if (book) entry.book = book;
  if (exercise) entry.exercise = { number: exercise.number, level: exercise.level };
  console.log(`✓ ${file}`);
  return entry;
}

// Generated folders are rebuilt from scratch (so a removed demo disappears)
if (ONLY) for (const ch of CHAPTERS) rmSync(path.join(OUT, 'textbook', chapterDir(ch)), { recursive: true, force: true });
else for (const dir of ['textbook', 'software']) rmSync(path.join(OUT, dir), { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
if (!ONLY) for (const f of readdirSync(OUT)) if (f.endsWith('.json') && f !== 'index.json') rmSync(path.join(OUT, f));

const index = [];
const ids = new Set();
const add = entry => {
  if (ids.has(entry.id)) throw new Error(`Two demos have the id "${entry.id}"`);
  ids.add(entry.id);
  index.push(entry);
};

for (const ch of CHAPTERS) {
  const n = chapterNumber(ch), dir = `textbook/${chapterDir(ch)}`, chapterFolder = `Chapter ${n} · ${ch.title}`;
  const top = ['Textbook', PARTS[ch.part || 1], chapterFolder];   // each Part has a folder of its own
  for (const demo of ch.demos) {
    add(build(demo, { file: `${dir}/${demo.id}.json`, folder: [...top, 'Demos'],
      book: `textbook/${ch.page}${demo.anchor ? '#' + demo.anchor : ''}` }));
  }
  ch.exercises.forEach((ex, k) => {
    const number = `${n}.${k + 1}`, id = `${chapterPrefix(ch)}-ex${pad(k + 1)}`;
    const book = `textbook/${ch.page}#ex-${n}-${k + 1}`;
    const exercise = withQuestions({ id, chapter: n, number, title: ex.title, level: ex.level, statement: ex.statement, done: ex.done, book,
      ...(ex.checks ? { checks: ex.checks } : {}), ...(ex.ungraded ? { ungraded: ex.ungraded } : {}) });
    add(build({ ...ex, id, name: `${number} ${ex.title}`, description: ex.summary }, {
      file: `${dir}/${id}.json`, folder: [...top, 'Exercises'], exercise, book, mayFail: ex.mayFail || [] }));
  });
}
if (!ONLY) for (const demo of SOFTWARE) add(build(demo, { file: `software/${demo.id}.json`, folder: ['Software tour'] }));

writeFileSync(path.join(OUT, ONLY ? `index-ch${ONLY.join('-')}.json` : 'index.json'), JSON.stringify({ demos: index }, null, 1) + '\n');
for (const w of warnings) console.log(`  ⚠ ${w}`);
console.log(`✓ ${ONLY ? 'chapter ' + ONLY.join(', ') : 'index.json'}  (${index.length} workbooks)`);

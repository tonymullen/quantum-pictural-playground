/**
 * The workbook format, as far as the API needs it: what it accepts, and the summary it lists. The documents
 * themselves are the app's business (each app has its own kinds: a circuit, a diagram, …); the API checks only
 * the envelope. Keep VERSION in step with the frontend's (core/js/workbooks/Workbook.js).
 *
 *   WORKBOOK_FORMAT   the app's workbooks' `format` (default 'qpp-workbook', the Quantum Pictural Playground's)
 *   DOCUMENT_KINDS    optional, comma-separated: the only document kinds accepted (default: any well-formed name)
 */
export const FORMAT = process.env.WORKBOOK_FORMAT || 'qpp-workbook';
export const VERSION = 1;

const ONLY = (process.env.DOCUMENT_KINDS || '').split(',').map(s => s.trim()).filter(Boolean);
/** A document kind the API accepts: a short name, and one of DOCUMENT_KINDS if that is set. */
export const kindOk = kind => typeof kind === 'string' && /^[a-z][a-zA-Z0-9-]{0,31}$/.test(kind) && (!ONLY.length || ONLY.includes(kind));

/**
 * The counts shown in listings. The app works them out (which documents count is its business: the Quantum
 * Pictural Playground leaves out generated diagrams and proof steps); a summary that is not a small object of
 * counts is replaced by the documents counted by kind ({ circuits: 2, … }).
 */
export function summarize(docs, given) {
  const ok = given && typeof given === 'object' && !Array.isArray(given) && Object.keys(given).length <= 32
    && Object.entries(given).every(([k, v]) => /^[a-zA-Z][\w-]{0,39}$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 100000);
  if (ok) return { ...given };
  const out = {};
  for (const d of docs) out[`${d.kind}s`] = (out[`${d.kind}s`] || 0) + 1;
  return out;
}

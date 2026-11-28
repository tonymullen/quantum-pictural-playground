/**
 * ShareLink — a workbook in a link.
 *
 * The whole workbook (its documents and panels, Workbook.js) goes in the
 * URL's fragment, compressed:  …/index.html#wb=v1.<base64url of deflated JSON>
 * so a link needs no server and no account, and the fragment never reaches a
 * server at all. Whoever opens the link gets their own copy; nothing is
 * synced back.
 *
 *   await shareURL(wb)        → the link
 *   await decodeWorkbook(s)   → the workbook (s: the part after #wb=)
 *   sharedFromHash(hash)      → the code in a #wb=… fragment, or null
 */
import { FORMAT } from './Workbook.js';

const enc = new TextEncoder(), dec = new TextDecoder();
const canCompress = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

function toBase64url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64url(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}
async function pipe(bytes, stream) {
  const r = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await r.arrayBuffer());
}

/** A workbook as the code that goes after #wb= (v1: deflated; v0: plain, where the browser cannot compress). */
export async function encodeWorkbook(wb) {
  const json = enc.encode(JSON.stringify(wb));
  if (canCompress()) return 'v1.' + toBase64url(await pipe(json, new CompressionStream('deflate-raw')));
  return 'v0.' + toBase64url(json);
}

/** The workbook in a code from encodeWorkbook. Throws, saying why, if it is not one. */
export async function decodeWorkbook(code) {
  const m = /^(v[01])\.([\w-]+)$/.exec(String(code || '').trim());
  if (!m) throw new Error('This link does not hold a workbook (it may have been cut short)');
  let bytes;
  try { bytes = fromBase64url(m[2]); } catch { throw new Error('This link is damaged (it may have been cut short)'); }
  if (m[1] === 'v1') {
    if (!canCompress()) throw new Error('This browser cannot open compressed workbook links');
    try { bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); } catch { throw new Error('This link is damaged (it may have been cut short)'); }
  }
  let wb;
  try { wb = JSON.parse(dec.decode(bytes)); } catch { throw new Error('This link is damaged (it may have been cut short)'); }
  if (!wb || wb.format !== FORMAT || !Array.isArray(wb.documents)) throw new Error('This link does not hold a workbook');
  return wb;
}

/** The link that opens the workbook. */
export async function shareURL(wb, base = typeof location !== 'undefined' ? location.origin + location.pathname : '') {
  return `${base}#wb=${await encodeWorkbook(wb)}`;
}

/** The code in a "#wb=…" fragment, or null. */
export function sharedFromHash(hash) {
  const m = /^#wb=(.+)$/.exec(hash || '');
  return m ? decodeURIComponent(m[1]) : null;
}

/** Links longer than this may be cut short by some chat apps and mail programs. */
export const LONG_LINK = 8000;

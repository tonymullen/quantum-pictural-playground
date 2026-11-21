/**
 * ProgressSync — send the activity log (Activity.js) to the backend, which
 * keeps each student's progress on their user record (backend/src/progress.js).
 *
 * Events are batched (sent a second after the last one), kept in this tab's
 * outbox until the server has them (so a failed send is retried with the
 * next event, or after RETRY_MS), and flushed when the page is hidden.
 * Without a backend nothing is sent and the log stays local.
 */
import Activity from './Activity.js';

const OUTBOX = 'qpp.activity.outbox.v1';
const BATCH_MS = 1000, RETRY_MS = 30000, MAX_BATCH = 200, MAX_OUTBOX = 1000;

const load = () => { try { return JSON.parse(sessionStorage.getItem(OUTBOX) || '[]'); } catch { return []; } };
const save = q => { try { sessionStorage.setItem(OUTBOX, JSON.stringify(q.slice(-MAX_OUTBOX))); } catch { /* full or unavailable */ } };

/**
 * Start sending events to `${baseUrl}/progress/events`.
 * @param {string} baseUrl — the API, e.g. http://localhost:8080/api
 * @param {{ fetch?: Function }} [opts]
 * @returns {{ flush: Function, stop: Function }}
 */
export function connectProgress(baseUrl, { fetch: fetchImpl } = {}) {
  const f = fetchImpl || ((...a) => fetch(...a));
  const url = `${baseUrl.replace(/\/$/, '')}/progress/events`;
  let timer = null, sending = false;

  const schedule = ms => { clearTimeout(timer); timer = setTimeout(flush, ms); };

  async function flush({ keepalive = false } = {}) {
    clearTimeout(timer);
    if (sending) return;
    const q = load();
    if (!q.length) return;
    const batch = q.slice(0, MAX_BATCH);
    sending = true;
    try {
      const r = await f(url, { method: 'POST', credentials: 'include', keepalive, cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ events: batch }) });
      if (!r.ok && r.status !== 400 && r.status !== 413) throw new Error(`HTTP ${r.status}`);
      // Delivered (or refused as malformed, which retrying would not fix): drop them
      save(load().slice(batch.length));
      if (load().length) schedule(0);
    } catch {
      schedule(RETRY_MS);
    } finally { sending = false; }
  }

  Activity.setSender(event => {
    const q = load(); q.push(event); save(q);
    schedule(BATCH_MS);
  });
  const onHide = () => { if (document.visibilityState === 'hidden') flush({ keepalive: true }); };
  document.addEventListener('visibilitychange', onHide);
  if (load().length) schedule(BATCH_MS);   // left over from before a reload

  return {
    flush,
    stop() { clearTimeout(timer); Activity.setSender(null); document.removeEventListener('visibilitychange', onHide); },
  };
}

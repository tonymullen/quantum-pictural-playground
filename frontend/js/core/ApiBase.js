/**
 * Where the backend's API is (config.js, window.QPP_CONFIG.apiBase), or null
 * for none. Unset on localhost means the backend's default address.
 */
export default function apiBase() {
  const c = (globalThis.QPP_CONFIG || {}).apiBase;
  if (c === false) return null;
  if (typeof c === 'string' && c) return c;
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(globalThis.location ? location.hostname : '') ? 'http://localhost:8080/api' : null;
}

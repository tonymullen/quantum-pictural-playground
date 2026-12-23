/**
 * Server configuration, from the environment (with development defaults).
 * backend/.env is read first when there is one (src/env.js); see .env.example.
 *
 *   PORT                8080
 *   MONGODB_URI         mongodb://127.0.0.1:27017   (a cloud cluster: mongodb+srv://user:pass@host/…)
 *   DB_NAME             qpp
 *   PUBLIC_API_URL      where browsers reach this API, e.g. https://api.example.edu/api
 *                       (informational: the frontend's config.js names it; logged at start)
 *   FRONTEND_URL        where the app is, e.g. https://qpp.example.edu/ — invitation and
 *                       password-reset links point there. Default: the first ALLOWED_ORIGINS
 *                       entry, or http://localhost:8000/
 *   ALLOWED_ORIGINS     comma-separated origins whose pages may call the API (CORS),
 *                       e.g. "https://example.edu,http://localhost:8000". Development
 *                       default: any origin ("*"); in production it must be set.
 *   SESSION_DAYS        30   how long a login lasts
 *   LINK_DAYS           7    how long an invitation or password-reset link works
 *   COOKIE_SECURE       "1" when the frontend is on another site (HTTPS only): the
 *                       session cookie is then SameSite=None; Secure
 *   MAX_WORKBOOK_BYTES  2 MB
 *   TRUST_PROXY         1 behind one proxy or load balancer (most cloud hosts), so the
 *                       rate limits on logging in see each client's own address
 *   NODE_ENV            "production" turns on the production checks below
 *   WORKBOOK_FORMAT, DOCUMENT_KINDS  which app's workbooks it keeps (workbookFormat.js)
 *   COOKIE_NAME         the session cookie (qpp_session); APP_NAME the name it gives itself in its log
 */
export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const allowedOrigins = (env.ALLOWED_ORIGINS || (production ? '' : '*'))
    .split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
  const firstOrigin = allowedOrigins.find(o => o !== '*');
  const config = {
    port: Number(env.PORT || 8080),
    mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
    dbName: env.DB_NAME || 'qpp',
    publicApiUrl: env.PUBLIC_API_URL || null,
    frontendUrl: (env.FRONTEND_URL || (firstOrigin ? firstOrigin + '/' : 'http://localhost:8000/')).replace(/\/?$/, '/'),
    authMode: 'accounts',
    sessionDays: Number(env.SESSION_DAYS || 30),
    linkDays: Number(env.LINK_DAYS || 7),
    cookieSecure: env.COOKIE_SECURE === '1',
    production,
    maxWorkbookBytes: Number(env.MAX_WORKBOOK_BYTES || 2 * 1024 * 1024),
    allowedOrigins,
    // behind a load balancer or proxy (most cloud hosts), the client's address is in X-Forwarded-For:
    // TRUST_PROXY=1 (one proxy hop) lets rate limits see it
    trustProxy: env.TRUST_PROXY ? (/^\d+$/.test(env.TRUST_PROXY) ? Number(env.TRUST_PROXY) : env.TRUST_PROXY) : false,
  };
  if (production && (!allowedOrigins.length || allowedOrigins.includes('*'))) {
    throw new Error('Set ALLOWED_ORIGINS to the frontend’s origin(s) in production');
  }
  if (production && !env.MONGODB_URI) throw new Error('Set MONGODB_URI in production');
  return config;
}

/** The connection string with its password hidden, for logs. */
export const redactUri = uri => uri.replace(/\/\/([^:/@]+):[^@]*@/, '//$1:***@');

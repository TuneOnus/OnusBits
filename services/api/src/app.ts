import express from 'express';
import helmet from 'helmet';
import { accounts } from './accounts/routes';
import { clientIp } from './accounts/clientIp';
import { admin } from './admin/routes';
import { fromAdminPages } from './admin/staff';
import { ai } from './ai/routes';
import { config } from './config';
import { sql } from './db';
import { pages } from './pages/routes';
import { purchase } from './purchase/routes';
import { questions } from './questions/routes';
import { rounds } from './rounds/routes';

// The same public path on Render's address and behind api.tuneonus.com.
export const BASE = '/onusbits/v1';

export function createApp() {
  const app = express();
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
  app.use(clientIp(config.webSecret));

  // /health: the process is up. /ready: it can serve, so the settings and the schema are there.
  app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
  // The admin's pages may read /ready too.
  app.get('/ready', fromAdminPages, async (_req, res) => {
    try {
      const [row] = await sql`SELECT to_regclass('public.sessions') IS NOT NULL
        AND to_regclass('public.questions') IS NOT NULL
        AND to_regclass('public.rounds') IS NOT NULL
        AND to_regclass('public.ai_use') IS NOT NULL
        AND to_regclass('public.pages') IS NOT NULL
        AND to_regclass('public.admin_log') IS NOT NULL
        AND to_regclass('public.course_edits') IS NOT NULL AS ok`;
      if (row?.ok === true && (config.webSecret || process.env.NODE_ENV !== 'production')) {
        return res.json({ status: 'ready' });
      }
    } catch (e) {
      console.error('Readiness check failed:', e instanceof Error ? e.message : e);
    }
    return res.status(503).json({ status: 'not ready' });
  });

  // Browsers call only the admin part, from the admin's address. The rest is called by the web server, so it has no CORS.
  app.use(`${BASE}/questions`, questions);
  app.use(`${BASE}/pages`, pages);
  app.use(`${BASE}/ai`, ai);
  // These two read larger bodies, after they know who is asking.
  app.use(`${BASE}/admin`, admin);
  app.use(`${BASE}/account/rounds`, rounds);
  app.use(`${BASE}/account/purchase`, purchase);
  app.use(`${BASE}/account`, express.json({ limit: '20kb' }), accounts);
  app.use((_req, res) => { res.status(404).json({ error: 'Not found.' }); });

  // Bad JSON and other errors: never leak internals.
  app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const given = (err as { status?: number })?.status;
    const status = given === 400 || given === 413 ? given : 500;
    console.error(`API error ${status} on ${req.method} ${req.path}:`, err instanceof Error ? err.message : err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong. Try again.' : 'That request was not understood.' });
  });
  return app;
}

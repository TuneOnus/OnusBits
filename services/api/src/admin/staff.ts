import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { config } from '../config';

const signedIn = z.object({
  user: z.object({ role: z.enum(['admin', 'superadmin']), products: z.record(z.string(), z.string()).optional() }),
});
const refuse = (res: Response, status: number, error: string) => { res.status(status).json({ error }); };
const DOWN = 'Staff sign-in is unavailable. Try again shortly.';

// Staff sign in at TuneOnus core, as for SkillOnus. Core decides who the caller is on every request, so a removed
// person is out at once. The token is passed on to core and never stored or logged.
export const staffOnly: RequestHandler = (req, res, next) => { void ask(req, res, next).catch(next); };

async function ask(req: Request, res: Response, next: NextFunction) {
  const authorization = req.get('authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) return refuse(res, 401, 'Sign in to the admin first.');
  const core = await fetch(`${config.coreApiUrl}/api/auth/me`, {
    headers: { authorization }, redirect: 'error', signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (core?.status === 401) return refuse(res, 401, 'Sign in to the admin first.');
  if (core?.status === 403) return refuse(res, 403, 'You have no access to OnusBits.');
  const user = core?.ok ? signedIn.safeParse(await core.json().catch(() => null)).data?.user : undefined;
  if (!user) return refuse(res, 503, DOWN);
  // An admin needs the `onusbits` product in Central Admin. Until core knows it, only superadmins get in.
  if (user.role !== 'superadmin' && !user.products?.onusbits) return refuse(res, 403, 'You have no access to OnusBits.');
  next();
}

/** The admin's pages call from the browser, so their address, and no other, is allowed to. */
export const fromAdminPages: RequestHandler = (req, res, next) => {
  res.set('Cache-Control', 'no-store').vary('Origin');
  const origin = req.get('origin');
  if (origin && !config.adminOrigins.includes(origin)) return refuse(res, 403, 'Origin not allowed.');
  if (origin) res.set({ 'Access-Control-Allow-Origin': origin, 'Cross-Origin-Resource-Policy': 'cross-origin' });
  if (req.method !== 'OPTIONS') return next();
  res.set({ 'Access-Control-Allow-Methods': 'GET,POST,PUT', 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Max-Age': '600' }).sendStatus(204);
};

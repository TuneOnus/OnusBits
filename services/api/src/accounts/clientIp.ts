import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { RequestHandler } from 'express';

// Every request comes from the web server, so without this everyone would share one rate limit.
// The forwarded address counts only with the shared secret.
export function clientIp(secret: string): RequestHandler {
  const want = Buffer.from(secret);
  return (req, res, next) => {
    const given = Buffer.from(req.get('x-onusbits-web') ?? '');
    const ip = req.get('x-onusbits-client-ip') ?? '';
    res.locals.fromWeb = want.length > 0 && given.length === want.length && timingSafeEqual(given, want);
    if (res.locals.fromWeb && isIP(ip)) {
      Object.defineProperty(req, 'ip', { value: ip, configurable: true });
    }
    next();
  };
}

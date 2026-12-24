import { createHash } from 'node:crypto';
import express, { type RequestHandler, Router } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { person } from '../accounts/routes';
import { config } from '../config';
import { sql } from '../db';

export const today = () => new Date().toISOString().slice(0, 10);

// Only the web server may count, or a stranger could use up the day.
const webOnly: RequestHandler = (_req, res, next) => {
  if (res.locals.fromWeb) return next();
  res.status(403).json({ error: 'Not allowed.' });
};

export const ai = Router();

/** Asked before each AI call: may it be made? If so, it is counted. A refused one isn't, so raising a limit works at once. */
ai.post('/use', webOnly, express.json({ limit: '1kb' }), (req, res, next) => {
  const input = z.object({ appCallsPerDay: z.number().int().min(0).max(1_000_000) }).safeParse(req.body);
  if (!input.success) return void res.status(400).json({ error: 'Send { appCallsPerDay }.' });
  const own = input.data.appCallsPerDay;
  (async () => {
    const me = await person(req);
    // Without an account, people are counted by address, kept only as a hash that changes every day.
    const day = today();
    const who = me ? `user:${me.id}` : `address:${createHash('sha256').update(`${day} ${config.webSecret} ${ipKeyGenerator(req.ip ?? '')}`).digest('hex').slice(0, 32)}`;
    const [row] = await sql`WITH l AS (
        SELECT coalesce(calls_per_day, ${own}::int) AS day_max, coalesce(calls_per_person, 2147483647) AS person_max,
          coalesce((SELECT calls FROM ai_use WHERE day = ${day}::date AND who = 'all'), 0) AS day_now FROM ai_limits
      ), p AS (
        INSERT INTO ai_use AS u (day, who, calls) SELECT ${day}::date, ${who}, 1 FROM l WHERE day_now < day_max AND person_max > 0
        ON CONFLICT (day, who) DO UPDATE SET calls = u.calls + 1 WHERE u.calls < (SELECT person_max FROM l) RETURNING calls
      ), a AS (
        INSERT INTO ai_use AS u (day, who, calls) SELECT ${day}::date, 'all', 1 FROM p
        ON CONFLICT (day, who) DO UPDATE SET calls = u.calls + 1 WHERE u.calls < (SELECT day_max FROM l) RETURNING calls
      )
      SELECT (SELECT calls FROM a) AS total, day_now >= day_max AS day_full FROM l`;
    if (row?.total === 1) await tidy(own);
    // Several people can reach the last call of the day together: then p has a row and a has none.
    const reason = row?.total ? undefined : row?.day_full || !(await personFull(day, who)) ? 'day' : 'person';
    res.json({ allowed: !reason, ...(reason && { reason }) });
  })().catch(next);
});

async function personFull(day: string, who: string) {
  const [row] = await sql`SELECT coalesce((SELECT calls FROM ai_use WHERE day = ${day}::date AND who = ${who}), 0) >= calls_per_person AS full FROM ai_limits`;
  return row?.full === true;
}

/** On the first call of a day: forget old counts, and note the app's own setting for the admin to see. */
const tidy = (own: number) => sql.transaction([
  sql`DELETE FROM ai_use WHERE day < ${today()}::date - 7`,
  sql`UPDATE ai_limits SET app_calls_per_day = ${own}`,
]);

import { Router } from 'express';
import { z } from 'zod';
import { today } from '../ai/routes';
import { sql } from '../db';

export const aiLimits = Router();

const limits = () => sql`SELECT calls_per_day AS "callsPerDay", calls_per_person AS "callsPerPerson", app_calls_per_day AS "appCallsPerDay", version,
  coalesce((SELECT calls FROM ai_use WHERE day = ${today()}::date AND who = 'all'), 0) AS "usedToday" FROM ai_limits`.then(([row]) => row);

aiLimits.get('/', (_req, res, next) => { limits().then((row) => res.json(row), next); });

const limit = z.number().int().min(0).max(1_000_000).nullable();
aiLimits.put('/', (req, res, next) => {
  const input = z.object({ version: z.number().int().min(1), callsPerDay: limit, callsPerPerson: limit }).safeParse(req.body);
  if (!input.success) return void res.status(400).json({ error: 'Send { version, callsPerDay, callsPerPerson }: whole numbers from 0, or null.' });
  const { version, callsPerDay, callsPerPerson } = input.data;
  (async () => {
    const [saved] = await sql`UPDATE ai_limits SET calls_per_day = ${callsPerDay}, calls_per_person = ${callsPerPerson}, version = version + 1
      WHERE version = ${version} RETURNING version`;
    const now = await limits();
    return saved ? res.json(now) : res.status(409).json({ error: 'Someone else changed the limits. Look at them again first.', ...now });
  })().catch(next);
});

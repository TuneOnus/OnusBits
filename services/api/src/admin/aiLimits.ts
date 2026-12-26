import { Router } from 'express';
import { z } from 'zod';
import { today } from '../ai/routes';
import { sql } from '../db';
import { staffOf } from './staff';

export const aiLimits = Router();

const limits = () => sql`SELECT calls_per_day AS "callsPerDay", calls_per_person AS "callsPerPerson", app_calls_per_day AS "appCallsPerDay", version,
  coalesce((SELECT calls FROM ai_use WHERE day = ${today()}::date AND who = 'all'), 0) AS "usedToday",
  -- Each day that had a call, today last. Counts are kept for a week.
  (SELECT coalesce(jsonb_agg(jsonb_build_object('day', to_char(day, 'YYYY-MM-DD'), 'calls', calls) ORDER BY day), '[]') FROM ai_use WHERE who = 'all') AS days,
  -- Who used it most today. Without an account nobody is known: only how many addresses and calls.
  (SELECT coalesce(jsonb_agg(p), '[]') FROM (SELECT u.id, u.username, a.calls FROM ai_use a JOIN users u ON a.who = 'user:' || u.id
    WHERE a.day = ${today()}::date ORDER BY a.calls DESC, u.id LIMIT 20) p) AS people,
  (SELECT jsonb_build_object('addresses', count(*), 'calls', coalesce(sum(calls), 0)) FROM ai_use WHERE day = ${today()}::date AND who LIKE 'address:%') AS guests
  FROM ai_limits`.then(([row]) => row);

aiLimits.get('/', (_req, res, next) => { limits().then((row) => res.json(row), next); });

const limit = z.number().int().min(0).max(1_000_000).nullable();
aiLimits.put('/', (req, res, next) => {
  const input = z.object({ version: z.number().int().min(1), callsPerDay: limit, callsPerPerson: limit }).safeParse(req.body);
  if (!input.success) return void res.status(400).json({ error: 'Send { version, callsPerDay, callsPerPerson }: whole numbers from 0, or null.' });
  const { version, callsPerDay, callsPerPerson } = input.data;
  (async () => {
    const { id, name } = staffOf(res);
    const [saved] = await sql`WITH done AS (UPDATE ai_limits SET calls_per_day = ${callsPerDay}, calls_per_person = ${callsPerPerson}, version = version + 1
        WHERE version = ${version} RETURNING version, calls_per_day, calls_per_person),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, details)
        SELECT ${id}, ${name}, 'edit', 'ai-limits', jsonb_build_object('callsPerDay', calls_per_day, 'callsPerPerson', calls_per_person) FROM done)
      SELECT version FROM done`;
    const now = await limits();
    return saved ? res.json(now) : res.status(409).json({ error: 'Someone else changed the limits. Look at them again first.', ...now });
  })().catch(next);
});

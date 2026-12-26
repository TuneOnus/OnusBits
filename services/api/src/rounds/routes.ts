import express, { type Request, type RequestHandler, type Response, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { person } from '../accounts/routes';
import { sql } from '../db';
import { jsonText } from '../json';

const REPORTS = 60; // full reports kept for one person, the newest
const ROUNDS = 3000; // lines of history kept for one person

const text = (max: number) => z.string().min(1).max(max);
const entry = z.object({
  // The mobile app's topicId is a track, the question's id (up to 60 letters) and a number: tech/llm-basics/2.
  id: z.string().regex(/^[\w-]{1,60}$/), kind: text(30), topicId: text(80), title: text(200), mode: z.enum(['interview', 'practice']),
  level: z.enum(['Easy', 'Medium', 'Hard']).nullable(), at: z.iso.datetime(), score: z.number().min(0).max(100).nullable(), solved: z.boolean(),
});
const input = z.object({
  owner: z.string().max(30).optional(),
  rounds: z.array(z.object({ entry, report: z.record(z.string(), z.unknown()).nullable() })).min(1).max(500)
    .refine((all) => new Set(all.map((r) => r.entry.id)).size === all.length),
});

const refuse = (res: Response, status: number, error: string) => { res.status(status).json({ error }); };
const forPerson = (run: (userId: string, req: Request, res: Response, username: string) => Promise<unknown>): RequestHandler => (req, res, next) => {
  person(req).then((me) => (me ? run(me.id, req, res, me.username) : refuse(res, 401, 'Sign in first.'))).catch(next);
};

export const rounds = Router();
rounds.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

rounds.get('/', forPerson(async (userId, _req, res, username) => {
  const rows = await sql`SELECT entry FROM rounds WHERE user_id = ${userId} ORDER BY at DESC, id`;
  res.json({ username, entries: rows.map((r) => r.entry) });
}));

rounds.get('/:id', forPerson(async (userId, req, res) => {
  const [row] = await sql`SELECT report FROM rounds WHERE user_id = ${userId} AND id = ${req.params.id} AND report IS NOT NULL`;
  return row ? res.json(row.report) : refuse(res, 404, 'No such report.');
}));

const signedInFirst: RequestHandler = (req, res, next) => {
  person(req).then((me) => (me ? next() : refuse(res, 401, 'Sign in first.'))).catch(next);
};

rounds.post('/', rateLimit({ windowMs: 900_000, limit: 200, message: { error: 'Too many saves. Wait 15 minutes.' } }), signedInFirst, express.json({ limit: '5mb' }),
  forPerson(async (userId, req, res, username) => {
    const given = input.safeParse(req.body);
    if (!given.success) return refuse(res, 400, 'That request was not understood.');
    if (given.data.owner !== undefined && given.data.owner !== username)
      return refuse(res, 409, 'Account changed. Sign in again before syncing.');
    // A round about someone's resume quotes it, so only its score is kept, whatever the page sent.
    const list = given.data.rounds.map((r) => (r.entry.kind === 'resume' ? { ...r, report: null } : r));
    await sql.transaction([
      sql`INSERT INTO rounds (user_id, id, at, entry, report)
        SELECT ${userId}, r->'entry'->>'id', (r->'entry'->>'at')::timestamptz, r->'entry', nullif(r->'report', 'null'::jsonb)
        FROM jsonb_array_elements(${jsonText(list)}::jsonb) AS r
        ON CONFLICT (user_id, id) DO UPDATE SET at = excluded.at, entry = excluded.entry, report = coalesce(excluded.report, rounds.report)`,
      sql`UPDATE rounds SET report = NULL WHERE user_id = ${userId} AND report IS NOT NULL
        AND id NOT IN (SELECT id FROM rounds WHERE user_id = ${userId} AND report IS NOT NULL ORDER BY at DESC, id LIMIT ${REPORTS})`,
      sql`DELETE FROM rounds WHERE user_id = ${userId}
        AND id NOT IN (SELECT id FROM rounds WHERE user_id = ${userId} ORDER BY at DESC, id LIMIT ${ROUNDS})`,
    ]);
    return res.json({ saved: list.length });
  }));

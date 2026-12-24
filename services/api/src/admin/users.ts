import { Router } from 'express';
import { z } from 'zod';
import { sql } from '../db';

const PAGE = 100;
export const users = Router();

/** Newest first, a page at a time. `next` goes back in as `before`. */
users.get('/', (req, res, next) => {
  const input = z.object({ search: z.string().trim().toLowerCase().max(40).default(''), before: z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional() }).safeParse(req.query);
  if (!input.success) return void res.status(400).json({ error: 'Send ?search= and ?before=, or neither.' });
  const { search, before = null } = input.data;
  (async () => {
    const [rows, [count]] = await sql.transaction([
      sql`SELECT u.id, u.username, u.created_at AS joined, NOT u.active AS blocked, (SELECT count(*)::int FROM rounds r WHERE r.user_id = u.id) AS rounds
        FROM users u WHERE strpos(u.username, ${search}) > 0 AND (${before}::bigint IS NULL OR u.id < ${before}::bigint) ORDER BY u.id DESC LIMIT ${PAGE + 1}`,
      sql`SELECT count(*)::int AS total FROM users WHERE strpos(username, ${search}) > 0`,
    ]) as [Record<string, unknown>[], { total: number }[]];
    const page = rows.slice(0, PAGE);
    res.json({ users: page, total: count!.total, next: rows.length > PAGE ? page.at(-1)!.id : null });
  })().catch(next);
});

/** A blocked person can't sign in, and every device is signed out at once. Their rounds are kept. */
users.post('/:id/blocked', (req, res, next) => {
  const input = z.object({ id: z.string().regex(/^\d{1,18}$/), blocked: z.boolean() }).safeParse({ id: req.params.id, blocked: req.body?.blocked });
  if (!input.success) return void res.status(400).json({ error: 'Send { blocked: true } or { blocked: false }.' });
  const { id, blocked } = input.data;
  sql`WITH u AS (UPDATE users SET active = ${!blocked} WHERE id = ${id} RETURNING id, username, NOT active AS blocked),
      s AS (DELETE FROM sessions WHERE ${blocked} AND user_id IN (SELECT id FROM u))
    SELECT * FROM u`.then(([row]) => (row ? res.json(row) : res.status(404).json({ error: 'No such person.' })), next);
});

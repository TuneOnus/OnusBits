import { Router } from 'express';
import { z } from 'zod';
import { sql } from '../db';

const PAGE = 100;
export const log = Router();

/** Who changed what, newest first, a page at a time. `next` goes back in as `before`. */
log.get('/', (req, res, next) => {
  const input = z.object({ before: z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional() }).safeParse(req.query);
  if (!input.success) return void res.status(400).json({ error: 'Send ?before=, or nothing.' });
  const before = input.data.before ?? null;
  sql`SELECT l.id, l.at, l.staff, l.action, l.kind, CASE WHEN l.kind = 'user' THEN u.username ELSE l.target END AS target, l.details
    FROM admin_log l LEFT JOIN users u ON l.kind = 'user' AND u.id::text = l.target
    WHERE ${before}::bigint IS NULL OR l.id < ${before}::bigint ORDER BY l.id DESC LIMIT ${PAGE + 1}`.then((rows) => {
    const changes = rows.slice(0, PAGE);
    res.json({ changes, next: rows.length > PAGE ? changes.at(-1)!.id : null });
  }, next);
});

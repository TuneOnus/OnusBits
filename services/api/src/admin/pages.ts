import { Router } from 'express';
import { z } from 'zod';
import { sql } from '../db';
import { jsonText } from '../json';
import { checkHome } from '../pages/shapes';
import { staffOf } from './staff';

export const pages = Router();

const read = () => sql`SELECT body, version, updated_at AS "updatedAt" FROM pages WHERE name = 'home'`.then(([row]) => row);

pages.get('/home', (_req, res, next) => {
  read().then((row) => (row ? res.json(row) : res.status(404).json({ error: 'The home page is not in the database yet. Run the database setup.' })), next);
});

pages.put('/home', (req, res, next) => {
  const seen = z.number().int().min(1).safeParse(req.body?.version);
  if (!seen.success) return void res.status(400).json({ error: 'Send { version, body }.' });
  const { home, problems } = checkHome(req.body.body);
  if (!home) return void res.status(400).json({ error: 'Not saved. Correct these first.', problems });
  (async () => {
    const [found] = await sql`SELECT 1 FROM questions WHERE kind = ${home.challenge.kind} AND slug = ${home.challenge.id} AND status = 'published'`;
    if (!found) return res.status(400).json({ error: 'Not saved. Correct these first.', problems: ['challenge.id: There is no published question with this kind and id'] });
    const { id, name } = staffOf(res);
    const [row] = await sql`WITH done AS (UPDATE pages SET body = ${jsonText(home)}::jsonb, version = version + 1, updated_at = now()
        WHERE name = 'home' AND version = ${seen.data} RETURNING version, updated_at AS "updatedAt"),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, details) SELECT ${id}, ${name}, 'edit', 'home', jsonb_build_object('version', version) FROM done)
      SELECT * FROM done`;
    if (row) return res.json(row);
    const now = await read();
    return now ? res.status(409).json({ error: 'Someone else changed the home page. Open it again, then make your change.', version: now.version })
      : res.status(404).json({ error: 'The home page is not in the database yet. Run the database setup.' });
  })().catch(next);
});

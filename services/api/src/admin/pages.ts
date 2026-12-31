import { Router } from 'express';
import { z } from 'zod';
import { sql } from '../db';
import { jsonText } from '../json';
import { checkHome, checkLearn, checkSite } from '../pages/shapes';
import { staffOf } from './staff';

export const pages = Router();

const read = (name: 'home' | 'learn' | 'site') => sql`SELECT body, version, updated_at AS "updatedAt" FROM pages WHERE name = ${name}`.then(([row]) => row);

pages.get('/home', (_req, res, next) => {
  read('home').then((row) => (row ? res.json(row) : res.status(404).json({ error: 'The home page is not in the database yet. Run the database setup.' })), next);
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
    const now = await read('home');
    return now ? res.status(409).json({ error: 'Someone else changed the home page. Open it again, then make your change.', version: now.version })
      : res.status(404).json({ error: 'The home page is not in the database yet. Run the database setup.' });
  })().catch(next);
});

pages.get('/learn', (_req, res, next) => {
  read('learn').then((row) => (row ? res.json(row) : res.status(404).json({ error: 'The study guide is not in the database yet. Run the database setup.' })), next);
});

// It is much longer than the home page, and the admin router has already let this much through.
pages.put('/learn', (req, res, next) => {
  const seen = z.number().int().min(1).safeParse(req.body?.version);
  if (!seen.success) return void res.status(400).json({ error: 'Send { version, body }.' });
  const { learn, problems } = checkLearn(req.body.body);
  if (!learn) return void res.status(400).json({ error: 'Not saved. Correct these first.', problems });
  (async () => {
    const { id, name } = staffOf(res);
    const [row] = await sql`WITH done AS (UPDATE pages SET body = ${jsonText(learn)}::jsonb, version = version + 1, updated_at = now()
        WHERE name = 'learn' AND version = ${seen.data} RETURNING version, updated_at AS "updatedAt"),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, details) SELECT ${id}, ${name}, 'edit', 'learn', jsonb_build_object('version', version) FROM done)
      SELECT * FROM done`;
    if (row) return res.json(row);
    const now = await read('learn');
    return now ? res.status(409).json({ error: 'Someone else changed the study guide. Open it again, then make your change.', version: now.version })
      : res.status(404).json({ error: 'The study guide is not in the database yet. Run the database setup.' });
  })().catch(next);
});

const NO_SITE = 'These words are not in the database yet. Run the database setup.';
pages.get('/site', (_req, res, next) => {
  read('site').then((row) => (row ? res.json(row) : res.status(404).json({ error: NO_SITE })), next);
});

pages.put('/site', (req, res, next) => {
  const seen = z.number().int().min(1).safeParse(req.body?.version);
  if (!seen.success) return void res.status(400).json({ error: 'Send { version, body }.' });
  const { site, problems } = checkSite(req.body.body);
  if (!site) return void res.status(400).json({ error: 'Not saved. Correct these first.', problems });
  (async () => {
    const { id, name } = staffOf(res);
    const [row] = await sql`WITH done AS (UPDATE pages SET body = ${jsonText(site)}::jsonb, version = version + 1, updated_at = now()
        WHERE name = 'site' AND version = ${seen.data} RETURNING version, updated_at AS "updatedAt"),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, details) SELECT ${id}, ${name}, 'edit', 'site', jsonb_build_object('version', version) FROM done)
      SELECT * FROM done`;
    if (row) return res.json(row);
    const now = await read('site');
    return now ? res.status(409).json({ error: 'Someone else changed these words. Open the page again, then make your change.', version: now.version })
      : res.status(404).json({ error: NO_SITE });
  })().catch(next);
});

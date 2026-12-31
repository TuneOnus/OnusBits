import { Router } from 'express';
import { sql } from '../db';

// Only published questions leave this service.
export const questions = Router();

/** Every question's card, without its content, in the order people see them. */
questions.get('/', (_req, res, next) => {
  sql`SELECT kind, slug AS id, title, about, level, minutes, grouping AS "group" FROM questions
    WHERE status = 'published' ORDER BY kind, position, slug`.then((rows) => res.json({ questions: rows }), next);
});

/** Every published question at once, for the mobile app to keep a copy of, with the solutions it shows after a round. Without what a phone has no use for: tests and starting code. */
questions.get('/all', (_req, res, next) => {
  sql`SELECT CASE WHEN kind = 'quick-coding' THEN body ELSE body - '{tests,start,steps}'::text[] END
      || jsonb_build_object('kind', kind, 'id', slug, 'title', title, 'about', about, 'level', level, 'minutes', minutes, 'group', grouping) AS question
    FROM questions WHERE status = 'published' AND kind <> 'resume' ORDER BY kind, position, slug`
    .then((rows) => res.json({ questions: rows.map((r) => r.question) }), next);
});

questions.get('/:kind/:id', (req, res, next) => {
  sql`SELECT body || jsonb_build_object('id', slug, 'title', title, 'about', about, 'level', level, 'minutes', minutes, 'group', grouping) AS question
    FROM questions WHERE kind = ${req.params.kind} AND slug = ${req.params.id} AND status = 'published'`
    .then(([row]) => (row ? res.json(row.question) : res.status(404).json({ error: 'No such question.' })), next);
});

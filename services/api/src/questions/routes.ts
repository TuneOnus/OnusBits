import { Router } from 'express';
import { sql } from '../db';

// Only published questions leave this service.
export const questions = Router();

/** Every question's card, without its content, in the order people see them. */
questions.get('/', (_req, res, next) => {
  sql`SELECT kind, slug AS id, title, about, level, minutes, grouping AS "group" FROM questions
    WHERE status = 'published' ORDER BY kind, position, slug`.then((rows) => res.json({ questions: rows }), next);
});

questions.get('/:kind/:id', (req, res, next) => {
  sql`SELECT body || jsonb_build_object('id', slug, 'title', title, 'about', about, 'level', level, 'minutes', minutes, 'group', grouping) AS question
    FROM questions WHERE kind = ${req.params.kind} AND slug = ${req.params.id} AND status = 'published'`
    .then(([row]) => (row ? res.json(row.question) : res.status(404).json({ error: 'No such question.' })), next);
});

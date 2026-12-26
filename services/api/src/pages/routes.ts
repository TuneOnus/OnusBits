import { Router } from 'express';
import { sql } from '../db';

/** The words of a page, for the web server. */
export const pages = Router();

pages.get('/:name', (req, res, next) => {
  sql`SELECT body FROM pages WHERE name = ${req.params.name}`
    .then(([row]) => (row ? res.json(row.body) : res.status(404).json({ error: 'No such page.' })), next);
});

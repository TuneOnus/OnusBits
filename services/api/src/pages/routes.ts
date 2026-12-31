import { Router } from 'express';
import { sql } from '../db';
import { type Change, type Layout, type Outline, publicOutline } from './course';

/** The words of a page, for the web server. */
export const pages = Router();

/** The page, or undefined when there is none. The course's pages have the staff's published changes laid over them. */
async function read(name: string): Promise<unknown> {
  if (name === 'course_layout') return undefined; // staff's own list, hidden courses included; it goes out as part of `course`
  const [row] = await sql`SELECT body FROM pages WHERE name = ${name}`;
  if (name === 'course' && row) {
    const changes = await sql`SELECT id, stage, added, live->>'title' AS title, hidden, position FROM course_edits ORDER BY id`;
    const [layout] = await sql`SELECT body FROM pages WHERE name = 'course_layout'`;
    return publicOutline(row.body as Outline, changes as Change[], layout?.body as Layout | undefined);
  }
  if (name.startsWith('course-')) {
    const [change] = await sql`SELECT live, hidden FROM course_edits WHERE id = ${name.slice('course-'.length)}`;
    if (change?.hidden) return undefined;
    return change?.live ?? row?.body;
  }
  return row?.body;
}

pages.get('/:name', (req, res, next) => {
  read(req.params.name).then((body) => (body ? res.json(body) : res.status(404).json({ error: 'No such page.' })), next);
});

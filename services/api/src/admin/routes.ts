import express, { type Request, type RequestHandler, type Response, Router } from 'express';
import { z } from 'zod';
import { sql } from '../db';
import { jsonText } from '../json';
import { check, type Question } from '../questions/shapes';
import { aiLimits } from './aiLimits';
import { course } from './course';
import { log } from './log';
import { pages } from './pages';
import { fromAdminPages, type Staff, staffOf, staffOnly } from './staff';
import { users } from './users';

export const admin = Router();
// Staff first, then the larger body, so that a stranger can't send one.
admin.use(fromAdminPages, staffOnly, express.json({ limit: '3mb' }));
admin.use('/users', users);
admin.use('/ai-limits', aiLimits);
admin.use('/pages', pages);
admin.use('/course', course);
admin.use('/log', log);

const refuse = (res: Response, status: number, error: string, more: object = {}) => { res.status(status).json({ error, ...more }); };
const step = (run: (req: Request, res: Response) => Promise<unknown>): RequestHandler => (req, res, next) => { run(req, res).catch(next); };
const version = z.number().int().min(1);
const CHANGED = 'Someone else changed this question. Open it again, then make your change.';

/** Adds new questions as drafts, after the others of their kind. All of them, or none when an id is taken. */
async function add(staff: Staff, kind: string, questions: Question[]) {
  const taken = await sql`SELECT slug FROM questions WHERE kind = ${kind} AND slug = ANY(${questions.map((q) => q.id)})`;
  if (taken.length) return taken.map((r) => r.slug as string);
  // Without ON CONFLICT: if someone adds the same id at this moment, the whole statement fails and nothing is added.
  await sql`WITH done AS (INSERT INTO questions (kind, slug, title, about, level, minutes, grouping, position, body)
    SELECT ${kind}, q->>'id', q->>'title', q->>'about', q->>'level', (q->>'minutes')::int, q->>'group',
      n + (SELECT coalesce(max(position), 0) FROM questions WHERE kind = ${kind}),
      q - '{id,title,about,level,minutes,group}'::text[]
    FROM jsonb_array_elements(${jsonText(questions)}::jsonb) WITH ORDINALITY AS t(q, n) RETURNING kind, slug, position)
    INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'add', kind, slug FROM done ORDER BY position`;
  return [];
}

/** After a refused change: is the question gone, or did someone change it? */
async function whyNot(req: Request, res: Response) {
  const [row] = await sql`SELECT version FROM questions WHERE kind = ${req.params.kind} AND slug = ${req.params.id}`;
  return row ? refuse(res, 409, CHANGED, { version: row.version }) : refuse(res, 404, 'No such question.');
}

admin.get('/questions', step(async (_req, res) => {
  const questions = await sql`SELECT kind, slug AS id, title, about, level, minutes, grouping AS "group", status, released, version, updated_at AS "updatedAt"
    FROM questions ORDER BY kind, position, slug`;
  res.json({ questions });
}));

admin.get('/questions/:kind/:id', step(async (req, res) => {
  const [row] = await sql`SELECT status, released, version, updated_at AS "updatedAt",
      body || jsonb_build_object('id', slug, 'title', title, 'about', about, 'level', level, 'minutes', minutes, 'group', grouping) AS question
    FROM questions WHERE kind = ${req.params.kind} AND slug = ${req.params.id}`;
  return row ? res.json(row) : refuse(res, 404, 'No such question.');
}));

// One question or many: { kind, questions: [...] }. Every problem in every one is reported, and then nothing is saved.
admin.post('/questions', step(async (req, res) => {
  const input = z.object({ kind: z.string().max(40), questions: z.array(z.unknown()).min(1).max(200) }).safeParse(req.body);
  if (!input.success) return refuse(res, 400, 'Send { kind, questions }, with 1 to 200 questions.');
  const { kind, questions } = input.data;
  const good: Question[] = [];
  const problems: { index: number; id: string; problems: string[] }[] = [];
  const seen = new Set<string>();
  questions.forEach((given, index) => {
    const r = check(kind, given);
    const again = r.question && seen.has(r.question.id);
    if (r.question && !again) { good.push(r.question); seen.add(r.question.id); return; }
    problems.push({ index, id: String((given as { id?: unknown } | null)?.id ?? '').slice(0, 60), problems: r.problems ?? ['id: Used twice in this list'] });
  });
  if (problems.length) return refuse(res, 400, 'Nothing was saved. Correct these first.', { questions: problems });
  const taken = await add(staffOf(res), kind, good);
  if (taken.length) return refuse(res, 409, `Nothing was saved. Already used: ${taken.join(', ')}.`, { taken });
  return res.status(201).json({ added: good.length });
}));

admin.put('/questions/:kind/:id', step(async (req, res) => {
  const seen = version.safeParse(req.body?.version);
  if (!seen.success) return refuse(res, 400, 'Send { version, question }.');
  const { question: q, problems } = check(String(req.params.kind), req.body.question);
  if (!q) return refuse(res, 400, 'Not saved. Correct these first.', { problems });
  if (q.id !== req.params.id) return refuse(res, 400, 'The id of a question can not change.');
  const { id, title, about, level, minutes, group, ...body } = q;
  const staff = staffOf(res);
  const [row] = await sql`WITH done AS (UPDATE questions SET title = ${title}, about = ${about}, level = ${level}, minutes = ${minutes}, grouping = ${group},
      body = ${jsonText(body)}::jsonb, version = version + 1, updated_at = now()
    WHERE kind = ${req.params.kind} AND slug = ${id} AND version = ${seen.data} RETURNING kind, slug, status, released, version, updated_at),
    log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target, details)
      SELECT ${staff.id}, ${staff.name}, 'edit', kind, slug, jsonb_build_object('version', version, 'status', status) FROM done)
    SELECT status, released, version, updated_at AS "updatedAt" FROM done`;
  return row ? res.json(row) : whyNot(req, res);
}));

admin.post('/questions/:kind/:id/status', step(async (req, res) => {
  const input = z.object({ version, status: z.enum(['draft', 'published', 'hidden']) }).safeParse(req.body);
  if (!input.success) return refuse(res, 400, 'Send { version, status }, with draft, published or hidden.');
  const staff = staffOf(res);
  const [row] = await sql`WITH done AS (UPDATE questions SET status = ${input.data.status}, released = released OR ${input.data.status === 'published'}, version = version + 1, updated_at = now()
    WHERE kind = ${req.params.kind} AND slug = ${req.params.id} AND version = ${input.data.version} RETURNING kind, slug, status, released, version, updated_at),
    log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target, details)
      SELECT ${staff.id}, ${staff.name}, status, kind, slug, jsonb_build_object('version', version) FROM done)
    SELECT status, released, version, updated_at AS "updatedAt" FROM done`;
  return row ? res.json(row) : whyNot(req, res);
}));

// Only a draft that nobody outside ever saw. Anything else is hidden instead, because rounds may refer to it.
admin.delete('/questions/:kind/:id', step(async (req, res) => {
  const seen = version.safeParse(Number(req.query.version));
  if (!seen.success) return refuse(res, 400, 'Send ?version=.');
  const staff = staffOf(res);
  const [row] = await sql`WITH done AS (DELETE FROM questions WHERE kind = ${req.params.kind} AND slug = ${req.params.id} AND version = ${seen.data}
      AND status = 'draft' AND NOT released RETURNING kind, slug, title),
    log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target, details) SELECT ${staff.id}, ${staff.name}, 'delete', kind, slug, jsonb_build_object('title', title) FROM done)
    SELECT slug FROM done`;
  if (row) return res.json({ deleted: row.slug });
  const [now] = await sql`SELECT version, released FROM questions WHERE kind = ${req.params.kind} AND slug = ${req.params.id}`;
  return now?.version === seen.data ? refuse(res, 409, 'Only a draft that was never published can be deleted. Hide it instead.', { version: now.version }) : whyNot(req, res);
}));

// The course in the admin. Changes go to `course_edits`; the course file's own pages are never written here.
import { type Request, type RequestHandler, type Response, Router } from 'express';
import { z } from 'zod';
import { sql } from '../db';
import { jsonText } from '../json';
import { checkLayout, checkLesson, inOrder, type Layout, type Outline, withLayout } from '../pages/course';
import { staffOf } from './staff';

export const course = Router();

const NO_COURSE = 'The course is not in the database yet. Load the course file first.';
const CHANGED = 'Someone else changed this lesson. Open it again, then make your change.';
const refuse = (res: Response, status: number, error: string, more: object = {}) => { res.status(status).json({ error, ...more }); };
const step = (run: (req: Request, res: Response) => Promise<unknown>): RequestHandler => (req, res, next) => { run(req, res).catch(next); };
/** The version the staff member saw. 0: nothing was changed here yet. */
const seen = z.object({ version: z.number().int().min(0) });
const idOf = (req: Request) => String(req.params.id);

const courseFile = async () => (await sql`SELECT body FROM pages WHERE name = 'course'`)[0]?.body as Outline | undefined;
const chosen = async () => (await sql`SELECT body, version FROM pages WHERE name = 'course_layout'`)[0] as { body: Layout; version: number } | undefined;
/** The course as staff see it: the file's list with their courses and stages. */
const outline = async () => {
  const [file, layout] = await Promise.all([courseFile(), chosen()]);
  return file && withLayout(file, layout?.body);
};
const change = async (id: string) => (await sql`SELECT stage, added, draft, live, hidden, version FROM course_edits WHERE id = ${id}`)[0];
/** The stage of a page of the course file, 0 for the general ones, or undefined when the file has no such page. */
const stageIn = (file: Outline, id: string) =>
  file.general.some((l) => l.id === id) ? 0 : file.stages.find((s) => [...s.lessons, ...s.notes].some((l) => l.id === id))?.n;

/** The page's stage and its change, when the page is in the course. */
async function find(id: string) {
  const [file, edit] = await Promise.all([outline(), change(id)]);
  const stage = file && stageIn(file, id);
  return stage !== undefined || edit?.added ? { stage: stage ?? (edit!.stage as number), edit } : undefined;
}

course.get('/', step(async (_req, res) => {
  const [given, layout] = await Promise.all([courseFile(), chosen()]);
  if (!given) return refuse(res, 404, NO_COURSE);
  const file = withLayout(given, layout?.body);
  const changes = await sql`SELECT id, stage, added, draft->>'title' AS "draftTitle", live->>'title' AS "liveTitle", hidden, position, version FROM course_edits ORDER BY id`;
  const by = new Map(changes.map((c) => [c.id as string, c]));
  const item = (l: { id: string; title?: string }) => {
    const c = by.get(l.id);
    return {
      id: l.id, title: (c?.draftTitle ?? c?.liveTitle ?? l.title) as string, added: Boolean(c?.added),
      draft: Boolean(c?.draftTitle), edited: Boolean(c?.liveTitle), hidden: Boolean(c?.hidden), version: (c?.version ?? 0) as number,
    };
  };
  return res.json({
    title: file.title,
    general: file.general.map(item),
    layoutVersion: layout?.version ?? 0,
    courses: (file.tracks ?? []).map((t) => ({ id: t.id, title: t.title, stages: t.stages, hidden: Boolean(t.hidden), added: !given.tracks?.some((g) => g.id === t.id) })),
    stages: file.stages.map((s) => ({
      n: s.n, name: s.name, hold: s.hold, added: !given.stages.some((g) => g.n === s.n),
      lessons: inOrder([...s.lessons, ...changes.filter((c) => c.added && c.stage === s.n).map((c) => ({ id: c.id as string }))], (id) => by.get(id)?.position as number | null | undefined).map(item),
      notes: s.notes.map(item),
    })),
  });
}));

course.get('/pages/:id', step(async (req, res) => {
  const id = idOf(req);
  const found = await find(id);
  if (!found) return refuse(res, 404, 'No such lesson.');
  const { stage, edit } = found;
  const page = edit?.draft ?? edit?.live ?? (await sql`SELECT body FROM pages WHERE name = ${`course-${id}`}`)[0]?.body;
  if (!page) return refuse(res, 404, 'No such lesson.');
  return res.json({
    id, stage, page, version: edit?.version ?? 0, added: Boolean(edit?.added),
    draft: Boolean(edit?.draft), published: Boolean(edit?.live), hidden: Boolean(edit?.hidden),
  });
}));

/** The lesson that was sent, checked, or a refusal already sent. */
function sent(req: Request, res: Response, stage: number) {
  const { lesson, problems } = checkLesson({ ...req.body?.page, stage });
  if (!lesson) refuse(res, 400, 'Not saved. Correct these first.', { problems });
  return lesson;
}

// A new lesson, as a draft at the end of its stage.
course.post('/pages', step(async (req, res) => {
  const stage = z.number().int().min(1).safeParse(req.body?.stage);
  const file = await outline();
  if (!file) return refuse(res, 404, NO_COURSE);
  if (!stage.success || !file.stages.some((s) => s.n === stage.data)) return refuse(res, 400, 'There is no such stage.');
  const lesson = sent(req, res, stage.data);
  if (!lesson) return;
  const id = `a-${stage.data}-${Date.now().toString(36)}`;
  const staff = staffOf(res);
  await sql`WITH done AS (INSERT INTO course_edits (id, stage, added, draft) VALUES (${id}, ${stage.data}, true, ${jsonText(lesson)}::jsonb) RETURNING id)
    INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'add', 'course', id FROM done`;
  return res.status(201).json({ id, version: 1 });
}));

// Save a draft. Nobody but staff sees it until it is published.
course.put('/pages/:id', step(async (req, res) => {
  const input = seen.safeParse(req.body);
  if (!input.success) return refuse(res, 400, 'Send { version, page }.');
  const id = idOf(req);
  const found = await find(id);
  if (!found) return refuse(res, 404, 'No such lesson.');
  const lesson = sent(req, res, found.stage);
  if (!lesson) return;
  const { version } = input.data;
  const body = jsonText(lesson);
  const staff = staffOf(res);
  const [row] = version === 0
    ? await sql`WITH done AS (INSERT INTO course_edits (id, stage, draft) VALUES (${id}, ${found.stage}, ${body}::jsonb) ON CONFLICT (id) DO NOTHING RETURNING id, version),
        log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'edit', 'course', id FROM done)
        SELECT version FROM done`
    : await sql`WITH done AS (UPDATE course_edits SET draft = ${body}::jsonb, version = version + 1, updated_at = now() WHERE id = ${id} AND version = ${version} RETURNING id, version),
        log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'edit', 'course', id FROM done)
        SELECT version FROM done`;
  return row ? res.json(row) : refuse(res, 409, CHANGED);
}));

// Publish the draft, throw it away, or go back to the course file's own text.
course.post('/pages/:id/:action', step(async (req, res) => {
  const input = seen.safeParse(req.body);
  const action = z.enum(['publish', 'discard', 'reset']).safeParse(req.params.action);
  if (!input.success || !action.success) return refuse(res, 400, 'Send { version } to publish, discard or reset.');
  const id = idOf(req);
  const { version } = input.data;
  const staff = staffOf(res);
  let row;
  if (action.data === 'publish') {
    [row] = await sql`WITH done AS (UPDATE course_edits SET live = draft, draft = NULL, version = version + 1, updated_at = now()
        WHERE id = ${id} AND version = ${version} AND draft IS NOT NULL RETURNING id, version),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'publish', 'course', id FROM done)
      SELECT version FROM done`;
  } else if (action.data === 'reset') {
    [row] = await sql`WITH done AS (UPDATE course_edits SET live = NULL, draft = NULL, version = version + 1, updated_at = now()
        WHERE id = ${id} AND version = ${version} AND NOT added RETURNING id, version),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'reset', 'course', id FROM done)
      SELECT version FROM done`;
  } else {
    // A new lesson that was never published has nothing but its draft, so it goes.
    [row] = await sql`WITH gone AS (DELETE FROM course_edits WHERE id = ${id} AND version = ${version} AND added AND live IS NULL RETURNING id),
      kept AS (UPDATE course_edits SET draft = NULL, version = version + 1, updated_at = now()
        WHERE id = ${id} AND version = ${version} AND draft IS NOT NULL AND NOT (added AND live IS NULL) RETURNING id, version),
      done AS (SELECT id, 0 AS version FROM gone UNION ALL SELECT id, version FROM kept),
      log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'discard', 'course', id FROM done)
      SELECT version FROM done`;
  }
  return row ? res.json(row) : refuse(res, 409, CHANGED);
}));

// Hide from the website, or show again. Nothing is deleted.
course.put('/pages/:id/hidden', step(async (req, res) => {
  const input = seen.extend({ hidden: z.boolean() }).safeParse(req.body);
  if (!input.success) return refuse(res, 400, 'Send { version, hidden }.');
  const id = idOf(req);
  const found = await find(id);
  if (!found) return refuse(res, 404, 'No such lesson.');
  const { version, hidden } = input.data;
  const action = hidden ? 'hide' : 'show';
  const staff = staffOf(res);
  const [row] = version === 0
    ? await sql`WITH done AS (INSERT INTO course_edits (id, stage, hidden) VALUES (${id}, ${found.stage}, ${hidden}) ON CONFLICT (id) DO NOTHING RETURNING id, version),
        log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, ${action}, 'course', id FROM done)
        SELECT version FROM done`
    : await sql`WITH done AS (UPDATE course_edits SET hidden = ${hidden}, version = version + 1, updated_at = now() WHERE id = ${id} AND version = ${version} RETURNING id, version),
        log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, ${action}, 'course', id FROM done)
        SELECT version FROM done`;
  return row ? res.json(row) : refuse(res, 409, CHANGED);
}));

// The courses and stages: their names, which stages each course has, and new ones. Live at once: an empty one is not shown.
course.put('/layout', step(async (req, res) => {
  const input = seen.safeParse(req.body);
  if (!input.success) return refuse(res, 400, 'Send { version, layout }.');
  const { layout, problems } = checkLayout(req.body.layout);
  const no = (list: string[]) => refuse(res, 400, 'Not saved. Correct these first.', { problems: list });
  if (!layout) return no(problems);
  const file = await courseFile();
  if (!file) return refuse(res, 404, NO_COURSE);
  const stages = new Set([...file.stages, ...layout.stages].map((s) => s.n));
  const used = await sql`SELECT DISTINCT stage FROM course_edits WHERE added`;
  const wrong = [
    ...(new Set(layout.courses.map((c) => c.id)).size === layout.courses.length ? [] : ['courses: Two courses have the same id']),
    ...(new Set(layout.stages.map((s) => s.n)).size === layout.stages.length ? [] : ['stages: Two stages have the same number']),
    ...layout.courses.filter((c) => new Set(c.stages).size !== c.stages.length || !c.stages.every((n) => stages.has(n))).map((c) => `${c.title}: It has a stage that is not there, or one twice`),
    ...used.filter((u) => !stages.has(u.stage as number)).map((u) => `stages: Stage ${u.stage} has lessons, so it can't be removed`),
  ];
  if (wrong.length) return no(wrong);
  // Only the names that differ from the file are kept, so that a later file can still rename the others.
  const kept = { ...layout, stages: layout.stages.filter((s) => file.stages.find((f) => f.n === s.n)?.name !== s.name) };
  const { version } = input.data;
  const body = jsonText(kept);
  const staff = staffOf(res);
  const [row] = version === 0
    ? await sql`WITH done AS (INSERT INTO pages (name, body) VALUES ('course_layout', ${body}::jsonb) ON CONFLICT (name) DO NOTHING RETURNING name, version),
        log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'edit', 'course', 'courses and stages' FROM done)
        SELECT version FROM done`
    : await sql`WITH done AS (UPDATE pages SET body = ${body}::jsonb, version = version + 1, updated_at = now() WHERE name = 'course_layout' AND version = ${version} RETURNING name, version),
        log AS (INSERT INTO admin_log (staff_id, staff, action, kind, target) SELECT ${staff.id}, ${staff.name}, 'edit', 'course', 'courses and stages' FROM done)
        SELECT version FROM done`;
  return row ? res.json(row) : refuse(res, 409, 'Someone else changed the courses. Open the page again, then make your change.');
}));

// The order of one stage's lessons: every one of them, each once. It does not touch anybody's draft.
course.put('/order', step(async (req, res) => {
  const input = z.object({ stage: z.number().int().min(1), ids: z.array(z.string().max(80)).min(1).max(300) }).safeParse(req.body);
  if (!input.success) return refuse(res, 400, 'Send { stage, ids }.');
  const file = await outline();
  if (!file) return refuse(res, 404, NO_COURSE);
  const { stage, ids } = input.data;
  const added = await sql`SELECT id FROM course_edits WHERE added AND stage = ${stage}`;
  const now = [...(file.stages.find((s) => s.n === stage)?.lessons ?? []), ...added].map((l) => l.id as string);
  if (ids.length !== now.length || new Set(ids).size !== ids.length || !ids.every((id) => now.includes(id)))
    return refuse(res, 409, 'The list of lessons has changed. Open it again, then make your change.');
  const staff = staffOf(res);
  await sql`WITH done AS (INSERT INTO course_edits (id, stage, position)
      SELECT t.id, ${stage}, t.n - 1 FROM jsonb_array_elements_text(${jsonText(ids)}::jsonb) WITH ORDINALITY AS t(id, n)
      ON CONFLICT (id) DO UPDATE SET position = EXCLUDED.position, updated_at = now())
    INSERT INTO admin_log (staff_id, staff, action, kind, target) VALUES (${staff.id}, ${staff.name}, 'reorder', 'course', ${String(stage)})`;
  return res.json({ saved: ids.length });
}));

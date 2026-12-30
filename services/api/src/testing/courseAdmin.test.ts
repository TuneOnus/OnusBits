import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { BASE, createApp } from '../app';
import { config } from '../config';
import { saveCourse } from '../scripts/saveCourse';
import { openIsolatedDb } from './isolatedDb';

let db: PGlite;
let core: Server;
let server: Server;
let url = '';
const log = console.log;

const words = (before: string) => ({ before, after: null, qa: [{ q: 'Why?', a: 'Because.', short: true }] });
const lesson = (title: string, text = 'From the file.') => ({ title, stage: 1, en: words(text), ta: words(text) });
const link = (id: string, title: string) => ({ id, title });
/** A course file with the given lessons in stage 1. */
const file = (ids: string[], text = 'From the file.') => JSON.stringify({
  id: 'demo', title: 'Demo', general: [], tracks: [{ id: 'basics', title: 'Basics', stages: [1] }],
  stages: [{ n: 1, name: 'One', hold: false, lessons: ids.map((id) => link(id, `Lesson ${id}`)), notes: [link('s1-quiz', 'Quiz')] }],
  pages: Object.fromEntries([...ids, 's1-quiz'].map((id) => [id, lesson(`Lesson ${id}`, text)])),
});

before(async () => {
  console.log = () => {};
  db = await openIsolatedDb();
  core = createServer((req, res) => {
    const role = req.headers.authorization === 'Bearer owner' ? 'superadmin' : 'admin';
    res.end(JSON.stringify({ user: { id: 1, name: 'Test Owner', role } }));
  }).listen(0);
  config.coreApiUrl = `http://127.0.0.1:${(core.address() as AddressInfo).port}`;
  server = createApp().listen(0);
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}`;
  await saveCourse(file(['1-1-1', '1-1-2', '1-1-3']));
});
after(async () => { console.log = log; server.close(); core.close(); await db.close(); });

const call = async (method: string, path: string, body?: unknown, who: string | null = 'owner') => {
  const res = await fetch(url + path, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(who && { authorization: `Bearer ${who}` }) },
  });
  return { status: res.status, body: (await res.json()) as any };
};
const learner = (name: string) => call('GET', `/pages/${name}`, undefined, null);
const listed = async () => (await learner('course')).body.stages[0].lessons.map((l: { id: string; title: string }) => `${l.id} ${l.title}`);

test('only staff of OnusBits see or change the course', async () => {
  for (const who of [null, 'someone']) {
    assert.ok([401, 403].includes((await call('GET', '/admin/course', undefined, who)).status));
    assert.ok([401, 403].includes((await call('PUT', '/admin/course/pages/1-1-1', { version: 0, page: lesson('x') }, who)).status));
  }
});

test('a draft is for staff only, a published lesson is for everyone, and the file never overwrites it', async () => {
  const saved = await call('PUT', '/admin/course/pages/1-1-1', { version: 0, page: lesson('Mine', 'My words.') });
  assert.deepEqual([saved.status, saved.body.version], [200, 1]);
  assert.equal((await learner('course-1-1-1')).body.en.before, 'From the file.');
  assert.equal((await listed())[0], '1-1-1 Lesson 1-1-1');
  assert.equal((await call('GET', '/admin/course/pages/1-1-1')).body.page.en.before, 'My words.');
  // Someone with the old version is refused.
  assert.equal((await call('PUT', '/admin/course/pages/1-1-1', { version: 0, page: lesson('Theirs') })).status, 409);
  assert.equal((await call('POST', '/admin/course/pages/1-1-1/publish', { version: 9 })).status, 409);
  assert.equal((await call('POST', '/admin/course/pages/1-1-1/publish', { version: 1 })).body.version, 2);
  assert.equal((await learner('course-1-1-1')).body.en.before, 'My words.');
  assert.equal((await listed())[0], '1-1-1 Mine');
  assert.equal((await learner('course')).body.tracks[0].id, 'basics');

  await saveCourse(file(['1-1-1', '1-1-2', '1-1-3'], 'A newer file.'));
  assert.equal((await learner('course-1-1-1')).body.en.before, 'My words.');
  assert.equal((await learner('course-1-1-2')).body.en.before, 'A newer file.');

  assert.equal((await call('POST', '/admin/course/pages/1-1-1/reset', { version: 2 })).status, 200);
  assert.equal((await learner('course-1-1-1')).body.en.before, 'A newer file.');
});

test('a wrong lesson is not saved', async () => {
  const r = await call('PUT', '/admin/course/pages/1-1-2', { version: 0, page: { ...lesson(''), extra: 1 } });
  assert.equal(r.status, 400);
  assert.ok(r.body.problems.length >= 2);
  assert.equal((await call('PUT', '/admin/course/pages/9-9-9', { version: 0, page: lesson('x') })).status, 404);
  assert.equal((await call('POST', '/admin/course/pages', { stage: 7, page: lesson('x') })).status, 400);
});

test('a new lesson shows once it is published, and a draft that was never published can be thrown away', async () => {
  const made = await call('POST', '/admin/course/pages', { stage: 1, page: lesson('Added') });
  assert.equal(made.status, 201);
  const { id } = made.body;
  assert.equal((await listed()).length, 3);
  assert.equal((await learner(`course-${id}`)).status, 404);
  assert.equal((await call('POST', `/admin/course/pages/${id}/publish`, { version: 1 })).status, 200);
  assert.equal((await listed()).at(-1), `${id} Added`);
  assert.equal((await learner(`course-${id}`)).body.title, 'Added');
  // A published lesson is not thrown away, and has no file to go back to.
  assert.equal((await call('POST', `/admin/course/pages/${id}/reset`, { version: 2 })).status, 409);
  assert.equal((await call('POST', `/admin/course/pages/${id}/discard`, { version: 2 })).status, 409);

  const other = (await call('POST', '/admin/course/pages', { stage: 1, page: lesson('Never') })).body.id;
  assert.equal((await call('POST', `/admin/course/pages/${other}/discard`, { version: 1 })).status, 200);
  assert.equal((await call('GET', `/admin/course/pages/${other}`)).status, 404);
});

test('hidden lessons and the chosen order, which a new file keeps', async () => {
  const ids = (await call('GET', '/admin/course')).body.stages[0].lessons.map((l: { id: string }) => l.id) as string[];
  const added = ids.at(-1)!;
  assert.equal((await call('PUT', '/admin/course/order', { stage: 1, ids: ids.slice(1) })).status, 409);
  assert.equal((await call('PUT', '/admin/course/order', { stage: 1, ids: [added, '1-1-3', '1-1-1', '1-1-2'] })).status, 200);
  const at = (await call('GET', '/admin/course')).body.stages[0].lessons.find((l: { id: string }) => l.id === '1-1-3').version;
  assert.equal((await call('PUT', '/admin/course/pages/1-1-3/hidden', { version: at, hidden: true })).status, 200);
  // The new file has one more lesson, between the first and the second.
  await saveCourse(file(['1-1-1', '1-1-4', '1-1-2', '1-1-3']));
  assert.deepEqual((await listed()).map((l: string) => l.split(' ')[0]), [added, '1-1-1', '1-1-4', '1-1-2']);
  assert.equal((await learner('course-1-1-3')).status, 404);
  const hidden = (await call('GET', '/admin/course')).body.stages[0].lessons.find((l: { id: string }) => l.id === '1-1-3');
  assert.equal(hidden.hidden, true);
  assert.equal((await call('PUT', '/admin/course/pages/1-1-3/hidden', { version: hidden.version, hidden: false })).status, 200);
  assert.equal((await learner('course-1-1-3')).status, 200);
  const done = (await call('GET', '/admin/log')).body.changes.filter((c: { kind: string }) => c.kind === 'course').map((c: { action: string }) => c.action);
  for (const action of ['add', 'edit', 'publish', 'reset', 'discard', 'reorder', 'hide', 'show']) assert.ok(done.includes(action), action);
});

test('staff add a course and a stage, and people see them once a lesson is published', async () => {
  const { layoutVersion, courses, stages } = (await call('GET', '/admin/course')).body;
  assert.deepEqual([layoutVersion, courses.map((c: { id: string }) => c.id), stages.map((s: { n: number }) => s.n)], [0, ['basics'], [1]]);
  const layout = {
    title: 'Demo',
    courses: [{ id: 'new-one', title: 'New course', stages: [2], hidden: false }, { id: 'basics', title: 'Basics', stages: [1], hidden: false }],
    stages: [{ n: 1, name: 'One' }, { n: 2, name: 'Two' }],
  };
  assert.equal((await call('PUT', '/admin/course/layout', { version: 0, layout: { ...layout, stages: [] } })).status, 400); // stage 2 is not there
  assert.deepEqual((await call('PUT', '/admin/course/layout', { version: 0, layout })).body, { version: 1 });
  assert.equal((await call('PUT', '/admin/course/layout', { version: 0, layout })).status, 409);
  // Nothing is published in stage 2 yet, so people see the new course's name and no empty stage.
  let seen = (await learner('course')).body;
  assert.deepEqual(seen.stages.map((s: { n: number }) => s.n), [1]);
  const { id } = (await call('POST', '/admin/course/pages', { stage: 2, page: { ...lesson('In the new stage'), stage: 2 } })).body;
  await call('POST', `/admin/course/pages/${id}/publish`, { version: 1 });
  seen = (await learner('course')).body;
  assert.deepEqual(seen.stages.map((s: { n: number; name: string; lessons: unknown[] }) => `${s.n} ${s.name} ${s.lessons.length > 0}`), ['1 One true', '2 Two true']);
  assert.deepEqual(seen.tracks, [{ id: 'new-one', title: 'New course', stages: [2] }, { id: 'basics', title: 'Basics', stages: [1] }]);
  // A stage with lessons stays, a hidden course goes from the website, and loading the file again keeps both choices.
  assert.equal((await call('PUT', '/admin/course/layout', { version: 1, layout: { ...layout, courses: [layout.courses[1]], stages: [] } })).status, 400);
  await call('PUT', '/admin/course/layout', { version: 1, layout: { ...layout, courses: [{ ...layout.courses[0]!, hidden: true }, layout.courses[1]] } });
  await saveCourse(file(['1-1-1', '1-1-2', '1-1-3']));
  seen = (await learner('course')).body;
  assert.deepEqual(seen.tracks.map((t: { id: string }) => t.id), ['basics']);
  assert.equal(seen.stages.length, 2);
  assert.equal((await learner('course_layout')).status, 404);
});

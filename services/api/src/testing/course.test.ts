import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { createApp, BASE } from '../app';
import { migrateDb } from '../scripts/migrate';
import { loadCourse, saveCourse } from '../scripts/saveCourse';
import { openIsolatedDb } from './isolatedDb';

let db: PGlite;
const file = JSON.stringify({ id: 'demo', title: 'Demo', stages: [], general: [], pages: { '1-1-1': { title: 'One' } } });

before(async () => {
  console.log = () => {};
  db = await openIsolatedDb();
  await migrateDb();
});
after(async () => { await db.close(); });

const page = async (name: string) => {
  const server = createApp().listen(0);
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}/pages/${name}`);
  server.close();
  return { status: res.status, body: (await res.json()) as any };
};

test('a course is saved as pages, and saving again replaces them', async () => {
  await saveCourse(file);
  await saveCourse(file.replace('"One"', '"Two"'));
  assert.equal((await page('course')).body.title, 'Demo');
  assert.equal((await page('course')).body.pages, undefined);
  assert.equal((await page('course-1-1-1')).body.title, 'Two');
  await assert.rejects(saveCourse('{"hello":1}'), /not a course/);
});

test('the course comes from COURSE_URL with the token, and never goes to a plain address with it', async () => {
  const asked: (string | undefined)[] = [];
  const host = createServer((req, res) => {
    asked.push(req.headers.authorization);
    res.end(file.replace('"Demo"', '"Fetched"'));
  });
  await new Promise<void>((r) => host.listen(0, () => r()));
  process.env.COURSE_URL = `http://127.0.0.1:${(host.address() as AddressInfo).port}/course.json`;
  process.env.COURSE_TOKEN = 'secret-token';
  await assert.rejects(loadCourse(), /https/);
  delete process.env.COURSE_TOKEN;
  await loadCourse();
  host.close();
  assert.deepEqual(asked, [undefined]);
  assert.equal((await page('course')).body.title, 'Fetched');
  delete process.env.COURSE_URL;
  await loadCourse(); // nothing to do
});

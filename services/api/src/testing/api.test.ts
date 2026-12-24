import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { after, before, test } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { BASE, createApp } from '../app';
import { config } from '../config';
import { migrateDb } from '../scripts/migrate';
import { seedDb } from '../scripts/seed';
import { setupDb } from '../scripts/setup';
import { openIsolatedDb } from './isolatedDb';

let db: PGlite;
let server: Server;
let visitor = 0;
const seeds = path.join(__dirname, '..', '..', 'seed');
const starter = (kind: string) => JSON.parse(readFileSync(path.join(seeds, `${kind}.json`), 'utf8')) as Record<string, unknown>[];

before(async () => {
  console.log = () => {};
  config.webSecret = 'test-secret';
  db = await openIsolatedDb();
  server = createApp().listen(0);
});
after(async () => { server.close(); await db.close(); });

// Each call comes from a new address unless one is given, so the limits don't mix.
async function call(route: string, body?: unknown, o: { session?: string; ip?: string; secret?: string; root?: boolean } = {}) {
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${o.root ? '' : BASE}${route}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'content-type': 'application/json', 'x-onusbits-web': o.secret ?? 'test-secret',
      'x-onusbits-client-ip': o.ip ?? `10.0.${++visitor >> 8}.${visitor & 255}`,
      ...(o.session && { authorization: `Bearer ${o.session}` }),
    },
    body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  return { status: res.status, body: await res.json() as any, headers: res.headers };
}
const password = 'a long enough one';
const join = async (username: string) => (await call('/account/register', { username, password })).body as { session: string; recovery: string };

test('health and readiness, and readiness fails without the tables', async () => {
  assert.equal((await call('/health', undefined, { root: true })).status, 200);
  assert.equal((await call('/ready', undefined, { root: true })).status, 200);
  await db.exec('ALTER TABLE sessions RENAME TO gone');
  const { error } = console;
  console.error = () => {};
  assert.equal((await call('/ready', undefined, { root: true })).status, 503);
  console.error = error;
  await db.exec('ALTER TABLE gone RENAME TO sessions');
});

test('every starter question comes back from the database exactly as it was written, in order', async () => {
  const { questions } = (await call('/questions')).body;
  for (const file of readdirSync(seeds)) {
    const kind = path.basename(file, '.json');
    const list = starter(kind);
    assert.deepEqual(questions.filter((q: any) => q.kind === kind).map((q: any) => q.id), list.map((q) => q.id));
    for (const q of list) assert.deepEqual((await call(`/questions/${kind}/${q.id}`)).body, q);
  }
});

test('the list has no answers in it, and drafts and hidden questions stay inside', async () => {
  const first = (await call('/questions')).body.questions[0];
  assert.deepEqual(Object.keys(first).sort(), ['about', 'group', 'id', 'kind', 'level', 'minutes', 'title']);
  await db.exec("UPDATE questions SET status = 'hidden' WHERE slug = 'refund-pair'; UPDATE questions SET status = 'draft' WHERE slug = 'mid'");
  const ids = (await call('/questions')).body.questions.map((q: any) => q.id);
  assert.ok(!ids.includes('refund-pair') && !ids.includes('mid') && ids.includes('context-window'));
  assert.equal((await call('/questions/coding/refund-pair')).status, 404);
  assert.equal((await call("/questions/coding/x'%20OR%201=1")).status, 404);
});

test('running the migrations and the seed again keeps edits', async () => {
  await db.exec("UPDATE questions SET title = 'Edited' WHERE slug = 'context-window'");
  await migrateDb();
  await seedDb();
  const q = (await call('/questions/coding/context-window')).body;
  assert.equal(q.title, 'Edited');
  assert.equal((await call('/questions/coding/refund-pair')).status, 404);
});

test('setting up refuses a database with another name', async () => {
  config.databaseUrl = 'postgresql://x:x@isolated.invalid/x';
  await assert.rejects(setupDb, /not 'onusbits'\. Nothing was changed/);
});

test('register, see who is signed in, sign out', async () => {
  const made = await call('/account/register', { username: ' Kavin_1 ', password });
  assert.equal(made.status, 201);
  assert.match(made.body.recovery, /^([0-9A-F]{4}-){4}[0-9A-F]{4}$/);
  const { session } = made.body;
  const me = await call('/account/me', undefined, { session });
  assert.deepEqual([me.body, me.headers.get('cache-control')], [{ username: 'kavin_1' }, 'no-store']);
  assert.equal((await call('/account/logout', {}, { session })).status, 200);
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
  assert.equal((await call('/account/me')).status, 401);
});

test('nothing usable is stored: no password, session or recovery code', async () => {
  const { session, recovery } = await join('stored_as');
  const rows = JSON.stringify((await db.query("SELECT u.*, s.token_hash FROM users u JOIN sessions s ON s.user_id = u.id WHERE username = 'stored_as'")).rows);
  for (const secret of [password, session, recovery, recovery.replaceAll('-', '').toLowerCase()]) assert.ok(!rows.includes(secret));
});

test('bad usernames, weak passwords, taken names and broken JSON are refused', async () => {
  for (const [username, pass] of [['ab', password], ['9lives', password], ['valid_name', 'short'], ['valid_name', 'password123'],
    ['valid_name', '12345678'], ['valid_name', 'valid_name'], ['valid_name', 'அ'.repeat(25)]])
    assert.equal((await call('/account/register', { username, password: pass })).status, 400, `${username} ${pass}`);
  await join('taken_name');
  assert.equal((await call('/account/register', { username: 'TAKEN_name', password })).status, 409);
  const { error } = console;
  console.error = () => {};
  assert.equal((await call('/account/login', '{')).status, 400);
  console.error = error;
});

test('sign in: two devices at once, one answer for a wrong name or password, none for a closed account', async () => {
  const first = await join('two_phones');
  const second = await call('/account/login', { username: 'Two_Phones', password });
  assert.equal(second.status, 200);
  for (const session of [first.session, second.body.session]) assert.equal((await call('/account/me', undefined, { session })).status, 200);
  const wrong = await call('/account/login', { username: 'two_phones', password: 'not this one' });
  const nobody = await call('/account/login', { username: 'nobody_here', password });
  assert.deepEqual([wrong.status, wrong.body], [401, nobody.body]);
  await db.exec("UPDATE users SET active = false WHERE username = 'two_phones'");
  assert.equal((await call('/account/login', { username: 'two_phones', password })).status, 401);
  assert.equal((await call('/account/me', undefined, { session: first.session })).status, 401);
});

test('an old session stops working', async () => {
  const { session } = await join('long_ago');
  await db.exec("UPDATE sessions SET expires_at = now() - interval '1 minute'");
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
});

test('a recovery code works once, signs out every device and is replaced', async () => {
  const { session, recovery } = await join('forgetful');
  const next = 'another long one';
  assert.equal((await call('/account/reset', { username: 'forgetful', code: '0000-0000', password: next })).status, 400);
  const reset = await call('/account/reset', { username: 'forgetful', code: recovery.toLowerCase(), password: next });
  assert.equal(reset.status, 200);
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
  assert.equal((await call('/account/login', { username: 'forgetful', password })).status, 401);
  const back = await call('/account/login', { username: 'forgetful', password: next });
  assert.equal((await call('/account/reset', { username: 'forgetful', code: recovery, password })).status, 400);
  // A new code from inside the account replaces the last one.
  assert.equal((await call('/account/recovery', { password }, { session: back.body.session })).status, 403);
  const fresh = await call('/account/recovery', { password: next }, { session: back.body.session });
  assert.equal((await call('/account/reset', { username: 'forgetful', code: reset.body.recovery, password })).status, 400);
  assert.equal((await call('/account/reset', { username: 'forgetful', code: fresh.body.recovery, password })).status, 200);
});

test('deleting the account needs the password and leaves nothing', async () => {
  const { session } = await join('leaving');
  assert.equal((await call('/account/delete', { password: 'wrong one' }, { session })).status, 403);
  assert.equal((await call('/account/delete', { password }, { session })).status, 200);
  assert.equal((await db.query("SELECT 1 FROM users WHERE username = 'leaving'")).rows.length, 0);
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
});

test('guessing is slowed down by address, by name, and a made-up address without the secret counts for nothing', async () => {
  // No password: refused before the slow check, and still counted.
  const tryIt = (o: object, username = 'guess_me') => call('/account/login', { username }, o).then((r) => r.status);
  for (let i = 0; i < 15; i++) assert.equal(await tryIt({ ip: '10.9.9.9' }, `name_${i}`), 400);
  assert.equal(await tryIt({ ip: '10.9.9.9' }), 429);
  for (let i = 0; i < 30; i++) await tryIt({});
  assert.equal(await tryIt({}), 429);
  const last = [];
  for (let i = 0; i < 16; i++) last.push(await tryIt({ secret: 'wrong' }, `other_${i}`));
  assert.equal(last.at(-1), 429);
});

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { after, before, test } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { neonConfig } from '@neondatabase/serverless';
import { BASE, createApp } from '../app';
import { config } from '../config';
import { check } from '../questions/shapes';
import { migrateDb } from '../scripts/migrate';
import { seedDb } from '../scripts/seed';
import { setupDb } from '../scripts/setup';
import { openIsolatedDb } from './isolatedDb';

let db: PGlite;
let server: Server;
let core: Server;
let visitor = 0;
const seeds = path.join(__dirname, '..', '..', 'seed');
const kinds = readdirSync(seeds).filter((f) => f.endsWith('.json')).map((f) => path.basename(f, '.json'));
const starter = (kind: string) => JSON.parse(readFileSync(path.join(seeds, `${kind}.json`), 'utf8')) as Record<string, unknown>[];

before(async () => {
  console.log = () => {};
  config.webSecret = 'test-secret';
  db = await openIsolatedDb();
  server = createApp().listen(0);
  // A stand-in for TuneOnus core: the token names who is asking.
  const staff: Record<string, [number, object]> = {
    boss: [200, { user: { id: 1, name: 'Test Owner', role: 'superadmin' } }], editor: [200, { user: { id: 2, role: 'admin', products: { onusbits: 'editor' } } }],
    other: [200, { user: { id: 3, role: 'admin', products: { skillonus: 'editor' } } }], early: [200, { user: { id: 4, role: 'admin' } }],
    odd: [200, { hello: 1 }], down: [500, {}], client: [403, {}],
  };
  core = createServer((req, res) => {
    const [status, body] = (req.url === '/api/auth/me' && staff[req.headers.authorization?.slice(7) ?? '']) || [401, {}];
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  });
  await new Promise<void>((r) => core.listen(0, () => r()));
  config.coreApiUrl = `http://127.0.0.1:${(core.address() as AddressInfo).port}`;
});
after(async () => { server.close(); core.close(); await db.close(); });

// Each call comes from a new address unless one is given, so the limits don't mix.
async function call(route: string, body?: unknown, o: { session?: string; ip?: string; secret?: string; root?: boolean; method?: string; origin?: string } = {}) {
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${o.root ? '' : BASE}${route}`, {
    method: o.method ?? (body ? 'POST' : 'GET'),
    headers: {
      'content-type': 'application/json', 'x-onusbits-web': o.secret ?? 'test-secret',
      'x-onusbits-client-ip': o.ip ?? `10.0.${++visitor >> 8}.${visitor & 255}`,
      ...(o.origin && { origin: o.origin }), ...(o.session && { authorization: `Bearer ${o.session}` }),
    },
    body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  return { status: res.status, body: (await res.json().catch(() => null)) as any, headers: res.headers };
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
  for (const kind of kinds) {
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

test('the whole list for phones: published only, without tests and solutions, and quick coding keeps its answers', async () => {
  const { status, body } = await call('/questions/all');
  const listed = (await call('/questions')).body.questions.filter((q: any) => q.kind !== 'resume');
  assert.deepEqual([status, body.questions.map((q: any) => `${q.kind}/${q.id}`)], [200, listed.map((q: any) => `${q.kind}/${q.id}`)]);
  assert.ok(!body.questions.some((q: any) => q.id === 'refund-pair'));
  const { tests, solution, ...coding } = starter('coding').find((q) => q.id === 'merge-chunks')!;
  assert.ok(tests && solution);
  assert.deepEqual(body.questions.find((q: any) => q.id === 'merge-chunks'), { ...coding, kind: 'coding' });
  assert.deepEqual(body.questions.filter((q: any) => q.kind === 'quick-coding'), starter('quick-coding').map((q) => ({ ...q, kind: 'quick-coding' })));
});

test('setting up again adds the Tamil of a hint that has none, and leaves edited hints alone', async () => {
  const q = async (kind: string, id: string) => (await call(`/questions/${kind}/${id}`)).body;
  const [a, b] = starter('low-level-design') as any[];
  const [c] = starter('system-design') as any[];
  await db.exec(`UPDATE questions SET body = body - 'hintsTa' WHERE kind = 'low-level-design';
    UPDATE questions SET body = jsonb_set(body, '{hints,0}', '"My own hint"') WHERE kind = 'low-level-design' AND slug = '${b.id}';
    UPDATE questions SET body = jsonb_set(body #- '{checks,0,ta}' #- '{checks,1,ta}', '{checks,1,say}', '"My own check"') WHERE slug = '${c.id}'`);
  await seedDb();
  assert.deepEqual(await q('low-level-design', a.id), a);
  assert.deepEqual([(await q('low-level-design', b.id)).hints[0], (await q('low-level-design', b.id)).hintsTa], ['My own hint', undefined]);
  const checks = (await q('system-design', c.id)).checks;
  assert.deepEqual([checks[0], checks[1].say, checks[1].ta, checks.slice(2)], [c.checks[0], 'My own check', undefined, c.checks.slice(2)]);
  const versions = () => db.query('SELECT kind, slug, version FROM questions ORDER BY 1, 2').then((r) => r.rows);
  const before = await versions();
  await seedDb();
  assert.deepEqual(await versions(), before);
});

test('setting up works only on the database of its own environment', async () => {
  config.databaseUrl = 'postgresql://x:x@isolated.invalid/x';
  // The test database, under the name each case gives it. Counts what is sent besides the question for the name.
  const real = neonConfig.fetchFunction;
  let name = '', others = 0;
  neonConfig.fetchFunction = async (url: string, init: RequestInit) => {
    if (!String(init.body).includes('current_database()')) { others++; return real(url, init); }
    return Response.json({ fields: [{ name: 'name', dataTypeID: 25 }], rows: [[name]], command: 'SELECT', rowCount: 1 });
  };
  const setUp = async (env: string, database: string) => { [config.databaseEnv, name, others] = [env, database, 0]; await setupDb(); };
  try {
    for (const [env, database] of [['production', 'onusbits'], ['staging', 'onusbits_staging']] as const) {
      await setUp(env, database);
      assert.ok(others > 0, `${env} sets up ${database}`);
    }
    for (const [env, database, why] of [
      ['production', 'onusbits_staging', /not 'onusbits' .*Nothing was changed/], ['staging', 'onusbits', /not 'onusbits_staging' .*Nothing was changed/],
      ['production', 'skillonus', /Nothing was changed/], ['staging', 'skillonus_staging', /Nothing was changed/], ['staging', 'neondb', /Nothing was changed/],
      ['Staging', 'onusbits_staging', /DATABASE_ENV is 'Staging'/], ['test', 'onusbits', /DATABASE_ENV is 'test'/], ['constructor', 'onusbits', /DATABASE_ENV is/],
    ] as const) {
      await assert.rejects(setUp(env, database), why);
      assert.equal(others, 0, `${env} left ${database} alone`);
    }
  } finally {
    neonConfig.fetchFunction = real;
    config.databaseEnv = 'production';
  }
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
  assert.equal((await call('/account/login', { username: 'two_phones', password })).status, 403);
  assert.equal((await call('/account/login', { username: 'two_phones', password: 'not this one' })).status, 401);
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

  const again = await join('leaving_ai');
  await call('/ai/use', { appCallsPerDay: 5 }, { session: again.session });
  const rows = async () => (await db.query("SELECT 1 FROM ai_use WHERE who LIKE 'user:%'")).rows.length;
  assert.equal(await rows(), 1);
  await call('/account/delete', { password }, { session: again.session });
  assert.equal(await rows(), 0);
  await db.exec('DELETE FROM ai_use; UPDATE ai_limits SET app_calls_per_day = NULL');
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

const boss = { session: 'boss' };
const adminOf = (o: object = boss) => (route: string, body?: unknown, method?: string) => call(`/admin/questions${route}`, body, { ...o, ...(method && { method }) });
const asBoss = adminOf();
const fresh = (kind: string, id: string) => ({ ...starter(kind)[0]!, id });

test('admin: only TuneOnus staff with OnusBits access get in, and only from the admin address', async () => {
  for (const [who, status] of [['boss', 200], ['editor', 200], ['other', 403], ['early', 403], ['client', 403], ['nobody', 401], ['odd', 503], ['down', 503]] as const)
    assert.equal((await adminOf({ session: who })('')).status, status, who);
  assert.equal((await call('/admin/questions')).status, 401);
  const { session } = await join('just_a_user');
  assert.equal((await adminOf({ session })('', { kind: 'coding', questions: [fresh('coding', 'sneaky')] })).status, 401);
  const at = 'https://admin.tuneonus.com';
  const ask = await call('/admin/questions', undefined, { method: 'OPTIONS', origin: at });
  assert.deepEqual([ask.status, ask.headers.get('access-control-allow-origin')], [204, at]);
  assert.equal((await call('/admin/questions', undefined, { ...boss, origin: at })).headers.get('access-control-allow-origin'), at);
  assert.equal((await call('/admin/questions', undefined, { ...boss, origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('/questions', undefined, { origin: at })).headers.get('access-control-allow-origin'), null);
});

test('admin: every starter question has the shape that is asked for', () => {
  for (const kind of kinds) for (const q of starter(kind)) assert.deepEqual(check(kind, q), { question: q });
});

test('admin: a new question is a draft at the end; publish, edit and hide it', async () => {
  const q = fresh('tech-talk', 'new-talk');
  assert.equal((await asBoss('', { kind: 'tech-talk', questions: [q] })).status, 201);
  assert.equal((await call('/questions/tech-talk/new-talk')).status, 404);
  const mine = (await asBoss('')).body.questions.filter((x: any) => x.kind === 'tech-talk');
  assert.deepEqual([mine.at(-1).id, mine.at(-1).status, mine.at(-1).version], ['new-talk', 'draft', 1]);
  assert.deepEqual((await asBoss('/tech-talk/new-talk')).body.question, q);
  assert.equal((await asBoss('/tech-talk/new-talk/status', { version: 1, status: 'published' })).body.version, 2);
  assert.deepEqual((await call('/questions/tech-talk/new-talk')).body, q);
  // Two people have it open: the second to save is told.
  const edited = { ...q, title: 'Better', count: 2 };
  assert.deepEqual((await asBoss('/tech-talk/new-talk', { version: 2, question: edited }, 'PUT')).body.version, 3);
  const late = await asBoss('/tech-talk/new-talk', { version: 2, question: q }, 'PUT');
  assert.deepEqual([late.status, late.body.version], [409, 3]);
  assert.equal((await asBoss('/tech-talk/new-talk/status', { version: 2, status: 'hidden' })).status, 409);
  assert.deepEqual((await call('/questions/tech-talk/new-talk')).body, edited);
  assert.equal((await asBoss('/tech-talk/new-talk/status', { version: 3, status: 'hidden' })).status, 200);
  assert.equal((await call('/questions/tech-talk/new-talk')).status, 404);
  assert.equal((await asBoss('/tech-talk/new-talk', { version: 4, question: { ...edited, id: 'renamed' } }, 'PUT')).status, 400);
  assert.equal((await asBoss('/tech-talk/nope', { version: 1, question: { ...edited, id: 'nope' } }, 'PUT')).status, 404);
  // Setting the database up again leaves an admin's work alone.
  await migrateDb();
  await seedDb();
  assert.deepEqual([(await asBoss('/tech-talk/new-talk')).body.question.title, (await asBoss('/tech-talk/new-talk')).body.version], ['Better', 4]);
});

test('admin: a list is saved whole or not at all, and every problem is named', async () => {
  const many = Array.from({ length: 30 }, (_, i) => fresh('coding', `many-${i}`));
  const bad = await asBoss('', { kind: 'coding', questions: [...many, { ...fresh('coding', 'bad-one'), tests: [], titel: 'x' }, many[0]] });
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body.questions.map((q: any) => [q.index, q.id]), [[30, 'bad-one'], [31, 'many-0']]);
  assert.match(bad.body.questions[0].problems.join(' '), /tests:.*titel/s);
  const taken = await asBoss('', { kind: 'coding', questions: [...many, fresh('coding', 'context-window')] });
  assert.deepEqual([taken.status, taken.body.taken], [409, ['context-window']]);
  assert.equal((await asBoss('/coding/many-0')).status, 404);
  assert.deepEqual((await asBoss('', { kind: 'coding', questions: many })).body, { added: 30 });
  assert.equal((await asBoss('', { kind: 'nope', questions: [{}] })).status, 400);
});

test('admin: mistakes that would break a round are caught', () => {
  const wrong = (kind: string, change: object) => check(kind, { ...starter(kind)[0]!, ...change }).problems?.join(' ') ?? 'accepted';
  const coding = starter('coding')[0] as any;
  assert.match(wrong('coding', { time: { ...coding.time, best: 'O(42)' } }), /among the options/);
  assert.match(wrong('coding', { params: [...coding.params, 'extra'] }), /one value for each argument/);
  assert.match(wrong('coding', { tests: coding.tests.map((t: any) => ({ ...t, hidden: true })) }), /must be visible/);
  assert.match(wrong('system-design', { checks: [{ say: 'a', why: 'b', has: ['teleporter'] }] }), /checks\.0\.has/);
  assert.match(wrong('code-review', { bugs: [{ lines: [400, 401], severity: 'must', say: 'a', ta: 'b' }] }), /not in the code/);
  assert.match(wrong('behavioral', { count: 8, pool: (starter('behavioral')[0] as any).pool.slice(0, 1) }), /fewer questions/);
  assert.match(wrong('ai-build', { id: 'other' }), /agent-/);
  assert.match(wrong('low-level-design', { hintsTa: ['a'] }), /hintsTa/);
  assert.equal(wrong('low-level-design', { hintsTa: undefined }), 'accepted');
  const quick = (id: string, change: object) => check('quick-coding', { ...starter('quick-coding').find((q) => q.id === id)!, ...change }).problems?.join(' ') ?? 'accepted';
  assert.match(quick('slice', { solution: [4] }), /counted from 0/);
  assert.match(quick('slice', { solution: [1, 2] }), /One choice/);
  assert.match(quick('slice', { choices: ['a', 'b', 'c', 'd', 'e'] }), /At most 4/);
  assert.match(quick('slice', { steps: ['a', 'b'] }), /Only a dry run/);
  assert.match(quick('range', { code: 'print(1)' }), /___/);
  assert.match(quick('square', { solution: [0, 1] }), /every line/);
  assert.match(quick('evens', { steps: undefined }), /needs its steps/);
});

const line = (id: string, more: object = {}) => ({
  id, kind: 'coding', topicId: 'context-window', title: 'Title', mode: 'practice', level: 'Easy', at: '2026-12-24T10:00:00.000Z', score: 80, solved: true, ...more,
});

test('finished rounds follow the account to another device, and nobody else sees them', async () => {
  const { session } = await join('two_places');
  assert.equal((await call('/account/rounds', { owner: 'someone_else', rounds: [{ entry: line('wrong_owner'), report: null }] }, { session })).status, 409);
  const report = { id: 'r1', work: { code: 'print("தமிழ்\u0000 \ud83d")' } };
  assert.deepEqual((await call('/account/rounds', { rounds: [{ entry: line('r1', { at: '2026-12-24T11:00:00.000Z' }), report }, { entry: line('r2'), report: null }] }, { session })).body, { saved: 2 });
  const phone = (await call('/account/login', { username: 'two_places', password })).body.session;
  assert.deepEqual((await call('/account/rounds', undefined, { session: phone })).body.entries.map((e: any) => e.id), ['r1', 'r2']);
  assert.deepEqual((await call('/account/rounds/r1', undefined, { session: phone })).body, { id: 'r1', work: { code: 'print("தமிழ் \ufffd")' } });
  assert.equal((await call('/account/rounds/r2', undefined, { session: phone })).status, 404);
  const other = (await join('someone_else')).session;
  assert.deepEqual((await call('/account/rounds', undefined, { session: other })).body, { username: 'someone_else', entries: [] });
  assert.equal((await call('/account/rounds/r1', undefined, { session: other })).status, 404);
  for (const r of [await call('/account/rounds'), await call('/account/rounds', { rounds: [] })]) assert.equal(r.status, 401);
  // A later review replaces the line, and a line sent without its report keeps the report.
  await call('/account/rounds', { rounds: [{ entry: line('r1', { score: 90 }), report: null }] }, { session });
  assert.equal((await call('/account/rounds', undefined, { session })).body.entries.find((e: any) => e.id === 'r1').score, 90);
  assert.equal((await call('/account/rounds/r1', undefined, { session })).status, 200);
  assert.equal((await call('/account/rounds', { rounds: [{ entry: line('bad', { score: 900 }), report: null }] }, { session })).status, 400);
});

test('a mobile round of a question with the longest id is saved', async () => {
  const { session } = await join('mobile_long');
  const topicId = `behavior/${'x'.repeat(60)}/12`;
  assert.equal((await call('/account/rounds', { rounds: [{ entry: line('m1', { kind: 'mobile', topicId, level: null }), report: null }] }, { session })).status, 200);
  assert.equal((await call('/account/rounds', undefined, { session })).body.entries[0].topicId, topicId);
});

test('a round about a resume keeps its score and never its text', async () => {
  const { session } = await join('has_resume');
  await call('/account/rounds', { rounds: [{ entry: line('cv', { kind: 'resume' }), report: { work: { context: 'my private resume' } } }] }, { session });
  assert.equal((await call('/account/rounds/cv', undefined, { session })).status, 404);
  assert.equal((await call('/account/rounds', undefined, { session })).body.entries.length, 1);
  assert.ok(!JSON.stringify((await db.query('SELECT * FROM rounds')).rows).includes('private resume'));
});

test('the newest 60 reports are kept, the history longer, and all of it goes with the account', async () => {
  const { session } = await join('busy_one');
  const at = (i: number) => new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString();
  await call('/account/rounds', { rounds: Array.from({ length: 70 }, (_, i) => ({ entry: line(`n${i}`, { at: at(i) }), report: { i } })) }, { session });
  assert.equal((await call('/account/rounds', undefined, { session })).body.entries.length, 70);
  assert.deepEqual([(await call('/account/rounds/n9', undefined, { session })).status, (await call('/account/rounds/n10', undefined, { session })).status], [404, 200]);
  const count = async () => Number((await db.query<{ n: string }>("SELECT count(*) AS n FROM rounds r WHERE id LIKE 'n%'")).rows[0]!.n);
  assert.equal(await count(), 70);
  await call('/account/delete', { password }, { session });
  assert.equal(await count(), 0);
});

test('admin: see who joined, block someone, and let them back in', async () => {
  const { session } = await join('trouble_1');
  await join('trouble_2');
  await call('/account/rounds', { rounds: [{ entry: line('t1'), report: null }] }, { session });
  const list = async (query = '') => (await call(`/admin/users${query}`, undefined, boss)).body;
  const found = await list('?search=Trouble');
  assert.deepEqual([found.users.map((u: any) => [u.username, u.rounds, u.blocked]), found.total, found.blocked, found.next], [[['trouble_2', 0, false], ['trouble_1', 1, false]], 2, 0, null]);
  assert.deepEqual(Object.keys(found.users[0]).sort(), ['aiToday', 'blocked', 'id', 'joined', 'rounds', 'username']);
  assert.equal((await list('?search=%25')).total, 0);
  const { id } = found.users[1];
  const block = (blocked: unknown, who: string = id) => call(`/admin/users/${who}/blocked`, { blocked }, boss);
  assert.deepEqual((await block(true)).body, { id, username: 'trouble_1', blocked: true });
  await block(true);
  const blocked = await list('?search=trouble&blocked=true');
  assert.deepEqual([blocked.users.map((u: any) => u.username), blocked.total, blocked.blocked, (await list('?search=trouble')).blocked], [['trouble_1'], 1, 1, 1]);
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
  assert.deepEqual((await call('/account/login', { username: 'trouble_1', password })).body, { error: 'This account is blocked.' });
  assert.equal((await block(false)).body.blocked, false);
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
  const back = (await call('/account/login', { username: 'trouble_1', password })).body.session;
  assert.equal((await call('/account/rounds', undefined, { session: back })).body.entries.length, 1);
  assert.deepEqual([(await block('yes')).status, (await block(true, '999999')).status, (await block(true, 'x')).status], [400, 404, 400]);
  for (const route of ['/admin/users', '/admin/ai-limits']) assert.equal((await call(route, undefined, { session: back })).status, 401);
  assert.equal((await call(`/admin/users/${id}/blocked`, { blocked: true }, { session: 'other' })).status, 403);
});

test('admin: the list of people comes in pages', async () => {
  await db.exec("INSERT INTO users (username, password_hash) SELECT 'page_' || n, 'x' FROM generate_series(1, 150) n");
  const one = (await call('/admin/users?search=page_', undefined, boss)).body;
  const two = (await call(`/admin/users?search=page_&before=${one.next}`, undefined, boss)).body;
  assert.deepEqual([one.users.length, two.users.length, two.next, one.total], [100, 50, null, 150]);
  assert.equal(new Set([...one.users, ...two.users].map((u: any) => u.id)).size, 150);
});

test('AI limits: the app\'s own number until the admin sets one, for the day and for one person', async () => {
  const use = (o: object = { ip: '10.7.0.1' }, appCallsPerDay = 5) => call('/ai/use', { appCallsPerDay }, o).then((r) => r.body);
  const get = () => call('/admin/ai-limits', undefined, boss).then((r) => r.body);
  const set = async (callsPerDay: unknown, callsPerPerson: unknown) => call('/admin/ai-limits', { version: (await get()).version, callsPerDay, callsPerPerson }, { ...boss, method: 'PUT' });
  assert.deepEqual(await get(), { callsPerDay: null, callsPerPerson: null, appCallsPerDay: null, version: 1, usedToday: 0, days: [], people: [], guests: { addresses: 0, calls: 0 } });
  assert.equal((await call('/ai/use', { appCallsPerDay: 5 }, { secret: 'wrong' })).status, 403);
  for (let i = 0; i < 5; i++) assert.deepEqual(await use(), { allowed: true });
  for (let i = 0; i < 3; i++) assert.deepEqual(await use(), { allowed: false, reason: 'day' });
  assert.deepEqual([(await get()).usedToday, (await get()).appCallsPerDay], [5, 5]);

  // Raised by the admin: it works at once, and refused calls were not counted.
  assert.equal((await set(8, null)).body.callsPerDay, 8);
  for (let i = 0; i < 3; i++) assert.deepEqual(await use(), { allowed: true });
  assert.deepEqual(await use(), { allowed: false, reason: 'day' });

  // One person's limit follows the account, not the address.
  await set(1000, 2);
  assert.deepEqual(await use(), { allowed: false, reason: 'person' });
  const { session } = await join('ai_fan');
  for (const ip of ['10.7.1.1', '10.7.1.2']) assert.deepEqual(await use({ session, ip }), { allowed: true });
  assert.deepEqual(await use({ session, ip: '10.7.1.3' }), { allowed: false, reason: 'person' });
  assert.deepEqual(await use({ ip: '10.7.1.3' }), { allowed: true });
  const now = await get();
  assert.deepEqual([now.usedToday, now.days.map((d: any) => d.calls), now.people.map((p: any) => [p.username, p.calls]), now.guests], [11, [11], [['ai_fan', 2]], { addresses: 2, calls: 9 }]);
  assert.equal((await call('/admin/users?search=ai_fan', undefined, boss)).body.users[0].aiToday, 2);
  assert.ok(!JSON.stringify((await db.query('SELECT * FROM ai_use')).rows).includes('10.7'));

  // Many at the same moment never go over.
  await set(16, null);
  const crowd = await Promise.all(Array.from({ length: 20 }, () => use({})));
  assert.equal(crowd.filter((r) => r.allowed).length, 5);
  await set(0, null);
  assert.deepEqual(await use({}), { allowed: false, reason: 'day' });
  await set(null, 0);
  assert.deepEqual(await use({}, 1000), { allowed: false, reason: 'person' });
  assert.deepEqual([(await set(-1, null)).status, (await set(1.5, null)).status, (await call('/admin/ai-limits', { version: 1, callsPerDay: 1, callsPerPerson: 1 }, { ...boss, method: 'PUT' })).status], [400, 400, 409]);
  await migrateDb();
  assert.equal((await get()).callsPerPerson, 0);

  // A new day starts from nothing, and old counts are forgotten.
  await set(null, null);
  await db.exec("UPDATE ai_use SET day = day - 9");
  assert.deepEqual(await use(), { allowed: true });
  assert.equal((await db.query('SELECT 1 FROM ai_use')).rows.length, 2);
});

test('home page: its words come from the database, and staff change them with the same rules as questions', async () => {
  const first = JSON.parse(readFileSync(path.join(seeds, 'pages', 'home.json'), 'utf8'));
  const save = (version: number, body: unknown, o: object = boss) => call('/admin/pages/home', { version, body }, { ...o, method: 'PUT' });
  assert.deepEqual((await call('/pages/home')).body, first);
  assert.equal((await call('/pages/other')).status, 404);
  assert.deepEqual([(await call('/admin/pages/home')).status, (await save(1, first, { session: 'other' })).status], [401, 403]);
  const read = (await call('/admin/pages/home', undefined, boss)).body;
  assert.deepEqual([read.body, read.version], [first, 1]);

  const next = { ...first, hero: { ...first.hero, title: 'Learn more.' }, faq: { ...first.faq, items: [{ ask: 'வணக்கம்?', answer: 'See [coding](/practice/coding).' }] } };
  assert.equal((await save(1, next)).body.version, 2);
  assert.deepEqual((await call('/pages/home')).body, next);
  const late = await save(1, first);
  assert.deepEqual([late.status, late.body.version], [409, 2]);
  const problems = async (change: object) => { const r = await save(2, { ...next, ...change }); return `${r.status} ${r.body.problems}`; };
  assert.match(await problems({ hero: { ...next.hero, title: ' ' } }), /^400 hero\.title/);
  assert.match(await problems({ extra: 1 }), /^400 .*extra/);
  assert.match(await problems({ paths: { ...next.paths, items: [next.paths.items[0], next.paths.items[0]] } }), /^400 .*same kind/);
  for (const to of ['https://evil.example', '//evil.example', 'javascript:alert(1)', 'practice'])
    assert.match(await problems({ faq: { title: 'x', items: [{ ask: 'a', answer: `[b](${to})` }] } }), /^400 faq\.items\.0\.answer/);
  // A challenge that nobody could open is refused: this one is hidden.
  assert.match(await problems({ challenge: { ...next.challenge, kind: 'coding', id: 'refund-pair' } }), /^400 challenge\.id/);
  await migrateDb();
  await seedDb();
  assert.deepEqual((await call('/pages/home')).body, next);
});

test('study guide: it comes from the database, and staff change it under its own rules', async () => {
  const first = JSON.parse(readFileSync(path.join(seeds, 'pages', 'learn.json'), 'utf8'));
  const save = (version: number, body: unknown, o: object = boss) => call('/admin/pages/learn', { version, body }, { ...o, method: 'PUT' });
  assert.deepEqual((await call('/pages/learn')).body, first);
  assert.equal((await save(1, first, { session: 'other' })).status, 403);
  // Every question it names is a starter question.
  const ids = new Set((starter('coding') as { id: string }[]).map((q) => q.id));
  for (const named of [...first.patterns, ...first.paths.flatMap((p: any) => p.steps)]) for (const id of named.questions) assert.ok(ids.has(id), id);
  const next = { ...first, before: [first.before[0]] };
  assert.equal((await save(1, next)).body.version, 2);
  assert.deepEqual((await call('/pages/learn')).body, next);
  assert.equal((await save(1, first)).status, 409);
  const bad = await save(2, { ...next, before: [{ ...next.before[0], url: 'javascript:alert(1)' }] });
  assert.match(`${bad.status} ${bad.body.problems}`, /^400 before\.0\.url/);
  assert.equal((await save(2, first)).body.version, 3);
});

test('admin: a draft nobody saw can be deleted; a question that was ever published, or is a starter, can not', async () => {
  const del = (route: string, o: object = boss) => call(`/admin/questions${route}`, undefined, { ...o, method: 'DELETE' });
  await asBoss('', { kind: 'behavioral', questions: [fresh('behavioral', 'oops'), fresh('behavioral', 'seen')] });
  assert.equal((await del('/behavioral/oops')).status, 400);
  assert.equal((await del('/behavioral/oops?version=1', { session: 'other' })).status, 403);
  assert.deepEqual([(await del('/behavioral/oops?version=9')).status, (await del('/behavioral/nope?version=1')).status], [409, 404]);
  assert.deepEqual((await del('/behavioral/oops?version=1')).body, { deleted: 'oops' });
  assert.equal((await asBoss('/behavioral/oops')).status, 404);
  assert.equal((await asBoss('/behavioral/seen')).body.released, false);
  await asBoss('/behavioral/seen/status', { version: 1, status: 'published' });
  assert.deepEqual([(await asBoss('/behavioral/seen/status', { version: 2, status: 'draft' })).body.released, (await del('/behavioral/seen?version=3')).status], [true, 409]);
  // A starter was in the app from the first day, also when it is a draft now.
  const [talk] = starter('behavioral') as any[];
  const { version } = (await asBoss(`/behavioral/${talk.id}`)).body;
  await asBoss(`/behavioral/${talk.id}/status`, { version, status: 'draft' });
  assert.match((await del(`/behavioral/${talk.id}?version=${version + 1}`)).body.error, /never published/);
  await asBoss(`/behavioral/${talk.id}/status`, { version: version + 1, status: 'published' });
});

test('admin: every change is in the log once with who made it, refused ones are not, and a deleted account leaves no name', async () => {
  const read = async (query = '') => (await call(`/admin/log${query}`, undefined, boss)).body;
  assert.equal((await call('/admin/log', undefined, { session: 'other' })).status, 403);
  await db.exec('DELETE FROM admin_log');
  const as = (session: string) => adminOf({ session });
  await as('editor')('', { kind: 'behavioral', questions: [fresh('behavioral', 'logged')] });
  await as('editor')('', { kind: 'behavioral', questions: [fresh('behavioral', 'logged')] }); // taken
  await asBoss('/behavioral/logged', { version: 1, question: { ...fresh('behavioral', 'logged'), title: 'Two' } }, 'PUT');
  await asBoss('/behavioral/logged', { version: 1, question: fresh('behavioral', 'logged') }, 'PUT'); // too late
  await asBoss('/behavioral/logged/status', { version: 2, status: 'published' });
  await asBoss('/behavioral/logged/status', { version: 3, status: 'hidden' });
  await call('/admin/ai-limits', { version: (await call('/admin/ai-limits', undefined, boss)).body.version, callsPerDay: 7, callsPerPerson: null }, { ...boss, method: 'PUT' });
  const home = (await call('/admin/pages/home', undefined, boss)).body;
  await call('/admin/pages/home', { version: home.version, body: home.body }, { ...boss, method: 'PUT' });
  const { session } = await join('soon_gone');
  const { id } = (await call('/admin/users?search=soon_gone', undefined, boss)).body.users[0];
  for (const blocked of [true, true, false]) await call(`/admin/users/${id}/blocked`, { blocked }, boss);
  const said = ({ staff, action, kind, target }: any) => [staff, action, kind, target].join(' ');
  const { changes, next } = await read();
  assert.deepEqual([changes.map(said).reverse(), next], [[
    'Staff 2 add behavioral logged', 'Test Owner edit behavioral logged', 'Test Owner published behavioral logged', 'Test Owner hidden behavioral logged',
    'Test Owner edit ai-limits ', 'Test Owner edit home ', 'Test Owner block user soon_gone', 'Test Owner unblock user soon_gone',
  ], null]);
  assert.deepEqual([changes[0].details, changes.find((c: any) => c.kind === 'ai-limits').details], [null, { callsPerDay: 7, callsPerPerson: null }]);
  assert.equal((await call('/account/me', undefined, { session })).status, 401);
  const back = (await call('/account/login', { username: 'soon_gone', password })).body.session;
  await call('/account/delete', { password }, { session: back });
  assert.ok(!JSON.stringify([await read(), (await db.query('SELECT * FROM admin_log')).rows]).includes('soon_gone'));
  await db.exec("INSERT INTO admin_log (staff_id, staff, action) SELECT '1', 'x', 'edit' FROM generate_series(1, 100)");
  const one = await read();
  assert.deepEqual([one.changes.length, (await read(`?before=${one.next}`)).changes.length], [100, 8]);
});

test('/ready can be read by the admin pages only, and staging without its own core lets no staff in', async () => {
  const at = 'https://admin.tuneonus.com';
  const ready = (origin?: string) => call('/ready', undefined, { root: true, origin });
  assert.equal((await ready(at)).headers.get('access-control-allow-origin'), at);
  assert.deepEqual([(await ready()).status, (await ready('https://evil.example')).status], [200, 403]);
  const { coreApiUrl } = config;
  const { error } = console;
  console.error = () => {};
  config.coreApiUrl = '';
  assert.equal((await asBoss('')).status, 503);
  config.coreApiUrl = coreApiUrl;
  console.error = error;
});

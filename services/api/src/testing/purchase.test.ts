import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { BASE, createApp } from '../app';
import { config } from '../config';
import { installOnusBuy, ITEM, purchaseState } from '../purchase/onusbuy';
import { openIsolatedDb } from './isolatedDb';

// OnusBuy is a stand-in here: it answers as the real one does, and notes what it was asked.
const SECRET = 'o'.repeat(32);
const env = { DATABASE_ENV: 'staging', ONUSBUY_URL: 'https://tuneonus-api-staging.onrender.com', ONUSBUY_PRODUCT_SECRET: SECRET };
const url = `https://onusbuy-checkout-staging.example.workers.dev/#${'a'.repeat(8)}-aaaa-4aaa-8aaa-${'a'.repeat(12)}.${'b'.repeat(64)}`;
let db: PGlite;
let server: Server;
let visitor = 0;
let asked: { path: string; body: any; init: RequestInit }[] = [];
let orders = new Map<string, Record<string, unknown>>();
let session: () => [number, object] = () => [200, { url }];
let down = false;

const request = (async (address: string, init: RequestInit) => {
  assert.ok(address.startsWith(env.ONUSBUY_URL + '/onusbuy/v1/'));
  const path = address.split('/').pop()!, body = JSON.parse(String(init.body));
  asked.push({ path, body, init });
  if (down) throw new TypeError('network ' + SECRET);
  if (path === 'sessions') { const [status, answer] = session(); return Response.json(answer, { status }); }
  const order = orders.get(body.purchase);
  return order ? Response.json(order) : Response.json({ error: 'not_found' }, { status: 404 });
}) as typeof fetch;
const order = (customer: string, more: object = {}) => orders.set(`ai-${customer}`, {
  id: 'x', provider: 'razorpay', product: 'onusbits', purchase: `ai-${customer}`, customer, sku: ITEM.sku, amount: 100, currency: 'INR',
  payment: 'pay_00000001', paid: true, review: false, refunded: 0, refund_pending: false, ...more,
});

before(async () => {
  console.log = console.warn = () => {};
  config.webSecret = 'test-secret';
  db = await openIsolatedDb();
  server = createApp().listen(0);
});
after(async () => { installOnusBuy({}); server.close(); await db.close(); });
beforeEach(() => {
  asked = []; orders = new Map(); session = () => [200, { url }]; down = false;
  assert.equal(installOnusBuy(env, request), true);
});

async function call(route: string, o: { session?: string; body?: unknown } = {}) {
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}${route}`, {
    method: o.body ? 'POST' : 'GET', body: o.body ? JSON.stringify(o.body) : undefined,
    headers: { 'content-type': 'application/json', 'x-onusbits-web': 'test-secret', 'x-onusbits-client-ip': `10.1.0.${++visitor}`, ...(o.session && { authorization: `Bearer ${o.session}` }) },
  });
  return { status: res.status, body: (await res.json()) as any, cache: res.headers.get('cache-control') };
}
async function someone(username: string) {
  const { session } = (await call('/account/register', { body: { username, password: 'a long enough one' } })).body;
  await call('/account/purchase', { session, body: {} });
  const customer = asked.at(-1)!.body.customer as string;
  asked = [];
  installOnusBuy(env, request); // forgets what it knew
  return { session: session as string, customer };
}

test('it is off unless the whole setup is the staging one', () => {
  const quiet = console.warn; const said: string[] = [];
  console.warn = (line: string) => { said.push(line); };
  try {
    for (const change of [{ DATABASE_ENV: undefined }, { DATABASE_ENV: 'production' }, { ONUSBUY_URL: 'https://api.tuneonus.com' }, { ONUSBUY_URL: env.ONUSBUY_URL + '/' },
      { ONUSBUY_URL: '' }, { ONUSBUY_PRODUCT_SECRET: '' }, { ONUSBUY_PRODUCT_SECRET: 'short' }, { ONUSBUY_PRODUCT_SECRET: SECRET + '\n' }])
      assert.equal(installOnusBuy({ ...env, ...change }, request), false, JSON.stringify(change));
    const web = config.webSecret;
    config.webSecret = SECRET;
    assert.equal(installOnusBuy(env, request), false, 'not the secret of the web server');
    config.webSecret = web;
    assert.equal(installOnusBuy({}, request), false);
  } finally { console.warn = quiet; }
  assert.ok(said.length && said.every((s) => !s.includes(SECRET)));
});

test('while it is off, nothing is offered or sold, and OnusBuy is never asked', async () => {
  const { session } = await someone('off_person');
  installOnusBuy({});
  assert.deepEqual((await call('/account/purchase', { session })).body, { offer: null, state: null });
  assert.equal((await call('/account/purchase', { session, body: {} })).status, 404);
  assert.equal(asked.length, 0);
});

test('buying needs an account, and the request can choose neither customer, item nor price', async () => {
  assert.deepEqual((await call('/account/purchase')).body, { offer: { ...ITEM }, state: null });
  assert.equal((await call('/account/purchase', { body: {} })).status, 401);
  assert.equal((await call('/account/purchase', { session: 'ab'.repeat(32), body: {} })).status, 401);
  assert.equal(asked.length, 0);
  const a = await someone('buyer_a');
  const r = await call('/account/purchase', { session: a.session, body: { customer: 'u1-1', sku: 'other', amount: 1, purchase: 'x' } });
  assert.deepEqual([r.status, r.body, r.cache], [200, { url }, 'no-store']);
  const sent = asked.at(-1)!;
  assert.deepEqual(sent.body, { purchase: `ai-${a.customer}`, customer: a.customer, sku: 'ai-access-test', channel: 'web' });
  assert.equal(new Headers(sent.init.headers).get('authorization'), `Bearer ${SECRET}`);
  assert.equal(sent.init.redirect, 'error');
  assert.match(a.customer, /^u\d+-\d+$/); // no name in it
});

test('each person has their own purchase', async () => {
  const a = await someone('own_a'), b = await someone('own_b');
  assert.notEqual(a.customer, b.customer);
  order(a.customer);
  assert.equal((await call('/account/purchase', { session: a.session })).body.state, 'paid');
  assert.equal((await call('/account/purchase', { session: b.session })).body.state, 'none');
  // An answer about someone or something else opens nothing.
  for (const wrong of [{ customer: b.customer }, { product: 'skillonus' }, { sku: 'staging-test' }, { amount: 1 }, { currency: 'USD' }, { purchase: 'ai-x' }, { paid: 'yes' }]) {
    installOnusBuy(env, request);
    order(a.customer, wrong);
    const r = await call('/account/purchase', { session: a.session });
    assert.equal(r.status, 503, JSON.stringify(wrong));
    assert.equal(r.body.state, undefined);
  }
});

test('failed and refunded payments open nothing, and money without access is said', async () => {
  const { customer } = await someone('states');
  const now = async (more: object) => { order(customer, more); return purchaseState(customer, true); };
  assert.equal(await now({ paid: false, payment: null }), 'none');
  assert.equal(await now({}), 'paid');
  assert.equal(await now({ paid: false, payment: null, refunded: 100 }), 'none');
  assert.equal(await now({ refunded: 100 }), 'none');
  assert.equal(await now({ refunded: 40 }), 'paid');
  assert.equal(await now({ paid: false, payment: null, review: true }), 'review');
});

test('a refund ends the access within a minute, and many AI calls ask only once', async (t) => {
  const { customer } = await someone('refunded');
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  order(customer);
  asked = [];
  assert.deepEqual(await Promise.all(Array.from({ length: 20 }, () => purchaseState(customer))), Array(20).fill('paid'));
  assert.equal(asked.length, 1);
  order(customer, { paid: false, payment: null, refunded: 100 });
  t.mock.timers.tick(61_000);
  assert.equal(await purchaseState(customer), 'none');
});

test('nobody is sent to pay twice', async () => {
  const { session: s, customer } = await someone('twice');
  const buy = async () => (await call('/account/purchase', { session: s, body: {} })).body;
  order(customer);
  asked = [];
  assert.deepEqual(await buy(), { state: 'paid' });
  assert.ok(asked.every((a) => a.path === 'confirmation'));
  order(customer, { paid: false, payment: null, review: true });
  assert.deepEqual(await buy(), { state: 'review' });
  orders.clear();
  for (const status of [409, 410]) {
    session = () => [status, { error: 'x' }];
    assert.deepEqual(await buy(), { state: 'processing' });
  }
  // Paid between the two questions.
  session = () => { order(customer); return [409, { error: 'review_required' }]; };
  assert.deepEqual(await buy(), { state: 'paid' });
});

test('when OnusBuy is away or odd: no access, no checkout, and nothing private in the log', async () => {
  const { session: s, customer } = await someone('outage');
  const quiet = console.warn; const said: string[] = [];
  console.warn = (...line: unknown[]) => { said.push(line.join(' ')); };
  try {
    down = true;
    assert.equal((await call('/account/purchase', { session: s })).status, 503);
    assert.equal((await call('/account/purchase', { session: s, body: {} })).status, 503);
    down = false;
    for (const bad of ['https://evil.example/#' + url.split('#')[1], 'javascript:alert(1)', undefined]) {
      session = () => [200, { url: bad }];
      assert.equal((await call('/account/purchase', { session: s, body: {} })).status, 503);
    }
  } finally { console.warn = quiet; }
  assert.ok(said.length > 0);
  for (const line of said) assert.ok(!line.includes(SECRET) && !line.includes(customer) && !line.includes(s) && !line.includes('http'), line);
});

test('one person can open only so many checkouts', async () => {
  const { session: s } = await someone('eager');
  const all = [];
  for (let i = 0; i < 16; i++) all.push((await call('/account/purchase', { session: s, body: {} })).status);
  assert.ok(all.slice(0, 14).every((x) => x === 200));
  assert.equal(all.at(-1), 429);
});

test('a deleted or signed-out person has nothing', async () => {
  const { session: s, customer } = await someone('leaver');
  order(customer);
  assert.equal((await call('/account/purchase', { session: s })).body.state, 'paid');
  await call('/account/delete', { session: s, body: { password: 'a long enough one' } });
  assert.equal((await call('/account/purchase', { session: s })).body.state, null);
  const again = await someone('leaver'); // the same name, another person
  assert.notEqual(again.customer, customer);
  assert.equal((await call('/account/purchase', { session: again.session })).body.state, 'none');
});

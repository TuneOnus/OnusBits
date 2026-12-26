// Runs the built Worker in workerd, with the settings in wrangler.jsonc, against the real API code. All local.
import assert from "node:assert/strict";
import { fork, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import http from "node:http";

assert.ok(existsSync(".open-next/worker.js"), "Run npm run cf:build first.");
const SECRET = "synthetic-web-secret";
const children = [];
const stop = () => children.forEach((c) => { try { process.kill(-c.pid); } catch {} });
process.on("exit", stop);
const late = setTimeout(() => { console.error("FAIL: took too long"); process.exit(1); }, 90_000);

const api = fork("src/testing/serve.ts", { cwd: "../../services/api", execArgv: ["--import", "tsx"], detached: true, silent: true, env: { ...process.env, WEB_SECRET: SECRET } });
children.push(api);
const [apiPort] = await once(api, "message");

// Stands before the API: notes what arrives, and can answer with a redirect instead.
let redirect = false;
let seen = [];
const front = http.createServer((req, res) => {
  seen.push({ url: req.url, headers: req.headers });
  if (redirect && req.url !== "/elsewhere") return res.writeHead(302, { location: "/elsewhere" }).end();
  req.pipe(http.request({ port: apiPort, host: "127.0.0.1", path: req.url, method: req.method, headers: req.headers }, (r) => {
    res.writeHead(r.statusCode, r.headers);
    r.pipe(res);
  }));
}).listen(0, "127.0.0.1");
await once(front, "listening");

const freePort = async () => {
  const s = http.createServer().listen(0, "127.0.0.1");
  await once(s, "listening");
  const { port } = s.address();
  await new Promise((r) => s.close(r));
  return port;
};
async function worker(secret) {
  const port = await freePort();
  const w = { log: "", at: `http://127.0.0.1:${port}` };
  const child = spawn("node_modules/.bin/wrangler", ["dev", "--local", "--ip", "127.0.0.1", "--port", port, "--inspector-port", await freePort(),
    "--var", `API_URL:http://127.0.0.1:${front.address().port}/onusbits/v1`, "--var", `API_SECRET:${secret}`], { detached: true });
  children.push(child);
  for (const out of [child.stdout, child.stderr]) out.on("data", (d) => (w.log += d));
  while (!w.log.includes("Ready on")) {
    assert.equal(child.exitCode, null, w.log);
    await new Promise((r) => setTimeout(r, 100));
  }
  return w;
}
const [good, broken] = await Promise.all([worker(SECRET), worker("synthetic-broken\nsecret")]);

async function call(w, action, { body, session, headers } = {}) {
  const res = await fetch(`${w.at}/api/account/${action}`, {
    method: body ? "POST" : "GET", body: body && JSON.stringify(body),
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", ...(session && { cookie: `session=${session}` }), ...headers },
  });
  return { status: res.status, body: await res.json(), cookie: res.headers.get("set-cookie") ?? "", cache: res.headers.get("cache-control") };
}
const page = async (w) => (await fetch(`${w.at}/practice/coding/prompt-brackets`)).status;
const fake = "ab".repeat(32);
const person = { username: "synthetic_person", password: "synthetic password one" };
const pass = (what) => console.log("PASS", what);

assert.equal(await page(good), 200);
pass("a question loads from the API");
const phones = await (await fetch(`${good.at}/api/questions`)).json();
assert.ok(phones.questions.some((q) => q.kind === "quick-coding") && !phones.questions.some((q) => q.tests));
pass("phones get the whole list");

seen = [];
const made = await call(good, "register", { body: person });
assert.equal(made.status, 201);
assert.deepEqual([made.body.username, made.body.session, made.cache], [person.username, undefined, "no-store"]);
for (const part of [/HttpOnly/i, /Secure/i, /SameSite=lax/i]) assert.match(made.cookie, part);
assert.equal(seen[0].headers["x-onusbits-web"], SECRET);
const session = made.cookie.match(/session=([a-f0-9]{64})/)[1];
const me = await call(good, "me", { session });
assert.deepEqual([me.status, me.body.username, me.cache], [200, person.username, "no-store"]);
assert.deepEqual((await call(good, "rounds", { session })).body.username, person.username);
pass("sign up, and the session is forwarded, never cached");

assert.equal((await call(good, "register", { body: person })).status, 409);
assert.equal((await call(good, "login", { body: { ...person, password: "wrong" } })).status, 401);
assert.equal((await call(good, "logout", { body: {}, session })).status, 200);
const out = await call(good, "me", { session });
assert.deepEqual([out.status, out.body.username], [200, null]);
const back = await call(good, "login", { body: person });
assert.equal(back.status, 200);
pass("name taken, wrong password, sign out, sign in");

const unknown = await call(good, "me", { session: fake });
assert.deepEqual([unknown.status, unknown.body.username], [200, null]);
assert.match(unknown.cookie, /session=;/);
assert.equal((await call(good, "login", { body: person, headers: { "sec-fetch-site": "cross-site" } })).status, 403);
pass("an unknown session is cleared, and another site is refused");

redirect = true;
seen = [];
const away = await Promise.all([call(good, "me", { session: fake }), call(good, "login", { body: person })]);
redirect = false;
assert.deepEqual(away.map((r) => r.status), [503, 503]);
assert.ok(seen.length === 2 && seen.every((s) => s.url !== "/elsewhere"));
pass("a redirect is an error, and is not followed");

const again = back.cookie.match(/session=([a-f0-9]{64})/)[1];
assert.equal((await call(good, "delete", { body: { password: person.password }, session: again })).status, 200);
assert.equal((await call(good, "login", { body: person })).status, 401);
pass("delete the account");

assert.equal(await page(broken), 200);
seen = [];
assert.deepEqual([(await call(broken, "me", { session: fake })).status, (await call(broken, "register", { body: person })).status], [503, 503]);
assert.equal(seen.length, 0);
assert.match(broken.log, /API_SECRET is not a valid header value/);
pass("a line break inside API_SECRET: questions load, accounts give 503, nothing is sent, the log says why");

for (const w of [good, broken])
  for (const hidden of [SECRET, "synthetic-broken", person.username, person.password, made.body.recovery, session, again, fake])
    assert.ok(!w.log.includes(hidden), "a private value is in the Worker's log");
pass("no secret, name, password, recovery code or session in the logs");
clearTimeout(late);
process.exit(0);

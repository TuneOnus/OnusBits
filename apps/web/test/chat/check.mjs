// The support chat in a real browser, on the built Worker, with the real API code and all of the course in memory, and a
// stand-in for OnusSync (no AI, nothing hosted). First "npm ci" in services/api, and here, as for staging:
//   API_URL=http://127.0.0.1:1/onusbits/v1 npm run cf:build     any address: nothing is asked while building
// Playwright is not one of this app's packages: NODE_PATH must find it. SCREENSHOTS=folder saves pictures,
// AXE_PATH=axe.min.js checks that the chat is accessible.
import assert from "node:assert/strict";
import { fork, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { startOnusSync } from "./onussync-stub.cjs";

const { chromium } = createRequire(import.meta.url)("playwright");
assert.ok(existsSync(".open-next/worker.js"), "Run npm run cf:build first.");
const children = [];
process.on("exit", () => children.forEach((c) => { try { process.kill(-c.pid); } catch {} }));
const late = setTimeout(() => { console.error("FAIL: took too long"); process.exit(1); }, 170_000);
const pass = (what) => console.log("PASS", what);
const SECRET = "synthetic-web-secret";
const APP = "wa_onusbits_test_app_1";

const text = readFileSync("../../services/api/course/course-tracks.json", "utf8");
const LESSONS = JSON.parse(text).stages.reduce((n, s) => n + s.lessons.length, 0);
const file = http.createServer((_q, r) => r.end(text)).listen(0, "127.0.0.1");
await once(file, "listening");
const api = fork("src/testing/serve.ts", { cwd: "../../services/api", execArgv: ["--import", "tsx"], detached: true, silent: true, env: { ...process.env, WEB_SECRET: SECRET, COURSE_URL: `http://127.0.0.1:${file.address().port}/course.json` } });
children.push(api);
const [apiPort] = await once(api, "message");

const freePort = async () => {
  const s = http.createServer().listen(0, "127.0.0.1");
  await once(s, "listening");
  const { port } = s.address();
  await new Promise((r) => s.close(r));
  return port;
};
async function worker(more) {
  const port = await freePort();
  const vars = { API_URL: `http://127.0.0.1:${apiPort}/onusbits/v1`, API_SECRET: SECRET, ...more };
  const w = { log: "", port, at: `http://127.0.0.1:${port}` };
  const child = spawn("node_modules/.bin/wrangler", ["dev", "--local", "--ip", "127.0.0.1", "--port", port, "--inspector-port", await freePort(),
    ...Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`])], { detached: true });
  children.push(child);
  for (const out of [child.stdout, child.stderr]) out.on("data", (d) => (w.log += d));
  while (!w.log.includes("Ready on")) {
    assert.equal(child.exitCode, null, w.log);
    await new Promise((r) => setTimeout(r, 100));
  }
  return w;
}
const syncPort = await freePort();
const on = await worker({ PREVIEW_ONUSSYNC_URL: `http://127.0.0.1:${syncPort}`, PREVIEW_ONUSSYNC_APP_ID: APP, PREVIEW_CHAT_USER: "chat_tester" });
const off = await worker({});
const sync = await startOnusSync(on.at, syncPort);

const password = "synthetic password one";
const register = async (username) => {
  const res = await fetch(`${on.at}/api/account/register`, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7" }, body: JSON.stringify({ username, password }) });
  assert.equal(res.status, 201);
  return res.headers.get("set-cookie").match(/session=([a-f0-9]{64})/)[1];
};
const [tester, other] = [await register("chat_tester"), await register("someone_else")];
const call = (w, path, session, { method = "POST", body = {}, headers = {} } = {}) =>
  fetch(`${w.at}/support-chat/api/v1/web/${path}`, { method, body: method === "POST" ? JSON.stringify(body) : undefined, headers: { ...(method === "POST" && { origin: w.at, "content-type": "application/json" }), ...(session && { cookie: `session=${session}` }), ...headers } });
/** The status at another address of the site, which fetch can't say. */
const as = (w, host, path, session) => new Promise((done) => http.request({ host: "127.0.0.1", port: w.port, path, method: "POST", headers: { host, origin: `https://${host}`, cookie: `session=${session}` } }, (r) => { r.resume(); done(r.statusCode); }).end("{}"));
const lessons = async () => {
  const outline = await (await fetch(`${on.at}/courses/ai-engineering`)).text();
  const ids = new Set([...outline.matchAll(/href="\/courses\/ai-engineering\/([0-9a-z-]+)"/g)].map((m) => m[1]));
  return JSON.parse(text).stages.flatMap((s) => s.lessons).filter((l) => ids.has(l.id)).length;
};
for (const w of [on, off]) assert.equal((await fetch(`${w.at}/practice`)).status, 200, "Build with API_URL set, or the ready-made pages fail.");
assert.equal(await lessons(), LESSONS);
pass(`the course has ${LESSONS} lessons`);

const browser = await chromium.launch();
const errors = [], direct = [], served = [];
const phone = { width: 390, height: 844 };
async function open(session, { lang = "en", size = phone, w = on } = {}) {
  const context = await browser.newContext({ viewport: size, reducedMotion: "reduce" });
  if (session) await context.addCookies([{ name: "session", value: session, url: w.at, httpOnly: true, sameSite: "Lax" }]);
  await context.addInitScript((coach) => localStorage.getItem("onusbits:choices") ?? localStorage.setItem("onusbits:choices", JSON.stringify({ coach, sound: false, company: "" })), lang);
  const p = await context.newPage();
  p.setDefaultTimeout(15_000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => new URL(r.url()).port === String(syncPort) && direct.push(r.url()));
  p.on("response", async (r) => { if (/html|javascript|json|x-component/.test(r.headers()["content-type"] ?? "")) served.push(await r.text().catch(() => "")); });
  return p;
}
const until = async (check) => {
  for (let i = 0; !(await check()); i++) {
    assert.ok(i < 240, `timed out: ${check}`);
    await new Promise((r) => setTimeout(r, 50));
  }
};
const launcher = (p) => p.locator("[data-onussync-launcher]");
const unread = (p) => p.locator("[data-onussync-unread]");
const win = (p) => p.locator("[data-onussync-window]");
const box = (p) => win(p).locator("textarea:enabled");
const startButton = (p) => win(p).getByRole("button", { name: /^(Start a chat|அரட்டையைத் தொடங்கவும்)$/ });
const person = (p) => win(p).getByRole("button", { name: /^(Talk to a person|மனிதரிடம் பேசவும்)$/ });
const back = (p) => win(p).getByRole("button", { name: /^(Back to AI|AI-க்கு திரும்பவும்)$/ });
const minimize = (p) => win(p).getByRole("button", { name: /^(Minimize chat|அரட்டையைச் சிறிதாக்கவும்)$/ });
const say = async (p, words) => { await box(p).fill(words); await box(p).press("Enter"); };
const start = async (p) => { await launcher(p).click(); await startButton(p).click(); await box(p).waitFor(); };
const end = async (p) => {
  await win(p).getByRole("button", { name: /^(Chat options|அரட்டை விருப்பங்கள்)$/ }).click();
  await win(p).getByRole("button", { name: /^(End chat on this device|இந்தச் சாதனத்தில் அரட்டையை முடிக்கவும்)$/ }).click();
  await win(p).waitFor({ state: "hidden" });
};
const stored = (p) => p.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("onussync")));
const sessions = () => sync.calls.filter((c) => c.path === "/sessions").length;
const handoffs = () => sync.calls.filter((c) => c.path.endsWith("/handoff")).length;
const last = () => [...sync.chats.values()].at(-1);
const shot = async (p, name) => { if (process.env.SCREENSHOTS) await p.screenshot({ path: `${process.env.SCREENSHOTS}/${name}.png` }); };
async function fits(p, name) {
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await p.waitForTimeout(100);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflows at ${width}`);
    const { x, width: w } = await win(p).boundingBox();
    assert.ok(x >= 0 && x + w <= width, `${name} is cut at ${width}`);
    if (await box(p).count()) assert.equal(await box(p).evaluate((e) => getComputedStyle(e).fontSize), "16px");
    await shot(p, `${name}-${width}`);
  }
  await p.setViewportSize(phone);
}
async function axe(p, name) {
  if (!process.env.AXE_PATH) return;
  await p.evaluate(readFileSync(process.env.AXE_PATH, "utf8")); // not a script tag: the site's policy stays on
  const found = await p.evaluate(async () => (await axe.run("[data-onussync-floating-chat]", { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]));
  assert.deepEqual(found, [], name);
}

try {
  for (const [name, session, w] of [["guest", undefined, on], ["another account", other, on], ["the test account without the settings", tester, off]]) {
    const p = await open(session, { w });
    const from = served.length;
    await p.goto(`${w.at}/practice`, { waitUntil: "networkidle" });
    await p.waitForTimeout(400);
    assert.equal(await launcher(p).count(), 0, name);
    assert.ok(!served.slice(from).some((t) => t.includes("data-onussync-launcher") || t.includes('"chat":true')), `${name} downloaded the chat`);
    for (const [path, method] of [["sessions", "POST"], ["conversations", "POST"], ["config", "GET"]])
      assert.equal((await call(w, path, session, { method })).status, w === off ? 404 : 403, `${name} ${path}`);
    await p.context().close();
  }
  assert.equal((await call(on, "sessions", tester, { headers: { origin: "https://elsewhere.invalid" } })).status, 403);
  assert.equal((await call(on, "sessions", tester, { headers: { "sec-fetch-site": "cross-site" } })).status, 403);
  assert.equal(await as(on, "bits.tuneonus.com", "/support-chat/api/v1/web/sessions", tester), 404);
  assert.equal(sync.calls.length, 0);
  pass("no chat for guests, other accounts, other websites, the public address, or without the settings");

  const p = await open(tester);
  await p.goto(`${on.at}/practice/coding`);
  await launcher(p).waitFor();
  await p.waitForTimeout(500);
  for (const width of [360, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(await p.locator(".masthead nav").evaluate((n) => n.scrollWidth <= n.clientWidth), `the signed-in menu is cut at ${width}`);
  }
  await launcher(p).click();
  await win(p).getByText("AI answers can be wrong", { exact: false }).waitFor();
  await axe(p, "intro");
  await fits(p, "intro-en");
  await win(p).getByRole("button", { name: "தமிழ்" }).click();
  await win(p).getByText("AI பதில்கள் தவறாக இருக்கலாம்", { exact: false }).waitFor();
  await fits(p, "intro-ta");
  await win(p).getByRole("button", { name: "English" }).click();
  assert.deepEqual([sync.calls.length, await stored(p)], [0, []]);
  pass("before Start nothing is sent or stored, and the notice is there in both languages");

  await startButton(p).click();
  await box(p).waitFor();
  assert.deepEqual([sync.chats.size, sync.aiAnswers], [0, 0]);
  await say(p, "Lesson 1.0.1 does not open");
  await p.getByText("AI answer 1", { exact: true }).waitFor();
  const chat = last();
  assert.deepEqual([handoffs(), sync.aiAnswers], [0, 1]);
  await fits(p, "ai-en");
  pass("Start alone reaches no AI; the first message does");

  const count = chat.messages.length;
  for (const words of ["mail me@example.test", "call +91 98765 43210", "code AB12-CD34-EF56-7890-ABCD"]) {
    await say(p, words);
    await p.locator(".chat-refused").waitFor();
    assert.equal(await box(p).inputValue(), words);
    await box(p).fill("");
  }
  assert.equal(chat.messages.length, count);
  pass("contact details and recovery codes are not sent");

  await person(p).click();
  await back(p).waitFor();
  assert.equal(chat.status, "pending_human");
  await say(p, "Please ask a person");
  await until(() => chat.messages.at(-1).content === "Please ask a person");
  assert.equal(sync.aiAnswers, 1);
  await back(p).click();
  await person(p).waitFor();
  await person(p).click();
  await back(p).waitFor();
  sync.reply(chat, "operator", "A person is looking at it");
  chat.status = "human_active";
  await say(p, "It is the first lesson");
  await p.getByText("A person is looking at it").waitFor();
  await until(async () => !(await back(p).count()));
  assert.deepEqual([await person(p).count(), sync.aiAnswers], [0, 1]);
  await axe(p, "staff");
  await fits(p, "staff-en");
  pass("handoff: waiting, back to the AI, a staff reply, and no AI answer while staff have it");

  const opened = sessions();
  await minimize(p).click();
  assert.ok(await launcher(p).evaluate((e) => e === document.activeElement));
  await p.evaluate(() => (window.same = true));
  await p.locator(".masthead nav").getByRole("link", { name: "Study guide" }).click();
  await p.getByRole("heading", { level: 1, name: "Study guide" }).waitFor();
  sync.reply(chat, "operator", "First reply while minimised");
  sync.reply(chat, "operator", "Second reply while minimised");
  await unread(p).getByText("2", { exact: true }).waitFor();
  assert.equal(await launcher(p).getAttribute("aria-label"), "Open support chat, 2 new");
  await shot(p, "unread-390");
  await launcher(p).click();
  await p.getByText("Second reply while minimised").waitFor();
  assert.equal(await unread(p).count(), 0);
  assert.ok(await p.evaluate(() => window.same));
  assert.equal(sessions(), opened);
  pass("the chat follows from page to page, and the badge counts unseen replies until it is opened");

  await minimize(p).click();
  await p.goto(`${on.at}/practice/coding/prompt-brackets`);
  await p.locator(".room").waitFor();
  await until(async () => (await launcher(p).count()) === 1);
  assert.equal(await launcher(p).isVisible(), false);
  await p.goto(`${on.at}/courses/ai-engineering/1-0-1`);
  await launcher(p).waitFor();
  for (const width of [320, 390, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    const [a, b] = [await launcher(p).boundingBox(), await p.locator(".tutor-open").boundingBox()];
    assert.ok(b.x >= 0 && b.x + b.width <= a.x, `the tutor's button is under the chat's at ${width}`);
    await shot(p, `lesson-${width}`);
  }
  await p.setViewportSize(phone);
  await p.locator(".tutor-open").click();
  await p.locator(".tutor").waitFor();
  assert.equal(await launcher(p).isVisible(), false);
  pass("out of the way in a round, and beside the lesson tutor");

  await p.goto(`${on.at}/practice`);
  await launcher(p).waitFor();
  const before = sync.calls.length;
  await p.waitForTimeout(700);
  assert.equal(sync.calls.length, before);
  await start(p);
  await p.getByText("Second reply while minimised").waitFor();
  assert.deepEqual([sync.chats.size, sessions()], [1, opened]);
  pass("a reload is quiet, and Start opens the same chat");

  await end(p);
  assert.deepEqual([await stored(p), sync.calls.at(-1).path], [[], "/logout"]);
  sync.down = true;
  await launcher(p).click();
  await startButton(p).click();
  assert.equal(await p.locator("[data-onussync-fallback] a").getAttribute("href"), "mailto:support@tuneonus.com");
  sync.down = false;
  await win(p).getByRole("button", { name: "Try again" }).click();
  await box(p).waitFor();
  assert.equal(await p.getByText("A person is looking at it").count(), 0);
  pass("End chat forgets it here; when OnusSync is down there is the email address, and trying again works");

  await say(p, "Before I sign out");
  await until(() => last() !== chat && last().messages.length === 2);
  await minimize(p).click();
  await p.locator(".masthead nav").getByRole("link", { name: "Account" }).click();
  await p.getByRole("button", { name: "Sign out", exact: true }).click();
  await p.getByRole("heading", { name: "Sign in" }).waitFor();
  await until(async () => !(await launcher(p).count()));
  assert.deepEqual(await stored(p), []);
  await p.getByLabel("Username").fill("chat_tester");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await launcher(p).waitFor();
  await start(p);
  assert.equal(await p.getByText("Before I sign out").count(), 0);
  pass("signing out removes the chat and its key; signing in brings the button back");
  const again = (await p.context().cookies()).find((c) => c.name === "session").value;

  const t = await open(again, { lang: "ta" });
  await t.goto(`${on.at}/learn`);
  await start(t);
  await t.getByText(/^AI உதவியாளர் அல்லது எங்கள் குழு/).first().waitFor();
  await say(t, "பாடம் 2 திறக்கவில்லை");
  await t.getByText(/^AI answer/).waitFor();
  await say(t, "me@example.test");
  await t.locator(".chat-refused").getByText("அனுப்பப்படவில்லை", { exact: false }).waitFor();
  await box(t).fill("");
  await person(t).click();
  await back(t).waitFor();
  const asking = last();
  await fits(t, "waiting-ta");
  asking.status = "human_active";
  sync.reply(asking, "operator", "வணக்கம், பார்க்கிறோம்");
  await t.getByText("வணக்கம், பார்க்கிறோம்").waitFor();
  await win(t).getByText("குழு உறுப்பினருடன் இணைக்கப்பட்டுள்ளது").waitFor();
  await axe(t, "Tamil");
  await shot(t, "staff-ta-390");
  await minimize(t).click();
  sync.reply(asking, "operator", "இப்போது முயலவும்");
  await unread(t).getByText("1", { exact: true }).waitFor();
  assert.equal(await launcher(t).getAttribute("aria-label"), "உதவி அரட்டையைத் திறக்கவும், 1 புதியவை");
  // The page's own language buttons change the chat too.
  await t.goto(`${on.at}/learn/start`);
  await launcher(t).waitFor();
  assert.equal(await launcher(t).getAttribute("aria-label"), "உதவி அரட்டையைத் திறக்கவும்");
  await t.locator(".masthead").getByRole("button", { name: "English" }).click();
  await until(async () => (await launcher(t).getAttribute("aria-label")) === "Open support chat");
  pass("Tamil: notice, AI, refusal, handoff, staff reply and badge; the page's language buttons change the chat");

  // A phone's keyboard covers the lower part of the screen, which only visualViewport tells.
  for (const lang of ["en", "ta"]) {
    const k = await open(again, { lang });
    await k.addInitScript(() => {
      const area = Object.assign(new EventTarget(), { height: innerHeight, offsetTop: 0 });
      Object.defineProperty(window, "visualViewport", { value: area });
      window.keyboard = (height, offsetTop) => { Object.assign(area, { height, offsetTop }); area.dispatchEvent(new Event("resize")); };
    });
    await k.goto(`${on.at}/practice`);
    await start(k);
    await box(k).click();
    const size = async () => Object.values(await win(k).boundingBox()).join();
    assert.equal(await size(), "0,0,390,844");
    await k.evaluate(() => window.keyboard(460, 30));
    await until(async () => (await size()) === "0,30,390,460");
    for (const part of [box(k), win(k).getByRole("button", { name: /^(Send|அனுப்பு)$/ }), minimize(k)]) {
      const { y, height } = await part.boundingBox();
      assert.ok(y >= 30 && y + height <= 490, "behind the keyboard");
    }
    await say(k, lang === "ta" ? "விசைப்பலகை சோதனை" : "Typed above the keyboard");
    await until(() => last().messages.some((m) => /விசைப்பலகை|Typed above/.test(m.content)));
    await shot(k, `keyboard-${lang}`);
    await k.evaluate(() => window.keyboard(844, 0));
    await until(async () => (await size()) === "0,0,390,844");
    await k.context().close();
  }
  pass("phone keyboard (simulated): the text box, Send and the header stay visible in English and Tamil");

  sync.peopleOnly = true;
  const answers = sync.aiAnswers;
  const r = await open(again);
  await r.goto(`${on.at}/practice`);
  await start(r);
  await say(r, "Only people here");
  await win(r).getByText("Waiting for a team member…").waitFor();
  sync.reply(last(), "operator", "Hello from staff");
  await r.getByText("Hello from staff").waitFor();
  assert.deepEqual([await person(r).count(), await back(r).count(), sync.aiAnswers], [0, 0, answers]);
  sync.peopleOnly = false;
  pass("an app set to People only: staff answer, and no AI is asked");

  const sent = JSON.stringify(sync.calls);
  for (const secret of [tester, again, other, "chat_tester", "someone_else", SECRET, "203.0.113.7", "me@example.test", "98765", "AB12-CD34"]) assert.ok(!sent.includes(secret), "leaked to OnusSync");
  assert.ok(sync.calls.every((c) => !c.headers.cookie && c.headers.origin === on.at));
  assert.ok(sync.calls.filter((c) => c.path === "/sessions").every((c) => JSON.parse(c.raw).publicAppId === APP));
  assert.deepEqual(direct, []);
  assert.ok(served.length > 100 && !served.some((s) => s.includes(APP) || s.includes(`127.0.0.1:${syncPort}`)));
  for (const w of [on, off]) for (const hidden of [SECRET, APP, tester, again, "chat_tester", "Lesson 1.0.1 does not open"]) assert.ok(!w.log.includes(hidden), "in the Worker's log");
  pass("the browser never reaches OnusSync or sees the app ID; OnusSync gets no account data; the log holds neither");
  assert.equal(await lessons(), LESSONS);
  assert.deepEqual(errors, []);
  pass(`still ${LESSONS} lessons, and no page errors`);
} catch (e) {
  console.error("FAIL", e, errors);
  process.exitCode = 1;
}
await browser.close();
clearTimeout(late);
process.exit();

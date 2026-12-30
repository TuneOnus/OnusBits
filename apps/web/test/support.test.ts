import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET as account } from "@/app/api/account/[action]/route";
import { GET, POST } from "@/app/support-chat/api/v1/web/[...path]/route";
import { chatAt, chatSettings } from "@/config/support";
import { hasPrivateDetails, publicChatId } from "@/features/support/words";

const on = { PREVIEW_ONUSSYNC_URL: "https://onussync-staging.example.test", PREVIEW_ONUSSYNC_APP_ID: "wa_onusbits_test_app_1", PREVIEW_CHAT_USER: "tester" };
const site = "https://onusbits-preview.tuneonus.workers.dev";
const chat = "11111111-1111-4111-8111-111111111111";
let session = 0;
let sent: { url: string; init: RequestInit }[] = [];
let who: Record<string, string> = {};
let api = 200;

beforeEach(() => {
  for (const [k, v] of Object.entries({ ...on, API_URL: "https://api.test/v1", API_SECRET: "s" })) vi.stubEnv(k, v);
  [sent, who, api] = [[], {}, 200];
  vi.stubGlobal("fetch", async (input: string | URL, init: RequestInit = {}) => {
    const url = String(input);
    if (url.startsWith("https://api.test/")) {
      const username = who[new Headers(init.headers).get("authorization")?.slice(7) ?? ""];
      return api !== 200 ? new Response("starting", { status: api }) : username ? Response.json({ username }) : Response.json({ error: "no" }, { status: 401 });
    }
    sent.push({ url, init });
    return Response.json({ app: on.PREVIEW_ONUSSYNC_APP_ID });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const signIn = (username: string) => { const s = (++session).toString(16).padStart(64, "0"); who[s] = username; return s; };
function call(path: string, o: { session?: string; method?: string; body?: unknown; headers?: Record<string, string>; host?: string } = {}) {
  const method = o.method ?? "POST";
  const at = o.host ? `https://${o.host}` : site;
  const req = new NextRequest(`${at}/support-chat/api/v1/web/${path}`, {
    method, body: method === "POST" ? JSON.stringify(o.body ?? {}) : undefined,
    headers: { host: new URL(at).host, ...(method === "POST" && { origin: at }), ...(o.session && { cookie: `session=${o.session}` }), ...o.headers },
  });
  return (method === "POST" ? POST : GET)(req, { params: Promise.resolve({ path: path.split("?")[0].split("/") }) });
}

test("the chat needs all three settings, a staging address, and a preview or local address of this site", () => {
  expect(chatSettings(on)).toEqual({ url: on.PREVIEW_ONUSSYNC_URL, appId: on.PREVIEW_ONUSSYNC_APP_ID, user: "tester" });
  const url = on.PREVIEW_ONUSSYNC_URL;
  for (const wrong of [
    ...Object.keys(on).map((k) => ({ [k]: "" })),
    ...["https://api.onussync.com", "https://notstaging.example.test", "http://onussync-staging.example.test", `${url}/`, `${url}?k=x`, "https://user@onussync-staging.example.test"].map((u) => ({ PREVIEW_ONUSSYNC_URL: u })),
    ...["sk_not_a_public_web_app", "wa_short"].map((a) => ({ PREVIEW_ONUSSYNC_APP_ID: a })),
    ...["Tester", "a b c d", "me@example.test"].map((u) => ({ PREVIEW_CHAT_USER: u })),
  ]) expect(chatSettings({ ...on, ...wrong }), JSON.stringify(wrong)).toBeNull();
  for (const host of ["onusbits-preview.tuneonus.workers.dev", "localhost:3000", "127.0.0.1:8787"]) expect(chatAt(host), host).not.toBeNull();
  for (const host of [null, "bits.tuneonus.com", "workers.dev.example.test", "localhost.example.test"]) expect(chatAt(host), String(host)).toBeNull();
});

test("guests, other accounts and other websites are refused, and OnusSync hears nothing", async () => {
  const tester = signIn("tester");
  const other = signIn("someone");
  for (const s of [undefined, other, "f".repeat(64)])
    for (const [path, method] of [["sessions", "POST"], ["conversations", "POST"], ["config", "GET"]]) expect((await call(path, { session: s, method })).status).toBe(403);
  expect((await call("sessions", { session: tester, headers: { origin: "https://elsewhere.test" } })).status).toBe(403);
  expect((await call("sessions", { session: tester, headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
  for (const path of ["admin", "conversations/x/messages", `conversations/${chat}/delete`]) expect((await call(path, { session: tester })).status).toBe(404);
  expect((await call("sessions", { session: tester, host: "bits.tuneonus.com" })).status).toBe(404);
  api = 502;
  expect((await call("sessions", { session: signIn("tester") })).status).toBe(503);
  api = 200;
  vi.stubEnv("PREVIEW_CHAT_USER", "");
  expect((await call("sessions", { session: tester })).status).toBe(404);
  expect(sent).toEqual([]);
});

test("the test account's calls are passed on without its cookie, and the app ID never comes back", async () => {
  const tester = signIn("tester");
  const res = await call("sessions", { session: tester, body: { publicAppId: publicChatId }, headers: { "idempotency-key": "k", "x-forwarded-for": "203.0.113.7" } });
  expect([res.status, await res.json(), res.headers.get("cache-control")]).toEqual([200, { app: publicChatId }, "no-store"]);
  const [{ url, init }] = sent;
  expect(url).toBe(`${on.PREVIEW_ONUSSYNC_URL}/api/v1/web/sessions`);
  expect(JSON.parse(String(init.body))).toEqual({ publicAppId: on.PREVIEW_ONUSSYNC_APP_ID });
  expect(Object.fromEntries(init.headers as Headers)).toEqual({ accept: "application/json", "content-type": "application/json", origin: site, "idempotency-key": "k" });
  await call("config?publicAppId=x", { session: tester, method: "GET" });
  expect(sent[1].url).toBe(`${on.PREVIEW_ONUSSYNC_URL}/api/v1/web/config?publicAppId=${on.PREVIEW_ONUSSYNC_APP_ID}`);
});

test("contact, payment and recovery details are stopped here too, ordinary questions are not", async () => {
  const tester = signIn("tester");
  const no = ["me@example.test", "pay name@okbank", "+91 98765 43210", "4111-1111-1111-1111", "௯௮௭௬௫௪௩௨௧௦", "AB12-CD34-EF56-7890-ABCD"];
  for (const content of no) {
    expect(hasPrivateDetails(content), content).toBe(true);
    expect((await call(`conversations/${chat}/messages`, { session: tester, body: { content } })).status).toBe(400);
  }
  expect(sent).toEqual([]);
  for (const text of ["Lesson 1.2.3 does not open", "nums = [1,2,3,4,5,6,7,8,9,10]", "Scored 72/100 on 30-12-2026", "பாடம் 2 திறக்கவில்லை", "report 3f9a1c52-7be4-4d0e-9a6b-c81e5f20d7ab"]) expect(hasPrivateDetails(text), text).toBe(false);
});

test("only the test account is told that it has the chat", async () => {
  const me = async (s?: string, host = new URL(site).host) =>
    (await account(new NextRequest(`https://${host}/api/account/me`, { headers: { host, ...(s && { cookie: `session=${s}` }) } }), { params: Promise.resolve({ action: "me" }) })).json();
  expect(await me(signIn("tester"))).toEqual({ enabled: true, username: "tester", chat: true });
  expect(await me(signIn("someone"))).toEqual({ enabled: true, username: "someone" });
  expect(await me()).toEqual({ enabled: true, username: null });
  expect(await me(signIn("tester"), "bits.tuneonus.com")).toEqual({ enabled: true, username: "tester" });
});

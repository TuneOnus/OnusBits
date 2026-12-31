import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { GET, POST } from "@/app/api/account/[action]/route";
import { GET as list, POST as save } from "@/app/api/account/rounds/route";
import { GET as one } from "@/app/api/account/rounds/[id]/route";
import { POST as interviewer } from "@/app/api/interviewer/route";
import { available, getQuestion, getTopics } from "@/features/questions/server";
import { starter } from "@/features/questions/starter";

vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));

// A stand-in for the OnusBits API.
let server: Server;
let seen: { url?: string; headers: any; body: string }[] = [];
let replies: Record<string, [number, object]> = {};
beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      seen.push({ url: req.url, headers: req.headers, body });
      const [status, answer] = replies[req.url!.replace("/onusbits/v1", "")] ?? [404, { error: "Not found." }];
      res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(answer));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
});
afterAll(() => server.close());
beforeEach(() => {
  seen = [];
  replies = {};
  vi.stubEnv("API_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}/onusbits/v1/`);
  vi.stubEnv("API_SECRET", "between-us");
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const request = (init: { body?: object; headers?: Record<string, string> } = {}) =>
  new NextRequest("http://app.test/x", {
    method: init.body ? "POST" : "GET", body: init.body && JSON.stringify(init.body),
    headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1", ...init.headers },
  });
const at = (action: string) => ({ params: Promise.resolve({ action }) });
const session = "ab".repeat(32);

test("without an API address: starter questions, and no accounts", async () => {
  vi.stubEnv("API_URL", "");
  expect((await getTopics()).coding).toHaveLength(starter.coding.length);
  expect(Object.keys((await getTopics()).coding[0])).toHaveLength(6);
  expect((await getQuestion("coding", "context-window"))?.solution.python).toContain("def ");
  expect(await getQuestion("toString", "x")).toBeNull();
  expect(await (await GET(request(), at("me"))).json()).toEqual({ enabled: false, username: null });
  expect((await POST(request({ body: {} }), at("login"))).status).toBe(404);
  expect(seen).toHaveLength(0);
});

test("with one, only the database's questions exist", async () => {
  const mine = { ...starter.coding[0], id: "brand-new", title: "Brand new" };
  replies = { "/questions": [200, { questions: [{ kind: "coding", ...mine }] }], "/questions/coding/brand-new": [200, mine] };
  const topics = await getTopics();
  expect([Object.keys(topics), topics.coding.map((t) => t.title)]).toEqual([["coding"], ["Brand new"]]);
  expect(await getQuestion("coding", "brand-new")).toEqual(mine);
  expect(await getQuestion("coding", "context-window")).toBeNull();
});

test("a round on a question from the database works, and an outage is said plainly", async () => {
  replies["/questions/tech-talk/fresh"] = [200, { ...starter["tech-talk"][0], id: "fresh" }];
  const work = { questions: starter["tech-talk"][0].pool.slice(0, 1), at: 0, answers: [], answered: 0, context: "" };
  const body = { kind: "tech-talk", topicId: "fresh", coach: "en", company: "", mode: "interview", turns: [], stage: "talk", work };
  expect(await (await interviewer(request({ body }))).json()).toMatchObject({ say: expect.stringContaining("Hello, welcome") });
  replies["/questions/tech-talk/fresh"] = [500, { error: "x" }];
  const res = await interviewer(request({ body }));
  expect([res.status, (await res.json()).error]).toEqual([503, "The question couldn't be loaded just now. Try again in a minute."]);
});

test("signing in puts the session in a cookie the page can't read, and passes the visitor's address on", async () => {
  replies["/account/login"] = [200, { session, username: "kavin" }];
  const res = await POST(request({ body: { username: "kavin", password: "p" } }), at("login"));
  expect(await res.json()).toEqual({ username: "kavin" });
  expect(res.headers.get("set-cookie")).toMatch(new RegExp(`^session=${session};.*HttpOnly; SameSite=lax`, "i"));
  expect(seen[0].headers).toMatchObject({ "x-onusbits-web": "between-us", "x-onusbits-client-ip": "203.0.113.7" });
  expect(JSON.parse(seen[0].body)).toEqual({ username: "kavin", password: "p" });
});

test("the cookie comes back as the session, and is dropped on sign-out or when it is no longer good", async () => {
  const headers = { cookie: `session=${session}` };
  replies = { "/account/me": [200, { username: "kavin" }], "/account/logout": [200, { ok: true }] };
  expect(await (await GET(request({ headers }), at("me"))).json()).toEqual({ enabled: true, username: "kavin" });
  expect(seen[0].headers.authorization).toBe(`Bearer ${session}`);
  expect((await POST(request({ body: {}, headers }), at("logout"))).headers.get("set-cookie")).toMatch(/^session=;/);
  replies["/account/me"] = [401, { error: "Sign in first." }];
  const gone = await GET(request({ headers }), at("me"));
  expect([await gone.json(), gone.headers.get("set-cookie")]).toEqual([{ enabled: true, username: null }, expect.stringMatching(/^session=;/)]);
});

test("refusals are passed on; other sites, unknown steps and an outage are refused", async () => {
  replies["/account/login"] = [401, { error: "That username and password do not match." }];
  const wrong = await POST(request({ body: {} }), at("login"));
  expect([wrong.status, await wrong.json(), wrong.headers.get("set-cookie")]).toEqual([401, { error: "That username and password do not match." }, null]);
  expect((await POST(request({ body: {}, headers: { "sec-fetch-site": "cross-site" } }), at("login"))).status).toBe(403);
  expect((await POST(request({ body: {} }), at("me"))).status).toBe(404);
  vi.stubEnv("API_URL", "http://127.0.0.1:1");
  expect((await POST(request({ body: {} }), at("login"))).status).toBe(503);
});

test("while the server starts, one request at a time waits for it, and only a real outage is told", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  try {
    const asked = (path: string) => seen.filter((r) => r.url?.endsWith(path)).length;
    // Pauses go by at once; the replies themselves are real.
    const settle = async <T>(p: Promise<T>) => {
      let open = true;
      void p.finally(() => (open = false));
      while (open) { await vi.advanceTimersByTimeAsync(1_000); await new Promise((r) => setImmediate(r)); }
      return p;
    };
    replies["/questions"] = [429, {}]; // a sleeping free server
    const topics = available(getTopics());
    while (asked("/questions") < 3) { await vi.advanceTimersByTimeAsync(1_000); await new Promise((r) => setImmediate(r)); }
    replies["/questions"] = [200, { questions: [] }];
    expect(await settle(topics)).toEqual({});

    replies["/questions/coding/context-window"] = [503, {}]; // never comes back, and the starter question is not shown instead
    expect(await settle(available(getQuestion("coding", "context-window")))).toBeUndefined();
    expect(asked("/questions/coding/context-window")).toBeLessThanOrEqual(18);

    replies["/questions/coding/refund-pair"] = [500, {}]; // an error of the API itself: one more try
    expect(await settle(available(getQuestion("coding", "refund-pair")))).toBeUndefined();
    expect(asked("/questions/coding/refund-pair")).toBe(2);

    delete replies["/questions/coding/context-window"];
    expect(await settle(available(getQuestion("coding", "context-window")))).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test("rounds are read and saved for the signed-in person only", async () => {
  const headers = { cookie: `session=${session}` };
  replies["/account/rounds"] = [200, { username: "kavin", entries: [] }];
  replies["/account/rounds/a%2Fb"] = [200, { id: "a/b" }];
  expect(await (await list(request({ headers }))).json()).toEqual({ username: "kavin", entries: [] });
  expect(await (await one(request({ headers }), { params: Promise.resolve({ id: "a/b" }) })).json()).toEqual({ id: "a/b" });
  const long = { rounds: [{ report: "அ".repeat(5_000) }] };
  expect((await save(request({ headers, body: long }))).status).toBe(200);
  expect(JSON.parse(seen.at(-1)!.body)).toEqual(long);
  expect(seen.every((r) => r.headers.authorization === `Bearer ${session}`)).toBe(true);
  seen = [];
  expect(await (await list(request())).json()).toEqual({ username: null, entries: [] });
  expect((await save(request({ body: {} }))).status).toBe(401);
  expect((await save(request({ headers: { ...headers, "sec-fetch-site": "cross-site" }, body: {} }))).status).toBe(403);
  expect(seen).toHaveLength(0);
  replies["/account/rounds"] = [401, { error: "Sign in first." }];
  expect(await (await list(request({ headers }))).json()).toEqual({ username: null, entries: [] });
});

test("a secret with a line break inside: nothing is sent, and the log names the setting, not its value", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("API_SECRET", "synthetic-private\nmarker");
  try {
    expect((await POST(request({ body: {} }), at("register"))).status).toBe(503);
    expect(seen).toHaveLength(0);
    expect(log.mock.calls).toEqual([[expect.stringContaining("API_SECRET is not a valid header value")]]);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/synthetic|marker/);
  } finally {
    log.mockRestore();
  }
});

test("account diagnostics distinguish transport and non-JSON failures without logging secrets", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fetchMock = vi.spyOn(globalThis, "fetch");
  try {
    // The exception text, request and upstream body contain synthetic sensitive markers.
    fetchMock.mockRejectedValueOnce(new TypeError("synthetic-private-marker https://hidden.invalid/?token=private"));
    const transport = await POST(request({ body: { username: "synthetic-private-marker", password: "synthetic-private-marker" } }), at("register"));
    expect(transport.status).toBe(503);
    expect(log.mock.calls).toEqual([["OnusBits account upstream fetch failed", { category: "TypeError" }]]);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "error", cache: "no-store" });
    log.mockClear();
    fetchMock.mockResolvedValueOnce(new Response("<html>synthetic-private-marker</html>", {
      status: 502, headers: { "content-type": "text/html; charset=utf-8" },
    }));
    expect((await POST(request({ body: {} }), at("register"))).status).toBe(503);
    fetchMock.mockResolvedValueOnce(new Response("synthetic-private-marker", {
      status: 502, headers: { "content-type": "text/html; charset=utf-8" },
    }));
    expect((await GET(request({ headers: { cookie: `session=${session}` } }), at("me"))).status).toBe(503);
    expect(log.mock.calls).toEqual([
      ["OnusBits account upstream response unusable", { status: 502, content: "html" }],
      ["OnusBits account upstream response unusable", { status: 502, content: "html" }],
    ]);
    log.mockClear();
    fetchMock.mockResolvedValueOnce(Response.json({ error: "That username is taken." }, { status: 409 }));
    const taken = await POST(request({ body: {} }), at("register"));
    expect([taken.status, await taken.json(), log.mock.calls]).toEqual([409, { error: "That username is taken." }, []]);
  } finally {
    fetchMock.mockRestore();
    log.mockRestore();
  }
});

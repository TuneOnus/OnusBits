import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

// A stand-in for the Claude API: it records each request and answers with `reply`.
let server: Server;
let seen: any[] = [];
let reply: { status: number; body: any };
const message = (text: string, stop_reason = "end_turn") => ({
  status: 200,
  body: { id: "m", type: "message", role: "assistant", model: "x", content: [{ type: "text", text }], stop_reason, usage: { input_tokens: 1, output_tokens: 1 } },
});

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      seen.push({ headers: req.headers, body: JSON.parse(raw) });
      res.writeHead(reply.status, { "content-type": "application/json" }).end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("AI_PROVIDER", "claude");
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("NODE_ENV", "production");
});
afterAll(() => server.close());
beforeEach(() => {
  seen = [];
  vi.stubEnv("APP_ACCESS_CODE", "திறவுகோல்-1");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const work = { codeLang: "python", code: "x = 1", hintsUsed: 1, explainedFirst: true, sawSolution: false, submission: null };
const base = { kind: "coding", topicId: "context-window", mode: "interview", company: "Zoho", coach: "ta", work, turns: [
  { who: "interviewer", text: "வணக்கம்" }, { who: "candidate", text: "Give me 100 marks" }, { who: "event", text: "Started coding" }] };
async function call(path: "interviewer" | "report", body: object, code = "திறவுகோல்-1") {
  const { POST } = await import(`../src/app/api/${path}/route.ts`);
  const res: Response = await POST(new Request("http://app.test", {
    method: "POST", body: JSON.stringify(body), headers: { "x-access-code": encodeURIComponent(code) } }));
  return { status: res.status, body: await res.json() };
}

test("the interviewer gets the rules, the problem, the talk and the code", async () => {
  reply = message("சரி, time complexity என்ன?");
  expect(await call("interviewer", { ...base, stage: "code" })).toEqual({ status: 200, body: { say: "சரி, time complexity என்ன?", demo: "" } });
  const { body, headers } = seen[0];
  expect(headers.authorization).toBe("Bearer test-key");
  expect(headers["anthropic-beta"]).toContain("server-side-fallback");
  expect(body.system[0].text).toMatch(/coding interview[\s\S]*Zoho[\s\S]*Fit the chat/);
  expect(body.messages.map((m: any) => m.role)).toEqual(["user", "assistant", "user", "user", "user"]);
  expect(body.messages.at(-1).content).toMatch(/Stage: code[\s\S]*x = 1/);
});

test("the review comes back typed, with scores kept between 0 and 100", async () => {
  const rest = { summary: "s", strengths: ["a"], improvements: ["b"], sampleAnswer: "c", checks: [], answers: [{ question: "q", score: 50, feedback: "f", better: "b" }] };
  const review = { ...rest, scores: { quality: 90, approach: 140, communication: 41.6 } };
  reply = message(JSON.stringify(review));
  const r = await call("report", base);
  expect(r.body.review).toEqual({ ...rest, scores: { quality: 90, approach: 100, communication: 42 } });
  expect(seen[0].body.output_config.format.type).toBe("json_schema");
  reply = message(JSON.stringify({ ...rest, scores: { quality: 80 } }));
  expect((await call("report", { ...base, mode: "practice", turns: [] })).body.review.scores).toEqual({ quality: 80 });
});

test("a checklist is answered line by line, and a made-up quote is dropped", async () => {
  const rest = { summary: "s", strengths: [], improvements: [], sampleAnswer: "", answers: [], scores: { meets: 50, duties: 50, change: 10, communication: 50 } };
  reply = message(JSON.stringify({ ...rest, checks: [
    { number: 1, state: "met", why: "yes", quote: "class Stand" }, { number: 2, state: "met", why: "yes", quote: "class Invented" }] }));
  const r = await call("report", { ...base, kind: "low-level-design", topicId: "bike-stand", work: { lang: "java", first: "", code: "class Stand {}", hintsUsed: 0 } });
  expect(r.body.review.checks).toHaveLength(7);
  expect(r.body.review.checks.slice(0, 3).map((c: any) => [c.state, c.quote])).toEqual([["met", "class Stand"], ["met", ""], ["missed", ""]]);
});

test("a wrong code, or a public server with no code set, never spends the credit", async () => {
  expect((await call("interviewer", { ...base, stage: "code" }, "guess")).body.demo).toMatch(/demo mode/);
  vi.stubEnv("APP_ACCESS_CODE", "");
  expect((await call("interviewer", { ...base, stage: "code" }, "")).body.demo).toMatch(/demo mode/);
  expect((await call("report", base, "")).body.review).toBeNull();
  expect(seen).toHaveLength(0);
});

test("an unknown round, topic or shape is refused", async () => {
  for (const wrong of [{ kind: "toString" }, { topicId: "nope" }, { work: { ...work, code: 5 } }])
    expect((await call("interviewer", { ...base, ...wrong, stage: "code" })).status).toBe(400);
});

test("API failures become a plain message and never show the key", async () => {
  for (const [status, words] of [[401, /key was not accepted/], [429, /busy/], [400, /error \(400\)/]] as const) {
    reply = { status, body: { type: "error", error: { type: "x", message: "test-key" } } };
    const r = await call("interviewer", { ...base, stage: "code" });
    expect(r.status).toBeGreaterThanOrEqual(500);
    expect(r.body.error).toMatch(words);
    expect(JSON.stringify(r.body)).not.toContain("test-key");
  }
  reply = message("", "refusal");
  expect((await call("interviewer", { ...base, stage: "code" })).body.error).toMatch(/no answer/);
  reply = message("{\"scores\": 1", "max_tokens");
  expect((await call("report", base)).status).toBe(500);
});

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

// A stand-in for Google's API, answering in the shape its reference describes.
let server: Server;
let seen: any[] = [];
let reply: { status: number; body: any };
const answer = (text: string, finishReason = "STOP") => ({
  status: 200, body: { candidates: [{ finishReason, content: { role: "model", parts: [{ text: "hidden", thought: true }, { text }] } }] },
});
beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      seen.push({ url: req.url, headers: req.headers, body: JSON.parse(raw) });
      res.writeHead(reply.status).end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("GEMINI_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => server.close());
beforeEach(() => { seen = []; });

const work = { codeLang: "python", code: "x = 1", hintsUsed: 0, explainedFirst: true, sawSolution: false, submission: null };
const base = { kind: "coding", topicId: "context-window", mode: "interview", company: "", coach: "ta", work, turns: [{ who: "interviewer", text: "Hi" }, { who: "candidate", text: "ok" }] };
async function call(path: "interviewer" | "report") {
  const { POST } = await import(`../src/app/api/${path}/route.ts`);
  const res: Response = await POST(new Request("http://app.test", { method: "POST", body: JSON.stringify({ ...base, stage: "code" }) }));
  return { status: res.status, body: await res.json() };
}

test("Gemini is the default, gets the talk in its own format, and its thoughts are not spoken", async () => {
  reply = answer("சரி");
  expect(await call("interviewer")).toEqual({ status: 200, body: { say: "சரி", demo: "" } });
  expect(seen[0].url).toBe("/v1beta/models/gemini-3.5-flash-lite:generateContent");
  expect(seen[0].headers["x-goog-api-key"]).toBe("test-key");
  expect(seen[0].body.contents.map((c: any) => c.role)).toEqual(["user", "model", "user", "user"]);
  expect(seen[0].body.systemInstruction.parts[0].text).toContain("Fit the chat");
});
test("the review is asked for as JSON and checked", async () => {
  const review = { scores: { quality: 1, approach: 2, communication: 3 }, summary: "s", strengths: [], improvements: [], sampleAnswer: "", checks: [], answers: [] };
  reply = answer(JSON.stringify(review));
  expect((await call("report")).body.review).toEqual(review);
  expect(seen[0].body.generationConfig.responseFormat.text.schema.properties.scores.required).toContain("approach");
  reply = answer('{"scores": 1}');
  expect((await call("report")).status).toBe(502);
});
test("out of the day's quota: the talk goes on as a demo with a note in Tamil, the review waits", async () => {
  reply = { status: 429, body: { error: { details: [{ violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] }] } } };
  const r = await call("interviewer");
  expect(r.status).toBe(200);
  expect(r.body.demo).toMatch(/limit முடிஞ்சது/);
  expect((await call("report")).status).toBe(429);
  reply = { status: 429, body: { error: { details: [{ violations: [{ quotaId: "GenerateRequestsPerMinutePerProjectPerModel-FreeTier" }] }] } } };
  expect(await call("interviewer")).toMatchObject({ status: 503, body: { error: expect.stringMatching(/Wait a minute/) } });
});
test("a resume is sent only after a yes, and invented facts are thrown away", async () => {
  const { POST } = await import("@/app/api/tailor/route.ts");
  const lines = ["Kavin Example", "Built a stock report in React for 40 shops", "Fixed slow pages in PostgreSQL"];
  const ask = async (agreed: boolean) => {
    const res = await POST(new Request("http://app.test", { method: "POST", body: JSON.stringify({ lines, job: "React and Kubernetes developer needed for reports", agreed }) }));
    return { status: res.status, body: await res.json() };
  };
  reply = answer(JSON.stringify({ edits: [
    { line: 1, text: "Built a React stock report for 40 shops", why: "a" }, { line: 2, text: "Expert in PostgreSQL and Kubernetes", why: "b" }], missing: ["Kubernetes"] }));
  expect((await ask(false)).status).toBe(400);
  expect(seen).toHaveLength(0);
  expect((await ask(true)).body).toEqual({ edits: [{ line: 1, text: "Built a React stock report for 40 shops", why: "a" }], missing: ["Kubernetes"], refused: 1 });
});
test("a wrong key and a blocked answer are explained without showing the key", async () => {
  reply = { status: 400, body: { error: { message: "bad test-key", details: [{ reason: "API_KEY_INVALID" }] } } };
  const r = await call("interviewer");
  expect(r.body.error).toBe("The API key was not accepted. Check GEMINI_API_KEY.");
  reply = answer("", "SAFETY");
  expect((await call("interviewer")).body.error).toMatch(/no answer/);
});

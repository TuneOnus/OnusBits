import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { addressOf } from "@/shared/server/address";
import { z } from "zod";

// A stand-in for the OnusBits API, which decides whether one more AI call may be made.
let server: Server;
let seen: any[] = [];
let reply: [number, object] = [200, { allowed: true }];
beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      seen.push({ url: req.url, headers: req.headers, body: JSON.parse(raw) });
      res.writeHead(reply[0], { "content-type": "application/json" }).end(JSON.stringify(reply[1]));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
});
afterAll(() => server.close());
beforeEach(() => {
  vi.resetModules();
  seen = [];
  reply = [200, { allowed: true }];
  vi.stubEnv("API_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}/onusbits/v1`);
  vi.stubEnv("API_SECRET", "between-us");
  vi.stubEnv("AI_CALLS_PER_DAY", "2");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const session = "ab".repeat(32);
async function talk(mayUseAi = true) {
  const { answer } = await import("@/shared/server/http");
  const req = new Request("http://app.test/x", { method: "POST", body: "{}", headers: { "x-forwarded-for": "203.0.113.7", cookie: `a=1; session=${session}` } });
  const res = await answer(req, z.object({}), () => ({}), async () => mayUseAi, {
    demo: () => ({ from: "demo" }), ai: async () => ({ from: "ai" }), whenOut: (_i, _x, note) => ({ from: "script", note }),
  });
  return res.json();
}

test("each AI call is counted for the person who makes it, and demo answers are not", async () => {
  expect(await talk()).toEqual({ from: "ai" });
  expect(seen).toMatchObject([{ url: "/onusbits/v1/ai/use", body: { appCallsPerDay: 2 },
    headers: { authorization: `Bearer ${session}`, "x-onusbits-web": "between-us", "x-onusbits-client-ip": "203.0.113.7" } }]);
  await talk(false);
  expect(seen).toHaveLength(1);
});

test("the admin's limits win over the app's own, and each is said plainly", async () => {
  for (let i = 0; i < 4; i++) expect(await talk()).toEqual({ from: "ai" });
  reply = [200, { allowed: false, reason: "day" }];
  expect(await talk()).toEqual({ from: "script", note: expect.stringContaining("Today's AI limit is used up") });
  reply = [200, { allowed: false, reason: "person" }];
  expect(await talk()).toEqual({ from: "script", note: expect.stringContaining("Your AI limit for today is used up") });
});

test("when the admin's limits can't be read, no AI call is made and the round goes on with the script", async () => {
  for (const setUp of [() => { reply = [500, {}]; }, () => { reply = [404, { error: "Not found." }]; }, () => vi.stubEnv("API_URL", "http://127.0.0.1:1")]) {
    setUp();
    expect(await talk()).toEqual({ from: "script", note: expect.stringContaining("can't be checked just now") });
  }
});
test("an app without the API keeps its own daily limit", async () => {
  vi.stubEnv("API_URL", "");
  expect([await talk(), await talk()]).toEqual([{ from: "ai" }, { from: "ai" }]);
  expect(await talk()).toEqual({ from: "script", note: expect.stringContaining("Today's AI limit is used up") });
});

test("the visitor's address: on Cloudflare, only the header it sets itself counts", () => {
  const headers = { "x-forwarded-for": "198.51.100.1, 203.0.113.7", "cf-connecting-ip": "203.0.113.7" };
  const req = new Request("http://app.test/x", { headers });
  expect(addressOf(req)).toBe("198.51.100.1");
  vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
  try {
    expect(addressOf(req)).toBe("203.0.113.7");
  } finally {
    vi.unstubAllGlobals();
  }
});

test("AI_CALLS_PER_DAY=0 turns the AI off, and an empty one means the default", async () => {
  vi.stubEnv("API_URL", "");
  vi.stubEnv("AI_CALLS_PER_DAY", "0");
  expect(await talk()).toMatchObject({ from: "script" });
  for (const [given, limit] of [["", 450], ["many", 450], [" 7 ", 7]] as const) {
    vi.resetModules();
    vi.stubEnv("AI_CALLS_PER_DAY", given);
    expect((await import("@/config/ai")).ai.callsPerDay).toBe(limit);
  }
});

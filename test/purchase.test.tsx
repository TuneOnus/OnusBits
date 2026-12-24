// @vitest-environment jsdom
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AccessNotice } from "../features/access";

const session = "ab".repeat(32);
type Reply = [number, unknown] | Error;
let api: Record<string, Reply> = {};
let asked: { path: string; init: RequestInit }[] = [];

// The web server, with the OnusBits API as a stand-in.
beforeEach(() => {
  vi.resetModules();
  asked = [];
  api = { "/account/purchase": [200, { offer: { title: "AI interviewer", amount: 100 }, state: "none" }] };
  vi.stubEnv("API_URL", "http://api.test/v1");
  vi.stubEnv("API_SECRET", "between-us");
  vi.stubEnv("GEMINI_API_KEY", "a-key");
  vi.stubEnv("APP_ACCESS_CODE", "owner-code");
  vi.stubEnv("NODE_ENV", "production");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = url.replace("http://api.test/v1", "");
    asked.push({ path, init });
    const r = api[path];
    if (r instanceof Error) throw r;
    return Response.json(r[1], { status: r[0] });
  });
});
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); });

const request = (headers: Record<string, string> = {}, body?: string) => new NextRequest("http://app.test/x", { method: body ? "POST" : "GET", body, headers });
const signedIn = { cookie: `session=${session}` };
const accessFor = async (req: Request) => (await import("../features/access/server")).accessFor(req);
const paid = (state: string): Reply => [200, { offer: { title: "AI interviewer", amount: 100 }, state }];

test("the AI interviewer opens for the owner's code or for someone who paid, and for nobody else", async () => {
  expect(await accessFor(request({ "x-access-code": "owner-code" }))).toBe("ai");
  expect(await accessFor(request())).toBe("needs-code");
  expect(asked).toHaveLength(0); // guests cost no call
  api["/account/purchase"] = paid("paid");
  expect(await accessFor(request(signedIn))).toBe("ai");
  expect(new Headers(asked[0].init.headers).get("authorization")).toBe(`Bearer ${session}`);
  for (const no of [paid("none"), paid("review"), [401, { state: "paid" }], [503, { error: "x" }], [200, { state: true }], new TypeError("down")] as Reply[]) {
    api["/account/purchase"] = no;
    expect(await accessFor(request(signedIn))).toBe("needs-code");
  }
  vi.stubEnv("APP_ACCESS_CODE", "");
  expect(await accessFor(request(signedIn))).toBe("demo");
});

test("without an AI key nothing is sold, and paying opens nothing", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  api["/account/purchase"] = paid("paid");
  const { GET, POST } = await import("../app/api/account/purchase/route");
  expect(await (await GET(request(signedIn))).json()).toEqual({ offer: null, state: null });
  expect((await POST(request(signedIn, "{}"))).status).toBe(404);
  expect(await accessFor(request(signedIn))).toBe("demo");
  expect(asked).toHaveLength(0);
});

test("the checkout is opened for the session only, and not from another website", async () => {
  const { POST } = await import("../app/api/account/purchase/route");
  expect((await POST(request({ ...signedIn, "sec-fetch-site": "cross-site" }, "{}"))).status).toBe(403);
  expect((await POST(request({}, "{}"))).status).toBe(401);
  expect(asked).toHaveLength(0);
  api["/account/purchase"] = [200, { url: "https://checkout.test/#x" }];
  const res = await POST(request(signedIn, JSON.stringify({ customer: "someone else", amount: 1 })));
  expect([res.status, await res.json(), res.headers.get("cache-control")]).toEqual([200, { url: "https://checkout.test/#x" }, "no-store"]);
  expect(asked[0].init.body).toBeUndefined();
});

test("a paid person's AI calls are still counted against the daily limits", async () => {
  api["/account/purchase"] = paid("paid");
  api["/ai/use"] = [200, { allowed: false, reason: "person" }];
  const { answer } = await import("../shared/server/http");
  const { z } = await import("zod");
  const ai = vi.fn();
  const req = request(signedIn, "{}");
  const res = await answer(req, z.object({}), () => ({}), async () => (await accessFor(req)) === "ai", { demo: () => ({}), ai });
  expect(res.status).toBe(429);
  expect(ai).not.toHaveBeenCalled();
});

// The page, with the web server as a stand-in.
let page: { status: object; purchase: () => Response; buy: () => Response };
const offer = { title: "AI interviewer", amount: 100 };
const state = (s: string | null) => () => Response.json({ offer, state: s });
function show(over: Partial<typeof page> = {}) {
  page = { status: { access: "needs-code", freeTier: false }, purchase: state("none"), buy: () => Response.json({ url: "https://checkout.test/#x" }), ...over };
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) =>
    path === "/api/status" ? Response.json(page.status) : init.method === "POST" ? page.buy() : page.purchase());
  const tab = { opener: window, location: { href: "" }, close: vi.fn() };
  vi.stubGlobal("open", vi.fn(() => tab));
  render(<AccessNotice />);
  return tab;
}

test("pay in another tab, and the page changes when the server says it is paid", async () => {
  const tab = show();
  fireEvent.click(await screen.findByRole("button", { name: "Unlock for ₹1" }));
  await screen.findByText(/Pay in the tab that opened/);
  expect([tab.location.href, tab.opener]).toEqual(["https://checkout.test/#x", null]);
  fireEvent.click(screen.getByRole("button", { name: "I have paid, check now" }));
  await screen.findByText(/No payment has arrived yet/);
  page.purchase = state("paid");
  page.status = { access: "ai", freeTier: false };
  await waitFor(() => expect((screen.getByRole("button", { name: /check now/ }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "I have paid, check now" }));
  await screen.findByText(/The AI interviewer is on/);
});

test("guests are asked to sign in, and nobody is asked to pay twice", async () => {
  show({ purchase: state(null) });
  expect((await screen.findByRole("link", { name: /Sign in or create/ })).getAttribute("href")).toBe("/account");
  expect(screen.queryByRole("button", { name: /Unlock/ })).toBeNull();
  cleanup();
  show({ purchase: state("review") });
  await screen.findByText(/Don't pay again/);
  expect(screen.queryByRole("button", { name: /Unlock/ })).toBeNull();
  cleanup();
  const tab = show({ buy: () => Response.json({ state: "processing" }) });
  fireEvent.click(await screen.findByRole("button", { name: "Unlock for ₹1" }));
  await screen.findByText(/earlier payment is still being checked/);
  expect(tab.close).toHaveBeenCalled();
});

test("where nothing is sold, the page looks as before", async () => {
  show({ purchase: () => Response.json({ offer: null, state: null }) });
  await screen.findByLabelText("Have an access code?");
  expect(screen.queryByText(/Unlock|unlocked/)).toBeNull();
});

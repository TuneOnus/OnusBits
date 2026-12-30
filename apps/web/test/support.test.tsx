// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const URL_ = "https://onussync.test";
const ID = "wa_onusbits_test_app_1";
const chatId = "11111111-1111-4111-8111-111111111111";
let calls: string[] = [];

vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), notFound: () => { throw new Error("not found"); } }));

const soon = () => new Date(Date.now() + 600_000).toISOString();
const chat = (status: string) => ({ id: chatId, status, channel: "web", messageCount: 0, lastMessageAt: null, createdAt: soon(), updatedAt: soon(), closedAt: null });
beforeEach(() => {
  calls = [];
  localStorage.clear();
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal("fetch", async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), "http://localhost");
    if (url.origin !== URL_) return Response.json({ enabled: false, username: null });
    calls.push(`${init.method ?? "GET"} ${url.pathname.replace("/api/v1/web", "").replace(chatId, ":id")}`);
    return new Response("down", { status: 500 });
  });
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

const load = async (on: boolean) => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_ONUSSYNC_URL", on ? URL_ : "");
  vi.stubEnv("NEXT_PUBLIC_ONUSSYNC_APP_ID", on ? ID : "");
  return (await import("../src/app/support/page")).default;
};
const csp = async (on: boolean) => {
  await load(on);
  const [page] = await (await import("../next.config")).default.headers!();
  return page!.headers.find((h) => h.key === "Content-Security-Policy")!.value;
};

test("without its settings there is no help page, and pages may not call OnusSync", async () => {
  const Page = await load(false);
  expect(() => Page()).toThrow("not found");
  expect(await csp(false)).not.toContain("onussync");
  expect(await csp(true)).toContain(`connect-src 'self' https://generativelanguage.googleapis.com ${URL_};`);
});

test("the privacy page names the support chat only when it is on", async () => {
  for (const on of [false, true]) {
    await load(on);
    const { default: Privacy } = await import("../src/app/privacy/page");
    expect(render(await Privacy()).container.textContent!.includes("OnusSync")).toBe(on);
    cleanup();
  }
});

test("nothing is sent before the person starts a chat, and a failure leaves the email address", async () => {
  const Page = await load(true);
  render(Page());
  expect(screen.getByText(/not an AI/)).toBeTruthy();
  expect(calls).toEqual([]);
  expect(Object.keys(localStorage)).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Start a chat" }));
  expect((await screen.findByRole("alert", {}, { timeout: 20_000 })).textContent).toContain("support@tuneonus.com");
  expect(calls[0]).toBe("POST /sessions");
});

test("asks for a person before anything can be written", async () => {
  const conversations = { list: vi.fn(async () => ({ conversations: [], nextCursor: null })), create: vi.fn(async () => chat("active")), requestHandoff: vi.fn(async () => ({ conversation: chat("pending_human") })) };
  vi.resetModules();
  vi.doMock("@onussync/react", () => ({ OnusSyncClient: class { conversations = conversations; initialize = async () => {}; logout = async () => {}; }, OnusSyncProvider: ({ children }: { children: React.ReactNode }) => children }));
  vi.doMock("@onussync/react/ui", () => ({ OnusChat: (p: { conversationId: string }) => { expect(conversations.requestHandoff).toHaveBeenCalled(); return <p>chat {p.conversationId}</p>; } }));
  const { Chat } = await import("../src/features/support/Chat");
  render(<Chat url={URL_} appId={ID} onEnd={() => {}} />);
  await screen.findByText(`chat ${chatId}`);
  expect(conversations.requestHandoff).toHaveBeenCalledWith(chatId, "Support chat on OnusBits");
  vi.doUnmock("@onussync/react"); vi.doUnmock("@onussync/react/ui");
});

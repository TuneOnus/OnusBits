// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Account } from "@/features/account";
import { AccountLink } from "@/shared/AccountLink";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });
const sent: [string, any][] = [];
const answer = (replies: Record<string, [number, object]>) =>
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
    const action = path.replace("/api/account/", "");
    if (init.body) sent.push([action, JSON.parse(String(init.body))]);
    return Response.json(replies[action][1], { status: replies[action][0] });
  });
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("create an account: the recovery code is shown, then sign out", async () => {
  answer({ me: [200, { enabled: true, username: null }], register: [201, { username: "kavin", recovery: "AAAA-BBBB" }], logout: [200, { ok: true }], rounds: [200, { username: "kavin", entries: [] }] });
  render(<Account />);
  await screen.findByRole("heading", { name: "Sign in" });
  press("Create an account");
  fill("Username", "kavin");
  fill(/New password/, "a long enough one");
  press("Create account");
  await screen.findByText("Hello, kavin");
  expect(screen.getByText("AAAA-BBBB")).toBeTruthy();
  expect(sent.at(-1)).toEqual(["register", { username: "kavin", password: "a long enough one" }]);
  press("Sign out");
  await screen.findByRole("heading", { name: "Sign in" });
  expect(screen.queryByText("AAAA-BBBB")).toBeNull();
});

test("a wrong password is said, and a reset leads back to signing in with a new code", async () => {
  answer({ me: [200, { enabled: true, username: null }], login: [401, { error: "That username and password do not match." }], reset: [200, { recovery: "CCCC-DDDD" }] });
  render(<Account />);
  await screen.findByLabelText("Username");
  fill("Username", "kavin");
  fill("Password", "nope");
  press("Sign in");
  await screen.findByText("That username and password do not match.");
  press("I forgot my password");
  fill("Username", "kavin");
  fill("Recovery code", "AAAA-BBBB");
  fill(/New password/, "another long one");
  press("Save new password");
  await screen.findByText("CCCC-DDDD");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sign in");
});

test("the menu shows nothing without accounts, and a link with them", async () => {
  answer({ me: [200, { enabled: false, username: null }] });
  const { container } = render(<AccountLink expected={false} />);
  await new Promise((r) => setTimeout(r, 20));
  expect(container.innerHTML).toBe("");
  cleanup();
  answer({ me: [200, { enabled: true, username: null }] });
  render(<AccountLink expected={false} />);
  expect((await screen.findByRole("link", { name: "Sign in" })).getAttribute("href")).toBe("/account");
});

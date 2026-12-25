// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));
vi.stubGlobal("fetch", async () => Response.json({ enabled: false, username: null }));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

const privacy = async (env: Record<string, string>) => {
  vi.resetModules();
  for (const name of ["API_URL", "GEMINI_API_KEY", "AI_PROVIDER", "GEMINI_PAID"]) vi.stubEnv(name, env[name] ?? "");
  const { default: Page } = await import("../src/app/privacy/page");
  return render(await Page()).container.textContent!;
};

test("the privacy page says only what is true for this server", async () => {
  const free = await privacy({});
  expect(free).toContain("We can't see what is saved there.");
  expect(free).not.toMatch(/cookie|Your account|AI interviewer|free tier/);
  cleanup();
  const full = await privacy({ API_URL: "http://api.test/v1", GEMINI_API_KEY: "a-key" });
  expect(full).toMatch(/unless you sign in.*One cookie.*may use what is sent/s);
  expect(full).not.toContain("We can't see what is saved there.");
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LoadNotice } from "@/app/QuestionNotice";
import { getCourse, getPage } from "@/features/course/server";
import { useLang } from "@/features/learn";
import { Waiting } from "@/shared/Waiting";

vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("node:fs/promises", () => ({ readFile: async () => { throw new Error("no local course"); }, default: {} }));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const answers = (status: number) => {
  const asked: string[] = [];
  vi.stubEnv("API_URL", "https://api.test");
  vi.stubGlobal("fetch", async (url: string) => { asked.push(url); return new Response("{}", { status }); });
  return asked;
};

test("a course that can't be read is not the same as no course", async () => {
  const asked = answers(503);
  expect(await getCourse()).toBeUndefined();
  expect(asked).toHaveLength(2); // one quick refusal is tried again, once
  answers(404);
  expect(await getCourse()).toBeNull();
  expect(await getPage("1-1")).toBeNull();
});

test("Try again asks the server once per press", () => {
  render(<LoadNotice what="courses" />);
  expect(screen.getByRole("alert").textContent).toContain("Couldn’t load courses.");
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("a slow load says why, without offering a retry", () => {
  vi.useFakeTimers();
  render(<Waiting />);
  expect(screen.getByRole("status").textContent).toBe("Loading…");
  act(() => { vi.advanceTimersByTime(5000); });
  expect(screen.getByRole("status").textContent).toContain("server is waking up");
  expect(screen.queryByRole("button")).toBeNull();
});

test("the chosen language stays for the next page and after a reload", () => {
  const Page = () => <>{useLang()[1]}</>;
  const first = render(<Page />);
  fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
  first.unmount();
  render(<Page />);
  expect(screen.getByRole("button", { name: "தமிழ்" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "English" }).getAttribute("aria-pressed")).toBe("false");
});

// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Account } from "@/features/account";
import { CourseHome, moveDone } from "@/features/course";
import { setPerson } from "@/shared/storage";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); history.replaceState(null, "", "/"); });
const lessons = [{ id: "1-1-1", title: "1.1.1 Variables" }, { id: "1-1-2", title: "1.1.2 Lists" }];
const home = () => <CourseHome base="/courses/ai-engineering" lessons={lessons} tracks={[{ id: "python", title: "Python & Programming", stages: ["Programming"], lessons: ["1-1-1", "1-1-2"] }]} />;

test("courses show as cards, and a search finds a lesson by its title", () => {
  render(home());
  expect(screen.getByRole("link", { name: /Python & Programming/ }).getAttribute("href")).toBe("/courses/ai-engineering/track/python");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "list" } });
  expect(screen.getByRole("link", { name: /Lists/ }).getAttribute("href")).toBe("/courses/ai-engineering/1-1-2");
  expect(screen.queryByRole("link", { name: /Python/ })).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
  expect(screen.getByRole("status").textContent).toContain("No lesson matches");
});

test("lessons done before signing in move to the account, and the last one read is offered", () => {
  localStorage.setItem("onusbits:lessons-done", JSON.stringify(["1-1-1"]));
  setPerson("kavin");
  moveDone("");
  localStorage.setItem("onusbits:kavin/lesson-last", JSON.stringify("1-1-2"));
  render(home());
  expect(screen.getByText("1 of 2 done")).toBeTruthy();
  expect(screen.getByRole("link", { name: /Continue: 1.1.2 Lists/ })).toBeTruthy();
});

test("?new opens the sign up form, and the password can be shown", async () => {
  history.replaceState(null, "", "/account?new");
  vi.stubGlobal("fetch", async () => Response.json({ enabled: true, username: null }));
  render(<Account />);
  await screen.findByRole("heading", { name: "Create an account" });
  const password = screen.getByLabelText(/New password/) as HTMLInputElement;
  expect(password.type).toBe("password");
  fireEvent.click(screen.getByLabelText("Show password"));
  expect(password.type).toBe("text");
});

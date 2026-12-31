// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangSwitch } from "@/features/learn";
import { SiteHeader } from "@/shared/Header";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
const ask = vi.fn(async () => Response.json({ enabled: true, username: null }));
beforeEach(() => { localStorage.clear(); ask.mockClear(); vi.stubGlobal("fetch", ask); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test.each([["/", "Home"], ["/practice/coding", "Practice"], ["/interview", "Interviews"], ["/learn/map", "Study guide"], ["/courses/ai-engineering", "Courses"], ["/resume", "Resume builder →"], ["/account", undefined], ["/privacy", undefined], ["/learning", undefined]])("%s is marked in the menu as %s", (at, name) => {
  path = at;
  render(<SiteHeader accounts={false} />);
  expect(screen.getAllByRole("link").filter((a) => a.getAttribute("aria-current")).map((a) => a.textContent)).toEqual(name ? [name] : []);
});

test("Sign in is there from the start, stays when the page changes, and is asked about once", async () => {
  path = "/practice";
  const { rerender } = render(<SiteHeader accounts />);
  const link = screen.getByRole("link", { name: "Sign in" });
  path = "/learn";
  rerender(<SiteHeader accounts />);
  expect(screen.getByRole("link", { name: "Sign in" })).toBe(link);
  expect(ask).toHaveBeenCalledOnce();
});

test("the language switch is in the menu of the pages in two languages, once, and the choice stays", () => {
  path = "/courses/ai-engineering/1-0-1";
  const page = <SiteHeader accounts={false} language={<LangSwitch />} />;
  const { rerender, unmount } = render(page);
  const pressed = () => screen.getAllByRole("button").filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent);
  expect(pressed()).toEqual(["EN"]);
  fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
  path = "/practice";
  rerender(<SiteHeader accounts={false} language={<LangSwitch />} />);
  expect(pressed()).toEqual(["தமிழ்"]);
  unmount();
  render(<SiteHeader accounts={false} language={<LangSwitch />} />);
  expect(pressed()).toEqual(["தமிழ்"]);
  cleanup();
  path = "/privacy";
  render(<SiteHeader accounts={false} language={<LangSwitch />} />);
  expect(screen.queryByRole("button")).toBeNull();
});

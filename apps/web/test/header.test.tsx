// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SiteHeader } from "@/shared/Header";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
const ask = vi.fn(async () => Response.json({ enabled: true, username: null }));
beforeEach(() => { localStorage.clear(); ask.mockClear(); vi.stubGlobal("fetch", ask); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test.each([["/", "Home"], ["/practice/coding", "Practice"], ["/interview", "Interviews"], ["/learn/map", "Study guide"], ["/courses/ai-engineering", "Courses"], ["/resume", "Resume builder →"], ["/privacy", undefined], ["/learning", undefined]])("%s is marked in the menu as %s", (at, name) => {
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

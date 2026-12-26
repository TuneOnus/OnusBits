// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/questions/route";
import { LearningPaths } from "@/app/LearningPaths";
import Page, { generateMetadata } from "@/app/page";
import { Linked } from "@/features/home";
import { getTopics } from "@/features/questions/server";
import { starter } from "@/features/questions/starter";
import first from "@seed/pages/home.json";
import { checkHome } from "../../../services/api/src/pages/shapes";

vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {} }), useSearchParams: () => new URLSearchParams(), usePathname: () => "/" }));
vi.mock("@/app/LearningPaths", { spy: true });

// The API's answers by path. A path that is not here: the API is down.
let replies: Record<string, unknown> = {};
beforeEach(() => {
  replies = {};
  localStorage.clear();
  vi.stubGlobal("fetch", async (url: string) => {
    const path = String(url).replace("http://api.test/onusbits/v1", "");
    if (path in replies) return replies[path] === 404 ? Response.json({}, { status: 404 }) : Response.json(replies[path]);
    if (path.startsWith("/api/")) return Response.json({ access: "demo", enabled: false, username: null });
    return Response.json({}, { status: 400 });
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const card = { kind: "coding", id: "one", title: "One", about: "About", level: "Easy", minutes: 20, group: "G" };
/** The page as the server draws it, with its one async part drawn too. */
async function page() {
  const paths = await vi.importActual<typeof import("@/app/LearningPaths")>("@/app/LearningPaths");
  const { items } = (await words()).paths;
  const drawn = await paths.LearningPaths({ items });
  vi.mocked(LearningPaths).mockImplementation((() => drawn) as any);
  return render(await Page());
}
const words = async () => (await (await import("@/features/home/server")).getHome());

test("the starter words have the shape that the admin asks for", () => {
  expect(checkHome(first)).toEqual({ home: first });
});

test("without the API the home page shows the words it came with", async () => {
  await page();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Learn tech.Build real skills.");
  expect(screen.getByText("System design · Easy · 35 min")).toBeTruthy();
  expect(screen.getByRole("link", { name: /Open the design board/ }).getAttribute("href")).toBe("/practice/system-design/result-day");
  expect(screen.getByRole("link", { name: "programming exercise" }).getAttribute("href")).toBe("/practice/coding");
  expect(screen.getByRole("link", { name: /Object-oriented design/ }).getAttribute("href")).toBe("/practice/low-level-design");
  expect(screen.getByText(/stay in this browser. Return here/)).toBeTruthy();
  expect(await generateMetadata()).toEqual(first.search);
});

test("with the API it shows the admin's words, and a hidden question takes the challenge away", async () => {
  vi.stubEnv("API_URL", "http://api.test/onusbits/v1");
  const mine = { ...first, search: { title: "T", description: "D" }, hero: { ...first.hero, title: "New words." }, paths: { title: "Paths", items: [{ kind: "coding", title: "Code first", about: "A" }] }, challenge: { ...first.challenge, kind: "coding", id: "one", title: "Mine" } };
  replies = { "/pages/home": mine, "/questions": { questions: [card] } };
  const { unmount } = await page();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("New words.Build real skills.");
  expect(screen.getByRole("link", { name: /Code first/ }).textContent).toContain("1 exercise");
  expect(screen.queryByText("Communication")).toBeNull();
  expect(screen.getByRole("heading", { name: "Mine" })).toBeTruthy();
  expect(await generateMetadata()).toEqual({ title: "T", description: "D" });
  unmount();
  replies["/questions"] = { questions: [{ ...card, id: "other" }] };
  await page();
  expect(screen.queryByRole("heading", { name: "Mine" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Challenge" })).toBeNull();
});

test("when the API can't be reached, the page still opens", async () => {
  vi.stubEnv("API_URL", "http://api.test/onusbits/v1");
  vi.mocked(LearningPaths).mockImplementation((() => null) as any);
  render(await Page());
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Learn tech.Build real skills.");
  expect(screen.getByRole("heading", { name: "Exam results day" })).toBeTruthy();
});

test("only links to pages of the app become links", () => {
  const { container } = render(<Linked text="Go [here](/practice), not [there](https://evil.example) or [that](//evil.example). <b>No</b>" />);
  expect(container.querySelectorAll("a")).toHaveLength(1);
  expect(container.textContent).toBe("Go here, not [there](https://evil.example) or [that](//evil.example). <b>No</b>");
});

test("quick coding stays off the website, and phones get the whole list", async () => {
  expect((await GET()).status).toBe(404); // no API: the app keeps its own copy
  vi.stubEnv("API_URL", "http://api.test/onusbits/v1");
  expect((await GET()).status).toBe(503);
  replies = { "/questions": { questions: [card, { ...card, kind: "quick-coding" }] }, "/questions/all": { questions: [{ ...card, kind: "quick-coding" }] } };
  expect(Object.keys(await getTopics())).toEqual(["coding"]);
  expect(Object.keys(starter)).not.toContain("quick-coding");
  expect(await (await GET()).json()).toEqual(replies["/questions/all"]);
  replies["/questions/all"] = 404; // an API from before this
  expect((await GET()).status).toBe(404);
});

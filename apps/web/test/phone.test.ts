import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET as courses } from "@/app/api/courses/route";
import { GET as lesson } from "@/app/api/courses/[lesson]/route";
import { GET as learn } from "@/app/api/learn/route";

vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));

const course = { id: "c", title: "C", general: [], stages: [{ n: 1, name: "One", hold: false, notes: [], lessons: [{ id: "1-1", title: "First" }] }] };
const page = { title: "First", stage: 1, en: { before: "Hi", after: null, qa: [] }, ta: null };
const asked: string[] = [];
beforeEach(() => {
  asked.length = 0;
  vi.stubEnv("API_URL", "https://api.test");
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    const body = { "https://api.test/pages/course": course, "https://api.test/pages/course-1-1": page }[url];
    return body ? Response.json(body) : new Response("{}", { status: 404 });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const open = (id: string) => lesson(new Request("https://x.test"), { params: Promise.resolve({ lesson: id }) });

test("phones get the course list and its lessons, and nothing the list doesn't name", async () => {
  expect(await (await courses()).json()).toEqual(course);
  expect(await (await open("1-1")).json()).toEqual(page);
  const secret = await open("layout");
  expect(secret.status).toBe(404);
  expect(asked.some((u) => u.includes("layout"))).toBe(false);
});
test("without a course there is a 404, and the study guide still has its first words", async () => {
  vi.stubEnv("API_URL", "");
  expect((await courses()).status).toBe(404);
  expect((await (await learn()).json()).patterns.length).toBeGreaterThan(10);
});
test("an API that fails is not the same as no course", async () => {
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 403 }));
  expect((await courses()).status).toBe(503);
  expect((await open("1-1")).status).toBe(503);
});

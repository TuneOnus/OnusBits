// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import learn from "@seed/pages/learn.json";
import { checkLearn } from "../../../services/api/src/pages/shapes";
import { POST as coach } from "@/app/api/coach/route";
import { MindMap, Paths } from "@/features/learn";
import { Mark, moveMarks, SavedList } from "@/features/marks";
import { getQuestion, getTopics } from "@/features/questions/server";
import { setPerson } from "@/shared/storage";

const coding = (await getTopics()).coding;

beforeEach(() => { localStorage.clear(); vi.stubEnv("GEMINI_API_KEY", ""); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

test("the study guide passes the API's rules, and every coding question has exactly one pattern page", () => {
  expect(checkLearn(learn).problems).toBeUndefined();
  const listed = learn.patterns.flatMap((p) => p.questions);
  expect([...listed].sort()).toEqual(coding.map((q) => q.id).sort());
  for (const p of learn.patterns) for (const id of p.questions) expect(coding.find((q) => q.id === id)!.group).toBe(p.topic);
});

test("a path ticks what was solved", () => {
  const [first] = learn.paths[0].steps[0].questions;
  localStorage.setItem("onusbits:history", JSON.stringify([{ id: "r", kind: "coding", topicId: first, solved: true, at: new Date().toISOString() }]));
  render(<Paths paths={learn.paths} questions={coding} />);
  expect(screen.getByText(/^1 of \d+ solved\./)).toBeTruthy();
  expect(screen.getAllByLabelText("Solved")).toHaveLength(1);
});

test("the map finds a question and keeps its topic and pattern around it", () => {
  render(<MindMap patterns={learn.patterns} questions={coding} />);
  fireEvent.change(screen.getByLabelText("Search the map"), { target: { value: "refunded pair" } });
  expect(screen.getByRole("link", { name: /Find the refunded pair/ })).toBeTruthy();
  expect(screen.getByText("Hashing")).toBeTruthy();
  expect(screen.queryByText("Sliding window")).toBeNull();
});

test("a bookmark and a note are kept for the person who made them, and move when they sign in", () => {
  render(<Mark href="/practice/coding/refund-pair" title="Find the refunded pair" />);
  fireEvent.click(screen.getByRole("button", { name: "☆ Save" }));
  fireEvent.change(screen.getByLabelText("My note"), { target: { value: "look up first" } });
  cleanup();
  setPerson("asha");
  const list = render(<SavedList />);
  expect(list.container.textContent).toContain("Nothing saved yet");
  moveMarks("");
  cleanup();
  expect(render(<SavedList />).container.textContent).toContain("look up first");
});

test("the fixed coach asks about what is missing, one new question at a time", async () => {
  const t = (await getQuestion("system-design", "result-day"))!;
  const ask = async (nodes: object[], turns: object[]) => {
    const res = await coach(new Request("http://app.test/api/coach", {
      method: "POST",
      body: JSON.stringify({ kind: "system-design", topicId: t.id, coach: "en", company: "", mode: "practice", stage: "draw", turns, work: { nodes, edges: [], notes: "", hintsUsed: 0 } }),
    }));
    return ((await res.json()) as { say: string }).say;
  };
  expect(await ask([], [])).toBe(learn.coach.start[0].en);
  const board = [{ id: "a", part: "web", label: "Web app", x: 0, y: 0 }];
  const first = await ask(board, []);
  expect(first).toBe(learn.coach.parts.cdn.en);
  expect(await ask(board, [{ who: "interviewer", text: first }])).toBe(learn.coach.parts.cache.en);
  // Every part that a question asks for has a coach question of its own.
  for (const q of (await import("@seed/system-design.json")).default)
    for (const c of q.checks as { has?: string[] }[]) if (c.has) expect(learn.coach.parts).toHaveProperty(c.has[0]);
});

import { expect, test } from "vitest";
import { codingInfo as info } from "../features/coding";
import type { CodingWork, Problem } from "../features/coding/types";
import { overall, scoreParts } from "../features/score/score";
import { starter } from "../features/questions/starter";
import type { Report } from "../features/score/types";

const question = starter.coding.find((p) => p.id === "top-documents")! as Problem;
const work: CodingWork = {
  codeLang: "python", code: "", hintsUsed: 0, explainedFirst: true, sawSolution: false,
  submission: { passed: 7, total: 7, time: "O(n log k)", space: "O(k)", firstProblem: "" },
};
const base: Report = {
  id: "x", at: "", kind: "coding", question, coach: "en", mode: "interview", company: "", seconds: 60,
  turns: [], work, review: null, reviewState: "none",
};
const withWork = (w: Partial<CodingWork>) => ({ ...base, work: { ...work, ...w } });

test("full marks, then hints and an opened solution cost points", () => {
  expect(overall(info, base)).toBe(100);
  expect(overall(info, withWork({ hintsUsed: 2 }))).toBe(94);
  expect(overall(info, withWork({ sawSolution: true }))).toBe(50);
  expect(info.solved(question, { ...work, sawSolution: true })).toBe(false);
});
test("without an AI review, the AI's parts stay unscored", () => {
  expect(scoreParts(info, base).map((x) => x.score)).toEqual([100, 100, null, null, null]);
});
test("practice leaves out the parts that need talking", () => {
  expect(scoreParts(info, { ...base, mode: "practice" }).map((x) => x.key)).toEqual(["code", "complexity", "quality"]);
});
test("an acceptable but slower claim gets part of the points", () => {
  expect(scoreParts(info, withWork({ submission: { ...work.submission!, time: "O(n log n)" } }))[1].score).toBe(82);
});
test("nothing submitted scores 0, and code that passes nothing earns no complexity points", () => {
  expect(overall(info, withWork({ submission: null, hintsUsed: 3 }))).toBe(0);
  expect(overall(info, withWork({ submission: { ...work.submission!, passed: 0 } }))).toBe(0);
});
test("an AI review counts for 45 of 100", () => {
  const review = { scores: { quality: 100, approach: 60, communication: 40 }, summary: "", strengths: [], improvements: [], sampleAnswer: "", checks: [], answers: [] };
  expect(overall(info, { ...base, review })).toBe(83);
});

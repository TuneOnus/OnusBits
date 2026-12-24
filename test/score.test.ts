import { expect, test } from "vitest";
import { getProblem } from "../features/coding";
import { overall, scoreParts } from "../features/score/score";
import type { Report } from "../features/score/types";

const p = getProblem("top-documents")!;
const base: Report = {
  id: "x", at: "", problemId: p.id, coach: "en", codeLang: "python", code: "", turns: [], hintsUsed: 0,
  explainedFirst: true, review: null, reviewState: "none",
  submission: { passed: 7, total: 7, time: "O(n log k)", space: "O(k)", firstProblem: "" },
};

test("full marks, then hints cost points", () => {
  expect(overall(p, base)).toBe(100);
  expect(overall(p, { ...base, hintsUsed: 2 })).toBe(94);
});
test("without an AI review, approach and communication stay unscored", () => {
  expect(scoreParts(p, base).map((x) => x.score)).toEqual([100, 100, null, null]);
});
test("an acceptable but slower claim gets part of the points", () => {
  const s = { ...base.submission!, time: "O(n log n)" };
  expect(scoreParts(p, { ...base, submission: s })[1].score).toBe(82);
});
test("nothing submitted scores 0, and code that passes nothing earns no complexity points", () => {
  expect(overall(p, { ...base, submission: null, hintsUsed: 3 })).toBe(0);
  expect(overall(p, { ...base, submission: { ...base.submission!, passed: 0 } })).toBe(0);
});
test("an AI review counts for 45 of 100", () => {
  const review = { approachScore: 60, communicationScore: 50, summary: "", strengths: [], improvements: [], sampleAnswer: "" };
  expect(overall(p, { ...base, review })).toBe(80);
});

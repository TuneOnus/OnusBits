import type { BuildWork, Comment, Result, ReviewTopic, ReviewWork } from "./types";

const worth = { must: 3, should: 2, small: 1 };
const share = (r: Result | null) => (r ? Math.round((100 * r.passed) / r.total) : 0);
const hits = (b: ReviewTopic["bugs"][number], c: Comment) => c.line >= b.lines[0] && c.line <= b.lines[1];

export const findBugs = (t: ReviewTopic, comments: Comment[]) => t.bugs.map((b) => ({ ...b, found: comments.find((c) => hits(b, c)) }));

export function reviewScores(t: ReviewTopic, w: ReviewWork) {
  const bugs = findBugs(t, w.comments);
  const all = bugs.reduce((n, b) => n + worth[b.severity], 0);
  const got = bugs.reduce((n, b) => n + (b.found ? worth[b.severity] : 0), 0);
  const noise = w.comments.filter((c) => !t.bugs.some((b) => hits(b, c))).length;
  const found = bugs.filter((b) => b.found);
  return {
    found: Math.max(0, Math.round((100 * got) / all) - Math.min(30, noise * 10)),
    severity: found.length ? Math.round((100 * found.filter((b) => b.found!.severity === b.severity).length) / found.length) : 0,
    decision: w.decision === "change" ? 100 : 0, // every planted change has a bug that must be fixed
    fix: share(w.result),
  };
}

export const buildScores = (w: BuildWork) => ({
  works: share(w.result),
  // Trust, but check: the tests ran after the last change, or at least at some point.
  checked: w.checkedLast ? 100 : w.runs > 0 ? 50 : 0,
});

export const allPass = (r: Result | null) => r !== null && r.passed === r.total;

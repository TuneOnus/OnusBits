import type { CodingWork, Problem, Submission } from "./types";

export const POINTS_PER_HINT = 3;
export const POINTS_FOR_SOLUTION = 50;

const claim = (said: string, rule: Problem["time"]) => (said === rule.best ? 100 : rule.fine?.includes(said) ? 70 : 0);

function complexityScore(p: Problem, s: Submission) {
  // A claim about code that fails its tests proves nothing.
  if (s.passed === 0) return 0;
  return Math.round(0.6 * claim(s.time, p.time) + 0.4 * claim(s.space, p.space));
}

export const appScores = (p: Problem, { submission: s }: CodingWork) => ({
  code: s ? Math.round((100 * s.passed) / s.total) : 0,
  complexity: s ? complexityScore(p, s) : 0,
});

export const minus = (w: CodingWork) => ({
  points: w.hintsUsed * POINTS_PER_HINT + (w.sawSolution ? POINTS_FOR_SOLUTION : 0),
  why: [w.hintsUsed && `${w.hintsUsed} ${w.hintsUsed === 1 ? "hint" : "hints"}`, w.sawSolution && "solution opened"]
    .filter(Boolean)
    .join(", "),
});

export const solved = (w: CodingWork) =>
  !w.sawSolution && w.submission !== null && w.submission.passed === w.submission.total;

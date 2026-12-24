import { POINTS_PER_HINT, type Problem, type Submission } from "@/features/coding";
import type { Report } from "./types";

export type Part = { key: "code" | "complexity" | "approach" | "communication"; label: string; weight: number; score: number | null };

const claimScore = (claim: string, rule: Problem["time"]) =>
  claim === rule.best ? 100 : rule.fine?.includes(claim) ? 70 : 0;

export function complexityScore(p: Problem, s: Submission) {
  // A claim about code that fails its tests proves nothing.
  if (s.passed === 0) return 0;
  return Math.round(0.6 * claimScore(s.time, p.time) + 0.4 * claimScore(s.space, p.space));
}

export function scoreParts(p: Problem, r: Report): Part[] {
  const s = r.submission;
  return [
    { key: "code", label: "Code", weight: 40, score: s ? Math.round((100 * s.passed) / s.total) : 0 },
    { key: "complexity", label: "Complexity", weight: 15, score: s ? complexityScore(p, s) : 0 },
    { key: "approach", label: "Approach", weight: 25, score: r.review?.approachScore ?? null },
    { key: "communication", label: "Communication", weight: 20, score: r.review?.communicationScore ?? null },
  ];
}

// Parts without a score (no AI review) are left out, never guessed.
export function overall(p: Problem, r: Report) {
  const parts = scoreParts(p, r).filter((x) => x.score !== null);
  const weight = parts.reduce((n, x) => n + x.weight, 0);
  const raw = parts.reduce((n, x) => n + x.weight * x.score!, 0) / weight;
  return Math.max(0, Math.round(raw - r.hintsUsed * POINTS_PER_HINT));
}

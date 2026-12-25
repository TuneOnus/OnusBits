import type { Part, RoundInfo } from "@/shared/types";
import type { Report } from "./types";

/** Each part of the score. Null means nothing scored it, and it is never guessed. */
export function scoreParts(info: RoundInfo<any, any>, r: Report): (Part & { score: number | null })[] {
  const app = info.appScores(r.question, r.work);
  return info.parts
    .filter((p) => r.mode === "interview" || !p.needsTalk)
    .map((p) => ({ ...p, score: (p.by === "app" ? app[p.key] : r.review?.scores[p.key]) ?? null }));
}

export function overall(info: RoundInfo<any, any>, r: Report): number | null {
  const parts = scoreParts(info, r).filter((x) => x.score !== null);
  if (!parts.length) return null;
  const weight = parts.reduce((n, x) => n + x.weight, 0);
  const raw = parts.reduce((n, x) => n + x.weight * x.score!, 0) / weight;
  return Math.max(0, Math.round(raw - (info.minus?.(r.work).points ?? 0)));
}

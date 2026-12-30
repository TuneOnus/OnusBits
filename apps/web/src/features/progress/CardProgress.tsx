"use client";
import type { Mode } from "@/shared/types";
import { isSolved } from "./plan";
import { useHistory } from "./useHistory";

/** On a kind's card: how far this person is with it. Nothing until they have tried it. */
export function CardProgress({ kind, ids, mode }: { kind: string; ids: string[]; mode?: Mode }) {
  const history = useHistory() ?? [];
  const mine = history.filter((e) => e.kind === kind && (mode !== "interview" || e.mode === mode));
  if (!mine.length) return null;
  if (mode === "interview") {
    const last = mine.find((e) => e.score !== null);
    return <span className="card-progress">{mine.length} {mine.length === 1 ? "interview" : "interviews"} done{last && `, last score ${last.score}`}</span>;
  }
  const solved = ids.filter((id) => isSolved(kind, id, history)).length;
  return (
    <span className="card-progress">
      <progress value={solved} max={Math.max(ids.length, 1)} aria-label="Exercises solved" />
      {solved} of {ids.length} solved
    </span>
  );
}

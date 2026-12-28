"use client";
import Link from "next/link";
import { type Entry, roomPath, useHistory } from "@/features/progress";
import type { Topic } from "@/shared/types";

export const solvedIds = (history: Entry[] | null) => new Set(history?.filter((e) => e.kind === "coding" && e.solved).map((e) => e.topicId));
export const useSolved = () => solvedIds(useHistory());

/** The published questions of a list of ids, in that order. A hidden one is left out. */
export const pick = (questions: Topic[], ids: string[]) => ids.flatMap((id) => questions.find((q) => q.id === id) ?? []);

export function Questions({ questions, solved }: { questions: Topic[]; solved: Set<string> }) {
  return (
    <ul className="list">
      {questions.map((q) => (
        <li key={q.id}>
          <Link href={roomPath("practice", "coding", q.id)}>
            <span><span className="tick" data-done={solved.has(q.id)} aria-label={solved.has(q.id) ? "Solved" : "Not solved yet"}>{solved.has(q.id) ? "✓" : ""}</span><strong>{q.title}</strong></span>
            <span className="level" data-level={q.level}>{q.level}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

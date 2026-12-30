"use client";
import Link from "next/link";
import { useDone } from "./useDone";

type Card = { id: string; title: string; stages: string[]; lessons: string[] };

/** One card for each course: what is in it, how far this reader is and where to go on. */
export function CourseCards({ base, tracks }: { base: string; tracks: Card[] }) {
  const { done } = useDone();
  return (
    <ul className="courses">
      {tracks.map((t) => {
        const read = t.lessons.filter((id) => done.includes(id)).length;
        return (
          <li key={t.id}>
            <Link href={`${base}/track/${t.id}`}>
              <strong>{t.title}</strong>
              <span className="muted">{t.stages.join(" · ")}</span>
              <progress value={read} max={Math.max(t.lessons.length, 1)} aria-label={`${t.title}: lessons done`} />
              <span className="row">
                <span className="muted">{read ? `${read} of ${t.lessons.length} done` : `${t.lessons.length} lesson${t.lessons.length === 1 ? "" : "s"}`}</span>
                <b>{read === 0 ? "Start" : read === t.lessons.length ? "Review" : "Continue"} →</b>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

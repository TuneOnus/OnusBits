"use client";
import Link from "next/link";
import { useDone } from "./useDone";

type Card = { id: string; title: string; stages: string[]; lessons: string[] };

// A short mark for a course's cover: the first letters of its name.
const mark = (title: string) => title.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).map((w) => (w.length <= 2 ? w : w[0])).join("").slice(0, 3).toUpperCase();

/** One card for each course: what is in it, how far this reader is and where to go on. */
export function CourseCards({ base, tracks, every }: { base: string; tracks: Card[]; every?: { title: string; modules: number; lessons: number } }) {
  const { done } = useDone();
  return (
    <ul className="courses">
      {tracks.map((t) => {
        const read = t.lessons.filter((id) => done.includes(id)).length;
        return (
          <li key={t.id}>
            <Link href={`${base}/track/${t.id}`}>
              <span className="cover" aria-hidden="true">{mark(t.title)}</span>
              <span className="body">
                <span className="meta">{t.stages.length} {t.stages.length === 1 ? "module" : "modules"} · {t.lessons.length} {t.lessons.length === 1 ? "lesson" : "lessons"}</span>
                <strong>{t.title}</strong>
                <span className="muted about">{t.stages.join(" · ")}</span>
                <progress value={read} max={Math.max(t.lessons.length, 1)} aria-label={`${t.title}: lessons done`} />
                <span className="row">
                  <span className="muted">{read ? `${read} of ${t.lessons.length} done` : "Not started"}</span>
                  <b>{read === 0 ? "Start" : read === t.lessons.length ? "Review" : "Continue"} →</b>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
      {every && (
        <li>
          <Link href={base}>
            <span className="cover" aria-hidden="true">ALL</span>
            <span className="body">
              <span className="meta">{every.modules} modules · {every.lessons} lessons</span>
              <strong>{every.title}: every module</strong>
              <span className="muted about">The full path, in the order it is taught.</span>
              <span className="row"><span /><b>Open →</b></span>
            </span>
          </Link>
        </li>
      )}
    </ul>
  );
}

"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useDone } from "./useDone";

const SHOWN = 24;
type Entry = { id: string; title: string };

/** Finds a lesson by its title. Shows `children` while nothing is typed. */
export function LessonSearch({ base, lessons, label, children }: { base: string; lessons: Entry[]; label: string; children: ReactNode }) {
  const [text, setText] = useState("");
  const { done } = useDone();
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length ? lessons.filter((l) => words.every((w) => l.title.toLowerCase().includes(w))) : [];
  return (
    <>
      <input className="lesson-search" type="search" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
      {!words.length ? children : (
        <section>
          <p className="muted" role="status">{found.length ? `${found.length} lesson${found.length === 1 ? "" : "s"}${found.length > SHOWN ? `, first ${SHOWN} shown` : ""}` : "No lesson matches. Try another word."}</p>
          <LessonCards base={base} lessons={found.slice(0, SHOWN)} done={done} />
        </section>
      )}
    </>
  );
}

export function LessonCards({ base, lessons, done, go = "Open" }: { base: string; lessons: Entry[]; done: string[]; go?: string }) {
  return (
    <ol className="lesson-cards">
      {lessons.map((l) => (
        <li key={l.id} data-done={done.includes(l.id) ? "" : undefined}>
          <Link href={`${base}/${l.id}`}>
            <span>{l.title}</span>
            <b>{done.includes(l.id) ? "✓" : `${go} →`}</b>
          </Link>
        </li>
      ))}
    </ol>
  );
}

"use client";
import Link from "next/link";
import { useLang } from "@/features/learn";
import type { Course } from "./types";

const says = { en: { hold: "On hold", notes: "Notes and revision", general: "About the handbook" }, ta: { hold: "Hold-ல இருக்கு", notes: "Notes, revision", general: "Handbook பத்தி" } };

export function Outline({ course }: { course: Course }) {
  const [lang, toggle] = useLang();
  const say = says[lang];
  const list = (links: Course["general"]) => (
    <ul className="list">{links.map((l) => <li key={l.id}><Link href={`/courses/${course.id}/${l.id}`}><span>{l.title}</span></Link></li>)}</ul>
  );
  return (
    <>
      {toggle}
      {course.stages.map((s) => (
        <details key={s.n} className="stage">
          <summary>Stage {String(s.n).padStart(2, "0")}: {s.name} <span className="muted">({s.lessons.length}){s.hold && ` · ${say.hold}`}</span></summary>
          {list(s.lessons)}
          {s.notes.length > 0 && <><h3>{say.notes}</h3>{list(s.notes)}</>}
        </details>
      ))}
      {course.general.length > 0 && <details className="stage"><summary>{say.general}</summary>{list(course.general)}</details>}
    </>
  );
}

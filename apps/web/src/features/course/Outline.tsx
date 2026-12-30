"use client";
import Link from "next/link";
import { useLang } from "@/features/learn";
import { Progress } from "./Progress";
import type { Course } from "./types";
import { useDone } from "./useDone";

const says = { en: { hold: "On hold", notes: "Notes and revision", general: "About the handbook", start: "Start", go: "Continue" }, ta: { hold: "Hold-ல இருக்கு", notes: "Notes, revision", general: "Handbook பத்தி", start: "ஆரம்பிங்க", go: "தொடருங்க" } };

export function Outline({ course }: { course: Course }) {
  const [lang, toggle] = useLang();
  const { done } = useDone();
  const say = says[lang];
  const lessons = course.stages.flatMap((s) => s.lessons);
  const finished = lessons.filter((l) => done.includes(l.id)).length;
  const next = lessons.find((l) => !done.includes(l.id));
  const list = (links: Course["general"]) => (
    <ol className="list outline">
      {links.map((l) => <li key={l.id} data-done={done.includes(l.id) ? "" : undefined}><Link href={`/courses/${course.id}/${l.id}`}><span>{l.title}</span></Link></li>)}
    </ol>
  );
  return (
    <>
      <div className="course-top">
        <Progress done={finished} of={lessons.length} />
        {next && <Link className="button main" href={`/courses/${course.id}/${next.id}`}>{finished ? say.go : say.start} →</Link>}
        {toggle}
      </div>
      {course.stages.map((s, i) => (
        <details key={s.n} className="stage" open={s.lessons.some((l) => l.id === next?.id) || (!next && i === 0)}>
          <summary>{s.name} <span className="muted">{s.lessons.filter((l) => done.includes(l.id)).length}/{s.lessons.length}{s.hold && ` · ${say.hold}`}</span></summary>
          {list(s.lessons)}
          {s.notes.length > 0 && <><h3>{say.notes}</h3>{list(s.notes)}</>}
        </details>
      ))}
      {course.general.length > 0 && <details className="stage"><summary>{say.general}</summary>{list(course.general)}</details>}
    </>
  );
}

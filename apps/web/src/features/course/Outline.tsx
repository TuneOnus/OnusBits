"use client";
import Link from "next/link";
import { useLang } from "@/features/learn";
import { LessonCards, LessonSearch } from "./LessonSearch";
import { Progress } from "./Progress";
import type { Course } from "./types";
import { useDone } from "./useDone";

const says = {
  en: { back: "Courses", hold: "On hold", notes: "Notes and revision", general: "About the handbook", start: "Start learning", go: "Continue", module: "Module", open: "Start", find: "Find a lesson" },
  ta: { back: "Courses", hold: "Hold-ல இருக்கு", notes: "Notes, revision", general: "Handbook பத்தி", start: "ஆரம்பிங்க", go: "தொடருங்க", module: "பகுதி", open: "படிங்க", find: "Lesson தேடுங்க" },
};

/** A course's own page: where this reader is, then its modules with a card for each lesson. */
export function Outline({ course }: { course: Course }) {
  const [lang, toggle] = useLang();
  const { done, last } = useDone();
  const say = says[lang];
  const base = `/courses/${course.id}`;
  const lessons = course.stages.flatMap((s) => s.lessons);
  const finished = lessons.filter((l) => done.includes(l.id)).length;
  // The lesson they were reading, or the first one not yet done.
  const next = lessons.find((l) => l.id === last && !done.includes(l.id)) ?? lessons.find((l) => !done.includes(l.id));
  const cards = (links: Course["general"]) => <LessonCards base={base} lessons={links} done={done} go={say.open} />;
  return (
    <>
      <div className="course-hero">
        <div className="hero-top">
          <Link className="back" href="/courses">← {say.back}</Link>
          {toggle}
        </div>
        <h1>{course.title}</h1>
        <p>{course.stages.length} {course.stages.length === 1 ? "module" : "modules"} · {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"} · English + தமிழ்</p>
        <Progress done={finished} of={lessons.length} />
        <div className="course-top">
          {next && <Link className="button main" href={`${base}/${next.id}`}>{finished || last === next.id ? say.go : say.start} →</Link>}
        </div>
      </div>
      <LessonSearch base={base} lessons={course.stages.flatMap((s) => [...s.lessons, ...s.notes])} label={say.find}>
        {course.stages.map((s, i) => {
          const read = s.lessons.filter((l) => done.includes(l.id)).length;
          return (
            <details key={s.n} className="module" open={s.lessons.some((l) => l.id === next?.id) || (!next && i === 0)}>
              <summary>
                <span className="module-n">{say.module} {i + 1}</span>
                <strong>{s.name}</strong>
                <span className="muted">{read}/{s.lessons.length}{s.hold && ` · ${say.hold}`}</span>
                <progress value={read} max={Math.max(s.lessons.length, 1)} aria-label={`${s.name}: lessons done`} />
              </summary>
              {cards(s.lessons)}
              {s.notes.length > 0 && <><h3>{say.notes}</h3>{cards(s.notes)}</>}
            </details>
          );
        })}
        {course.general.length > 0 && <details className="module"><summary><strong>{say.general}</strong></summary>{cards(course.general)}</details>}
      </LessonSearch>
    </>
  );
}

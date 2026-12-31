"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Playground, type Program } from "@/features/runner";
import { Lesson } from "./Lesson";
import { TryCode } from "./Markdown";
import { Progress } from "./Progress";
import type { Course, CoursePage } from "./types";
import { useDone } from "./useDone";

const minutes = (page: CoursePage) => {
  const words = page.en?.before ?? page.ta?.before ?? "";
  const qa = (page.en?.qa ?? []).map((x) => x.a ?? "").join(" ");
  return Math.max(1, Math.round(`${words} ${qa}`.split(/\s+/).length / 180));
};

/** A lesson with its course beside it, and the code next to the text once it is being run. */
export function LessonView({ course, back, id, page }: { course: Course; back: { href: string; title: string }; id: string; page: CoursePage }) {
  const [program, setProgram] = useState<Program | null>(null);
  const [contents, setContents] = useState(false);
  const { done, mark, visit } = useDone();
  useEffect(() => visit(id), [id, visit]);
  const here = useRef<HTMLAnchorElement>(null);
  const lessons = course.stages.flatMap((s) => s.lessons);
  const all = course.stages.flatMap((s) => [...s.lessons, ...s.notes]);
  const at = all.findIndex((l) => l.id === id);
  const before = at > 0 ? all[at - 1] : undefined;
  const next = at >= 0 ? all[at + 1] : undefined;
  const stage = course.stages.find((s) => [...s.lessons, ...s.notes].some((l) => l.id === id));
  const link = (lesson: string) => `/courses/${course.id}/${lesson}`;
  const finished = lessons.filter((l) => done.includes(l.id)).length;

  useEffect(() => {
    // Only the list moves to the current lesson, never the page.
    const a = here.current, list = a?.closest<HTMLElement>(".lesson-side");
    if (a && list) list.scrollTop = a.offsetTop - list.clientHeight / 2;
  }, [id, contents]);

  return (
    <div className="lesson-layout" data-play={program ? "" : undefined}>
      <button type="button" className="quiet contents-toggle" aria-expanded={contents} onClick={() => setContents((v) => !v)}>
        ☰ Contents · {finished} of {lessons.length} done
      </button>
      <nav className="lesson-side" data-open={contents ? "" : undefined} aria-label="Course contents">
        <Link className="back" href={back.href}>← {back.title}</Link>
        <Progress done={finished} of={lessons.length} />
        {course.stages.map((s) => (
          <details key={s.n} open={s.n === stage?.n}>
            <summary><span>{s.name}</span> <small>{s.lessons.filter((l) => done.includes(l.id)).length}/{s.lessons.length}</small></summary>
            <ol>
              {[...s.lessons, ...s.notes].map((l) => (
                <li key={l.id} data-done={done.includes(l.id) ? "" : undefined}>
                  <Link href={link(l.id)} ref={l.id === id ? here : undefined} aria-current={l.id === id ? "page" : undefined}>{l.title}</Link>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </nav>
      <article className="lesson-main">
        <header>
          <p className="lesson-meta">{stage?.name ?? back.title} · {minutes(page)} min read{done.includes(id) && " · Done ✓"}</p>
          <h1>{page.title}</h1>
        </header>
        <TryCode value={setProgram}>
          <Lesson page={page} quiz={id.endsWith("-quiz")} />
        </TryCode>
        <nav className="turn" aria-label="Lessons">
          {before ? <Link className="button quiet" href={link(before.id)}>← {before.title}</Link> : <span />}
          {next ? <Link className="button main" href={link(next.id)} onClick={() => mark(id)}>Done, next →</Link>
            : <button type="button" className="main" onClick={() => mark(id)} disabled={done.includes(id)}>{done.includes(id) ? "Done ✓" : "Mark as done"}</button>}
        </nav>
      </article>
      {program && <Playground program={program} onClose={() => setProgram(null)} />}
    </div>
  );
}

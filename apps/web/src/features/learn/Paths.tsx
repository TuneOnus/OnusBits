"use client";
import { useEffect, useState } from "react";
import { read, write } from "@/shared/storage";
import type { Topic } from "@/shared/types";
import { pick, Questions, useSolved } from "./Questions";
import type { StudyPath } from "./types";
import { useLang } from "./useLang";

export function Paths({ paths, questions }: { paths: StudyPath[]; questions: Topic[] }) {
  const [lang, toggle] = useLang();
  const solved = useSolved();
  const [on, setOn] = useState(paths[0]?.id);
  useEffect(() => {
    // A link from the level finder names the path. Otherwise the one opened last.
    const wanted = location.hash.slice(1) || read<string>("path", "");
    if (paths.some((p) => p.id === wanted)) setOn(wanted);
  }, [paths]);
  const path = paths.find((p) => p.id === on) ?? paths[0];
  if (!path) return null;
  const all = path.steps.flatMap((s) => pick(questions, s.questions));
  const done = all.filter((q) => solved.has(q.id)).length;
  return (
    <>
      <div className="bar">
        {paths.map((p) => (
          <button key={p.id} className="quiet" aria-pressed={p.id === path.id} onClick={() => { setOn(p.id); write("path", p.id); }}>{p.name}</button>
        ))}
        {toggle}
      </div>
      <p lang={lang}>{path.about[lang]}</p>
      <p>
        <strong>{done} of {all.length} solved.</strong> <span className="muted">A tick appears when a question passes all its tests.</span>
      </p>
      <progress className="done" max={all.length || 1} value={done} aria-label={`${path.name} path`} />
      {path.steps.map((step, i) => {
        const some = pick(questions, step.questions);
        if (!some.length) return null;
        return (
          <section key={step.title}>
            <h2>{i + 1}. {step.title} <small className="muted">{some.filter((q) => solved.has(q.id)).length}/{some.length}</small></h2>
            <Questions questions={some} solved={solved} />
          </section>
        );
      })}
    </>
  );
}

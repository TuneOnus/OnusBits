"use client";
import Link from "next/link";
import { useState } from "react";
import type { Learn } from "./types";
import { useLang } from "./useLang";

/** The first answer counts 0, the next 1, the last 2. */
export const resultFor = (guide: Learn["guide"], answers: number[]) => {
  const total = answers.reduce((a, b) => a + b, 0);
  return guide.results.find((r) => total <= r.upTo) ?? guide.results.at(-1)!;
};

export function Guide({ guide, names }: { guide: Learn["guide"]; names: Record<string, string> }) {
  const [lang, toggle] = useLang();
  const [answers, setAnswers] = useState<number[]>([]);
  const at = answers.length;
  const q = guide.questions[at];
  const result = q ? null : resultFor(guide, answers);
  return (
    <>
      {toggle}
      {q ? (
        <section className="card-block" lang={lang}>
          <p className="muted">Question {at + 1} of {guide.questions.length}</p>
          <h2>{q.ask[lang]}</h2>
          {q.options.map((o, i) => <button key={`${at}.${i}`} className="quiet" onClick={() => setAnswers([...answers, i])}>{o[lang]}</button>)}
        </section>
      ) : (
        <section className="card-block" role="status">
          <h2>Your level: {names[result!.path]}</h2>
          <p lang={lang}>{result!.say[lang]}</p>
          <Link className="button main" href={`/learn/paths#${result!.path}`}>Open the {names[result!.path]} path</Link>
        </section>
      )}
      {at > 0 && (
        <div className="bar">
          <button className="quiet" onClick={() => setAnswers(answers.slice(0, -1))}>Back</button>
          <button className="quiet" onClick={() => setAnswers([])}>Start again</button>
        </div>
      )}
    </>
  );
}

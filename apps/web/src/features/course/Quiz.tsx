"use client";
import { useState } from "react";
import { inline } from "./Markdown";

export type Question = { q: string; options: { key: string; text: string }[]; answer: string; why: string };

/** A stage quiz as its page writes it: numbered questions with lettered options, then "### Answers". */
export function parseQuiz(text: string): Question[] | null {
  const [asked, answers] = text.split(/^### .*$/m);
  if (!asked || !answers) return null;
  const all: Question[] = [];
  for (const line of asked.split("\n")) {
    const q = line.match(/^\*\*(\d+)\.\*\* (.+)$/);
    const option = line.match(/^- ([A-D])\. (.+)$/);
    if (q) all.push({ q: q[2]!, options: [], answer: "", why: "" });
    else if (option) all.at(-1)?.options.push({ key: option[1]!, text: option[2]! });
  }
  for (const [, n, key, why] of answers.matchAll(/^(\d+)\. \*\*([A-D])\.\*\* ?(.*)$/gm)) {
    const x = all[Number(n) - 1];
    if (x) Object.assign(x, { answer: key, why });
  }
  return all.length > 0 && all.every((x) => x.options.length > 1 && x.options.some((o) => o.key === x.answer)) ? all : null;
}

export function Quiz({ questions, ta }: { questions: Question[]; ta: boolean }) {
  const [picked, setPicked] = useState<Record<number, string>>({});
  const answered = Object.keys(picked).length;
  const right = questions.filter((x, i) => picked[i] === x.answer).length;
  return (
    <div className="quiz">
      {questions.map((x, i) => (
        <fieldset key={i}>
          <legend>{i + 1}. {inline(x.q)}</legend>
          {x.options.map((o) => {
            const mine = picked[i] === o.key;
            const shown = picked[i] !== undefined;
            return (
              <button key={o.key} type="button" className="quiet" disabled={shown} aria-pressed={mine}
                data-result={shown && o.key === x.answer ? "right" : mine ? "wrong" : undefined}
                onClick={() => setPicked((p) => ({ ...p, [i]: o.key }))}>
                <b>{o.key}</b> <span>{inline(o.text)}</span>
              </button>
            );
          })}
          {picked[i] !== undefined && (
            <p role="status" className={picked[i] === x.answer ? "good" : "bad"}>
              {picked[i] === x.answer ? (ta ? "சரி." : "Correct.") : ta ? `தப்பு. சரியான பதில் ${x.answer}.` : `Not quite. The answer is ${x.answer}.`} {inline(x.why)}
            </p>
          )}
        </fieldset>
      ))}
      <p className="quiz-score">
        {ta ? `${questions.length}-ல ${right} சரி` : `${right} of ${questions.length} correct`}
        {answered === questions.length && <button type="button" className="quiet" onClick={() => setPicked({})}>{ta ? "மறுபடி" : "Try again"}</button>}
      </p>
    </div>
  );
}

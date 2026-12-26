"use client";
import Link from "next/link";
import type { Coach } from "@/shared/types";
import type { Question, TalkWork } from "./types";

export const StrongAnswer = ({ q, coach }: { q: Question; coach: Coach }) => (
  <>
    <ul>{q.points.map((p) => <li key={p}>{p}</li>)}</ul>
    {coach === "ta" && q.ta && <p lang="ta">{q.ta}</p>}
  </>
);

export function Details({ work, coach, again }: { work: TalkWork; coach: Coach; again?: (q: Question) => string }) {
  return (
    <section>
      <h2>What a strong answer covers</h2>
      <p className="muted">You answered {work.answered} of {work.questions.length}.</p>
      {work.questions.map((q, i) => (
        <div key={q.ask.en} className="qa">
          <h3 lang={coach}>{i + 1}. {q.ask[coach]}</h3>
          {work.answers[i] && <details><summary>Your answer</summary><p>{work.answers[i]}</p></details>}
          <StrongAnswer q={q} coach={coach} />
          {again && <p><Link href={again(q)}>Answer this one again</Link></p>}
        </div>
      ))}
    </section>
  );
}

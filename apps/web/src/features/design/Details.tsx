"use client";
import type { Coach } from "@/shared/types";
import { boardText, checkBoard } from "./rules";
import type { DesignTopic, DesignWork } from "./types";

export const Walk = ({ t, coach }: { t: DesignTopic; coach: Coach }) => (
  <>
    <ol>{t.walk.map((x) => <li key={x}>{x}</li>)}</ol>
    {coach === "ta" && <p lang="ta">{t.walkTa}</p>}
  </>
);

export function Details({ question: t, work, coach }: { question: DesignTopic; work: DesignWork; coach: Coach }) {
  return (
    <>
      <section>
        <h2>Your board</h2>
        <ul className="checks">
          {checkBoard(t, work).map((c) => (
            <li key={c.say} data-ok={c.ok}><strong>{c.say}</strong> <span className="muted">{c.ok ? "" : "Missing. "}{c.why}</span></li>
          ))}
        </ul>
        <p className="muted">These checks only look for parts and arrows. A different design can be just as good if you can defend it.</p>
        <details><summary>What you drew and wrote</summary><pre>{boardText(work)}{work.notes && `\n\n${work.notes}`}</pre></details>
      </section>
      <section>
        <h2>One strong design</h2>
        <Walk t={t} coach={coach} />
        <h3>Questions to be ready for</h3>
        <ul>{t.deeper.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
    </>
  );
}

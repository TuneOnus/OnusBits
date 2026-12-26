"use client";
import type { Coach } from "@/shared/types";
import type { ClassTopic, ClassWork } from "./types";

export const Shape = ({ t, coach }: { t: ClassTopic; coach: Coach }) => (
  <>
    <ul>{t.shape.map((x) => <li key={x}>{x}</li>)}</ul>
    {coach === "ta" && <p lang="ta">{t.shapeTa}</p>}
  </>
);

export function Details({ question: t, work, coach }: { question: ClassTopic; work: ClassWork; coach: Coach }) {
  return (
    <>
      <section>
        <h2>One good shape</h2>
        <Shape t={t} coach={coach} />
        <h3>What part 2 changed</h3>
        <ul>{t.change.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <section>
        <h2>Your code</h2>
        {!work.first && <p>You finished before part 2.</p>}
        {work.first && <details><summary>First version</summary><pre>{work.first}</pre></details>}
        <details><summary>{work.first ? "After part 2" : "Show what you wrote"}</summary><pre>{work.code}</pre></details>
      </section>
    </>
  );
}

"use client";
import type { Coach } from "@/shared/types";
import { getTopic } from "./topics";
import type { ClassTopic, ClassWork } from "./types";

export const Shape = ({ t }: { t: ClassTopic }) => (
  <>
    <ul>{t.shape.map((x) => <li key={x}>{x}</li>)}</ul>
    <p lang="ta">{t.shapeTa}</p>
  </>
);

export function Details({ topicId, work }: { topicId: string; work: ClassWork; coach: Coach }) {
  const t = getTopic(topicId)!;
  return (
    <>
      <section>
        <h2>One good shape</h2>
        <Shape t={t} />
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

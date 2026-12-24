"use client";
import type { Coach } from "@/shared/types";
import { getBuild } from "./builds";
import { getReview } from "./reviews";
import { findBugs } from "./rules";
import type { BuildWork, ReviewWork } from "./types";

export function ReviewDetails({ topicId, work, coach }: { topicId: string; work: ReviewWork; coach: Coach }) {
  const t = getReview(topicId)!;
  const lines = t.code.split("\n");
  return (
    <section>
      <h2>What was wrong in it</h2>
      <p className="muted">You {work.decision === "merge" ? "approved it" : work.decision === "change" ? "asked for changes" : "didn't decide"}.</p>
      <ul className="checks">
        {findBugs(t, work.comments).map((b) => (
          <li key={b.say} data-ok={Boolean(b.found)}>
            <strong>{b.found ? "Found" : "Missed"}, line {b.lines[0]}:</strong> <span lang={coach}>{coach === "ta" ? b.ta : b.say}</span>
            <pre>{lines.slice(b.lines[0] - 1, b.lines[1]).join("\n")}</pre>
            {b.found && <p className="muted">You wrote: {b.found.text}</p>}
          </li>
        ))}
      </ul>
      <details><summary>A fixed version</summary><pre>{t.solution}</pre></details>
      {work.fixed !== t.code && <details><summary>Your version</summary><pre>{work.fixed}</pre></details>}
    </section>
  );
}

export function BuildDetails({ topicId, work }: { topicId: string; work: BuildWork; coach: Coach }) {
  const t = getBuild(topicId)!;
  return (
    <>
      <section>
        <h2>Mistakes to catch</h2>
        <ul>{t.traps.map((x) => <li key={x}>{x}</li>)}</ul>
        <p lang="ta">{t.trapsTa}</p>
        <p className="muted">
          You took {work.taken} and refused {work.refused} of the assistant's changes, and ran the tests {work.runs} {work.runs === 1 ? "time" : "times"}.
        </p>
      </section>
      <section>
        <h2>The code</h2>
        <p>{work.result ? <strong className={work.result.passed === work.result.total ? "good" : "bad"}>{work.result.passed} of {work.result.total} tests passed.</strong> : "You finished without submitting."}</p>
        <details><summary>Your version</summary><pre>{work.code}</pre></details>
        <details><summary>One that passes everything</summary><pre>{t.solution}</pre></details>
        <details><summary>Your plan and the talk</summary><pre>{work.plan}{work.messages.map((m) => `\n\n${m.who === "you" ? "You" : "Assistant"}: ${m.text}`).join("")}</pre></details>
      </section>
    </>
  );
}

"use client";
import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import type { RoundInfo, Topic } from "@/shared/types";
import { activity, due, isSolved, levelFor, pickNext, roomPath, streak } from "./plan";
import { useHistory } from "./useHistory";

const WEEKS = 12;
const day = (at: string) => new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** What to do next and how it has been going. `welcome` shows until there is something to show. */
export function Dashboard({ rounds, topics, welcome }: { rounds: Record<string, RoundInfo<any, any>>; topics: Record<string, Topic[]>; welcome: ReactNode }) {
  const history = useHistory();
  const shown = Boolean(history?.length);
  // This list appears after the page has jumped to a section below it, and pushes that section down. Jump again.
  useEffect(() => {
    if (shown && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [shown]);
  if (!history?.length) return welcome;
  const now = Date.now();
  const of = (kind: string) => topics[kind] ?? [];
  const today = due(history, now).filter((e) => rounds[e.kind] && of(e.kind).some((t) => t.id === e.topicId)).slice(0, 5);
  const last = history[0];
  // More of the same kind, or the first kind with something else to do: "Your resume" has only one round.
  const kind = [last.kind, ...Object.keys(rounds)].find((k) => rounds[k] && of(k).some((t) => t.id !== last.topicId));
  const next = kind === undefined ? undefined : { kind, topic: pickNext(kind, of(kind), history, last.topicId) };
  const days = activity(history, WEEKS * 7, now);
  const run = streak(history, now);
  return (
    <>
      {(today.length > 0 || next) && <section>
        <h1>{today.length ? "Do these again today" : "Next for you"}</h1>
        {today.length > 0 && <p className="muted">Coming back after 3, 7 and 21 days is what makes it stick.</p>}
        <ul className="list">
          {today.map((e) => (
            <li key={e.id}>
              <Link href={roomPath("practice", e.kind, e.topicId)}>
                <span><strong>{e.title}</strong><br /><span className="muted">{rounds[e.kind].name}, last done {day(e.at)}</span></span>
                <span className={e.solved ? "good" : "muted"}>{e.solved ? "Solved" : "Not solved yet"}</span>
              </Link>
            </li>
          ))}
          {next && (
            <li>
              <Link href={roomPath(last.mode, next.kind, next.topic.id)}>
                <span><strong>{next.topic.title}</strong><br /><span className="muted">New {rounds[next.kind].name.toLowerCase()} round at your level</span></span>
                <span className="muted">{next.topic.level}</span>
              </Link>
            </li>
          )}
        </ul>
      </section>}

      <section>
        <h2>{run ? `${run} ${run === 1 ? "day" : "days"} in a row` : "Last 12 weeks"}</h2>
        <div className="days" role="img" aria-label={`Days with practice in the last ${WEEKS} weeks: ${days.filter((d) => d.count).length}`}>
          {days.map((d) => <i key={d.day} title={`${day(d.day)}: ${d.count}`} data-count={Math.min(3, d.count)} />)}
        </div>
      </section>

      <section>
        <h2>By kind of round</h2>
        <ul className="list">
          {Object.values(rounds).map((r) => {
            const mine = history.filter((e) => e.kind === r.kind);
            const scores = mine.flatMap((e) => (e.score === null ? [] : [e.score]));
            const solved = of(r.kind).filter((t) => isSolved(r.kind, t.id, history)).length;
            return (
              <li key={r.kind}>
                <Link href={`/practice/${r.kind}`}>
                  <span><strong>{r.name}</strong><br /><span className="muted">{mine.length ? `Your level: ${levelFor(r.kind, history).toLowerCase()}` : "Not tried yet"}</span></span>
                  {scores.length > 0 && <span className="muted">Last scores: {scores.slice(0, 3).reverse().join(", ")}</span>}
                  <span className="muted">{solved} of {of(r.kind).length} done</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2>Recent</h2>
        <ul className="list">
          {history.slice(0, 6).map((e) => (
            <li key={e.id}>
              {e.kind === "mobile" ? (
                <div className="bar">
                  <strong>{e.title}</strong>
                  <span className="muted">Mobile practice, {day(e.at)}</span>
                  <span>{e.score === null ? (e.solved ? "Confident" : "Needs practice") : (e.solved ? "Correct" : "Incorrect")}</span>
                </div>
              ) : <Link href={`/report/${e.id}`}>
                <span><strong>{e.title}</strong><br /><span className="muted">{rounds[e.kind]?.name} {e.mode}, {day(e.at)}</span></span>
                <span>{e.score === null ? "Not scored" : `${e.score} / 100`}</span>
              </Link>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

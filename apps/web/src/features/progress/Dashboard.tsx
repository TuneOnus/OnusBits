"use client";
import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import type { RoundInfo, Topic } from "@/shared/types";
import { steps } from "./next";
import { NextStep } from "./NextStep";
import { activity, isSolved, levelFor, streak } from "./plan";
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
  const today = steps(history, topics, rounds, now);
  const [first, ...rest] = today.list;
  const days = activity(history, WEEKS * 7, now);
  const run = streak(history, now);
  const solved = Object.keys(rounds).reduce((n, kind) => n + of(kind).filter((t) => isSolved(kind, t.id, history)).length, 0);
  const tried = Object.values(rounds).filter((r) => history.some((e) => e.kind === r.kind));
  const untried = Object.values(rounds).filter((r) => !tried.includes(r) && of(r.kind).length > 0);
  return (
    <>
      <div className="dash">
        {first && <section>
          <h2>{today.due ? "Do these again today" : "Next for you"}</h2>
          {today.due > 0 && <p className="muted">Coming back after 3, 7 and 21 days is what makes it stick.</p>}
          <NextStep step={first} />
          {rest.length > 0 && <ul className="list">
            {rest.map((s) => (
              <li key={s.key}>
                <Link href={s.href}>
                  <span><strong>{s.title}</strong><br /><span className="muted">{s.line}</span></span>
                  <span className={s.solved ? "good" : "muted"}>{s.state}</span>
                </Link>
              </li>
            ))}
          </ul>}
        </section>}

        <section className="stats">
          <h2>{run ? `${run} ${run === 1 ? "day" : "days"} in a row` : "Last 12 weeks"}</h2>
          <dl>
            <div><dt>Rounds done</dt><dd>{history.length}</dd></div>
            <div><dt>Exercises solved</dt><dd>{solved}</dd></div>
            <div><dt>Due today</dt><dd>{today.due}</dd></div>
          </dl>
          <div className="days" role="img" aria-label={`Days with practice in the last ${WEEKS} weeks: ${days.filter((d) => d.count).length}`}>
            {days.map((d) => <i key={d.day} title={`${day(d.day)}: ${d.count}`} data-count={Math.min(3, d.count)} />)}
          </div>
        </section>
      </div>

      {tried.length > 0 && <section>
        <h2>By kind of round</h2>
        <ul className="kinds">
          {tried.map((r) => {
            const scores = history.filter((e) => e.kind === r.kind).flatMap((e) => (e.score === null ? [] : [e.score]));
            const done = of(r.kind).filter((t) => isSolved(r.kind, t.id, history)).length;
            return (
              <li key={r.kind}>
                <Link href={`/practice/${r.kind}`}>
                  <strong>{r.name}</strong>
                  <span className="muted">Your level: {levelFor(r.kind, history).toLowerCase()}</span>
                  <progress value={done} max={Math.max(of(r.kind).length, 1)} aria-label={`${r.name}: exercises solved`} />
                  <span className="muted">{done} of {of(r.kind).length} done</span>
                  {scores.length > 0 && <span className="muted">Last scores: {scores.slice(0, 3).reverse().join(", ")}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
        {untried.length > 0 && <p className="muted">Not tried yet: {untried.map((r, i) => <span key={r.kind}>{i > 0 && ", "}<Link href={`/practice/${r.kind}`}>{r.name}</Link></span>)}</p>}
      </section>}

      <section>
        <h2>Recent</h2>
        <ul className="list">
          {history.slice(0, 4).map((e) => (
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

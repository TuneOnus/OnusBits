"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Review } from "@/features/interviewer";
import { getHistory, pickNext, roomPath } from "@/features/progress";
import { api, ApiError } from "@/shared/api";
import { Header } from "@/shared/Header";
import { getPerson } from "@/shared/storage";
import type { RoundInfo, Topic } from "@/shared/types";
import { loadReport, saveReport } from "./reports";
import { overall, scoreParts } from "./score";
import type { Report } from "./types";

const word = (n: number) =>
  n >= 80 ? "Ready for the real one." : n >= 60 ? "Close. Fix one or two things." : n >= 40 ? "A base to build on." : "A first try. Look at the points below, then go again.";

export function ReportView({ id, rounds, topics }: { id: string; rounds: Record<string, RoundInfo<any, any>>; topics: Record<string, Topic[]> }) {
  const [report, setReport] = useState<Report | null | undefined>(undefined);
  const [error, setError] = useState("");
  const asked = useRef(false);

  const review = useCallback(async (r: Report) => {
    setError("");
    try {
      const { kind, question, coach, company, mode, turns, work } = r;
      const { review } = await api<{ review: Review | null }>("/api/report", { kind, topicId: question.id, coach, company, mode, turns, work });
      const next: Report = { ...r, review, reviewState: review ? "done" : "none" };
      saveReport(rounds[r.kind], next);
      setReport(next);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "The review didn't load.");
    }
  }, [rounds]);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void loadReport(id).then((r) => {
      setReport(r);
      if (r?.reviewState === "pending") void review(r);
    });
  }, [id, review]);

  if (report === undefined) return <Header />;
  const info = report && rounds[report.kind];
  if (!report || !info)
    return (
      <>
        <Header />
        <main className="page">
          <h1>This report isn't here</h1>
          <p>
            {getPerson()
              ? "Your account keeps the newest 60 reports. A report on your resume stays in the browser where you did the round."
              : "Without an account, reports are kept only in the browser where you did the round. The oldest are removed after 60."}
          </p>
          <Link className="button main" href="/interview">Choose a round</Link>
        </main>
      </>
    );

  const r = report.review;
  const waiting = report.reviewState === "pending" && !error;
  const score = overall(info, report);
  const minus = info.minus?.(report.work);
  const tries = getHistory().filter((e) => e.kind === report.kind && e.topicId === report.question.id && e.at <= report.at);
  const before = Math.max(-1, ...tries.filter((e) => e.id !== report.id).map((e) => e.score ?? -1));
  const others = topics[report.kind] ?? [];
  const next = others.length > 1 ? pickNext(report.kind, others, getHistory(), report.question.id) : null;

  return (
    <>
      <Header />
      <main className="page report">
        <section className="score">
          <div>
            <p className="muted">{info.name}: {report.question.title}</p>
            <h1>
              {waiting ? "Reading your work…" : score === null ? "Not scored" : <><span className="number">{score}</span> out of 100</>}
            </h1>
            {!waiting && score !== null && <p>{word(score)}{tries.length > 1 && before >= 0 && (score > before ? ` Your best so far, up from ${before}.` : ` Your best is ${before}.`)}</p>}
            {report.reviewState === "none" && (
              <p>
                {score === null
                  ? "Only the AI can score this kind of round, and it is off. Compare your answers with the points below."
                  : "This is a demo score, from the parts the app can check by itself."}
              </p>
            )}
            {error && <p role="alert" className="bad">{error} <button className="link" onClick={() => review(report)}>Try again</button></p>}
            <p className="muted">{Math.max(1, Math.round(report.seconds / 60))} {Math.round(report.seconds / 60) > 1 ? "minutes" : "minute"}, try {Math.max(1, tries.length)}{report.company && `, preparing for ${report.company}`}</p>
            {!!minus?.points && <p className="muted">{minus.why}: −{minus.points} points</p>}
          </div>
          <dl className="parts">
            {scoreParts(info, report).map((x) => (
              <div key={x.key}>
                <dt>{x.label}</dt>
                <dd>
                  <span className="track"><span style={{ width: `${x.score ?? 0}%` }} /></span>
                  <span>{x.score ?? (waiting ? "…" : "Needs AI")}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {r && (
          <section lang={report.coach}>
            <h2 lang="en">Feedback</h2>
            <p>{r.summary}</p>
            <h3 lang="en">What went well</h3>
            <ul>{r.strengths.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3 lang="en">Do this next time</h3>
            <ul>{r.improvements.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3 lang="en">How a strong candidate would say it</h3>
            <p>{r.sampleAnswer}</p>
          </section>
        )}
        {!!r?.checks.length && (
          <section lang={report.coach}>
            <h2 lang="en">{r.checks.filter((c) => c.state === "met").length} of {r.checks.length} met</h2>
            <ul className="checks">
              {r.checks.map((c) => (
                <li key={c.say} data-ok={c.state === "met"} data-state={c.state}>
                  <strong lang="en">{c.say}</strong> <span className="muted">{c.state === "partly" && "Partly. "}{c.why}</span>
                  {c.quote && <pre>{c.quote}</pre>}
                </li>
              ))}
            </ul>
          </section>
        )}
        {!!r?.answers.length && (
          <section lang={report.coach}>
            <h2 lang="en">Answer by answer</h2>
            {r.answers.map((a) => (
              <details key={a.question}>
                <summary>{a.question} <span className="muted">{a.score} / 100</span></summary>
                <p>{a.feedback}</p>
                <p><strong lang="en">A stronger answer:</strong> {a.better}</p>
              </details>
            ))}
          </section>
        )}

        <info.Details question={report.question} work={report.work} coach={report.coach} />

        {report.turns.length > 0 && (
          <section>
            <details>
              <summary>Everything that was said</summary>
              <ol className="script">
                {report.turns.map((t, i) => (
                  <li key={i}><strong>{t.who === "interviewer" ? "Interviewer" : t.who === "candidate" ? "You" : "App"}:</strong> {t.text}</li>
                ))}
              </ol>
            </details>
          </section>
        )}

        <div className="bar">
          {next && <Link className="button main" href={roomPath(report.mode, report.kind, next.id)}>Next at your level: {next.title}</Link>}
          <Link className="button quiet" href={roomPath(report.mode, report.kind, report.question.id)}>Do this one again</Link>
          {info.keep && <Link className="button quiet" href={`${roomPath("practice", report.kind, report.question.id)}?from=${report.id}`}>Keep working on it</Link>}
        </div>
      </main>
    </>
  );
}

"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getProblem, POINTS_PER_HINT, problems } from "@/features/coding";
import { api, ApiError } from "@/shared/api";
import { Header } from "@/shared/Header";
import type { Coach } from "@/shared/types";
import { getReport, saveReport } from "./reports";
import { overall, scoreParts } from "./score";
import type { AiReview, Report } from "./types";

export function ReportView({ id }: { id: string }) {
  const [report, setReport] = useState<Report | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [lang, setLang] = useState<Coach>("en");
  const asked = useRef(false);

  const review = useCallback(async (r: Report) => {
    setError("");
    try {
      const { problemId, coach, codeLang, code, turns, hintsUsed, explainedFirst, submission } = r;
      const { review } = await api<{ review: AiReview | null }>("/api/report", {
        problemId, coach, codeLang, code, turns, hintsUsed, explainedFirst, submission,
      });
      const next: Report = { ...r, review, reviewState: review ? "done" : "none" };
      saveReport(next);
      setReport(next);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "The review didn't load.");
    }
  }, []);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    const r = getReport(id) ?? null;
    setReport(r);
    if (r) setLang(r.coach);
    if (r?.reviewState === "pending") void review(r);
  }, [id, review]);

  if (report === undefined) return <Header />;
  const p = report && getProblem(report.problemId);
  if (!report || !p)
    return (
      <>
        <Header />
        <main className="home">
          <h1>This report isn't in this browser</h1>
          <p>Reports are kept only on the device where you did the interview.</p>
          <Link className="button main" href="/">Choose a problem</Link>
        </main>
      </>
    );

  const { submission: s, review: r } = report;
  const waiting = report.reviewState === "pending" && !error;
  const next = problems[(problems.indexOf(p) + 1) % problems.length];

  return (
    <>
      <Header />
      <main className="report">
        <section className="score">
          <div>
            <p className="muted">{p.title}</p>
            <h1>{waiting ? "Reading your interview…" : <><span className="number">{overall(p, report)}</span> out of 100</>}</h1>
            {report.reviewState === "none" && <p>This is a demo score, from your tests and complexity only.</p>}
            {error && <p role="alert" className="bad">{error} <button className="link" onClick={() => review(report)}>Try again</button></p>}
            {report.hintsUsed > 0 && <p className="muted">{report.hintsUsed} {report.hintsUsed === 1 ? "hint" : "hints"} used: −{report.hintsUsed * POINTS_PER_HINT} points</p>}
          </div>
          <dl className="parts">
            {scoreParts(p, report).map((x) => (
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

        <section>
          <h2>Your code</h2>
          {s ? (
            <>
              <p>
                <strong className={s.passed === s.total ? "good" : "bad"}>{s.passed} of {s.total} tests passed.</strong>{" "}
                {s.firstProblem && <span>{s.firstProblem}</span>}
              </p>
              <p>
                You said {s.time} time and {s.space} extra memory. The target is {p.time.best} and {p.space.best}
                {(p.time.fine || p.space.fine) && `, and ${[...(p.time.fine ?? []).map((x) => `${x} time`), ...(p.space.fine ?? []).map((x) => `${x} memory`)].join(" or ")} is acceptable`}.
              </p>
            </>
          ) : (
            <p>You finished without submitting, so the code and complexity count as 0.</p>
          )}
          <details><summary>Show what you wrote</summary><pre>{report.code}</pre></details>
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
            <p className="sample">{r.sampleAnswer}</p>
          </section>
        )}

        <section>
          <div className="bar">
            <h2>How it works</h2>
            <button className="quiet" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
            <button className="quiet" aria-pressed={lang === "ta"} onClick={() => setLang("ta")} lang="ta">தமிழ்</button>
          </div>
          <p lang={lang}><strong>Pattern: {p.pattern[lang]}</strong></p>
          <ol lang={lang}>{p.explain[lang].map((x) => <li key={x}>{x}</li>)}</ol>
          <details><summary>Show a full solution</summary><pre>{p.solution[report.codeLang]}</pre></details>
        </section>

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

        <div className="bar">
          <Link className="button main" href={`/interview/${next.id}`}>Next: {next.title}</Link>
          <Link className="button quiet" href={`/interview/${p.id}`}>Try this one again</Link>
        </div>
      </main>
    </>
  );
}

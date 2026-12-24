"use client";
import { useEffect, useState } from "react";
import type { Status } from "@/features/access";
import { api, ApiError } from "@/shared/api";
import { compare } from "./honest";
import { applyEdits, linesOf } from "./lines";
import { questionsFrom } from "./questions";
import { setInterview } from "./interview";
import type { Doc, Tailored } from "./types";

/** Fits a resume to one job, line by line, and starts an interview about both. */
export function Tailor({ doc, onSave, onInterview }: { doc: Doc; onSave: (d: Doc) => void; onInterview: () => void }) {
  const [job, setJob] = useState(doc.job?.text ?? "");
  const [status, setStatus] = useState<Status | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [result, setResult] = useState<Tailored | null>(null);
  const [no, setNo] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => void api<Status>("/api/status").then(setStatus).catch(() => {}), []);

  const lines = linesOf(doc.html);
  const enough = job.trim().length >= 40;
  const match = enough ? compare(job, lines) : null;
  const aiOn = status?.access === "ai";
  const mayStart = enough && lines.length >= 3 && (!aiOn || agreed);

  async function run() {
    setWaiting(true);
    setError("");
    try {
      setNo([]);
      setResult(await api<Tailored>("/api/tailor", { lines, job: job.trim(), agreed }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "It didn't work this time. Try again.");
    } finally {
      setWaiting(false);
    }
  }
  function save() {
    const edits = result!.edits.filter((_, i) => !no.includes(i));
    onSave({
      id: crypto.randomUUID(), name: `${name.trim() || "New job"}, tailored`, at: new Date().toISOString(),
      html: applyEdits(doc.html, edits), job: { text: job.trim(), masterId: doc.job?.masterId ?? doc.id },
    });
  }

  return (
    <div className="tailor">
      <h2>Fit it to a job</h2>
      <label className="field">Paste the job description<textarea rows={8} maxLength={12000} value={job} onChange={(e) => { setJob(e.target.value); setResult(null); }} /></label>
      {match && (
        <p>
          Your resume names {match.found.length} of the {match.found.length + match.missing.length} things this job repeats or names.
          {match.missing.length > 0 && <> Not in it: <strong>{match.missing.join(", ")}</strong>. Add one only if it is true.</>}
        </p>
      )}
      {aiOn && enough && (
        <label className="hint agree">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            {status.freeTier
              ? "This app runs on Google's free tier. Google may use my resume and this job text to improve its products, and people there may read it. Send it anyway."
              : "Send my resume and this job text to the AI service that runs this app."}
          </span>
        </label>
      )}
      {aiOn && status.freeTier && enough && <p lang="ta" className="muted">இலவச Google key-ல resume அனுப்பினா Google அதை use பண்ணலாம், ஆட்கள் படிக்கலாம். Phone, email, முகவரியை எடுத்துட்டு அனுப்புறது நல்லது.</p>}
      <div className="bar">
        <button className="main" disabled={!aiOn || !mayStart || waiting} onClick={run}>{waiting ? "Reading both…" : "Suggest changes"}</button>
        <button className="quiet" disabled={!mayStart} onClick={() => {
          const stored = setInterview({ questions: questionsFrom(lines, job), context: `Resume:\n${lines.join("\n")}\n\nJob:\n${job}`.slice(0, 16_000) });
          if (stored) onInterview();
          else setError("Could not save interview details. Free up browser storage and try again.");
        }}>Interview me on this</button>
      </div>
      {status && !aiOn && <p className="muted">Suggesting changes needs the AI, and it is off. The comparison and the interview questions work without it.</p>}
      {error && <p className="bad" role="alert">{error}</p>}
      {result && (
        <>
          <h3>{result.edits.length ? "Take only what is true" : "No line needs changing"}</h3>
          {result.refused > 0 && <p className="muted">{result.refused} more {result.refused === 1 ? "suggestion was" : "suggestions were"} thrown away for adding or dropping a fact.</p>}
          {result.edits.map((e, i) => (
            <div className="change" key={e.line} data-no={no.includes(i)}>
              <pre className="out">{lines[e.line]}</pre>
              <pre className="in">{e.text}</pre>
              <label><input type="checkbox" checked={!no.includes(i)} onChange={(x) => setNo(x.target.checked ? no.filter((n) => n !== i) : [...no, i])} /> {e.why}</label>
            </div>
          ))}
          {result.missing.length > 0 && <p>The job also asks for: {result.missing.join(", ")}. These were not added.</p>}
          {result.edits.length > 0 && (
            <div className="bar">
              <input aria-label="Name for this version" placeholder="Company or role" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
              <button className="main" onClick={save}>Save as a new version</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

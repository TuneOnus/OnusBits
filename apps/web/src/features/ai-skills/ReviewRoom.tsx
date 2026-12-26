"use client";
import { useRef, useState } from "react";
import { RoomFrame, useInterview } from "@/features/interviewer";
import { Editor } from "@/shared/Editor";
import { Ticks } from "@/shared/Ticks";
import type { RoomProps } from "@/shared/types";
import { SeniorityPick, useTests } from "./parts";
import type { Comment, Result, ReviewTopic, ReviewWork, Severity } from "./types";

const severities: [Severity, string][] = [["must", "Must fix"], ["should", "Should fix"], ["small", "Small thing"]];
const nameOf = (s: Severity) => severities.find(([id]) => id === s)![1];

export function ReviewRoom({ question: t, mode, onFinish }: RoomProps<ReviewWork, ReviewTopic>) {
  const lines = t.code.trimEnd().split("\n");
  const [seniority, setSeniority] = useState<ReviewWork["seniority"]>("mid");
  const [comments, setComments] = useState<Comment[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const decision = useRef<ReviewWork["decision"]>(""); // refs: the interviewer is asked before the next render
  const result = useRef<Result | null>(null);
  const fixed = useRef(t.code);
  const tests = useTests(t);
  const iv = useInterview<"work" | "after", ReviewWork>({
    kind: "code-review", question: t, mode, onFinish,
    work: () => ({ seniority, comments, decision: decision.current, fixed: fixed.current, result: result.current }),
  });

  const send = (d: "merge" | "change") => {
    decision.current = d;
    setOpen(null);
    iv.note(d === "merge" ? "Approved the change" : "Asked for changes", "after", "react");
  };

  const reading = (
    <>
      <ol className="code-lines">
        {lines.map((text, i) => {
          const n = i + 1;
          return (
            <li key={n}>
              <button className="code-line" disabled={iv.stage !== "work"} aria-label={`Comment on line ${n}`} onClick={() => setOpen(open === n ? null : n)}>
                <span className="muted">{n}</span><code>{text || " "}</code>
              </button>
              {comments.map((c, k) => c.line === n && (
                <div className="comment" key={k}>
                  <strong>{nameOf(c.severity)}:</strong> {c.text}
                  {iv.stage === "work" && <button className="link" onClick={() => setComments(comments.filter((_, j) => j !== k))}>Remove</button>}
                </div>
              ))}
              {open === n && (
                <form className="comment" onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  setComments([...comments, { line: n, severity: f.get("severity") as Severity, text: String(f.get("text")).trim() }]);
                  setOpen(null);
                }}>
                  <textarea name="text" aria-label="Your comment" rows={3} maxLength={1000} required autoFocus placeholder="What goes wrong, with which input, and what should it do?" />
                  <div className="bar">
                    <select name="severity" aria-label="How serious is it?">{severities.map(([s, label]) => <option key={s} value={s}>{label}</option>)}</select>
                    <button className="main">Add comment</button>
                  </div>
                </form>
              )}
            </li>
          );
        })}
      </ol>
      {iv.stage === "work" && (
        <div className="gate">
          <p>{comments.length ? `${comments.length} ${comments.length === 1 ? "comment" : "comments"}. Would you let this in?` : "Click a line to comment on it."}</p>
          <span className="bar">
            <button className="quiet" disabled={iv.thinking} onClick={() => send("merge")}>Approve</button>
            <button className="main" disabled={iv.thinking} onClick={() => send("change")}>Ask for changes</button>
          </span>
        </div>
      )}
    </>
  );

  const fixing = (
    <>
      <Editor start={t.code} lang="python" locked={false} onChange={(c) => { fixed.current = c; result.current = null; }} />
      <div className="bench">
        <div className="bar">
          <p>Now fix what you found.</p>
          <button className="main" disabled={!tests.ready} onClick={async () => { result.current = await tests.run(fixed.current, "all"); }}>Run all tests</button>
        </div>
        {tests.view}
      </div>
    </>
  );

  return (
    <RoomFrame
      iv={iv} minutes={t.minutes} busy={tests.busy}
      steps={[["work", "Review"], ["after", "Defend and fix"]]}
      panes={[
        {
          label: "Change", className: "problem",
          body: (
            <>
              <h1>{t.title}</h1>
              {t.description.map((x) => <p key={x}><Ticks>{x}</Ticks></p>)}
              {iv.choices.coach === "ta" && <p lang="ta" className="tamil">{t.ta}</p>}
              {iv.stage === "after" && comments.length > 0 && (
                <><h2>Your comments</h2><ul>{comments.map((c, i) => <li key={i}>Line {c.line}: {c.text}</li>)}</ul></>
              )}
            </>
          ),
        },
        { label: "Code", className: "work", body: iv.stage === "after" ? fixing : reading },
      ]}
      onStart={() => iv.begin("work")}
      setup={<SeniorityPick value={seniority} onPick={setSeniority} />}
    />
  );
}

"use client";
import { useRef, useState } from "react";
import { RoomFrame, useInterview } from "@/features/interviewer";
import { api, ApiError } from "@/shared/api";
import { Editor } from "@/shared/Editor";
import { Ticks } from "@/shared/Ticks";
import type { RoomProps } from "@/shared/types";
import { diff, join, type Piece } from "./diff";
import { SeniorityPick, useTests } from "./parts";
import type { BuildTopic, BuildWork, Message, Result } from "./types";

type Stage = "plan" | "work" | "after";

export function BuildRoom({ question: t, mode, onFinish, initial }: RoomProps<BuildWork, BuildTopic>) {
  const edits = t.id.startsWith("agent-"); // in the others, the assistant only talks
  const [seniority, setSeniority] = useState(initial?.seniority ?? "mid");
  const [plan, setPlan] = useState(initial?.plan ?? "");
  const [start, setStart] = useState({ code: initial?.code ?? t.start }); // a new object loads the editor again
  const [messages, setMessages] = useState<Message[]>(initial?.messages ?? []);
  const [offer, setOffer] = useState<{ pieces: Piece[]; no: number[] } | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState("");
  // Refs: the interviewer and the tests need these before the next render.
  const code = useRef(start.code);
  const counts = useRef({ taken: initial?.taken ?? 0, refused: initial?.refused ?? 0, checkedLast: false });
  const result = useRef<Result | null>(null);
  const tests = useTests(t);
  const iv = useInterview<Stage, BuildWork>({
    kind: "ai-build", question: t, mode, onFinish,
    work: () => ({
      seniority, plan, code: code.current.slice(0, 20_000), messages: messages.slice(-60), ...counts.current,
      runs: Math.min(1000, tests.runs.current + (initial?.runs ?? 0)), result: result.current,
    }),
  });

  const changed = (c: string) => {
    code.current = c;
    counts.current.checkedLast = false;
    result.current = null;
  };

  async function ask(text: string) {
    const next = [...messages, { who: "you" as const, text }].slice(-59);
    setMessages(next);
    setDraft("");
    setError("");
    setAsking(true);
    try {
      const r = await api<{ say: string; code: string; demo: string }>("/api/assistant", { topicId: t.id, coach: iv.choices.coach, plan, code: code.current.slice(0, 20_000), messages: next });
      setNote(r.demo);
      const isNew = r.code.trim() !== "" && r.code.trim() !== code.current.trim();
      // An assistant that may not edit shows its code in the talk, to be read and typed in.
      setMessages([...next, { who: "assistant", text: (!edits && isNew ? `${r.say}\n\n${r.code}` : r.say).slice(0, 12_000) }]);
      if (edits && isNew) setOffer({ pieces: diff(code.current, r.code), no: [] });
    } catch (e) {
      setMessages(messages);
      setDraft(text);
      setError(e instanceof ApiError ? e.message : "The assistant didn't answer. Try again.");
    } finally {
      setAsking(false);
    }
  }

  function apply(all: Piece[], no: number[]) {
    const changes = all.flatMap((p, i) => ("same" in p ? [] : [i]));
    counts.current.refused += no.length;
    counts.current.taken += changes.length - no.length;
    if (no.length < changes.length) {
      changed(join(all, (i) => !no.includes(i)));
      setStart({ code: code.current });
    }
    setOffer(null);
  }

  const task = (
    <>
      <h1>{t.title}</h1>
      {t.brief.map((x) => <p key={x}><Ticks>{x}</Ticks></p>)}
      {iv.choices.coach === "ta" && <p lang="ta" className="tamil">{t.ta}</p>}
      <h2>It must</h2>
      <ul>{t.must.map((x) => <li key={x}><Ticks>{x}</Ticks></li>)}</ul>
      <p className="hint">The assistant {edits ? "changes the file, and you take or refuse each change" : "only talks: you read its code and write your own"}. It makes mistakes on purpose, as real ones do. Check its work.</p>
      {iv.stage === "plan" && (
        <form onSubmit={(e) => { e.preventDefault(); iv.note(`Wrote a plan\n${plan}`, "work", "quiet"); }}>
          <label className="field"><strong>Your plan first</strong>
            <textarea rows={5} required minLength={20} maxLength={3000} value={plan} onChange={(e) => setPlan(e.target.value)} placeholder="What will you ask for first? Which cases worry you? How will you check?" />
          </label>
          <button className="main">Open the assistant</button>
        </form>
      )}
      {iv.live && iv.stage !== "plan" && (
        <>
          <h2>Assistant</h2>
          {note && <p className="muted">{note} The assistant follows a script.</p>}
          <ol className="assistant" aria-live="polite">
            {messages.map((m, i) => <li key={i} data-who={m.who}>{m.text}</li>)}
            {asking && <li data-who="assistant">…</li>}
          </ol>
          {error && <p className="bad" role="alert">{error}</p>}
          <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) void ask(draft.trim()); }}>
            <textarea aria-label="Ask the assistant" rows={3} maxLength={4000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask for one step, or say what is wrong with the last one" />
            <button className="main" disabled={asking || offer !== null || !draft.trim()}>Ask</button>
          </form>
        </>
      )}
    </>
  );

  const work = offer ? (
    <>
      <div className="diff">
        {offer.pieces.map((p, i) => "same" in p ? (
          <pre key={i}>{p.same.join("\n")}</pre>
        ) : (
          <div key={i} className="change" data-no={offer.no.includes(i)}>
            {p.out.length > 0 && <pre className="out">{p.out.map((l) => `- ${l}`).join("\n")}</pre>}
            {p.in.length > 0 && <pre className="in">{p.in.map((l) => `+ ${l}`).join("\n")}</pre>}
            <label><input type="checkbox" checked={!offer.no.includes(i)} onChange={(e) => setOffer({ ...offer, no: e.target.checked ? offer.no.filter((x) => x !== i) : [...offer.no, i] })} /> Take this change</label>
          </div>
        ))}
      </div>
      <div className="gate">
        <p>Read each change before you take it.</p>
        <span className="bar">
          <button className="quiet" onClick={() => apply(offer.pieces, offer.pieces.flatMap((p, i) => ("same" in p ? [] : [i])))}>Refuse all</button>
          <button className="main" onClick={() => apply(offer.pieces, offer.no)}>Continue with the ticked ones</button>
        </span>
      </div>
    </>
  ) : (
    <>
      <Editor key={start.code} start={start.code} lang="python" locked={!iv.live || iv.stage === "plan"} onChange={changed} />
      {iv.live && iv.stage !== "plan" && (
        <div className="bench">
          <div className="bar">
            <button className="quiet" disabled={!tests.ready} onClick={async () => { await tests.run(code.current, "shown"); counts.current.checkedLast = true; }}>Run tests</button>
            <button className="main" disabled={!tests.ready || iv.thinking} onClick={async () => {
              const r = (result.current = await tests.run(code.current, "all"));
              iv.note(`Submitted. ${r.passed} of ${r.total} tests passed, hidden ones included.`, "after", "react");
            }}>{iv.stage === "after" ? "Submit again" : "Submit"}</button>
          </div>
          {tests.view}
        </div>
      )}
    </>
  );

  return (
    <RoomFrame
      iv={iv} minutes={t.minutes} busy={tests.busy || asking}
      steps={[["plan", "Plan"], ["work", "Build and check"], ["after", "Explain"]]}
      panes={[
        { label: "Task", className: "problem", body: task },
        { label: "Code", className: "work", body: work },
      ]}
      onStart={() => iv.begin(initial ? "work" : "plan")}
      setup={<SeniorityPick value={seniority} onPick={setSeniority} />}
    />
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { Editor } from "@/shared/Editor";
import { type Program, useScript } from "./useScript";

/** A lesson's code beside its text: change it, run it, read what it prints. It runs when it opens. */
export function Playground({ program, onClose }: { program: Program; onClose: () => void }) {
  const [code, setCode] = useState(program.code);
  const [round, setRound] = useState(0);
  const { state, lines, run, stop } = useScript();
  const busy = state === "loading" || state === "running";
  const out = useRef<HTMLPreElement>(null);

  useEffect(() => {
    setCode(program.code);
    setRound((n) => n + 1);
    void run(program);
  }, [program]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (out.current) out.current.scrollTop = out.current.scrollHeight;
  }, [lines]);

  return (
    <aside className="play" aria-label="Run the code">
      <div className="play-head">
        <strong>{program.title}</strong>
        <button type="button" className="quiet" onClick={() => { setCode(program.code); setRound((n) => n + 1); }}>Reset</button>
        <button type="button" className="quiet" aria-label="Close the code" onClick={onClose}>✕</button>
      </div>
      <div className="play-code"><Editor key={round} start={program.code} lang="python" locked={false} onChange={setCode} /></div>
      <div className="play-bar">
        {busy ? <button type="button" className="quiet" onClick={stop}>■ Stop</button>
          : <button type="button" className="main" onClick={() => void run({ ...program, code })}>▶ Run</button>}
        <span className="muted" role="status">
          {state === "loading" ? "Starting Python…" : state === "running" ? "Running…" : "Runs in your browser. Nothing is sent anywhere."}
        </span>
      </div>
      <pre className="play-out" ref={out} aria-label="Output">
        {state === "failed" ? "Python could not start. Check the connection and press Run again."
          : lines.length === 0 ? (state === "done" ? "It ran and printed nothing." : "Output appears here.")
          : lines.map((l, i) => <span key={i} className={l.bad ? "bad" : undefined}>{l.text + "\n"}</span>)}
      </pre>
    </aside>
  );
}

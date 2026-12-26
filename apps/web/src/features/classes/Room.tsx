"use client";
import { useRef, useState } from "react";
import { Pick, RoomFrame, useInterview } from "@/features/interviewer";
import { Editor, type EditorLang, languageNames } from "@/shared/Editor";
import type { RoomProps } from "@/shared/types";
import { Shape } from "./Details";
import { hintsTa } from "./hintsTa";
import { POINTS_PER_HINT } from "./rules";
import type { ClassTopic, ClassWork } from "./types";

type Stage = "ask" | "write" | "change";

export function Room({ question: t, mode, onFinish, initial }: RoomProps<ClassWork, ClassTopic>) {
  const [lang, setLang] = useState<EditorLang>(initial?.lang ?? "python");
  const [hints, setHints] = useState(initial?.hintsUsed ?? 0);
  const [showShape, setShowShape] = useState(false);
  const code = useRef(initial?.code ?? "");
  const first = useRef(initial?.first ?? ""); // a ref: the interviewer is asked before the next render
  const iv = useInterview<Stage, ClassWork>({
    kind: "low-level-design", question: t, mode, onFinish,
    work: () => ({ lang, first: first.current, code: code.current.slice(0, 40_000), hintsUsed: hints }),
  });

  const { coach } = iv.choices;
  const inTamil = (hint: string): string | undefined => (coach === "ta" ? hintsTa[hint] : undefined);

  const openPart2 = () => {
    if (!code.current.trim()) return alert("Write your first version, then open part 2.");
    first.current = code.current.slice(0, 40_000);
    iv.note("Part 2 opened", "change", "react");
  };

  const brief = (
    <>
      <h1>{t.title}</h1>
      <p className="muted">{t.group}, {t.level.toLowerCase()}</p>
      {t.brief.map((x) => <p key={x}>{x}</p>)}
      {coach === "ta" && <p lang="ta" className="tamil">{t.ta}</p>}
      <h2>It must</h2>
      <ul>{t.must.map((x) => <li key={x}>{x}</li>)}</ul>
      <h2>Walk through these</h2>
      <ul>{t.scenarios.map((x) => <li key={x}>{x}</li>)}</ul>
      {iv.stage === "change" && (
        <div className="hint">
          <h2>Part 2: things have changed</h2>
          <ul>{t.change.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {iv.live && (
        <>
          {hints > 0 && <ol className="hints">{t.hints.slice(0, hints).map((h) => <li key={h} lang={inTamil(h) && "ta"}>{inTamil(h) ?? h}</li>)}</ol>}
          {hints < t.hints.length && <button className="quiet" onClick={() => setHints(hints + 1)}>Show a hint (−{POINTS_PER_HINT} points)</button>}
          {mode === "practice" && iv.stage === "change" && (
            <button className="quiet" aria-pressed={showShape} onClick={() => setShowShape(!showShape)}>See one good shape</button>
          )}
          {showShape && <Shape t={t} coach={coach} />}
        </>
      )}
    </>
  );

  const work = (
    <>
      <Editor start={initial?.code ?? ""} lang={lang} locked={!iv.live || iv.stage === "ask"} onChange={(c) => (code.current = c)} />
      {iv.stage !== "change" && (
        <div className="gate">
          {iv.stage === "write" ? (
            <>
              <p>The code is read, not run. Open part 2 when the first version does its job.</p>
              <button className="main" disabled={iv.thinking} onClick={openPart2}>Open part 2</button>
            </>
          ) : iv.stage === "ask" ? (
            <>
              <p>Ask about the brief and name your classes first.</p>
              <button className={iv.answered ? "main" : "quiet"} onClick={() => iv.note("Started writing", "write", "quiet")}>
                {iv.answered ? "Start writing" : "Skip and write"}
              </button>
            </>
          ) : (
            <p>The editor opens when you start.</p>
          )}
        </div>
      )}
    </>
  );

  return (
    <RoomFrame
      iv={iv}
      minutes={t.minutes}
      steps={[["ask", "Clarify"], ["write", "Write"], ["change", "Part 2"]]}
      panes={[
        { label: "Brief", className: "problem", body: brief },
        { label: "Code", className: "work", body: work },
      ]}
      onStart={() => iv.begin(first.current ? "change" : mode === "practice" ? "write" : "ask")}
      setup={<Pick name="lang" legend="You write" value={lang} onPick={setLang} options={languageNames} />}
    />
  );
}

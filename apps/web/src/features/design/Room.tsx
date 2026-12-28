"use client";
import { useRef, useState } from "react";
import { RoomFrame, useInterview } from "@/features/interviewer";
import type { RoomProps } from "@/shared/types";
import { Board } from "./Board";
import { Coach } from "./Coach";
import { Walk } from "./Details";
import { checkBoard, POINTS_PER_HINT } from "./rules";
import type { DesignTopic, DesignWork } from "./types";

type Stage = "scope" | "draw" | "deep";

export function Room({ question: t, mode, onFinish, initial }: RoomProps<DesignWork, DesignTopic>) {
  const board = useRef<Pick<DesignWork, "nodes" | "edges">>({ nodes: initial?.nodes ?? [], edges: initial?.edges ?? [] });
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [hints, setHints] = useState<{ say: string; ta?: string }[]>([]);
  const [walk, setWalk] = useState(false);
  const iv = useInterview<Stage, DesignWork>({
    kind: "system-design", question: t, mode, onFinish,
    work: () => ({ ...board.current, notes, hintsUsed: hints.length }),
  });

  const { coach } = iv.choices;

  // The next thing missing from the board as it is now.
  const hint = () => {
    const next = checkBoard(t, { ...board.current, notes, hintsUsed: 0 }).find((c) => !c.ok && !hints.some((h) => h.say === c.say));
    if (next) setHints([...hints, next]);
    else alert("Nothing is missing that the app can check.");
  };

  const brief = (
    <>
      <h1>{t.title}</h1>
      <p className="muted">{t.group}, {t.level.toLowerCase()}</p>
      {t.brief.map((x) => <p key={x}>{x}</p>)}
      {coach === "ta" && <p lang="ta" className="tamil">{t.ta}</p>}
      <h2>Numbers</h2>
      <ul>{t.numbers.map((x) => <li key={x}>{x}</li>)}</ul>
      {iv.live && (
        <>
          <label className="field">
            <strong>Your notes</strong>
            <textarea rows={8} maxLength={8000} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="What must it do? Rough load. Main API calls. What you store. Trade-offs." />
          </label>
          {hints.length > 0 && <ul className="hint">{hints.map(({ say, ta }) => <li key={say} lang={coach === "ta" && ta ? "ta" : undefined}>{(coach === "ta" && ta) || say}</li>)}</ul>}
          {iv.stage !== "scope" && <button className="quiet" onClick={hint}>What is missing? (−{POINTS_PER_HINT} points)</button>}
          {mode === "practice" && <button className="quiet" aria-pressed={walk} onClick={() => setWalk(!walk)}>See one strong design</button>}
          {walk && <Walk t={t} coach={coach} />}
          {mode === "practice" && <Coach topicId={t.id} lang={coach} work={() => ({ ...board.current, notes, hintsUsed: hints.length })} />}
        </>
      )}
    </>
  );

  const drawing = (
    <>
      <Board start={initial} locked={!iv.live || iv.stage === "scope"} onChange={(nodes, edges) => (board.current = { nodes, edges })} />
      {iv.stage === "scope" && (
        <div className="gate">
          <p>Talk about what matters and the rough load first.</p>
          <button className={iv.answered ? "main" : "quiet"} onClick={() => iv.note("Started drawing", "draw", "quiet")}>
            {iv.answered ? "Start drawing" : "Skip and draw"}
          </button>
        </div>
      )}
      {iv.stage === "draw" && mode === "interview" && (
        <div className="gate">
          <p>Talk while you draw. Submit when the whole flow is on the board.</p>
          <button className="main" disabled={iv.thinking} onClick={() => iv.note("Submitted the board", "deep", "react")}>Submit board</button>
        </div>
      )}
    </>
  );

  return (
    <RoomFrame
      iv={iv}
      minutes={t.minutes}
      steps={[["scope", "Scope"], ["draw", "Draw"], ["deep", "Deep dive"]]}
      panes={[
        { label: "Brief", className: "problem", body: brief },
        { label: "Board", className: "work", body: drawing },
      ]}
      onStart={() => iv.begin(mode === "practice" ? "draw" : "scope")}
    />
  );
}

"use client";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Mark } from "@/features/marks";
import { RoomHeader } from "@/shared/Header";
import { Lobby } from "./Lobby";
import { TalkPane } from "./TalkPane";
import type { Interview } from "./useInterview";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Pane = { label: string; className: string; body: ReactNode };

/** The room around every round: header, clock, the round's own panes and the interviewer beside them. */
export function RoomFrame({ iv, steps, minutes, panes, onStart, setup, step, together = false, busy = false, onFinish }: {
  iv: Interview;
  steps: [string, string][];
  minutes: number;
  panes: Pane[];
  onStart: () => void;
  setup?: ReactNode;
  /** Which step is on, when it isn't the interview's stage. */
  step?: string;
  /** On a phone, keep the panes in one view instead of tabs. */
  together?: boolean;
  busy?: boolean;
  onFinish?: () => void;
}) {
  const [tab, setTab] = useState(0);
  const talk: Pane = {
    label: iv.live ? "Interviewer" : "Start",
    className: "talk",
    body: iv.live ? <TalkPane iv={iv} /> : <Lobby iv={iv} onStart={onStart}>{setup}</Lobby>,
  };
  const all = iv.live && iv.mode === "practice" ? panes : [...panes, talk];
  const open = Math.min(tab, all.length - 1);
  return (
    <div className="room">
      <RoomHeader>
        {!iv.live ? <Link className="leave" href={`/${iv.mode}/${iv.kind}`}>← All exercises</Link> : (
          <>
            <ol className="steps">
              {iv.mode === "interview" && steps.map(([key, label]) => (
                <li key={key} aria-current={(step ?? iv.stage) === key ? "step" : undefined}>{label}</li>
              ))}
            </ol>
            <span className="clock" title={`Suggested: ${minutes} minutes`}>{clock(iv.seconds)} / {minutes}:00</span>
            <button className="quiet" onClick={onFinish ?? iv.finish} disabled={busy}>Finish</button>
          </>
        )}
      </RoomHeader>
      {!together && <nav className="tabs" aria-label="Parts of the interview">
        {all.map((p, i) => <button key={p.label} aria-pressed={open === i} onClick={() => setTab(i)}>{p.label}</button>)}
      </nav>}
      <main className="panes" data-count={all.length} data-together={together}>
        {all.map((p, i) => (
          <section key={p.className} className={`pane ${p.className}`} data-open={open === i} aria-label={p.label} tabIndex={p.className === "problem" ? 0 : undefined}>
            {p.body}
            {/* Under the question, where there is one to come back to. */}
            {i === 0 && p.className.startsWith("problem") && iv.kind !== "resume" && <Mark href={`/practice/${iv.kind}/${iv.question.id}`} title={iv.question.title} />}
          </section>
        ))}
      </main>
      {/* On a phone: after the question, where a thumb reaches. */}
      {!together && !iv.live && open !== all.length - 1 && <button className="main start-here" onClick={() => setTab(all.length - 1)}>Get started</button>}
    </div>
  );
}

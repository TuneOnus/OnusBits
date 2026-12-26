"use client";
import { type ReactNode, useEffect, useState } from "react";
import { api } from "@/shared/api";
import type { Interview } from "./useInterview";

const companies = ["Amazon", "Freshworks", "Google", "Infosys", "Meta", "Microsoft", "TCS", "Uber", "Zoho"];

export function Pick<T extends string>({ name, legend, value, options, onPick }: {
  name: string; legend: string; value: T; options: [T, ReactNode][]; onPick: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {options.map(([v, label]) => (
        <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onPick(v)} /> {label}</label>
      ))}
    </fieldset>
  );
}

export function Lobby({ iv, onStart, children }: { iv: Interview; onStart: () => void; children?: ReactNode }) {
  const { choices, choose, voice, mode } = iv;
  const [ai, setAi] = useState(false); // the script asks the same questions for every company
  useEffect(() => {
    if (mode === "interview") api<{ access: string }>("/api/status").then((s) => setAi(s.access === "ai"), () => {});
  }, [mode]);
  return (
    <div className="lobby">
      <h2>Before you start</h2>
      <Pick name="coach" legend={mode === "interview" ? "The interviewer speaks" : "Hints and feedback in"} value={choices.coach} onPick={(coach) => choose({ coach })}
        options={[["en", "English"], ["ta", <span key="ta" lang="ta">தமிழ்</span>]]} />
      {children}
      {mode === "interview" && (
        <>
          <label className="field">
            Preparing for a company? (optional)
            <input list="companies" maxLength={60} value={choices.company} onChange={(e) => choose({ company: e.target.value })} />
            <datalist id="companies">{companies.map((c) => <option key={c}>{c}</option>)}</datalist>
          </label>
          {choices.company && <p className="muted">{ai ? "The AI interviewer leans its follow-ups that way." : "The name goes on your report. It doesn't change the round."} The questions are ours, not ones leaked from the company.</p>}
          {!voice.canSpeak && <p className="muted">This device has no {choices.coach === "ta" ? "Tamil" : "English"} voice, so the questions will only show as text.</p>}
          {!voice.canListen && <p className="muted">This browser can't turn speech into text. You can type, or open this page in Chrome to speak.</p>}
        </>
      )}
      <button className="main big" onClick={onStart}>{mode === "interview" ? "Start interview" : "Start practice"}</button>
    </div>
  );
}

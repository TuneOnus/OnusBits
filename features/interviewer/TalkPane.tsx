"use client";
import { useEffect, useRef, useState } from "react";
import type { Interview } from "./useInterview";

export function TalkPane({ iv }: { iv: Interview }) {
  const { voice, turns, thinking, choices, demo } = iv;
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLOListElement>(null);
  // In braces, because Chrome returns a promise here and React would call it as the cleanup.
  useEffect(() => { log.current?.lastElementChild?.scrollIntoView({ block: "nearest" }); }, [turns, thinking, iv.error]);

  const send = (text: string) => {
    iv.send(text);
    setDraft("");
    voice.setHeard("");
  };

  return (
    <>
      <div className="speaker">
        <span className="wave" data-on={voice.speaking} aria-hidden="true"><i /><i /><i /><i /><i /></span>
        <span>{thinking ? "Thinking" : voice.speaking ? "Speaking" : voice.listening ? "Listening to you" : demo ? "Demo interviewer" : "Interviewer"}</span>
        <button className="quiet" aria-pressed={choices.sound} onClick={() => iv.choose({ sound: !choices.sound })}>
          {choices.sound ? "Sound on" : "Sound off"}
        </button>
      </div>
      {demo && <p className="demo">{demo} These questions are scripted and don't react to what you say.</p>}
      <ol className="turns" ref={log} aria-live="polite">
        {turns.map((t, i) => (
          <li key={i} data-who={t.who} lang={t.who === "interviewer" ? choices.coach : undefined}>
            {t.who === "event" ? t.text.split("\n")[0] : t.text}
          </li>
        ))}
        {thinking && <li data-who="interviewer">…</li>}
        {iv.error && (
          <li data-who="event" role="alert">
            {iv.error} <button className="link" onClick={iv.retry}>Try again</button>
          </li>
        )}
      </ol>
      <form className="answer" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <textarea
          aria-label="Your answer"
          placeholder={voice.canListen ? "Press Speak, or type here" : "Type your answer"}
          value={voice.listening ? voice.heard : draft}
          readOnly={voice.listening}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(draft);
            }
          }}
          maxLength={4000}
          rows={3}
        />
        {voice.micError && <p className="bad" role="alert">{voice.micError}</p>}
        <div className="bar">
          {voice.canListen &&
            (voice.listening ? (
              <button type="button" className="main stop" onClick={() => { voice.stopListening(); send(voice.heard); }}>Stop and send</button>
            ) : (
              <button type="button" className="main" disabled={thinking} onClick={voice.listen}>Speak</button>
            ))}
          {!voice.listening && <button className={voice.canListen ? "quiet" : "main"} disabled={thinking || !draft.trim()}>Send</button>}
        </div>
      </form>
    </>
  );
}

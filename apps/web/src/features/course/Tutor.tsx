"use client";
import { useEffect, useRef, useState } from "react";
import { useVoice } from "@/features/voice";
import { read, write } from "@/shared/storage";
import type { Coach } from "@/shared/types";
import { Markdown } from "./Markdown";
import { askTutor, type Said, testKey, tutorWorks } from "./tutor";
import type { CoursePage } from "./types";

const words = {
  en: {
    open: "Ask the tutor", title: "Tutor for this lesson", close: "Close", key: "Your Gemini API key", save: "Save key", test: "Test key", testing: "Testing…", get: "Get a key from Google AI Studio",
    note: "The key stays in this browser. Your questions and this lesson go to Google. On the free tier Google may use them, so leave out private details.",
    ask: "Ask about this lesson", send: "Send", quick: ["Walk me through this lesson", "Explain this simply", "Ask me a question"], wait: "Thinking…", forget: "Forget my key",
    speak: "Speak", stop: "Stop and send", aloud: "Read answers aloud", quiet: "Stop reading",
    off: "The tutor can't answer in this preview, which has no way to reach Google. It answers on the website, with your own key.",
  },
  ta: {
    open: "Tutor-கிட்ட கேளுங்க", title: "இந்த lesson-க்கான tutor", close: "மூடு", key: "உங்க Gemini API key", save: "Key-ஐ save பண்ணு", test: "Key-ஐ test பண்ணு", testing: "Test பண்றேன்…", get: "Google AI Studio-ல key எடுங்க",
    note: "Key இந்த browser-லயே இருக்கும். உங்க கேள்வியும் இந்த lesson-உம் Google-க்கு போகும். Free tier-ல Google அதை use பண்ணலாம், அதனால personal விஷயம் போடாதீங்க.",
    ask: "இந்த lesson பத்தி கேளுங்க", send: "அனுப்பு", quick: ["இந்த lesson-ஐ கூட்டிட்டு போங்க", "எளிமையா விளக்குங்க", "என்னை ஒரு கேள்வி கேளுங்க"], wait: "யோசிக்கிறேன்…", forget: "என் key-ஐ அழி",
    speak: "பேசுங்க", stop: "நிறுத்தி அனுப்பு", aloud: "பதிலை சத்தமா படி", quiet: "படிப்பதை நிறுத்து",
    off: "இந்த preview-ல Google-ஐ தொடர்பு கொள்ள முடியாது, அதனால tutor பதில் சொல்லாது. Website-ல உங்க key-ஓட பதில் சொல்லும்.",
  },
};

/** The words of an answer without its code and marks, so that a voice doesn't read out symbols. */
export const spoken = (text: string) =>
  text.replace(/```[\s\S]*?```/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`#|>]/g, "");

export function Tutor({ page, lang }: { page: CoursePage; lang: Coach }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState<Said[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tried, setTried] = useState<{ ok: boolean; text: string } | "wait" | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const say = words[lang];
  const voice = useVoice(lang);
  const [aloud, setAloud] = useState(false);
  useEffect(() => setKey(read("tutor-key", "")), []);
  useEffect(() => setAloud(read("tutor-aloud", false)), []);
  useEffect(() => end.current?.scrollIntoView?.({ block: "nearest" }), [said, busy, error]);

  const ask = async (question: string) => {
    if (busy || !question.trim()) return;
    const next: Said[] = [...said, { who: "me", text: question.trim() }];
    setSaid(next);
    setTyped("");
    setError("");
    setBusy(true);
    voice.hush();
    try {
      const text = await askTutor(key, page, lang, next);
      setSaid([...next, { who: "tutor", text }]);
      if (read("tutor-aloud", false)) voice.speak(spoken(text));
    } catch (e) {
      // The question goes back in the box, to send again.
      setSaid(said);
      setTyped(question);
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const keep = (value: string) => {
    write("tutor-key", value);
    setKey(value);
    setError("");
    setTried(null);
  };
  const test = async (value: string) => {
    if (!value) return void box.current?.reportValidity();
    setError("");
    setTried("wait");
    try {
      setTried({ ok: true, text: await testKey(value, lang) });
    } catch (e) {
      setTried({ ok: false, text: (e as Error).message });
    }
  };
  const result = tried && tried !== "wait" && <p className={tried.ok ? "good" : "bad"} role="status">{tried.text}</p>;
  const testButton = (value: () => string, style: string) => (
    <button type="button" className={style} disabled={tried === "wait"} onClick={() => test(value())}>{tried === "wait" ? say.testing : say.test}</button>
  );

  const close = () => {
    voice.stopListening();
    voice.hush();
    setOpen(false);
  };
  const readAloud = () => {
    write("tutor-aloud", !aloud);
    setAloud(!aloud);
    if (aloud) voice.hush();
  };

  if (!open) return <button type="button" className="main tutor-open" onClick={() => setOpen(true)}>{say.open}</button>;
  return (
    <aside className="tutor" aria-label={say.title} lang={lang} onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="tutor-head"><strong>{say.title}</strong><button type="button" className="quiet" onClick={close}>{say.close}</button></div>
      {!tutorWorks ? <p>{say.off}</p> : !key ? (
        <form onSubmit={(e) => { e.preventDefault(); keep(String(new FormData(e.currentTarget).get("key")).trim()); }}>
          <label>{say.key}<input ref={box} name="key" type="password" autoComplete="off" required onChange={() => setTried(null)} /></label>
          {testButton(() => box.current?.value.trim() ?? "", "quiet")}
          {result}
          <button className="main">{say.save}</button>
          <p><a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">{say.get}</a></p>
          <p className="muted">{say.note}</p>
        </form>
      ) : (
        <>
          <div className="tutor-talk" role="log">
            {said.map((s, i) => <div key={i} data-who={s.who}><Markdown>{s.text}</Markdown></div>)}
            {busy && <p className="muted">{say.wait}</p>}
            {error && <p className="bad" role="alert">{error}</p>}
            <div ref={end} />
          </div>
          <div className="bar">{say.quick.map((q) => <button key={q} type="button" className="quiet" disabled={busy} onClick={() => ask(q)}>{q}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); if (!voice.listening) ask(typed); }}>
            <textarea aria-label={say.ask} placeholder={say.ask} rows={2} maxLength={2000} value={voice.listening ? voice.heard : typed} readOnly={voice.listening} onChange={(e) => setTyped(e.target.value)} />
            {voice.micError && <p className="bad" role="alert">{voice.micError}</p>}
            {voice.listening
              ? <button type="button" className="main stop" onClick={() => { const question = voice.heard; voice.stopListening(); voice.setHeard(""); ask(question); }}>{say.stop}</button>
              : <button className="main" disabled={busy || !typed.trim()}>{say.send}</button>}
            {voice.canListen && !voice.listening && <button type="button" className="quiet" disabled={busy} onClick={voice.listen}>{say.speak}</button>}
          </form>
          <div className="bar">
            {voice.canSpeak && <button type="button" className="quiet" aria-pressed={aloud} onClick={readAloud}>{say.aloud}</button>}
            {voice.speaking && <button type="button" className="quiet" onClick={voice.hush}>{say.quiet}</button>}
          </div>
          {result}
          <div className="bar">
            {testButton(() => key, "link muted")}
            <button type="button" className="link muted" onClick={() => { keep(""); setSaid([]); }}>{say.forget}</button>
          </div>
        </>
      )}
    </aside>
  );
}

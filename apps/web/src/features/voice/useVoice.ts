import { useCallback, useEffect, useRef, useState } from "react";
import type { Coach } from "@/shared/types";

// Speech uses what the browser already has, so it costs nothing and needs no key.
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const recognitionClass = () => {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const micErrors: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in the browser's site settings, or type your answer.",
  "service-not-allowed": "This browser doesn't allow speech input here. Type your answer instead.",
  "audio-capture": "No microphone was found. Type your answer instead.",
  network: "The browser's speech service can't be reached. Check the internet, or try Chrome or Edge, as some browsers block it. You can type instead.",
  "language-not-supported": "This browser can't listen in this language. Type your answer instead.",
};

// Some browsers and wrong microphones give no words and no error, so say so after a while.
const QUIET_MS = 8000;
const nothingHeard = "No words have come through yet. Check that the browser uses the right microphone, or try Chrome or Edge. You can type instead.";
const noStart = "Speech input couldn't start. Try again, or type your answer.";

export function useVoice(coach: Coach) {
  const [canListen, setCanListen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [micError, setMicError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const finalText = useRef("");
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setCanListen(Boolean(recognitionClass()));
    // Either half can be missing in a browser, and the microphone must close in any case.
    const synth = window.speechSynthesis as SpeechSynthesis | undefined;
    const load = () => setVoices(synth?.getVoices() ?? []);
    load();
    synth?.addEventListener("voiceschanged", load);
    return () => {
      synth?.removeEventListener("voiceschanged", load);
      synth?.cancel();
      wanted.current = false;
      clearTimeout(quiet.current);
      recognition.current?.abort();
    };
  }, []);

  const find = (...langs: string[]) => {
    for (const l of langs) {
      const v = voices.find((x) => x.lang.replace("_", "-").toLowerCase().startsWith(l));
      if (v) return v;
    }
  };
  const voice = coach === "ta" ? find("ta") : find("en-in", "en-gb", "en");

  const hush = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const speak = (text: string) => {
    if (!window.speechSynthesis || !voice) return;
    hush();
    // Chrome cuts off long speech, so send one sentence at a time.
    const parts = text.match(/[^.?!]+[.?!]*/g) ?? [text];
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part.trim());
      u.voice = voice;
      u.lang = voice.lang;
      if (i === 0) u.onstart = () => setSpeaking(true);
      if (i === parts.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    });
  };

  const listen = () => {
    const Class = recognitionClass();
    if (!Class) return;
    hush();
    setMicError("");
    setHeard("");
    finalText.current = "";
    const r = new Class();
    r.lang = coach === "ta" ? "ta-IN" : "en-IN";
    r.continuous = true;
    r.interimResults = true;
    // A recognition that was stopped can still report, after the next one has begun.
    const old = () => recognition.current !== r;
    const fail = (message: string) => {
      wanted.current = false;
      clearTimeout(quiet.current);
      setMicError(message);
    };
    r.onresult = (e) => {
      if (old()) return;
      clearTimeout(quiet.current);
      setMicError("");
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText.current = `${finalText.current} ${t}`.trim();
        else interim += t;
      }
      setHeard(`${finalText.current} ${interim}`.trim());
    };
    r.onerror = ({ error }) => {
      if (old() || error === "no-speech" || error === "aborted") return;
      fail(micErrors[error] ?? "Speech input stopped. Try again, or type your answer.");
    };
    // Browsers stop listening after a pause. Keep going until the person stops it.
    r.onend = () => {
      if (old()) return;
      if (!wanted.current) return setListening(false);
      try {
        r.start();
      } catch {
        fail(noStart);
        setListening(false);
      }
    };
    recognition.current = r;
    wanted.current = true;
    setListening(true);
    clearTimeout(quiet.current);
    quiet.current = setTimeout(() => setMicError(nothingHeard), QUIET_MS);
    try {
      r.start();
    } catch {
      fail(noStart);
      setListening(false);
    }
  };

  const stopListening = () => {
    wanted.current = false;
    clearTimeout(quiet.current);
    recognition.current?.stop();
    setListening(false);
  };

  return { canListen, canSpeak: Boolean(voice), speaking, listening, heard, setHeard, micError, speak, hush, listen, stopListening };
}

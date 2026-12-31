import { useEffect, useRef, useState } from "react";
import { useVoice } from "@/features/voice";
import { api, ApiError } from "@/shared/api";
import type { Finished, Mode, Topic, Turn } from "@/shared/types";
import { type Choices, firstChoices, getChoices, saveChoices } from "./choices";

type Options<W> = {
  kind: string;
  question: Topic;
  mode: Mode;
  /** The round's data as it stands now. Sent with each question and kept in the report. */
  work: () => W;
  onFinish: (f: Finished<W>) => void;
};

/** One interview from start to finish: the talk, the voice, the clock and the stage. */
export function useInterview<Stage extends string, W>(o: Options<W>) {
  const [choices, setChoices] = useState<Choices>(firstChoices);
  const [stage, setStage] = useState<Stage | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(""); // why the script is asking, empty with a real interviewer
  const [seconds, setSeconds] = useState(0);
  const said = useRef<Turn[]>([]);
  const left = useRef(false);
  const voice = useVoice(choices.coach);
  const live = stage !== null;

  useEffect(() => {
    left.current = false;
    setChoices(getChoices());
    return () => void (left.current = true);
  }, []);
  useEffect(() => {
    if (!live) return;
    const began = Date.now();
    const t = setInterval(() => setSeconds(Math.round((Date.now() - began) / 1000)), 1000);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // A link inside the app, like the logo, leaves without a beforeunload.
    const guardLink = (e: MouseEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element && e.target.closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!confirm("Leave this round? What you did so far won't be saved.")) e.preventDefault();
    };
    document.addEventListener("click", guardLink, true);
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(t);
      document.removeEventListener("click", guardLink, true);
      window.removeEventListener("beforeunload", warn);
    };
  }, [live]);

  const choose = (c: Partial<Choices>) => {
    const next = { ...choices, ...c };
    if (c.sound === false) voice.hush();
    setChoices(next);
    saveChoices(next);
  };

  const add = (t: Turn) => {
    said.current = [...said.current, { ...t, text: t.text.slice(0, 4000) }];
    setTurns(said.current);
  };

  async function ask(at: Stage) {
    if (o.mode === "practice") return;
    setThinking(true);
    setError("");
    try {
      const r = await api<{ say: string; demo: string }>("/api/interviewer", {
        kind: o.kind, topicId: o.question.id, coach: choices.coach, company: choices.company,
        mode: o.mode, stage: at, turns: said.current.slice(-120), work: o.work(),
      });
      if (left.current) return; // don't start talking after the person has gone
      setDemo(r.demo);
      add({ who: "interviewer", text: r.say });
      if (choices.sound) voice.speak(r.say);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    } finally {
      setThinking(false);
    }
  }

  return {
    kind: o.kind, question: o.question,
    choices, choose, mode: o.mode, stage, live, turns, thinking, error, demo, seconds, voice,
    answered: turns.some((t) => t.who === "candidate"),
    begin(first: Stage) {
      setStage(first);
      void ask(first);
    },
    /** Something happened in the app. The interviewer reacts only when `then` says so. */
    note(text: string, next: Stage, then: "react" | "quiet") {
      add({ who: "event", text });
      setStage(next);
      if (then === "react") void ask(next);
    },
    send(text: string) {
      if (!text.trim() || thinking || !stage) return;
      add({ who: "candidate", text: text.trim() });
      void ask(stage);
    },
    retry: () => stage && void ask(stage),
    finish() {
      voice.hush();
      o.onFinish({
        kind: o.kind, question: o.question, coach: choices.coach, mode: o.mode, company: choices.company, seconds,
        turns: said.current.slice(-120), work: o.work(),
      });
    },
  };
}
// Rooms with different stages and data share the same frame.
export type Interview = ReturnType<typeof useInterview<any, any>>;

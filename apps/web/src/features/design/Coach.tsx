"use client";
import { useState } from "react";
import { api, ApiError } from "@/shared/api";
import type { Coach as Lang, Turn } from "@/shared/types";
import type { DesignWork } from "./types";

/** Asks one question at a time about the board, and never gives the answer. */
export function Coach({ topicId, work, lang }: { topicId: string; work: () => DesignWork; lang: Lang }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [reply, setReply] = useState("");
  const [fixed, setFixed] = useState(""); // why the questions are fixed ones, empty with the AI coach
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask() {
    const said: Turn[] = reply.trim() ? [...turns, { who: "candidate", text: reply.trim() }] : turns;
    setBusy(true);
    setError("");
    try {
      const r = await api<{ say: string; demo: string }>("/api/coach", {
        kind: "system-design", topicId, coach: lang, company: "", mode: "practice", stage: "draw", turns: said.slice(-40), work: work(),
      });
      setFixed(r.demo);
      setTurns([...said, { who: "interviewer", text: r.say }]);
      setReply("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="coach">
      <strong>Design coach</strong>
      {turns.length > 0 && (
        <>
          <ol aria-live="polite">
            {turns.map((t, i) => <li key={i} data-who={t.who} lang={t.who === "interviewer" ? lang : undefined}>{t.text}</li>)}
          </ol>
          <textarea rows={3} maxLength={4000} aria-label="Your thinking" placeholder="Your thinking (optional)" value={reply} onChange={(e) => setReply(e.target.value)} />
        </>
      )}
      <button type="button" className="quiet" disabled={busy} onClick={() => void ask()}>{busy ? "Thinking…" : turns.length ? "Ask me the next one" : "Coach me"}</button>
      {fixed && <small className="muted">{fixed} These are fixed questions, picked from what is on your board.</small>}
      {error && <small className="bad" role="alert">{error}</small>}
    </div>
  );
}

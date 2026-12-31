"use client";
import { useState } from "react";

/** Shown only after the server really didn't answer: while it starts, the page waits and Waiting shows. */
export function QuestionNotice({ what = "The exercises" }: { what?: string }) {
  const [again, setAgain] = useState(false);
  return (
    <div className="notice" role="alert">
      <p>{what} couldn&apos;t be loaded. The server didn&apos;t answer. Your saved work is not affected.</p>
      <button className="quiet" disabled={again} onClick={() => { setAgain(true); window.location.reload(); }}>{again ? "Trying again…" : "Try again"}</button>
    </div>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** For a real failure only: a slow server is waited for. The button asks once, and waits for that answer. */
export function LoadNotice({ what }: { what: "exercises" | "courses" | "this lesson" }) {
  const router = useRouter();
  const [trying, start] = useTransition();
  return (
    <div className="notice load-notice" role="alert">
      <p><strong>Couldn’t load {what}.</strong> The server didn’t answer. Your progress is safe.</p>
      <button className="quiet" disabled={trying} onClick={() => start(() => router.refresh())}>{trying ? "Trying again…" : "Try again"}</button>
    </div>
  );
}

export const QuestionNotice = () => <LoadNotice what="exercises" />;

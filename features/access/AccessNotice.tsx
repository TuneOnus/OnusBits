"use client";
import { useEffect, useState } from "react";
import { api, ApiError, saveAccessCode } from "@/shared/api";
import { Unlock } from "./Unlock";
import type { Access, Status } from "./types";

export function AccessNotice() {
  const [status, setStatus] = useState<Status | null>(null);
  const [note, setNote] = useState("");
  const check = () => api<Status>("/api/status").then((s): Access => (setStatus(s), s.access));
  useEffect(() => void check().catch(() => {}), []);

  if (!status) return null;
  if (status.access === "ai")
    return (
      <p className="notice">
        The AI interviewer is on.
        {status.freeTier && " It runs on Google's free tier, so Google may use what you say and write to improve its products, and people there may read it. Leave out private details."}
      </p>
    );
  return (
    <div className="notice">
      <p>
        You are in demo mode: a fixed script asks the questions, and only what the app can check by itself is scored.
      </p>
      <Unlock onPaid={() => void check().catch(() => {})} />
      {status.access === "needs-code" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            saveAccessCode(String(new FormData(e.currentTarget).get("code")).trim());
            setNote("");
            try {
              if ((await check()) !== "ai") setNote("That code isn't right.");
            } catch (err) {
              if (err instanceof ApiError) setNote(err.message);
            }
          }}
        >
          <label htmlFor="code">Have an access code?</label>
          <input id="code" name="code" type="password" autoComplete="off" required />
          <button className="quiet">Turn on AI</button>
          {note && <span role="alert" className="bad">{note}</span>}
        </form>
      )}
    </div>
  );
}

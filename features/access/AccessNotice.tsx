"use client";
import { useEffect, useState } from "react";
import { api, ApiError, saveAccessCode } from "@/shared/api";
import type { Access } from "./types";

export function AccessNotice() {
  const [access, setAccess] = useState<Access | null>(null);
  const [note, setNote] = useState("");
  const check = () => api<{ access: Access }>("/api/status").then((s) => (setAccess(s.access), s.access));
  useEffect(() => void check().catch(() => {}), []);

  if (access === "ai") return <p className="notice">The AI interviewer is on.</p>;
  if (!access) return null;
  return (
    <div className="notice">
      <p>
        You are in demo mode: a fixed script asks the questions, and only your code and complexity are scored.
      </p>
      {access === "needs-code" && (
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

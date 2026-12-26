"use client";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { Field, Problem } from "@/shared/ui";
import { useSession } from "./SessionProvider";

/** TuneOnus core's own staff sign-in, with its two-step code. Nothing typed here is kept. */
export function SignInForm() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password, code);
    } catch (e) {
      if (e instanceof ApiError && e.body.needCode === true) setNeedCode(true);
      setError(e as Error);
      setBusy(false);
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <Problem error={error} />
      <Field label="Email">
        <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {needCode && (
        <Field label="6-digit code from your authenticator app">
          <input inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
        </Field>
      )}
      <button className="button main" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

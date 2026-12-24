"use client";
import { type FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "@/shared/api";
import type { Me } from "@/shared/types";

type Form = "login" | "register" | "reset";
const forms: Record<Form, { title: string; button: string }> = {
  login: { title: "Sign in", button: "Sign in" },
  register: { title: "Create an account", button: "Create account" },
  reset: { title: "Set a new password", button: "Save new password" },
};
const kept = "Your reports and history stay in this browser for now. The account doesn't carry them to other devices yet.";

export function Account() {
  const [me, setMe] = useState<Me | null>(null);
  const [form, setForm] = useState<Form>("login");
  const [code, setCode] = useState(""); // shown once, right after it was made
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const say = (e: unknown) => setError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
  const load = () => { setError(""); api<Me>("/api/account/me").then(setMe, say); };
  useEffect(load, []);

  async function send(action: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ username?: string; recovery?: string }>(`/api/account/${action}`, body);
      setCode(r.recovery ?? "");
      return r;
    } catch (e) {
      say(e);
      return null;
    } finally {
      setBusy(false);
    }
  }
  const submit = (action: string, after: (r: { username?: string }) => void) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const r = await send(action, Object.fromEntries(new FormData(el)));
    if (r) { el.reset(); after(r); }
  };
  const signedIn = (r: { username?: string }) => setMe({ enabled: true, username: r.username! });
  const signedOut = () => { setMe({ enabled: true, username: null }); setForm("login"); };
  const open = (f: Form) => { setForm(f); setError(""); setCode(""); };

  const recovery = code && (
    <section className="hint" role="status">
      <h2>Your recovery code</h2>
      <pre>{code}</pre>
      <p>Write it down now. It is shown only this once, and it is the only way back in if you forget your password.</p>
    </section>
  );
  const alert = error && <p role="alert" className="bad">{error}</p>;

  if (!me) return <main className="page account">{error ? <>{alert}<button className="button quiet" onClick={load}>Try again</button></> : <p className="muted">One moment…</p>}</main>;

  if (me.username)
    return (
      <main className="page account">
        <div><h1>Hello, {me.username}</h1><p>{kept}</p></div>
        {recovery}
        {alert}
        <button className="button main" disabled={busy} onClick={async () => { if (await send("logout", {})) signedOut(); }}>Sign out</button>
        <section>
          <h2>Make a new recovery code</h2>
          <p className="muted">The old one stops working.</p>
          <form onSubmit={submit("recovery", () => {})}>
            <label>Your password<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="quiet" disabled={busy}>Make a new code</button>
          </form>
        </section>
        <section>
          <h2>Delete the account</h2>
          <p className="muted">It is removed at once and can't be brought back. Reports in this browser stay.</p>
          <form onSubmit={submit("delete", signedOut)}>
            <label>Your password<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="quiet" disabled={busy}>Delete my account</button>
          </form>
        </section>
      </main>
    );

  return (
    <main className="page account">
      <div><h1>{forms[form].title}</h1><p>{form === "register" ? kept : "You can practise without an account too."}</p></div>
      {recovery}
      <section>
        <form key={form} onSubmit={submit(form, form === "reset" ? () => setForm("login") : signedIn)}>
          <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
          {form === "reset" && <label>Recovery code<input name="code" autoComplete="off" spellCheck={false} required /></label>}
          <label>
            {form === "login" ? "Password" : "New password, at least 8 characters"}
            <input name="password" type="password" minLength={form === "login" ? undefined : 8} autoComplete={form === "login" ? "current-password" : "new-password"} required />
          </label>
          {alert}
          <button className="main" disabled={busy}>{forms[form].button}</button>
        </form>
      </section>
      <div className="bar">
        {form !== "login" && <button className="link" onClick={() => open("login")}>I have an account</button>}
        {form !== "register" && <button className="link" onClick={() => open("register")}>Create an account</button>}
        {form === "login" && <button className="link" onClick={() => open("reset")}>I forgot my password</button>}
      </div>
    </main>
  );
}

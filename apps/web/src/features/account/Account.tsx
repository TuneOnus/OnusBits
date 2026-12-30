"use client";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "@/shared/api";
import { setPerson } from "@/shared/storage";
import type { Me, Purchase } from "@/shared/types";
import { dropDone } from "@/features/course";
import { dropMarks } from "@/features/marks";
import { addGuestRounds, forget, guestRounds, sync } from "./sync";

type Form = "login" | "register" | "reset";
const forms: Record<Form, { title: string; button: string }> = {
  login: { title: "Sign in", button: "Sign in" },
  register: { title: "Create an account", button: "Create account" },
  reset: { title: "Set a new password", button: "Save new password" },
};
const kept = "Your scores and reports, with your answers and code, are saved to your account, so you see them on every device where you sign in. Your resume, reports on it, and your lesson progress stay in this browser.";

export function Account() {
  const [me, setMe] = useState<Me | null>(null);
  const [form, setForm] = useState<Form>("login");
  const [code, setCode] = useState(""); // shown once, right after it was made
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [guest, setGuest] = useState(0);
  const [paid, setPaid] = useState(false);
  const [show, setShow] = useState(false); // the password, as typed
  const [copied, setCopied] = useState(false);

  const say = (e: unknown) => setError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
  const load = () => { setError(""); api<Me>("/api/account/me").then((m) => { setPerson(m.username ?? ""); setMe(m); }, say); };
  useEffect(load, []);
  // /account?new opens on the form for a new account.
  useEffect(() => { if (new URLSearchParams(location.search).has("new")) setForm("register"); }, []);
  useEffect(() => setCopied(false), [code]);
  useEffect(() => setGuest(me?.username ? guestRounds() : 0), [me]);
  useEffect(() => {
    setPaid(false);
    if (me?.username) api<Purchase>("/api/account/purchase").then((p) => setPaid(p.state === "paid"), () => {});
  }, [me]);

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
  const signedIn = (r: { username?: string }) => { setPerson(r.username!); setMe({ enabled: true, username: r.username! }); };
  const signOut = async () => {
    setBusy(true);
    const saved = await sync();
    setBusy(false);
    if (!saved && !confirm("Some rounds in this browser aren't saved to your account yet. Sign out and lose them?")) return;
    if (await send("logout", {})) signedOut();
  };
  const signedOut = () => { forget(me!.username!); setPerson(""); setMe({ enabled: true, username: null }); setForm("login"); };
  const open = (f: Form) => { setForm(f); setError(""); setCode(""); setShow(false); };

  const recovery = code && (
    <section className="hint" role="status">
      <h2>Your recovery code</h2>
      <pre>{code}</pre>
      <button type="button" className="quiet" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy code"}</button>
      <p>Write it down now. It is shown only this once, and it is the only way back in if you forget your password.</p>
    </section>
  );
  const alert = error && <p role="alert" className="bad">{error}</p>;

  if (!me) return <main className="page account">{error ? <>{alert}<button className="button quiet" onClick={load}>Try again</button></> : <p className="muted">One moment…</p>}</main>;

  if (me.username)
    return (
      <main className="page account">
        <div><h1>Hello, {me.username}</h1><p>{kept}</p>{paid && <p>You have unlocked the AI interviewer.</p>}</div>
        <div className="bar">
          <Link className="button main" href="/practice">Continue practising</Link>
          <Link className="button quiet" href="/courses">Courses</Link>
        </div>
        {recovery}
        {alert}
        {guest > 0 && (
          <section className="hint">
            <p>This browser has {guest === 1 ? "a round" : `${guest} rounds`} done without an account. If {guest === 1 ? "it is" : "they are"} yours, you can add {guest === 1 ? "it" : "them"}.</p>
            <button className="quiet" disabled={busy} onClick={() => { void addGuestRounds(); setGuest(0); }}>Add to my account</button>
          </section>
        )}
        <section>
          <button className="button quiet" disabled={busy} onClick={signOut}>Sign out</button>
          <p className="muted">Signing out removes your reports from this browser. The saved ones stay in your account; reports on your resume are only here.</p>
        </section>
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
          <p className="muted">The account and every round saved in it are removed at once and can't be brought back.{paid && " The AI interviewer that you paid for goes with it."}</p>
          <form onSubmit={submit("delete", () => { dropMarks(me!.username!); dropDone(me!.username!); signedOut(); })}>
            <label>Your password<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="quiet" disabled={busy}>Delete my account</button>
          </form>
        </section>
      </main>
    );

  return (
    <main className="page account auth">
      <div className="auth-side">
        <h1>{forms[form].title}</h1>
        <p>You can practise without an account too.</p>
        <ul>
          <li>Your scores and reports on every device</li>
          <li>See what to do again today</li>
          <li>No email or phone needed</li>
        </ul>
        <p className="muted">{kept}</p>
      </div>
      <div className="auth-card">
        {recovery}
        <div className="auth-tabs">
          <button type="button" aria-pressed={form !== "register"} onClick={() => open("login")}>I have an account</button>
          <button type="button" aria-pressed={form === "register"} onClick={() => open("register")}>Create an account</button>
        </div>
        <form key={form} onSubmit={submit(form, form === "reset" ? () => setForm("login") : signedIn)}>
          <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
          {form === "register" && <p className="muted small">4 to 30 letters, digits or _, starting with a letter.</p>}
          {form === "reset" && <label>Recovery code<input name="code" autoComplete="off" spellCheck={false} required /></label>}
          <label>
            {form === "login" ? "Password" : "New password, at least 8 characters"}
            <input name="password" type={show ? "text" : "password"} autoCapitalize="none" spellCheck={false} minLength={form === "login" ? undefined : 8} autoComplete={form === "login" ? "current-password" : "new-password"} required />
          </label>
          <label className="show"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
          {alert}
          <button className="main" disabled={busy}>{forms[form].button}</button>
        </form>
        {form === "login" && <button type="button" className="link" onClick={() => open("reset")}>I forgot my password</button>}
      </div>
    </main>
  );
}

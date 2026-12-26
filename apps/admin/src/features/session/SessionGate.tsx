"use client";
import { useEffect, useRef } from "react";
import { brand } from "@/config/brand";
import { api, ApiError } from "@/shared/api";
import { LoadState, Notice } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useSession } from "./SessionProvider";
import { SignInForm } from "./SignInForm";

const Cover = ({ children }: { children: React.ReactNode }) => (
  <main className="cover">
    <div className="card stack">
      <p className="logo"><b aria-hidden="true">&lt;/&gt;</b>{brand.name} <em>Admin</em></p>
      {children}
    </div>
  </main>
);

/** Shows the admin to a signed-in person only. Everyone else gets the sign-in form, at the same address. */
export function SessionGate({ children }: { children: React.ReactNode }) {
  const { state, check, signOut } = useSession();
  const dialog = useRef<HTMLDialogElement>(null);
  const expired = state.is === "expired";
  useEffect(() => {
    if (expired && !dialog.current?.open) dialog.current?.showModal();
    if (!expired && dialog.current?.open) dialog.current.close();
  }, [expired]);

  if (state.is === "checking") return <Cover><p role="status" className="loading">One moment…</p></Cover>;
  if (state.is === "unreachable")
    return (
      <Cover>
        <div className="problem" role="alert"><p>{state.why}</p></div>
        <button type="button" className="button" onClick={() => void check()}>Try again</button>
      </Cover>
    );
  if (state.is === "out")
    return (
      <Cover>
        <Notice>{state.notice}</Notice>
        <h1>Sign in</h1>
        <p className="muted">Use your {brand.parent} staff account.</p>
        <SignInForm />
      </Cover>
    );
  return (
    <>
      {/* Someone else signing in gets fresh screens. */}
      <div key={state.user.id} className={expired ? "covered" : undefined} inert={expired}>{children}</div>
      <dialog ref={dialog} className="dialog" aria-label="Your session has ended" onCancel={(e) => e.preventDefault()}>
        {expired && (
          <div className="stack">
            <h2>Your session has ended</h2>
            <p className="muted">Sign in as {state.user.email} to go on. What you typed is still here.</p>
            <SignInForm />
            <button type="button" className="button" onClick={() => void signOut()}>Sign out instead</button>
          </div>
        )}
      </dialog>
    </>
  );
}

/** Asks the OnusBits API whether this person may work here. The API decides, on every request; this only says it kindly. */
export function AccessGate({ children }: { children: React.ReactNode }) {
  const access = useLoad(() => api("/ai-limits").then(() => true));
  if (access.data) return children;
  if (access.error instanceof ApiError && access.error.status === 403)
    return (
      <section className="card stack">
        <h1>No access to {brand.name}</h1>
        <p>Your {brand.parent} account is not allowed to manage {brand.name}. The server said: “{access.error.message}”</p>
        <p className="muted">A superadmin decides who may. If you think this is a mistake, write to {brand.support}.</p>
        <div><button type="button" className="button" onClick={() => void access.reload()}>Check again</button></div>
      </section>
    );
  return <LoadState of={access} what="your access. The server can take a minute to wake up" />;
}

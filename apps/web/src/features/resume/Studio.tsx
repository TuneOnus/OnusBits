"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getDocs, removeDoc, saveDoc } from "./docs";
import { useResumeOwner } from "./useResumeOwner";
import { Editor } from "./Editor";
import { importFile } from "./importFile";
import { Tailor } from "./Tailor";
import type { Doc } from "./types";

const blank = `<h1>Your name</h1><p>Email | Phone | City | Links</p><h2>Summary</h2><p></p><h2>Skills</h2><p></p><h2>Experience</h2><h3>Role, company, dates</h3><ul><li><p>What you did, and what changed because of it</p></li></ul><h2>Projects</h2><ul><li><p></p></li></ul><h2>Education</h2><p></p>`;

/** `accounts` is false on a site without sign-in. */
export function Studio({ accounts }: { accounts: boolean }) {
  const { owner, failed } = useResumeOwner();
  if (owner === null) return <main className="page">{failed ? "Could not verify your account. Reload to retry." : "Checking your account…"}</main>;
  return <Workspace key={owner} owner={owner} accounts={accounts} />;
}

function Workspace({ owner, accounts }: { owner: string; accounts: boolean }) {
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [openId, setOpenId] = useState("");
  const [dark, setDark] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"Saved" | "Saving…" | "Not saved">("Saved");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef<Doc | null>(null); // typed but not saved yet
  const flush = () => {
    clearTimeout(timer.current);
    if (!latest.current) return true;
    if (!saveDoc(latest.current, owner)) {
      setStatus("Not saved");
      return false;
    }
    latest.current = null;
    setStatus("Saved");
    return true;
  };
  useEffect(() => {
    setDocs(getDocs(owner));
    const warn = (event: BeforeUnloadEvent) => {
      if (flush()) return;
      event.preventDefault();
      event.returnValue = true;
    };
    // Next links can leave the editor without triggering beforeunload.
    const guardLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || flush()) return;
      if (!confirm("Your draft could not be saved. Leave and lose the unsaved changes?")) event.preventDefault();
    };
    document.addEventListener("click", guardLink, true);
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("click", guardLink, true);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  if (!docs) return null;
  const doc = docs.find((d) => d.id === openId);
  const add = (d: Doc) => {
    if (!flush()) return;
    latest.current = d;
    setDocs([d, ...docs]);
    setOpenId(d.id);
    flush();
  };
  const change = (part: Partial<Doc>) => {
    latest.current = { ...(latest.current ?? doc!), ...part, at: new Date().toISOString() };
    setDocs(docs.map((d) => (d.id === openId ? latest.current! : d)));
    setStatus("Saving…");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  };
  const discard = (d: Doc) => {
    if (!confirm(`Delete "${d.name}"? This can't be undone.`)) return;
    if (removeDoc(d.id, owner)) {
      setError("");
      setDocs(getDocs(owner));
    } else {
      setError("Could not delete this draft. Check browser storage.");
    }
  };
  const fromFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    try {
      add({ id: crypto.randomUUID(), name: file.name.replace(/\.\w+$/, ""), html: await importFile(file), at: new Date().toISOString() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "That file couldn't be read.");
    }
  };

  if (!doc)
    return (
      <main className="page resume-home">
        <div>
          <h1>Resume builder</h1>
          <p className="muted">Keep one full resume, make a version for each job, and practise the interview it leads to. Drafts are stored on this device.</p>
          <p>{owner ? "Your drafts are shown only when you sign in to this account in this browser." : accounts ? "Guest drafts and older drafts without an account are shared with anyone using this browser. Sign in before adding personal information on a shared device." : "Anyone using this browser can open them. On a shared device, delete them when you are done."}</p>
        </div>
        <div className="bar">
          <label className="button main">Upload PDF or Word<input type="file" accept=".pdf,.docx" className="hidden-input" onChange={(e) => { void fromFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <button className="quiet" onClick={() => add({ id: crypto.randomUUID(), name: "My resume", html: blank, at: new Date().toISOString() })}>Start from scratch</button>
        </div>
        {error && <p className="bad" role="alert">{error}</p>}
        {[["Full resumes", docs.filter((d) => !d.job)], ["Versions for a job", docs.filter((d) => d.job)]].map(([title, some]) => some.length > 0 && (
          <section key={title as string}>
            <h2>{title as string}</h2>
            <ul className="list">
              {(some as Doc[]).map((d) => (
                <li key={d.id} className="bar resume-row">
                  <button className="link" onClick={() => setOpenId(d.id)}><strong>{d.name}</strong></button>
                  <span className="muted">Changed {new Date(d.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  <button className="quiet" onClick={() => discard(d)}>Delete</button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    );

  const master = doc.job && docs.find((d) => d.id === doc.job!.masterId);
  return (
    <main className="studio">
      <div className="write" data-dark={dark}>
        <div className="bar tools">
          <button className="quiet" onClick={() => { if (flush()) setOpenId(""); }}>All resumes</button>
          <input aria-label="Name of this resume" maxLength={80} value={doc.name} onChange={(e) => change({ name: e.target.value })} />
          {status === "Not saved" ? (
            <>
              <span className="bad" role="alert">Not saved. Check storage or save a PDF before leaving.</span>
              <button className="quiet" onClick={flush}>Retry save</button>
            </>
          ) : <span className="muted" role="status">{status}</span>}
          {master && <button className="link" onClick={() => { if (flush()) setOpenId(master.id); }}>Made from {master.name}</button>}
          <button className="quiet" aria-pressed={dark} onClick={() => setDark(!dark)}>Dark page</button>
          <button className="main" onClick={() => print()}>Save as PDF</button>
        </div>
        <Editor key={doc.id} html={doc.html} onChange={(html) => change({ html })} />
      </div>
      <Tailor key={`t${doc.id}`} doc={doc} onSave={add} onInterview={() => { if (flush()) router.push("/interview/resume/mine"); }} />
    </main>
  );
}

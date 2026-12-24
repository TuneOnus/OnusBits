"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getDocs, removeDoc, saveDoc } from "./docs";
import { Editor } from "./Editor";
import { importFile } from "./importFile";
import { Tailor } from "./Tailor";
import type { Doc } from "./types";

const blank = `<h1>Your name</h1><p>Email | Phone | City | Links</p><h2>Summary</h2><p></p><h2>Skills</h2><p></p><h2>Experience</h2><h3>Role, company, dates</h3><ul><li><p>What you did, and what changed because of it</p></li></ul><h2>Projects</h2><ul><li><p></p></li></ul><h2>Education</h2><p></p>`;

export function Studio() {
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [openId, setOpenId] = useState("");
  const [dark, setDark] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef<Doc | null>(null); // typed but not saved yet
  const flush = () => {
    clearTimeout(timer.current);
    if (latest.current) saveDoc(latest.current);
    latest.current = null;
    setSaved(true);
  };
  useEffect(() => {
    setDocs(getDocs());
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, []);

  if (!docs) return null;
  const doc = docs.find((d) => d.id === openId);
  const add = (d: Doc) => { flush(); saveDoc(d); setDocs(getDocs()); setOpenId(d.id); };
  const change = (part: Partial<Doc>) => {
    latest.current = { ...(latest.current ?? doc!), ...part, at: new Date().toISOString() };
    setDocs(docs.map((d) => (d.id === openId ? latest.current! : d)));
    setSaved(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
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
          <p className="muted">Keep one full resume, make a version for each job, and practise the interview it leads to. Files are read in your browser and stay there.</p>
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
                  <button className="quiet" onClick={() => { if (confirm(`Delete "${d.name}"? This can't be undone.`)) { removeDoc(d.id); setDocs(getDocs()); } }}>Delete</button>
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
          <button className="quiet" onClick={() => { flush(); setOpenId(""); }}>All resumes</button>
          <input aria-label="Name of this resume" maxLength={80} value={doc.name} onChange={(e) => change({ name: e.target.value })} />
          <span className="muted" role="status">{saved ? "Saved" : "Saving…"}</span>
          {master && <button className="link" onClick={() => { flush(); setOpenId(master.id); }}>Made from {master.name}</button>}
          <button className="quiet" aria-pressed={dark} onClick={() => setDark(!dark)}>Dark page</button>
          <button className="main" onClick={() => print()}>Save as PDF</button>
        </div>
        <Editor key={doc.id} html={doc.html} onChange={(html) => change({ html })} />
      </div>
      <Tailor key={`t${doc.id}`} doc={doc} onSave={add} onInterview={() => { flush(); router.push("/interview/resume/mine"); }} />
    </main>
  );
}

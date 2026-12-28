"use client";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { ConfirmDialog, day, LoadState, Notice, PageHeader, Problem } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useUnsaved } from "@/shared/useUnsaved";
import { type Part, PARTS, readGuide, type Saved, saveGuide, withPart } from "./service";

export function StudyGuide() {
  const saved = useLoad(readGuide);
  const [part, setPart] = useState<Part>("patterns");
  const [notice, setNotice] = useState("");
  return saved.data ? (
    <div inert={saved.busy}>
      <Editor key={`${saved.data.version}/${part}`} saved={saved.data} part={part} notice={notice}
        onPart={(p) => { setNotice(""); setPart(p); }}
        onSaved={async (message) => { setNotice(""); await saved.reload(); setNotice(message); }} />
    </div>
  ) : (
    <><PageHeader title="Study guide" /><LoadState of={saved} what="the study guide" /></>
  );
}

// The guide is long and nested, so one part at a time is edited as JSON. The API's rules say what is wrong before it is saved.
function Editor({ saved, part, notice, onPart, onSaved }: { saved: Saved; part: Part; notice: string; onPart: (p: Part) => void; onSaved: (message: string) => Promise<void> }) {
  const [first] = useState(() => JSON.stringify(saved.body[part], null, 2));
  const [text, setText] = useState(first);
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = text !== first;
  const leave = useUnsaved(dirty && !busy);

  async function save() {
    setBusy(true);
    try {
      await saveGuide(saved.version, withPart(saved.body, part, text).learn!);
      await onSaved("Saved. People see it on the website within a minute.");
    } catch (e) {
      setError(e as Error);
      setProblems(((e instanceof ApiError ? e.body : {}) as { problems?: string[] }).problems ?? []);
    }
    setBusy(false);
    setAsk(false);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const found = withPart(saved.body, part, text).problems ?? [];
    setProblems(found);
    if (!busy && !found.length) setAsk(true);
  }

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label="Study guide">
      <PageHeader title="Study guide" note={`Pattern pages, level paths and the other study pages. Version ${saved.version}, ${day(saved.updatedAt)}`}>
        <button className="button main" disabled={busy || !dirty}>{busy ? "Saving…" : "Save"}</button>
      </PageHeader>
      {!dirty && !error && <Notice>{notice}</Notice>}
      <Problem error={error} />
      {problems.length > 0 && (
        <div className="problem" role="alert">
          <p>Not saved. Correct these first.</p>
          <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}
      <section className="card form">
        <label className="field">
          <span>Part</span>
          <select value={part} disabled={dirty} onChange={(e) => onPart(e.target.value as Part)}>
            {PARTS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          {dirty && <small className="muted">Save, or undo your changes, before you open another part.</small>}
        </label>
        <label className="field">
          <span>Content, as JSON</span>
          <textarea rows={28} spellCheck={false} value={text} onChange={(e) => { setText(e.target.value); setProblems([]); }} />
        </label>
        {dirty && <div><button type="button" className="button small" onClick={() => { setText(first); setProblems([]); setError(null); }}>Undo my changes</button></div>}
      </section>
      <ConfirmDialog
        open={ask} busy={busy} title="Change the study guide?" message="Everyone who opens the website sees the change within a minute."
        confirmLabel="Save" onCancel={() => setAsk(false)} onConfirm={() => void save()}
      />
      {leave}
    </form>
  );
}

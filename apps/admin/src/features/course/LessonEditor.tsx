"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { ConfirmDialog, Field, LoadState, Notice, PageHeader, Problem } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useUnsaved } from "@/shared/useUnsaved";
import { Badges } from "./badges";
import { type Form, type Lang, type Qa, toForm, toLesson, withCode } from "./form";
import { act, type Action, addLesson, checkLesson, type Lab, type Opened, readLesson, saveDraft, setHidden } from "./service";

const LANGS: [Lang, string][] = [["en", "English"], ["ta", "Tamil"]];
type Ask = Action | "hide";

export function NewLesson({ stage }: { stage: number }) {
  return <Editor stage={stage} onDone={async () => {}} notice="" />;
}

export function EditLesson({ id }: { id: string }) {
  const saved = useLoad(() => readLesson(id), id);
  const [notice, setNotice] = useState("");
  return saved.data ? (
    <div className="stack" inert={saved.busy}>
      <Editor key={saved.data.version} stage={saved.data.stage} saved={saved.data} notice={notice}
        onDone={async (message) => { setNotice(""); await saved.reload(); setNotice(message); }} />
    </div>
  ) : (
    <><PageHeader title="Lesson" /><LoadState of={saved} what="the lesson" /></>
  );
}

const SAYS: Record<Ask, { title: string; message: string; button: string; done: string }> = {
  publish: { title: "Publish this lesson?", message: "People see it on the website within a minute.", button: "Publish", done: "Published." },
  discard: { title: "Throw the draft away?", message: "The changes you saved and did not publish are lost.", button: "Throw away", done: "The draft is gone." },
  reset: { title: "Go back to the course file's text?", message: "Your published changes and draft of this lesson are lost, and people see the file's text again.", button: "Go back", done: "It is the course file's text again." },
  hide: { title: "Hide this lesson?", message: "It disappears from the website within a minute. Nothing is deleted, and you can show it again.", button: "Hide", done: "Hidden." },
};

function Editor({ stage, saved, notice, onDone }: { stage: number; saved?: Opened; notice: string; onDone: (message: string) => Promise<void> }) {
  const router = useRouter();
  const [first] = useState(() => toForm(saved?.page));
  const [form, setForm] = useState(first);
  const [lang, setLang] = useState<Lang>("en");
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(first);
  const leave = useUnsaved(dirty && !busy && !left);

  const set = (next: Partial<Form>) => { setForm({ ...form, ...next }); setProblems([]); };
  const words = form[lang];
  const setWords = (next: Partial<Form[Lang]>) => set({ [lang]: { ...words, ...next } });
  const setQa = (at: number, next: Partial<Qa>) => setWords({ qa: words.qa.map((x, i) => (i === at ? { ...x, ...next } : x)) });
  const lab = form.lab;
  const setLab = (next: Partial<Lab>) => set({ lab: { ...lab, ...next } });
  const setFile = (at: number, next: Partial<Lab["files"][number]>) => set({ lab: withCode(lab, { files: lab.files.map((f, i) => (i === at ? { ...f, ...next } : f)) }) });
  const outOfDate = saved?.page.lab?.status === "run" && lab.status === "unknown";

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e as Error);
      setProblems(((e instanceof ApiError ? e.body : {}) as { problems?: string[] }).problems ?? []);
    }
    setBusy(false);
    setAsk(null);
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const lesson = toLesson(form, stage, saved?.page);
    const found = checkLesson(lesson).problems ?? [];
    setProblems(found);
    if (found.length) return;
    void run(async () => {
      if (saved) {
        await saveDraft(saved.id, saved.version, lesson);
        await onDone("Draft saved. Publish it when it is ready.");
      } else {
        const { id } = await addLesson(stage, lesson);
        setLeft(true);
        router.push(`/course/${id}`);
      }
    });
  }
  function confirm() {
    if (!ask || !saved) return;
    void run(async () => {
      if (ask === "hide") await setHidden(saved.id, saved.version, true);
      else await act(saved.id, saved.version, ask);
      // A new lesson that was never published goes with its draft.
      if (ask === "discard" && saved.added && !saved.published) { setLeft(true); router.push("/course"); return; }
      await onDone(SAYS[ask].done);
    });
  }

  return (
    <form className="stack" onSubmit={save} noValidate aria-label="Lesson editor">
      <PageHeader title={saved ? form.title || "Lesson" : `New lesson in stage ${stage}`} note={<Link href="/course">← Course</Link>}>
        <button className="button main" disabled={busy || (saved !== undefined && !dirty)}>{busy ? "Saving…" : "Save draft"}</button>
        {saved?.draft && <button type="button" className="button" disabled={busy || dirty} onClick={() => setAsk("publish")}>Publish</button>}
      </PageHeader>
      {saved && (
        <div className="row">
          <Badges added={saved.added} draft={saved.draft} edited={saved.published} hidden={saved.hidden} />
          {saved.draft && <button type="button" className="button small" disabled={busy} onClick={() => setAsk("discard")}>Throw draft away</button>}
          {saved.published && !saved.added && <button type="button" className="button small" disabled={busy} onClick={() => setAsk("reset")}>Use the file’s text</button>}
          <button type="button" className="button small" disabled={busy || dirty}
            onClick={() => (saved.hidden ? void run(async () => { await setHidden(saved.id, saved.version, false); await onDone("Shown again."); }) : setAsk("hide"))}>
            {saved.hidden ? "Show" : "Hide"}
          </button>
        </div>
      )}
      {!dirty && !error && <Notice>{notice}</Notice>}
      <Problem error={error}>{error instanceof ApiError && error.status === 409 && <button type="button" className="button" onClick={() => location.reload()}>Open it again</button>}</Problem>
      {problems.length > 0 && (
        <div className="problem" role="alert">
          <p>Not saved. Correct these first.</p>
          <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}

      <section className="card form">
        <Field label="Title"><input value={form.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} /></Field>
        <div className="tabs" aria-label="Language">
          {LANGS.map(([id, name]) => <button key={id} type="button" aria-pressed={lang === id} onClick={() => setLang(id)}>{name}</button>)}
        </div>
        <Field label="Lesson" hint="Markdown: **bold**, - lists, | tables, ``` code blocks.">
          <textarea rows={22} spellCheck={false} lang={lang} value={words.before} onChange={(e) => setWords({ before: e.target.value })} />
        </Field>
        {words.qa.map((x, i) => (
          <fieldset key={i}>
            <legend>Question {i + 1}</legend>
            <Field label="Question"><input lang={lang} value={x.q} onChange={(e) => setQa(i, { q: e.target.value })} /></Field>
            <Field label="Answer"><textarea rows={4} lang={lang} value={x.a} onChange={(e) => setQa(i, { a: e.target.value })} /></Field>
            <label className="check"><input type="checkbox" checked={x.short} onChange={(e) => setQa(i, { short: e.target.checked })} />30-second answer</label>
            <button type="button" className="button small" onClick={() => setWords({ qa: words.qa.filter((_, n) => n !== i) })}>Remove question</button>
          </fieldset>
        ))}
        <div><button type="button" className="button small" onClick={() => setWords({ qa: [...words.qa, { q: "", a: "", short: false }] })}>Add question</button></div>
        <Field label="After the questions"><textarea rows={5} lang={lang} value={words.after} onChange={(e) => setWords({ after: e.target.value })} /></Field>
      </section>

      <section className="card form" aria-label="Lab code">
        <h2>Lab code</h2>
        <p className="muted">The same in both languages.</p>
        {lab.files.map((f, i) => (
          <fieldset key={i}>
            <legend>File {i + 1}</legend>
            <Field label="File name"><input value={f.name} onChange={(e) => setFile(i, { name: e.target.value })} /></Field>
            <Field label="Code"><textarea className="code" rows={14} spellCheck={false} value={f.text} onChange={(e) => setFile(i, { text: e.target.value })} /></Field>
            <button type="button" className="button small" onClick={() => set({ lab: withCode(lab, { files: lab.files.filter((_, n) => n !== i) }) })}>Remove file</button>
          </fieldset>
        ))}
        <div><button type="button" className="button small" onClick={() => set({ lab: withCode(lab, { files: [...lab.files, { name: "", text: "" }] }) })}>Add file</button></div>
        <Field label="Run command"><textarea className="code" rows={2} spellCheck={false} value={lab.run} onChange={(e) => set({ lab: withCode(lab, { run: e.target.value }) })} /></Field>
        <Field label="Output from a run"><textarea className="code" rows={6} spellCheck={false} value={lab.output} onChange={(e) => setLab({ output: e.target.value })} /></Field>
        {outOfDate && <Notice>The code changed, so the lesson no longer says it was run. If you ran the new code, paste its output and choose Run.</Notice>}
        <Field label="Was it run?">
          <select value={lab.status} onChange={(e) => setLab({ status: e.target.value as Lab["status"] })}>
            <option value="run">Run, with its output recorded</option>
            <option value="not-run">Not run yet</option>
            <option value="unknown">No run recorded</option>
          </select>
        </Field>
        {lab.status === "not-run" && <Field label="Why not?"><input value={lab.reason} onChange={(e) => setLab({ reason: e.target.value })} /></Field>}
        <label className="check"><input type="checkbox" checked={lab.key} onChange={(e) => setLab({ key: e.target.checked })} />The reader needs their own AI key to run it</label>
        <Field label="What it does (English)"><textarea rows={2} value={lab.what.en} onChange={(e) => setLab({ what: { ...lab.what, en: e.target.value } })} /></Field>
        <Field label="What it does (Tamil)"><textarea rows={2} lang="ta" value={lab.what.ta} onChange={(e) => setLab({ what: { ...lab.what, ta: e.target.value } })} /></Field>
      </section>

      <ConfirmDialog
        open={ask !== null} busy={busy} danger={ask === "discard" || ask === "reset" || ask === "hide"} title={ask ? SAYS[ask].title : ""}
        message={ask && SAYS[ask].message} confirmLabel={ask ? SAYS[ask].button : ""} onCancel={() => setAsk(null)} onConfirm={confirm}
      />
      {leave}
    </form>
  );
}

"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ApiError } from "@/shared/api";
import { ConfirmDialog, day, LoadState, Notice, PageHeader, Problem } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useUnsaved } from "@/shared/useUnsaved";
import { byPath } from "@/shared/problems";
import { parseList, pathName, problemsIn } from "./check";
import { CodeTests } from "./CodeTests";
import { Fields } from "./Fields";
import { ADDABLE, KINDS, kindName, ordered } from "./kinds";
import { Preview } from "./Preview";
import { addQuestions, deleteQuestion, readQuestion, saveQuestion } from "./service";
import { StatusBadge, StatusButtons } from "./StatusButtons";
import type { Question, Saved } from "./types";

/** An existing question. Read afresh each time, and never replaced while someone types. */
export function EditQuestion({ kind, id }: { kind: string; id: string }) {
  const saved = useLoad(() => readQuestion(kind, id), `${kind}/${id}`);
  const [notice, setNotice] = useState("");
  return (
    <>
      <p><Link href={`/questions?kind=${kind}`}>← {kindName(kind)} questions</Link></p>
      <LoadState of={saved} what="the question" />
      {saved.data && (
        // Covered until the new version is here, so nothing typed in between is lost.
        <div inert={saved.busy}>
          <Editor key={saved.data.version} kind={kind} saved={saved.data} notice={notice}
            onSaved={async (message) => { setNotice(""); await saved.reload(); setNotice(message); }} />
        </div>
      )}
    </>
  );
}

/** A new question: choose the kind, then fill in its form. */
export function NewQuestion({ kind }: { kind: string }) {
  return (
    <>
      <p><Link href="/questions">← Questions</Link></p>
      {ADDABLE.includes(kind) ? <Editor key={kind} kind={kind} /> : (
        <>
          <PageHeader title="New question" note="What kind is it?" />
          <ul className="kinds">{ADDABLE.map((k) => <li key={k}><Link className="card" href={`/questions/new?kind=${k}`}>{KINDS[k].name}</Link></li>)}</ul>
          <p className="muted">The resume round has only one card, so nothing is added to it.</p>
        </>
      )}
    </>
  );
}

const VIEWS = { form: "Form", json: "JSON", preview: "Preview" };
type View = keyof typeof VIEWS;

function Editor({ kind, saved, notice, onSaved }: { kind: string; saved?: Saved; notice?: string; onSaved?: (message: string) => Promise<void> }) {
  const router = useRouter();
  const [start] = useState<Question>(() => saved?.question ?? KINDS[kind].start!());
  const [question, setQuestion] = useState(start);
  const [view, setView] = useState<View>("form");
  const [json, setJson] = useState(""); // the text while the JSON view is open
  const [jsonEdited, setJsonEdited] = useState(false);
  const [checked, setChecked] = useState(false); // problems show from the first try to save
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const [fromApi, setFromApi] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [ask, setAsk] = useState<"save" | "reload" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [tested, setTested] = useState<Question | null>(null); // the question as it was when its tests passed

  const dirty = question !== start || jsonEdited;
  const leave = useUnsaved(dirty && !busy);
  const said = checked ? [...new Set([...problemsIn(kind, question), ...fromApi])] : [];
  const problems = byPath(said);
  const conflict = error instanceof ApiError && error.status === 409 && saved;

  const markBroken = useCallback((path: string, is: boolean) => setBroken((old) => {
    if (old.has(path) === is) return old;
    const next = new Set(old);
    if (is) next.add(path); else next.delete(path);
    return next;
  }), []);
  function change(next: Question) {
    setFromApi([]);
    setQuestion(next);
  }
  /** What is typed now, or null when the JSON view does not hold one question. */
  function current(): Question | null {
    if (broken.size) {
      setError(new Error("Some values are not JSON yet. They are marked in the form."));
      return null;
    }
    if (view !== "json" || !jsonEdited) return question;
    const parsed = parseList(json);
    if ("error" in parsed || parsed.questions.length !== 1) {
      setError(new Error("error" in parsed ? parsed.error : "This view holds one question."));
      return null;
    }
    change(parsed.questions[0]);
    setJsonEdited(false);
    return parsed.questions[0];
  }
  function show(next: View) {
    setError(null);
    const now = current();
    if (!now) return;
    if (next === "json") setJson(JSON.stringify(ordered(now), null, 2));
    setView(next);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const now = current();
    if (!now) return;
    setChecked(true);
    if (saved && now.id !== saved.question.id) return setError(new Error("The ID of a question can't change. Put the old one back."));
    if (problemsIn(kind, now).length) return;
    if (saved?.status === "published") setAsk("save");
    else void save(now);
  }
  async function save(now: Question) {
    setBusy(true);
    try {
      if (saved) {
        await saveQuestion(kind, String(saved.question.id), saved.version, now);
        await onSaved!("Saved.");
        setBusy(false);
      } else {
        await addQuestions(kind, [now]);
        router.push(`/questions?kind=${kind}&done=added`);
      }
    } catch (e) {
      setError(e as Error);
      const { problems: one, questions: many } = (e instanceof ApiError ? e.body : {}) as { problems?: string[]; questions?: { problems: string[] }[] };
      setFromApi(one ?? many?.[0]?.problems ?? []);
      setBusy(false);
    }
    setAsk(null);
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteQuestion(kind, String(saved!.question.id), saved!.version);
      router.push(`/questions?kind=${kind}&done=deleted`);
    } catch (e) {
      setError(e as Error);
      setBusy(false);
    }
    setAsk(null);
  }
  /** The question for a test run: only one with the right shape can be run. */
  function runnable() {
    setError(null);
    const now = current();
    if (!now) return null;
    setChecked(true);
    return problemsIn(kind, now).length ? null : now;
  }

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label={saved ? "Edit the question" : "New question"}>
      <PageHeader
        title={<>{saved ? String(saved.question.title) : `New question: ${kindName(kind)}`} {saved && <StatusBadge status={saved.status} />}</>}
        note={saved ? `${kindName(kind)} · ${saved.question.id} · version ${saved.version}, ${day(saved.updatedAt)}` : "It is saved as a draft, so nobody sees it until you publish it."}
      >
        {saved && (
          <StatusButtons
            row={{ kind, id: String(saved.question.id), title: String(saved.question.title), status: saved.status, version: saved.version }}
            tested={tested === saved.question} disabled={dirty || busy} onDone={(_, message) => void onSaved!(message)} onError={setError}
          />
        )}
        {saved?.status === "draft" && !saved.released && <button type="button" className="button" disabled={busy} onClick={() => setAsk("delete")}>Delete</button>}
        <button className="button main" disabled={busy || (Boolean(saved) && !dirty)}>{busy ? "Saving…" : saved ? "Save" : "Save as a draft"}</button>
      </PageHeader>
      {saved && dirty && <p className="muted">You have changes that are not saved. Save them before you publish or hide.</p>}
      {!dirty && !error && <Notice>{notice}</Notice>}
      <Problem error={error}>
        {conflict && (
          <>
            <p>Your changes are still here, and were not saved. Copy what you need from the JSON view, then open the latest version.</p>
            <button type="button" className="button" onClick={() => setAsk("reload")}>Open the latest version</button>
          </>
        )}
      </Problem>
      {said.length > 0 && (
        <div className="problem" role="alert">
          <p>Correct {said.length === 1 ? "this" : "these"} first:</p>
          <ul>{Object.entries(problems).flatMap(([path, says]) => says.map((say) => <li key={path + say}>{pathName(path)}: {say}</li>))}</ul>
        </div>
      )}
      {KINDS[kind].note && <p className="muted">{KINDS[kind].note}</p>}
      <div className="tabs" role="group" aria-label="View">
        {(Object.keys(VIEWS) as View[]).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => v !== view && show(v)}>{VIEWS[v]}</button>)}
      </div>
      {view === "form" && <Fields kind={kind} question={question} isNew={!saved} problems={problems} broken={markBroken} change={change} />}
      {view === "json" && (
        <label className="card field">
          <span>The whole question</span>
          <textarea className="code" rows={30} spellCheck={false} value={json} onChange={(e) => { setJson(e.target.value); setJsonEdited(true); }} />
        </label>
      )}
      {view === "preview" && <Preview kind={kind} question={question} />}
      {KINDS[kind].code && <CodeTests kind={kind} question={question} ready={runnable} onPassed={setTested} />}
      <ConfirmDialog
        open={ask !== null} busy={busy} danger={ask !== "save"}
        title={ask === "reload" ? "Open the latest version?" : ask === "delete" ? "Delete this draft for good?" : "Save this published question?"}
        message={ask === "reload" ? "The changes you did not save are lost." : ask === "delete" ? `“${saved?.question.title}” was never published. It can't be brought back.` : "People see the change in the app within a minute."}
        confirmLabel={ask === "reload" ? "Open it" : ask === "delete" ? "Delete" : "Save"}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask === "save") return void save(question);
          if (ask === "delete") return void remove();
          setAsk(null);
          void onSaved!("This is the latest version.");
        }}
      />
      {leave}
    </form>
  );
}

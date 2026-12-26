"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { Field, LoadState, PageHeader, Problem } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useUnsaved } from "@/shared/useUnsaved";
import { checkList, type Finding, MAX_BYTES, MAX_LIST, parseList, readable } from "./check";
import { ADDABLE, KINDS, ordered } from "./kinds";
import { addQuestions, listQuestions, readQuestion } from "./service";
import type { Question } from "./types";

/** Many new questions of one kind, as JSON. They are checked here first, and the API saves all of them or none. */
export function ImportQuestions({ kind: first }: { kind: string }) {
  const router = useRouter();
  const existing = useLoad(listQuestions);
  const [kind, setKind] = useState(ADDABLE.includes(first) ? first : ADDABLE[0]);
  const [text, setText] = useState("");
  const [ready, setReady] = useState<Question[] | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);
  const leave = useUnsaved(Boolean(text) && !busy);
  const ofKind = existing.data?.filter((r) => r.kind === kind) ?? [];

  function edit(next: string) {
    setText(next);
    setReady(null);
    setFindings([]);
    setError(null);
  }
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e as Error);
      const list = e instanceof ApiError ? (e.body.questions as Finding[] | undefined) : undefined;
      if (list) setFindings(list);
      setReady(null);
      setBusy(false);
      return;
    }
    setBusy(false);
  }
  function check() {
    const parsed = parseList(text);
    if ("error" in parsed) return setError(new Error(parsed.error));
    if (new Blob([JSON.stringify({ kind, questions: parsed.questions })]).size > MAX_BYTES) return setError(new Error("This list is larger than 3 MB. Add it in parts."));
    const found = checkList(kind, parsed.questions, new Set(ofKind.map((r) => r.id)));
    setFindings(found);
    setReady(found.length ? null : parsed.questions);
  }
  return (
    <>
      <p><Link href="/questions">← Questions</Link></p>
      <PageHeader title="Import questions" note={`A JSON list of up to ${MAX_LIST} new questions of one kind. If one has a problem, none are saved.`} />
      <LoadState of={existing} what="the questions that are there" />
      {existing.data && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!busy) check(); }}>
          <div className="card form">
            <Field label="Kind">
              <select value={kind} disabled={busy} onChange={(e) => { setKind(e.target.value); edit(text); }}>{ADDABLE.map((k) => <option key={k} value={k}>{KINDS[k].name}</option>)}</select>
            </Field>
            <Field label="JSON file (optional)">
              <input type="file" accept=".json,application/json" disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void run(async () => edit(await file.text()));
                }} />
            </Field>
            <Field label="Questions">
              <textarea className="code" rows={16} spellCheck={false} disabled={busy} value={text} onChange={(e) => edit(e.target.value)} />
            </Field>
            {!text && (
              <button type="button" className="button small" disabled={busy}
                onClick={() => void run(async () => edit(JSON.stringify([ordered(ofKind[0] ? (await readQuestion(kind, ofKind[0].id)).question : KINDS[kind].start!())], null, 2)))}>
                Fill in {ofKind[0] ? `“${ofKind[0].title}” as an example` : "an empty question"}
              </button>
            )}
          </div>
          <Problem error={error} />
          {findings.length > 0 && (
            <div className="problem" role="alert">
              <p>Nothing was saved. {findings.length === 1 ? "One question has" : `${findings.length} questions have`} something to correct:</p>
              <ul>{findings.map((f) => <li key={f.index}>Question {f.index + 1}{f.id && ` (${f.id})`}<ul>{f.problems.map((p) => <li key={p}>{readable(p)}</li>)}</ul></li>)}</ul>
            </div>
          )}
          {ready && (
            <div className="card" role="status">
              <p><strong>{ready.length === 1 ? "1 question is" : `${ready.length} questions are`} ready to add as {ready.length === 1 ? "a draft" : "drafts"}.</strong> Nobody sees a draft.</p>
              <ul>{ready.map((q) => <li key={String(q.id)}>{String(q.title)} <span className="muted">{String(q.id)} · {String(q.level)}</span></li>)}</ul>
              {KINDS[kind].code && <p className="muted">Their code and tests were not run. Check that each solution passes before you publish.</p>}
            </div>
          )}
          <div className="row">
            {ready ? (
              <button type="button" className="button main" disabled={busy}
                onClick={() => void run(async () => {
                  await addQuestions(kind, ready);
                  setReady(null);
                  router.push(`/questions?kind=${kind}&status=draft&done=imported`);
                })}>
                {busy ? "Adding…" : `Add ${ready.length} as ${ready.length === 1 ? "a draft" : "drafts"}`}
              </button>
            ) : <button className="button main" disabled={busy || !text.trim()}>Check the list</button>}
          </div>
        </form>
      )}
      {leave}
    </>
  );
}

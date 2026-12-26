"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { day, Field, LoadState, Notice, PageHeader, Problem, Table } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { KINDS, kindName, STATUSES } from "./kinds";
import { listQuestions } from "./service";
import { StatusBadge, StatusButtons } from "./StatusButtons";

const PAGE = 50;
const MESSAGES: Record<string, string> = { deleted: "The draft is deleted.", added: "Added as a draft. Publish it when it is ready.", imported: "Added as drafts. Publish each one when it is ready." };

/** Every question of every status. The filters are in the address, so a filtered list can be linked to. */
export function QuestionList() {
  const router = useRouter();
  const query = useSearchParams();
  const [text, setText] = useState("");
  const [show, setShow] = useState(PAGE);
  const [notice, setNotice] = useState(MESSAGES[query.get("done") ?? ""] ?? "");
  const [error, setError] = useState<Error | null>(null);
  const list = useLoad(listQuestions);
  const [kind, status, level] = ["kind", "status", "level"].map((k) => query.get(k) ?? "");

  function filter(name: string, value: string) {
    const next = new URLSearchParams(query);
    next.delete("done");
    if (value) next.set(name, value);
    else next.delete(name);
    setShow(PAGE);
    router.replace(`/questions?${next}`, { scroll: false });
  }
  const select = (name: string, value: string, title: string, options: [string, string][]) => (
    <Field label={title}>
      <select value={value} onChange={(e) => filter(name, e.target.value)}>
        <option value="">All</option>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </Field>
  );
  const wanted = text.trim().toLowerCase();
  const rows = (list.data ?? []).filter((r) =>
    (!kind || r.kind === kind) && (!status || r.status === status) && (!level || r.level === level) &&
    `${r.title} ${r.id} ${r.about} ${r.group}`.toLowerCase().includes(wanted));

  return (
    <>
      <PageHeader title="Questions" note="Only published questions are in the app.">
        <Link className="button" href="/questions/import">Import</Link>
        <Link className="button main" href={`/questions/new${kind ? `?kind=${kind}` : ""}`}>New question</Link>
      </PageHeader>
      <Notice>{notice}</Notice>
      <Problem error={error}><button type="button" className="button" onClick={() => { setError(null); void list.reload(); }}>Show the latest list</button></Problem>
      <div className="card filters">
        <Field label="Search"><input type="search" placeholder="Title, ID or topic" value={text} onChange={(e) => { setText(e.target.value); setShow(PAGE); }} /></Field>
        {select("kind", kind, "Kind", Object.entries(KINDS).map(([k, { name }]) => [k, name]))}
        {select("status", status, "Status", Object.entries(STATUSES))}
        {select("level", level, "Level", ["Easy", "Medium", "Hard"].map((l) => [l, l]))}
      </div>
      <LoadState of={list} what="questions" />
      {list.data && (
        <>
          <p className="muted" role="status">{rows.length} of {list.data.length} questions</p>
          <Table
            label="Questions" empty={list.data.length ? "Nothing matches. Clear a filter to see more." : "There are no questions yet."}
            rows={rows.slice(0, show).map((r) => ({
              id: `${r.kind}/${r.id}`,
              cells: [
                { name: "Question", value: <><Link href={`/questions/${r.kind}/${r.id}`}><strong>{r.title}</strong></Link><small className="muted">{r.group} · {r.id}</small></> },
                { name: "Kind", value: kindName(r.kind) },
                { name: "Level", value: r.level },
                { name: "Status", value: <StatusBadge status={r.status} /> },
                { name: "Changed", value: day(r.updatedAt) },
                {
                  name: "Action",
                  value: (
                    <StatusButtons row={r} short disabled={list.busy} onError={setError}
                      onDone={(_, message) => { setError(null); setNotice(message); void list.reload(); }} />
                  ),
                },
              ],
            }))}
          />
          {rows.length > show && <div><button type="button" className="button" onClick={() => setShow(show + PAGE)}>Show {Math.min(PAGE, rows.length - show)} more</button></div>}
        </>
      )}
    </>
  );
}

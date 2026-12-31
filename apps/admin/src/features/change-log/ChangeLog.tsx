"use client";
import Link from "next/link";
import { useState } from "react";
import { KINDS } from "@/features/questions";
import { api } from "@/shared/api";
import { LoadState, PageHeader, Table } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";

type Change = { id: string | number; at: string; staff: string; action: string; kind: string | null; target: string | null; details: Record<string, unknown> | null };
type Page = { changes: Change[]; next: Change["id"] | null };

const VERBS: Record<string, string> = { add: "Added", edit: "Changed", published: "Published", hidden: "Hid", draft: "Moved back to draft", delete: "Deleted", block: "Blocked", unblock: "Unblocked", publish: "Published", discard: "Threw away a draft of", reset: "Went back to the file for", hide: "Hid", show: "Showed again", reorder: "Changed the order of" };
const limit = (n: unknown, none: string) => (typeof n === "number" ? String(n) : none);

/** What was changed, in words, with a link where there is something to open. */
function What({ kind, target, action, details }: Change) {
  if (kind === "home") return <Link href="/home">The home page</Link>;
  if (kind === "site") return <Link href="/practice-pages">The practice pages</Link>;
  if (kind === "course" && target === "courses and stages") return <Link href="/course">Courses and stages</Link>;
  if (kind === "learn") return <Link href="/study-guide">The study guide</Link>;
  if (kind === "ai-limits") return <><Link href="/ai">AI limits</Link>: {limit(details?.callsPerDay, "the app’s own")} a day, {limit(details?.callsPerPerson, "no limit")} for one person</>;
  if (kind === "course") return action === "reorder" ? <Link href="/course">Course stage {target}</Link> : <Link href={`/course/${target}`}>Course lesson {target}</Link>;
  if (kind === "user") return <>{target ?? "An account that was deleted since"}</>;
  const name = `${KINDS[kind ?? ""]?.name ?? kind}: ${target}`;
  return action === "delete" ? <>{name}{details?.title ? ` (${details.title})` : ""}</> : <Link href={`/questions/${kind}/${target}`}>{name}</Link>;
}

/** Who changed what in the admin, newest first. Nothing can be changed or removed here. */
export function ChangeLog() {
  const [cursors, setCursors] = useState<Page["next"][]>([null]); // the start of each page up to this one
  const before = cursors.at(-1);
  const page = useLoad(() => api<Page>(before == null ? "/log" : `/log?before=${before}`), String(before));
  return (
    <>
      <PageHeader title="Change log" note="Who changed what in this admin or in Central Admin, newest first. Changes from before this log was added are not in it.">
        <button type="button" className="button" disabled={page.busy} onClick={() => void page.reload()}>Refresh</button>
      </PageHeader>
      <LoadState of={page} what="the changes" />
      {page.data && (
        <>
          <Table
            label="Changes" empty="Nothing was changed yet."
            rows={page.data.changes.map((c) => ({
              id: String(c.id),
              cells: [
                { name: "When", value: new Date(c.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) },
                { name: "Who", value: c.staff },
                { name: "Action", value: VERBS[c.action] ?? c.action },
                { name: "What", value: <What {...c} /> },
              ],
            }))}
          />
          {(cursors.length > 1 || page.data.next !== null) && (
            <nav className="row" aria-label="Pages">
              <button type="button" className="button" disabled={cursors.length === 1 || page.busy} onClick={() => setCursors(cursors.slice(0, -1))}>Newer</button>
              <button type="button" className="button" disabled={page.data.next === null || page.busy} onClick={() => setCursors([...cursors, page.data!.next])}>Older</button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

"use client";
import Link from "next/link";
import { aiOff, dayLimit, readLimits } from "@/features/ai-limits";
import { KINDS, listQuestions, type Row, type Status, STATUSES } from "@/features/questions";
import { listUsers } from "@/features/users";
import { LoadState, PageHeader, Stats, Table } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";

const count = (rows: Row[] | undefined, status?: Status) => rows?.filter((r) => !status || r.status === status).length;

/** Only numbers the API has. Each part loads and fails by itself. */
export function Dashboard() {
  const questions = useLoad(listQuestions);
  const users = useLoad(() => listUsers());
  const ai = useLoad(readLimits);
  const rows = questions.data;
  const most = ai.data && dayLimit(ai.data);
  return (
    <>
      <PageHeader title="Dashboard" note="What is on this server now.">
        <button type="button" className="button" disabled={questions.busy || users.busy || ai.busy} onClick={() => [questions, users, ai].forEach((x) => void x.reload())}>Refresh</button>
      </PageHeader>
      <LoadState of={questions} what="questions" />
      <LoadState of={users} what="users" />
      <LoadState of={ai} what="AI usage" />
      <Stats label="Now" items={[
        { name: "Published questions", value: count(rows, "published"), hint: rows && `of ${rows.length}` },
        { name: "Drafts", value: count(rows, "draft") },
        { name: "Hidden", value: count(rows, "hidden") },
        { name: "Accounts", value: users.data?.total, hint: users.data && `${users.data.blocked} blocked` },
        { name: "AI calls today", value: ai.data?.usedToday, hint: ai.data && (aiOff(ai.data) ? "The AI is off" : most === null ? "Daily limit not known yet" : `of ${most}`) },
      ]} />
      {rows && (
        <Table
          label="Questions by kind" empty="There are no questions yet."
          rows={Object.entries(KINDS).map(([kind, { name }]) => {
            const mine = rows.filter((r) => r.kind === kind);
            return {
              id: kind,
              cells: [
                { name: "Kind", value: <Link href={`/questions?kind=${kind}`}><strong>{name}</strong></Link> },
                ...(["published", "draft", "hidden"] as const).map((s) => ({ name: STATUSES[s], value: count(mine, s) ? <Link href={`/questions?kind=${kind}&status=${s}`}>{count(mine, s)}</Link> : 0 })),
                { name: "All", value: mine.length },
              ],
            };
          })}
        />
      )}
    </>
  );
}

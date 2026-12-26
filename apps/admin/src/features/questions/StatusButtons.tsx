"use client";
import { useState } from "react";
import { ConfirmDialog } from "@/shared/ui";
import { KINDS } from "./kinds";
import { setStatus } from "./service";
import type { Changed, Row, Status } from "./types";

const ACTIONS: Record<Status, { verb: string; done: string; says: string }> = {
  published: { verb: "Publish", done: "published", says: "People see it in the app within a minute." },
  hidden: { verb: "Hide", done: "hidden", says: "It disappears from the app within a minute. Nothing is deleted, and you can publish it again." },
  draft: { verb: "Back to draft", done: "a draft again", says: "It is not in the app while it is a draft. You can publish it again." },
};
export const StatusBadge = ({ status }: { status: Status }) => <span className="badge" data-status={status}>{status[0].toUpperCase() + status.slice(1)}</span>;

type Props = {
  row: Pick<Row, "kind" | "id" | "title" | "status" | "version">;
  /** Only the likely next step, for a list. */
  short?: boolean;
  /** Its code passed its tests in this browser, as it is saved. */
  tested?: boolean;
  disabled?: boolean;
  onDone: (now: Changed, message: string) => void;
  onError: (error: Error) => void;
};
/** Draft, publish and hide, each after a confirmation. */
export function StatusButtons({ row, short, tested, disabled, onDone, onError }: Props) {
  const [to, setTo] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const next = (["published", "hidden", "draft"] as const).filter((s) => s !== row.status && !(short && (s === "draft" || (s === "hidden" && row.status === "draft"))));
  async function change() {
    if (busy || !to) return;
    setBusy(true);
    try {
      onDone(await setStatus(row.kind, row.id, row.version, to), `“${row.title}” is ${ACTIONS[to].done}.`);
    } catch (e) {
      onError(e as Error);
    }
    setBusy(false);
    setTo(null);
  }
  return (
    <>
      {next.map((s) => (
        <button key={s} type="button" className="button" disabled={disabled} aria-label={`${ACTIONS[s].verb}: ${row.title}`} onClick={() => setTo(s)}>{ACTIONS[s].verb}</button>
      ))}
      <ConfirmDialog
        open={to !== null} busy={busy} danger={to === "hidden"} title={to ? `${ACTIONS[to].verb}: ${row.title}?` : ""} confirmLabel={to ? ACTIONS[to].verb : ""}
        message={to && (
          <>
            <p>{ACTIONS[to].says}</p>
            {to === "published" && KINDS[row.kind]?.code && <p>{tested ? "Its code passed its tests here." : "Its code was not tested since it was opened. Open the question and run the tests first."}</p>}
          </>
        )}
        onCancel={() => setTo(null)} onConfirm={() => void change()}
      />
    </>
  );
}

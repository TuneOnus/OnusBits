"use client";
import { useState } from "react";
import { ConfirmDialog, day, Field, LoadState, Notice, PageHeader, Problem, Table } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { listUsers, setBlocked, type User, type UserPage } from "./service";

/** People with an account, newest first, 100 at a time. */
export function Users() {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [onlyBlocked, setOnlyBlocked] = useState(false);
  const [cursors, setCursors] = useState<UserPage["next"][]>([null]); // the start of each page up to this one
  const [ask, setAsk] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const page = useLoad(() => listUsers(search, cursors.at(-1), onlyBlocked), JSON.stringify([search, cursors.at(-1), onlyBlocked]));

  async function change() {
    if (!ask || busy) return;
    setBusy(true);
    setNotice("");
    setError(null);
    try {
      const now = await setBlocked(ask.id, !ask.blocked);
      setNotice(`${now.username} is ${now.blocked ? "blocked" : "not blocked any more"}.`);
    } catch (e) {
      setError(e as Error);
    }
    setBusy(false);
    setAsk(null);
    void page.reload(); // after a failure too: the answer may have been lost
  }
  return (
    <>
      <PageHeader title="Users" note="People who made an account. Many use the app without one, and are not listed." />
      <Notice>{notice}</Notice>
      <Problem error={error} />
      <form className="card filters" role="search" onSubmit={(e) => { e.preventDefault(); setCursors([null]); setSearch(text.trim()); }}>
        <Field label="Username"><input type="search" maxLength={40} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <button className="button">Search</button>
        <label className="check"><input type="checkbox" checked={onlyBlocked} onChange={(e) => { setCursors([null]); setOnlyBlocked(e.target.checked); }} /> Only blocked</label>
      </form>
      <LoadState of={page} what="users" />
      {page.data && (
        <>
          <p className="muted" role="status">{page.data.total} {page.data.total === 1 ? "account" : "accounts"}{search && ` with “${search}” in the name`}{onlyBlocked ? ", all blocked" : `, ${page.data.blocked} blocked`}{cursors.length > 1 && ` · page ${cursors.length}`}</p>
          <Table
            label="Users" empty={onlyBlocked ? "Nobody here is blocked." : search ? "Nobody has that in their username." : "Nobody has made an account yet."}
            rows={page.data.users.map((u) => ({
              id: String(u.id),
              cells: [
                { name: "Username", value: <strong>{u.username}</strong> },
                { name: "Joined", value: day(u.joined) },
                { name: "Finished rounds", value: u.rounds },
                { name: "AI calls today", value: u.aiToday },
                { name: "Status", value: <span className="badge" data-status={u.blocked ? "blocked" : "active"}>{u.blocked ? "Blocked" : "Active"}</span> },
                { name: "Action", value: <button type="button" className="button" aria-label={`${u.blocked ? "Unblock" : "Block"} ${u.username}`} onClick={() => setAsk(u)}>{u.blocked ? "Unblock" : "Block"}</button> },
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
      <ConfirmDialog
        open={ask !== null} busy={busy} danger={!ask?.blocked} title={`${ask?.blocked ? "Unblock" : "Block"} ${ask?.username}?`} confirmLabel={ask?.blocked ? "Unblock" : "Block"}
        message={ask?.blocked
          ? "They can sign in again. Their finished rounds are still there."
          : "Every device is signed out at once, and they can't sign in. Nothing is deleted. They can still use the app without an account, or make a new one."}
        onCancel={() => setAsk(null)} onConfirm={() => void change()}
      />
    </>
  );
}

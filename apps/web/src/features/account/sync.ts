import { moveDone } from "@/features/course";
import { moveMarks } from "@/features/marks";
import { type Entry, getHistory, getUnsaved, setHistory, setUnsaved } from "@/features/progress";
import { getReport, moveReports } from "@/features/score";
import { api } from "@/shared/api";
import { getPerson, removeOwn, setPerson, writeOwn } from "@/shared/storage";

// The browser's copy is what the pages read. This keeps it and the account the same.
const newestFirst = (a: Entry, b: Entry) => (a.at < b.at ? 1 : -1);

/** The next rounds to send, not too many letters at once, and the ids this settles. */
function nextBatch(ids: string[]) {
  const history = new Map(getHistory().map((e) => [e.id, e]));
  const batch: { entry: Entry; report: unknown }[] = [];
  const settled: string[] = [];
  let size = 0;
  for (const id of ids.slice(0, 200)) {
    const entry = history.get(id);
    if (!entry) { settled.push(id); continue; }
    // A report on a resume quotes it, so it stays here. The API refuses its text too.
    const round = { entry, report: entry.kind === "resume" ? null : (getReport(id) ?? null) };
    size += JSON.stringify(round).length;
    if (batch.length && size > 700_000) break;
    batch.push(round);
    settled.push(id);
  }
  return { rounds: batch, settled };
}

async function run() {
  const who = getPerson();
  if (!who) return true;
  const { username, entries } = await api<{ username: string | null; entries: Entry[] }>("/api/account/rounds");
  if (getPerson() !== who) return false;
  if (username !== who) {
    setPerson(username ?? ""); // the session ended, or someone else signed in
    return false;
  }
  const waiting = getUnsaved();
  const merged = [...entries.filter((e) => !waiting[e.id]), ...getHistory().filter((e) => waiting[e.id])].sort(newestFirst);
  if (JSON.stringify(merged) !== JSON.stringify(getHistory())) setHistory(merged);

  for (;;) {
    const before = getUnsaved();
    const ids = Object.keys(before);
    if (!ids.length) return true;
    const { rounds, settled } = nextBatch(ids);
    if (rounds.length) await api("/api/account/rounds", { rounds });
    if (getPerson() !== who) return false;
    // A round that changed while it was being sent stays on the list.
    setUnsaved(Object.fromEntries(Object.entries(getUnsaved()).filter(([id, n]) => !settled.includes(id) || n !== before[id])));
  }
}

let running: Promise<boolean> | null = null;
/** True when everything here is in the account. A failure is tried again at the next round or visit. */
export const sync = () => (running ??= run().catch(() => false).finally(() => { running = null; }));

/** Rounds done in this browser without an account. */
export const guestRounds = () => getHistory("").length;

export function addGuestRounds() {
  const mine = getHistory();
  const guest = getHistory("");
  const added = guest.filter((e) => !mine.some((m) => m.id === e.id));
  moveReports("");
  moveMarks("");
  moveDone("");
  setUnsaved({ ...getUnsaved(), ...Object.fromEntries(added.map((e) => [e.id, 1])) });
  // Removed first, because the browser may not have room for both copies.
  removeOwn("history", "");
  if (!setHistory([...mine, ...added].sort(newestFirst))) writeOwn("history", guest, "");
  return sync();
}

/** After signing out, so that the next person here doesn't see them. */
export function forget(who: string) {
  for (const name of ["history", "reports", "unsaved"]) removeOwn(name, who);
}

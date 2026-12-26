import { getPerson, readOwn, writeOwn } from "@/shared/storage";
import type { Level, Mode } from "@/shared/types";

/** One finished round, kept small so years of practice fit in the browser. */
export type Entry = {
  id: string; // the report's id
  kind: string;
  topicId: string;
  title: string;
  mode: Mode;
  level: Level | null;
  at: string;
  score: number | null;
  solved: boolean;
};

/** Newest first. */
export const getHistory = (who?: string) => readOwn<Entry[]>("history", [], who);
export const setHistory = (all: Entry[]) => writeOwn("history", all.slice(0, 3000));

/** Rounds of a signed-in person that aren't in their account yet, with how often each was changed. */
export const getUnsaved = () => readOwn<Record<string, number>>("unsaved", {});
export const setUnsaved = (u: Record<string, number>) => writeOwn("unsaved", u);

/** False when the browser had no room for it. */
export function record(e: Entry) {
  const all = getHistory();
  const old = all.findIndex((x) => x.id === e.id);
  if (!setHistory(old < 0 ? [e, ...all] : all.with(old, e))) return false;
  const unsaved = getUnsaved();
  if (getPerson()) setUnsaved({ ...unsaved, [e.id]: (unsaved[e.id] ?? 0) + 1 });
  return true;
}

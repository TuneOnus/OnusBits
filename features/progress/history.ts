import { read, write } from "@/shared/storage";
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
export const getHistory = () => read<Entry[]>("history", []);

export function record(e: Entry) {
  const all = getHistory();
  const old = all.findIndex((x) => x.id === e.id);
  write("history", old < 0 ? [e, ...all].slice(0, 3000) : all.with(old, e));
}

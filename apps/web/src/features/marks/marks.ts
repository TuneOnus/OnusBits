import { readOwn, writeOwn } from "@/shared/storage";

/** A bookmark, a note, or both, on a lesson or a question. Kept in this browser only, apart for each person who signs in. */
export type Mark = { href: string; title: string; saved: boolean; note: string; at: string };

export const getMarks = (who?: string) => readOwn<Mark[]>("marks", [], who);
export const markFor = (href: string) => getMarks().find((m) => m.href === href);

/** Newest first. One with neither a bookmark nor a note is dropped. False when the browser had no room. */
export function setMark(mark: Mark) {
  const rest = getMarks().filter((m) => m.href !== mark.href);
  return writeOwn("marks", mark.saved || mark.note ? [mark, ...rest] : rest);
}

/** Marks made before signing in, moved to the account's name in this browser. */
export function moveMarks(from: string) {
  const mine = getMarks();
  const theirs = getMarks(from).filter((m) => !mine.some((x) => x.href === m.href));
  if (theirs.length && writeOwn("marks", [...mine, ...theirs])) writeOwn("marks", [], from);
}
export const dropMarks = (who: string) => writeOwn("marks", [], who);

"use client";
import { useCallback, useEffect, useState } from "react";
import { onOwnChange, readOwn, writeOwn } from "@/shared/storage";

/** The lessons this person has finished and the one they opened last, kept in this browser. */
export function useDone() {
  const [done, setDone] = useState<string[]>([]);
  const [last, setLast] = useState("");
  useEffect(() => {
    const load = () => {
      setDone(readOwn<string[]>("lessons-done", []));
      setLast(readOwn<string>("lesson-last", ""));
    };
    load();
    return onOwnChange(load);
  }, []);
  const mark = useCallback((id: string) => {
    const all = readOwn<string[]>("lessons-done", []);
    if (!all.includes(id)) writeOwn("lessons-done", [...all, id]);
  }, []);
  const visit = useCallback((id: string) => {
    if (readOwn<string>("lesson-last", "") !== id) writeOwn("lesson-last", id);
  }, []);
  return { done, last, mark, visit };
}

/** Lessons finished before signing in, moved to the account's name in this browser. */
export function moveDone(from: string) {
  const mine = readOwn<string[]>("lessons-done", []);
  const theirs = readOwn<string[]>("lessons-done", [], from).filter((id) => !mine.includes(id));
  if (theirs.length && writeOwn("lessons-done", [...mine, ...theirs])) writeOwn("lessons-done", [], from);
}
export const dropDone = (who: string) => {
  writeOwn("lessons-done", [], who);
  writeOwn("lesson-last", "", who);
};

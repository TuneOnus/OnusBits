import { useCallback, useEffect, useState } from "react";
import { onOwnChange, readOwn, writeOwn } from "@/shared/storage";

/** The lessons this person has finished, kept in this browser. */
export function useDone() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    const load = () => setDone(readOwn<string[]>("lessons-done", []));
    load();
    return onOwnChange(load);
  }, []);
  const mark = useCallback((id: string) => {
    const all = readOwn<string[]>("lessons-done", []);
    if (!all.includes(id)) writeOwn("lessons-done", [...all, id]);
  }, []);
  return { done, mark };
}

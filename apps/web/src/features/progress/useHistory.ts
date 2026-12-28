"use client";
import { useEffect, useState } from "react";
import { onOwnChange } from "@/shared/storage";
import { type Entry, getHistory } from "./history";

/** Null until the browser has read it: the server can't know it. */
export function useHistory() {
  const [history, setHistory] = useState<Entry[] | null>(null);
  useEffect(() => {
    const show = () => setHistory(getHistory());
    show();
    return onOwnChange(show);
  }, []);
  return history;
}

import { useEffect, useState } from "react";
import { type Entry, getHistory } from "./history";

/** Null until the browser has read it: the server can't know it. */
export function useHistory() {
  const [history, setHistory] = useState<Entry[] | null>(null);
  useEffect(() => setHistory(getHistory()), []);
  return history;
}

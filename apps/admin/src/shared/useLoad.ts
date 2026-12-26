import { useCallback, useEffect, useRef, useState } from "react";

export type Loaded<T> = { data?: T; error?: Error; busy: boolean; reload: () => Promise<void> };

/** Loads when shown, and again when `key` changes. Data stays on the screen during a reload. Only the last answer counts. */
export function useLoad<T>(load: () => Promise<T>, key = ""): Loaded<T> {
  const [state, setState] = useState<{ data?: T; error?: Error; busy: boolean }>({ busy: true });
  const run = useRef(0);
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  const reload = useCallback(async () => {
    const mine = ++run.current;
    setState((s) => ({ data: s.data, busy: true }));
    try {
      const data = await latest.current();
      if (mine === run.current) setState({ data, busy: false });
    } catch (e) {
      if (mine === run.current) setState((s) => ({ data: s.data, error: e as Error, busy: false }));
    }
  }, []);
  useEffect(() => {
    setState({ busy: true });
    void reload();
    return () => { run.current++; };
  }, [key, reload]);
  return { ...state, reload };
}

import { useCallback, useEffect, useRef, useState } from "react";

const TIME_LIMIT_MS = 30_000;

/** A program to run: its code, and for a lesson's lab the other files it reads, by their path in the code folder. */
export type Program = { title: string; code: string; files?: Record<string, string>; folder?: string; name?: string };
export type Line = { text: string; bad?: boolean };
export type ScriptState = "idle" | "loading" | "running" | "done" | "failed";

/** Runs a program in a worker in this browser. Python is downloaded at the first run, not before. */
export function useScript() {
  const worker = useRef<{ w: Worker; ready: Promise<boolean> } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const runId = useRef(0);
  const [state, setState] = useState<ScriptState>("idle");
  const [lines, setLines] = useState<Line[]>([]);

  const drop = useCallback(() => {
    clearTimeout(timer.current);
    worker.current?.w.terminate();
    worker.current = null;
  }, []);
  useEffect(() => drop, [drop]);

  const boot = () => {
    const w = new Worker("/runner/worker.js", { type: "module" });
    const ready = new Promise<boolean>((resolve) => {
      w.addEventListener("message", ({ data }) => {
        if (data.type === "ready") resolve(true);
        if (data.type === "boot-error") resolve(false);
      });
      w.onerror = () => resolve(false);
    });
    w.postMessage({ type: "boot", lang: "python", script: true });
    return (worker.current = { w, ready });
  };

  const stop = useCallback((why = "Stopped.") => {
    runId.current++;
    drop();
    setLines((all) => [...all, { text: why, bad: true }]);
    setState("done");
  }, [drop]);

  const run = async ({ code, files, folder, name }: Program) => {
    const id = ++runId.current;
    clearTimeout(timer.current);
    setLines([]);
    setState("loading");
    const { w, ready } = worker.current ?? boot();
    if (!(await ready)) {
      if (id !== runId.current) return;
      drop();
      return setState("failed");
    }
    if (id !== runId.current) return;
    setState("running");
    timer.current = setTimeout(() => stop(`Stopped after ${TIME_LIMIT_MS / 1000} seconds. The code is too slow or never ends.`), TIME_LIMIT_MS);
    w.onmessage = ({ data }) => {
      if (data.id !== runId.current) return;
      if (data.type === "out") setLines((all) => [...all, { text: data.line, bad: data.bad }]);
      if (data.type === "done") {
        clearTimeout(timer.current);
        setState("done");
      }
    };
    w.postMessage({ type: "script", id, code, files, folder, name });
  };

  return { state, lines, run, stop: () => stop() };
}

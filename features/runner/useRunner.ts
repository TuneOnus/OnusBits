import { useCallback, useEffect, useRef, useState } from "react";
import type { CodeLang, Test, TestResult } from "./types";

const TIME_LIMIT_MS = 10_000;

export type RunOutcome = { results: TestResult[]; loadError: string };

const normal = (json: string | null) => {
  try {
    return JSON.stringify(JSON.parse(json ?? "null"));
  } catch {
    return json;
  }
};

export function useRunner(lang: CodeLang) {
  const worker = useRef<Worker | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "running" | "failed">("loading");
  const runId = useRef(0);

  const boot = useCallback(() => {
    worker.current?.terminate();
    setState("loading");
    const w = new Worker("/runner/worker.js", { type: "module" });
    worker.current = w;
    w.onmessage = ({ data }) => {
      if (data.type === "ready") setState("ready");
      if (data.type === "boot-error") setState("failed");
    };
    w.onerror = () => setState("failed");
    w.postMessage({ type: "boot", lang });
  }, [lang]);

  useEffect(() => {
    boot();
    return () => worker.current?.terminate();
  }, [boot]);

  const run = useCallback(
    (code: string, fn: string, tests: Test[]) =>
      new Promise<RunOutcome>((resolve) => {
        const w = worker.current!;
        const id = ++runId.current;
        const results: TestResult[] = [];
        setState("running");
        const finish = (loadError: string, restart = false) => {
          clearTimeout(timer);
          w.removeEventListener("message", onMessage);
          if (restart) boot();
          else setState("ready");
          resolve({ results, loadError });
        };
        const timer = setTimeout(() => {
          if (!results.length && tests.length === 0) return finish("");
          results.push({ ok: false, got: null, error: `Stopped after ${TIME_LIMIT_MS / 1000} seconds. The code is too slow or never ends.`, ms: TIME_LIMIT_MS, log: "" });
          finish("", true);
        }, TIME_LIMIT_MS);
        const onMessage = ({ data }: MessageEvent) => {
          if (data.id !== id) return;
          if (data.type === "load-error") finish(data.error);
          if (data.type === "done") finish("");
          if (data.type === "result")
            results.push({
              ok: !data.error && normal(data.got) === JSON.stringify(tests[data.index].expected),
              got: normal(data.got),
              error: data.error,
              ms: data.ms,
              log: data.log,
            });
        };
        w.addEventListener("message", onMessage);
        w.postMessage({ type: "run", id, lang, code, fn, tests: tests.map((t) => t.args) });
      }),
    [boot, lang],
  );

  return { state, run, retry: boot };
}

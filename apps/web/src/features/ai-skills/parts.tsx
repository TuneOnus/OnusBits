"use client";
import { useRef, useState } from "react";
import { Pick } from "@/features/interviewer";
import { Results, type RunOutcome, type Test, useRunner } from "@/features/runner";
import type { Result, Seniority } from "./types";

export const SeniorityPick = ({ value, onPick }: { value: Seniority; onPick: (s: Seniority) => void }) => (
  <Pick name="seniority" legend="Judge me as" value={value} onPick={onPick} options={[["junior", "Junior"], ["mid", "Mid-level"], ["senior", "Senior"]]} />
);

/** Runs a topic's tests on the code. Shown ones while working, all of them at the end. */
export function useTests(t: { fn: string; params: string[]; tests: Test[] }) {
  const runner = useRunner("python");
  const [shown, setShown] = useState<{ tests: Test[]; outcome: RunOutcome } | null>(null);
  const runs = useRef(0);
  const run = async (code: string, which: "shown" | "all"): Promise<Result> => {
    const tests = which === "all" ? t.tests : t.tests.filter((x) => !x.hidden);
    runs.current++;
    setShown(null);
    const outcome = await runner.run(code, t.fn, tests);
    setShown({ tests, outcome });
    return { passed: outcome.results.filter((r) => r.ok).length, total: tests.length };
  };
  const view = (
    <>
      {runner.state === "loading" && <p className="muted" role="status">Getting Python ready…</p>}
      {runner.state === "running" && <p className="muted" role="status">Running…</p>}
      {runner.state === "failed" && <p>The code runner didn't load. <button className="link" onClick={runner.retry}>Try again</button></p>}
      {shown && <Results params={t.params} {...shown} />}
    </>
  );
  return { run, runs, ready: runner.state === "ready", busy: runner.state === "running", view };
}

"use client";
import { useState } from "react";
import { Problem } from "@/shared/ui";
import { type CodeResult, codeChecks, runChecks } from "./runCode";
import type { Question } from "./types";

/** Runs the solutions, and the code with planted mistakes, against the tests. Nothing is sent anywhere. */
export function CodeTests({ kind, question, ready, onPassed }: { kind: string; question: Question; ready: () => Question | null; onPassed: (q: Question) => void }) {
  const [ran, setRan] = useState<{ of: Question; results: CodeResult[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  async function run() {
    const now = ready();
    if (!now || busy) return;
    setBusy(true);
    setError(null);
    setRan(null);
    try {
      const results = await runChecks(codeChecks(kind, now));
      setRan({ of: now, results });
      if (results.every((r) => r.ok)) onPassed(now);
    } catch (e) {
      setError(e as Error);
    }
    setBusy(false);
  }
  return (
    <section className="card form" aria-label="Code tests">
      <h2>Code tests</h2>
      <p className="muted">Runs the code of this question against its tests, in this browser, as it is typed now. The first time, Python takes a while to load.</p>
      <div><button type="button" className="button" disabled={busy} onClick={() => void run()}>{busy ? "Running…" : "Run the tests"}</button></div>
      <Problem error={error} />
      {ran && ran.of !== question && <p className="muted" role="status">The question changed after this run. Run the tests again.</p>}
      {ran && ran.of === question && (
        <ul className="results" role="status">
          {ran.results.map(({ check, ok, passed, problem }) => (
            <li key={check.name}>
              <strong className={ok ? "good" : "wrong"}>{ok ? "OK" : "Problem"}</strong> {check.name}: {passed} of {check.tests.length} tests passed
              {check.mustFail ? (ok ? <span className="muted">, and a test finds the mistake</span> : <span className="wrong">. No test finds the mistake in it.</span>) : problem && <span className="wrong">. {problem}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

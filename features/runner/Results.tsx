import type { RunOutcome } from "./useRunner";
import type { Test } from "./types";

const short = (v: string) => (v.length > 160 ? `${v.slice(0, 160)}…` : v);
const callText = (params: string[], args: unknown[]) =>
  short(args.map((a, i) => `${params[i]} = ${JSON.stringify(a)}`).join(", "));

export function firstProblem(params: string[], tests: Test[], { results, loadError }: RunOutcome) {
  if (loadError) return loadError;
  const i = results.findIndex((r) => !r.ok);
  if (i < 0) return "";
  const r = results[i];
  return `Input ${callText(params, tests[i].args)}: ${r.error || `expected ${short(JSON.stringify(tests[i].expected))}, got ${short(r.got ?? "nothing")}`}`;
}

export function Results({ params, tests, outcome }: { params: string[]; tests: Test[]; outcome: RunOutcome }) {
  const { results, loadError } = outcome;
  if (loadError) return <p className="bad result-line" role="alert">{loadError}</p>;
  const passed = results.filter((r) => r.ok).length;
  const slowest = Math.max(0, ...results.map((r) => r.ms));
  const bad = results.findIndex((r) => !r.ok);
  return (
    <div role="status">
      <p className="result-line">
        <strong className={passed === tests.length ? "good" : "bad"}>
          {passed} of {tests.length} tests passed
        </strong>
        <span className="muted"> Slowest: {slowest < 1 ? "under 1" : Math.round(slowest)} ms</span>
      </p>
      {bad >= 0 && (
        <dl className="failure">
          <dt>Input</dt>
          <dd>{callText(params, tests[bad].args)}</dd>
          {results[bad].error ? (
            <>
              <dt>Error</dt>
              <dd className="bad">{results[bad].error}</dd>
            </>
          ) : (
            <>
              <dt>Expected</dt>
              <dd>{short(JSON.stringify(tests[bad].expected))}</dd>
              <dt>Yours</dt>
              <dd className="bad">{short(results[bad].got ?? "nothing")}</dd>
            </>
          )}
        </dl>
      )}
      {results.some((r) => r.log) && (
        <details>
          <summary>What your code printed</summary>
          <pre>{results.map((r) => r.log).join("").slice(0, 4000)}</pre>
        </details>
      )}
    </div>
  );
}

"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pick, RoomFrame, useInterview } from "@/features/interviewer";
import { type CodeLang, firstProblem, Results, type RunOutcome, type Test, useRunner } from "@/features/runner";
import { Editor } from "@/shared/Editor";
import { getPerson, read, write } from "@/shared/storage";
import { Ticks } from "@/shared/Ticks";
import type { RoomProps } from "@/shared/types";
import { getCodeLang, saveCodeLang } from "./choices";
import { Explanation } from "./Details";
import { POINTS_FOR_SOLUTION, POINTS_PER_HINT } from "./rules";
import { allTests, sampleTests, starter } from "./tests";
import type { CodingWork, Problem, Submission } from "./types";

type Stage = "explain" | "code" | "discuss";

export function Room({ question: p, mode, onFinish, initial }: RoomProps<CodingWork, Problem>) {
  const [codeLang, setCodeLang] = useState<CodeLang>(initial?.codeLang ?? "python");
  const [hints, setHints] = useState(initial?.hintsUsed ?? 0);
  const [shown, setShown] = useState<{ tests: Test[]; outcome: RunOutcome } | null>(null);
  const [claims, setClaims] = useState({ time: "", space: "" });
  const [explainedFirst, setExplainedFirst] = useState(false);
  const [sawSolution, setSawSolution] = useState(initial?.sawSolution ?? false);
  // In practice, what is typed stays in this browser, so a reload or a closed tab loses nothing.
  // An interview starts clean, as a real one does.
  const keep = mode === "practice" && !initial;
  const draft = (lang: CodeLang) => `draft:${getPerson()}:${p.id}:${lang}`;
  const begin = (lang: CodeLang) =>
    (keep ? read<string>(draft(lang), "") : "") || (initial?.codeLang === lang ? initial.code : starter(p, lang));
  const [resets, setResets] = useState(0);
  const [size, setSize] = useState(14);
  const start = useMemo(() => begin(codeLang), [p.id, codeLang, resets]);
  const code = useRef(start);
  const submission = useRef<Submission | null>(null); // a ref: the interviewer is asked before the next render
  const runner = useRunner(codeLang);
  const iv = useInterview<Stage, CodingWork>({
    kind: "coding", question: p, mode, onFinish,
    work: () => ({ codeLang, code: code.current.slice(0, 20_000), submission: submission.current, hintsUsed: hints, explainedFirst, sawSolution }),
  });
  const { coach } = iv.choices;

  const pickLang = (lang: CodeLang) => {
    code.current = begin(lang);
    setCodeLang(lang);
    saveCodeLang(lang);
  };
  useEffect(() => { if (!initial) pickLang(getCodeLang()); }, []);
  useEffect(() => setSize(read("code-size", 14)), []);

  const resize = (by: number) => {
    const next = Math.max(12, Math.min(22, size + by));
    setSize(next);
    write("code-size", next);
  };
  const reset = () => {
    if (!confirm("Start again from the first code? What you wrote here is removed.")) return;
    write(draft(codeLang), "");
    code.current = starter(p, codeLang);
    setResets(resets + 1);
  };

  async function run(tests: Test[]) {
    setShown(null);
    const outcome = await runner.run(code.current, p.fn[codeLang], tests);
    setShown({ tests, outcome });
    return outcome;
  }

  async function submit() {
    const tests = allTests(p);
    const outcome = await run(tests);
    const s: Submission = {
      passed: outcome.results.filter((r) => r.ok).length,
      total: tests.length,
      ...claims,
      firstProblem: firstProblem(p.params, tests, outcome).slice(0, 1000),
    };
    submission.current = s;
    const result = s.passed === s.total ? "All tests passed" : `${s.passed} of ${s.total} tests passed`;
    iv.note(`Submitted. ${result}.\nClaimed time ${s.time}, memory ${s.space}. ${s.firstProblem}`.trim(), "discuss", "react");
  }

  const busy = runner.state === "running";
  const locked = !iv.live || iv.stage === "explain";

  const problem = (
    <>
      <h1>{p.title}</h1>
      <p className="muted">{p.about}, {p.level.toLowerCase()}</p>
      {p.statement.map((s) => <p key={s}><Ticks>{s}</Ticks></p>)}
      {coach === "ta" && <p lang="ta" className="tamil"><Ticks>{p.tamil}</Ticks></p>}
      {p.examples.map((e, i) => (
        <dl className="example" key={i}>
          <dt>Input</dt><dd>{e.input}</dd>
          <dt>Output</dt><dd>{e.output}</dd>
          <dt>Why</dt><dd className="why">{e.why}</dd>
        </dl>
      ))}
      <h2>Limits</h2>
      <ul>{p.limits.map((l) => <li key={l}><Ticks>{l}</Ticks></li>)}</ul>
      {iv.live && (
        <>
          <h2>Find the pattern</h2>
          <ol className="hints">
            {p.hints.slice(0, hints).map((h, i) => <li key={i} lang={coach}><Ticks>{h[coach]}</Ticks></li>)}
          </ol>
          {hints < 3 && (
            <button className="quiet" onClick={() => setHints(hints + 1)}>
              {["Show a clue", "Name the pattern", "Show the outline"][hints]} (−{POINTS_PER_HINT} points)
            </button>
          )}
          {mode === "practice" &&
            (sawSolution ? (
              <Explanation p={p} lang={coach} codeLang={codeLang} />
            ) : (
              <button className="quiet" onClick={() => setSawSolution(true)}>Show the solution (−{POINTS_FOR_SOLUTION} points)</button>
            ))}
        </>
      )}
    </>
  );

  const startCoding = () => {
    setExplainedFirst(iv.answered);
    iv.note("Started coding", "code", "quiet");
  };

  const work = (
    <>
      <div className="code-area" style={{ "--code-size": `${size}px` } as React.CSSProperties}>
        <Editor
          key={`${codeLang}-${resets}`} start={start} lang={codeLang} locked={locked}
          onChange={(c) => { code.current = c; if (keep) write(draft(codeLang), c); }}
          onRun={() => { if (!locked && runner.state === "ready") void run(sampleTests(p)); }}
        />
      </div>
      {locked ? (
        <div className="gate">
          <p>
            {iv.live
              ? "Tell the interviewer your idea first, like in a real interview."
              : mode === "practice"
                ? "The editor opens when you start."
                : "Start the interview first. The editor opens after you explain your idea."}
          </p>
          {iv.live && (
            <button className={iv.answered ? "main" : "quiet"} onClick={startCoding}>
              {iv.answered ? "Start coding" : "Skip and code"}
            </button>
          )}
        </div>
      ) : (
        <div className="bench">
          <div className="bar">
            <button className="quiet" title="Ctrl + Enter" onClick={() => run(sampleTests(p))} disabled={runner.state !== "ready"}>Run examples</button>
            <button className="quiet" onClick={reset}>Reset code</button>
            <button className="quiet" aria-label="Smaller code text" onClick={() => resize(-1)}>A−</button>
            <button className="quiet" aria-label="Bigger code text" onClick={() => resize(1)}>A+</button>
            <span className="muted" role="status">
              {runner.state === "loading" && (codeLang === "python" ? "Getting Python ready…" : "Getting ready…")}
              {busy && "Running…"}
              {runner.state === "failed" && <>The code runner didn't load. <button className="link" onClick={runner.retry}>Try again</button></>}
            </span>
          </div>
          <p className="muted">To submit, say how your solution grows with the input.</p>
          <form className="bar" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            {(["time", "space"] as const).map((k) => (
              <label key={k}>
                {k === "time" ? "Time" : "Extra memory"}
                <select required value={claims[k]} onChange={(e) => setClaims({ ...claims, [k]: e.target.value })}>
                  <option value="" disabled>Choose</option>
                  {p[k].options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
            ))}
            <button className="main" disabled={runner.state !== "ready" || iv.thinking}>{submission.current ? "Submit again" : "Submit"}</button>
          </form>
          {shown && <Results params={p.params} {...shown} />}
        </div>
      )}
    </>
  );

  return (
    <RoomFrame
      iv={iv}
      minutes={p.minutes}
      busy={busy}
      onFinish={() => {
        if (submission.current || confirm(coach === "ta"
          ? "இன்னும் கோடைச் சமர்ப்பிக்கவில்லை. இப்போது முடித்தால் சோதனைகளுக்கும் நேரம் மற்றும் நினைவகப் பயன்பாட்டுக்கும் 0 மதிப்பெண் பதிவாகும். முடிக்கலாமா?"
          : "You haven’t submitted your code. Finishing now records zero for tests and complexity in your history. Finish anyway?")) {
          iv.finish();
        }
      }}
      steps={[["explain", "Explain"], ["code", "Code"], ["discuss", "Discuss"]]}
      panes={[
        { label: "Problem", className: "problem", body: problem },
        { label: "Code", className: "work", body: work },
      ]}
      onStart={() => iv.begin(mode === "practice" ? "code" : "explain")}
      setup={
        <Pick name="lang" legend="You write" value={codeLang} onPick={pickLang}
          options={[["python", "Python"], ["javascript", "JavaScript"]]} />
      }
    />
  );
}

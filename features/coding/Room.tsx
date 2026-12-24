"use client";
import { useEffect, useRef, useState } from "react";
import { useVoice } from "@/features/voice";
import { api, ApiError } from "@/shared/api";
import { Header } from "@/shared/Header";
import type { Turn } from "@/shared/types";
import { type Choices, getChoices, saveChoices } from "./choices";
import { Editor } from "./Editor";
import { allTests, getProblem, sampleTests, starter } from "./problems";
import { firstProblem, Results } from "./Results";
import { POINTS_PER_HINT } from "./rules";
import { type RunOutcome, useRunner } from "./runner";
import type { CodingRound, Submission, Test } from "./types";

type Stage = "ready" | "explain" | "code" | "discuss";
const steps: [Stage, string][] = [["explain", "Explain"], ["code", "Code"], ["discuss", "Discuss"]];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Room({ id, onFinish }: { id: string; onFinish: (round: CodingRound) => void }) {
  const p = getProblem(id)!;
  const [choices, setChoices] = useState<Choices>({ coach: "en", codeLang: "python", sound: true });
  const [stage, setStage] = useState<Stage>("ready");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [thinking, setThinking] = useState(false);
  const [askError, setAskError] = useState("");
  const [demo, setDemo] = useState(false);
  const [draft, setDraft] = useState("");
  const [hints, setHints] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [shown, setShown] = useState<{ tests: Test[]; outcome: RunOutcome } | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [claims, setClaims] = useState({ time: "", space: "" });
  const [tab, setTab] = useState<"problem" | "code" | "talk">("problem");
  const [explainedFirst, setExplainedFirst] = useState(false);

  const { coach, codeLang, sound } = choices;
  const start = starter(p, codeLang);
  const code = useRef(start);
  const said = useRef<Turn[]>([]);
  const runner = useRunner(codeLang);
  const voice = useVoice(coach);
  const live = stage !== "ready";
  const log = useRef<HTMLOListElement>(null);
  const left = useRef(false);

  useEffect(() => {
    left.current = false;
    return () => void (left.current = true);
  }, []);

  useEffect(() => setChoices(getChoices()), []);
  useEffect(() => {
    if (!live) return;
    const began = Date.now();
    const t = setInterval(() => setSeconds(Math.round((Date.now() - began) / 1000)), 1000);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(t);
      window.removeEventListener("beforeunload", warn);
    };
  }, [live]);
  useEffect(() => log.current?.lastElementChild?.scrollIntoView({ block: "nearest" }), [turns, thinking, askError]);

  const choose = (c: Partial<Choices>) => {
    const next = { ...choices, ...c };
    if (c.codeLang) code.current = starter(p, c.codeLang);
    if (c.sound === false) voice.hush();
    setChoices(next);
    saveChoices(next);
  };

  const add = (t: Turn) => {
    said.current = [...said.current, t];
    setTurns(said.current);
  };

  async function ask(at: Exclude<Stage, "ready">) {
    setThinking(true);
    setAskError("");
    try {
      const r = await api<{ say: string; demo: boolean }>("/api/interviewer", {
        problemId: p.id, coach, codeLang, stage: at, code: code.current.slice(0, 20_000), turns: said.current.slice(-120),
      });
      if (left.current) return; // don't start talking after the person has gone
      setDemo(r.demo);
      add({ who: "interviewer", text: r.say });
      if (sound) voice.speak(r.say);
    } catch (e) {
      setAskError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    } finally {
      setThinking(false);
    }
  }

  function begin() {
    setStage("explain");
    void ask("explain");
  }

  function send(text: string) {
    const t = text.trim().slice(0, 4000);
    if (!t || thinking || stage === "ready") return;
    add({ who: "candidate", text: t });
    setDraft("");
    voice.setHeard("");
    void ask(stage);
  }

  function startCoding() {
    setExplainedFirst(said.current.some((t) => t.who === "candidate"));
    add({ who: "event", text: "Started coding" });
    setStage("code");
    setTab("code");
  }

  async function runSamples() {
    const tests = sampleTests(p);
    setShown(null);
    setShown({ tests, outcome: await runner.run(code.current, p.fn[codeLang], tests) });
  }

  async function submit() {
    const tests = allTests(p);
    setShown(null);
    const outcome = await runner.run(code.current, p.fn[codeLang], tests);
    setShown({ tests, outcome });
    const s: Submission = {
      passed: outcome.results.filter((r) => r.ok).length,
      total: tests.length,
      ...claims,
      firstProblem: firstProblem(p, tests, outcome).slice(0, 1000),
    };
    setSubmission(s);
    setStage("discuss");
    add({
      who: "event",
      text: `Submitted. ${s.passed === s.total ? "All tests passed" : `${s.passed} of ${s.total} tests passed`}. Claimed time ${s.time}, memory ${s.space}. ${s.firstProblem}`.trim(),
    });
    void ask("discuss");
  }

  function finish() {
    voice.hush();
    onFinish({
      problemId: p.id, coach, codeLang, code: code.current.slice(0, 20_000),
      turns: said.current.slice(-120), submission, hintsUsed: hints, explainedFirst,
    });
  }

  const busy = runner.state === "running";
  const answered = turns.some((t) => t.who === "candidate");
  const text = voice.listening ? voice.heard : draft;

  return (
    <div className="room">
      <Header>
        {live && (
          <>
            <ol className="steps">
              {steps.map(([key, label]) => (
                <li key={key} aria-current={stage === key ? "step" : undefined}>{label}</li>
              ))}
            </ol>
            <span className="clock" title={`Suggested: ${p.minutes} minutes`}>{clock(seconds)} / {p.minutes}:00</span>
            <button className="quiet" onClick={finish} disabled={busy}>Finish</button>
          </>
        )}
      </Header>

      <nav className="tabs" aria-label="Parts of the interview">
        {(["problem", "code", "talk"] as const).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "problem" ? "Problem" : t === "code" ? "Code" : "Interviewer"}
          </button>
        ))}
      </nav>

      <main className="panes" data-tab={tab}>
        <section className="pane problem" aria-label="Problem">
          <h1>{p.title}</h1>
          <p className="muted">{p.track}, {p.level.toLowerCase()}</p>
          {p.statement.map((s) => <p key={s}>{s.split("`").map((x, i) => (i % 2 ? <code key={i}>{x}</code> : x))}</p>)}
          {coach === "ta" && <p lang="ta" className="tamil">{p.tamil}</p>}
          {p.examples.map((e, i) => (
            <dl className="example" key={i}>
              <dt>Input</dt><dd>{e.input}</dd>
              <dt>Output</dt><dd>{e.output}</dd>
              <dt>Why</dt><dd className="why">{e.why}</dd>
            </dl>
          ))}
          <h2>Limits</h2>
          <ul>{p.limits.map((l) => <li key={l}>{l}</li>)}</ul>
          {live && (
            <>
              <h2>Find the pattern</h2>
              <ol className="hints">
                {p.hints.slice(0, hints).map((h, i) => <li key={i} lang={coach}>{h[coach]}</li>)}
              </ol>
              {hints < 3 && (
                <button className="quiet" onClick={() => setHints(hints + 1)}>
                  {["Show a clue", "Name the pattern", "Show the outline"][hints]} (−{POINTS_PER_HINT} points)
                </button>
              )}
            </>
          )}
        </section>

        <section className="pane work" aria-label="Your code">
          <Editor key={codeLang} start={start} lang={codeLang} locked={stage === "ready" || stage === "explain"} onChange={(c) => (code.current = c)} />
          {(stage === "ready" || stage === "explain") && (
            <div className="gate">
              <p>{stage === "ready" ? "Start the interview first. The editor opens after you explain your idea." : "Tell the interviewer your idea first, like in a real interview."}</p>
              {stage === "explain" && (
                <button className={answered ? "main" : "quiet"} onClick={startCoding}>
                  {answered ? "Start coding" : "Skip and code"}
                </button>
              )}
            </div>
          )}
          {(stage === "code" || stage === "discuss") && (
            <div className="bench">
              <div className="bar">
                <button className="quiet" onClick={runSamples} disabled={runner.state !== "ready"}>Run examples</button>
                <span className="muted" role="status">
                  {runner.state === "loading" && (codeLang === "python" ? "Getting Python ready…" : "Getting ready…")}
                  {busy && "Running…"}
                  {runner.state === "failed" && <>The code runner didn't load. <button className="link" onClick={runner.retry}>Try again</button></>}
                </span>
              </div>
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
                <button className="main" disabled={runner.state !== "ready" || thinking}>{submission ? "Submit again" : "Submit"}</button>
              </form>
              {shown && <Results p={p} {...shown} />}
            </div>
          )}
        </section>

        <section className="pane talk" aria-label="Interviewer">
          {stage === "ready" ? (
            <div className="lobby">
              <h2>Before you start</h2>
              <fieldset>
                <legend>The interviewer speaks</legend>
                <label><input type="radio" name="coach" checked={coach === "en"} onChange={() => choose({ coach: "en" })} /> English</label>
                <label><input type="radio" name="coach" checked={coach === "ta"} onChange={() => choose({ coach: "ta" })} /> <span lang="ta">தமிழ்</span></label>
              </fieldset>
              <fieldset>
                <legend>You write</legend>
                <label><input type="radio" name="lang" checked={codeLang === "python"} onChange={() => choose({ codeLang: "python" })} /> Python</label>
                <label><input type="radio" name="lang" checked={codeLang === "javascript"} onChange={() => choose({ codeLang: "javascript" })} /> JavaScript</label>
              </fieldset>
              {!voice.canSpeak && <p className="muted">This device has no {coach === "ta" ? "Tamil" : "English"} voice, so the questions will only show as text.</p>}
              {!voice.canListen && <p className="muted">This browser can't turn speech into text. You can type, or open this page in Chrome to speak.</p>}
              <button className="main big" onClick={begin}>Start interview</button>
            </div>
          ) : (
            <>
              <div className="speaker">
                <span className="wave" data-on={voice.speaking} aria-hidden="true"><i /><i /><i /><i /><i /></span>
                <span>{thinking ? "Thinking" : voice.speaking ? "Speaking" : voice.listening ? "Listening to you" : demo ? "Demo interviewer" : "Interviewer"}</span>
                <button className="quiet" aria-pressed={sound} onClick={() => choose({ sound: !sound })}>{sound ? "Sound on" : "Sound off"}</button>
              </div>
              {demo && <p className="demo">Demo: these questions are scripted and don't react to what you say.</p>}
              <ol className="turns" ref={log} aria-live="polite">
                {turns.map((t, i) => (
                  <li key={i} data-who={t.who} lang={t.who === "interviewer" ? coach : undefined}>
                    {t.who === "event" ? t.text.split(". ").slice(0, 2).join(". ") : t.text}
                  </li>
                ))}
                {thinking && <li data-who="interviewer" className="wait">…</li>}
                {askError && (
                  <li data-who="event" role="alert">
                    {askError} <button className="link" onClick={() => ask(stage)}>Try again</button>
                  </li>
                )}
              </ol>
              <form className="answer" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
                <textarea
                  aria-label="Your answer"
                  placeholder={voice.canListen ? "Press Speak, or type here" : "Type your answer"}
                  value={text}
                  readOnly={voice.listening}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  maxLength={4000}
                  rows={3}
                />
                {voice.micError && <p className="bad" role="alert">{voice.micError}</p>}
                <div className="bar">
                  {voice.canListen &&
                    (voice.listening ? (
                      <button type="button" className="main stop" onClick={() => { voice.stopListening(); send(voice.heard); }}>Stop and send</button>
                    ) : (
                      <button type="button" className="main" disabled={thinking} onClick={voice.listen}>Speak</button>
                    ))}
                  {!voice.listening && <button className={voice.canListen ? "quiet" : "main"} disabled={thinking || !draft.trim()}>Send</button>}
                </div>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

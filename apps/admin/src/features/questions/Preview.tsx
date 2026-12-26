import { inOrder, kindName, label } from "./kinds";
import type { Json, Question } from "./types";

// What a person meets first, for each kind. The rest is help, answers and checks.
const FIRST = ["statement", "tamil", "examples", "limits", "description", "brief", "ta", "numbers", "must", "scenarios", "start", "ask", "code", "steps", "choices"];
/** For these kinds the part is not shown first: musts for the reviewer, steps of the solution. */
const LATER: Record<string, string[]> = { "system-design": ["must"], "ai-build": ["steps"] };
const CARD = ["id", "title", "about", "level", "minutes", "group"];
const CODE = ["solution", "code", "start", "python", "javascript"];
const isTamil = (key: string) => key === "ta" || key === "tamil" || key.endsWith("Ta");
const is = (v: Json | undefined): v is { [key: string]: Json } => Boolean(v) && typeof v === "object" && !Array.isArray(v);

/** Reads any value, also one that is half written. */
function Show({ name, value }: { name: string; value: Json }): React.ReactNode {
  if (name === "tests" && Array.isArray(value)) return <Tests tests={value} />;
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v !== "object" || v === null)) return <ul lang={isTamil(name) ? "ta" : undefined}>{value.map((v, i) => <li key={i}>{String(v ?? "")}</li>)}</ul>;
    return <ol>{value.map((v, i) => <li key={i}><Show name={name} value={v} /></li>)}</ol>;
  }
  if (is(value))
    return (
      <dl>
        {inOrder(value).map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd><Show name={k} value={v} /></dd></div>)}
      </dl>
    );
  if (CODE.includes(name) && value !== "") return <pre><code>{String(value)}</code></pre>;
  return value === "" || value === null ? <span className="wrong">Empty</span> : <span lang={isTamil(name) ? "ta" : undefined}>{String(value)}</span>;
}

function Tests({ tests }: { tests: Json[] }) {
  return (
    <ol className="tests">
      {tests.filter(is).map((t, i) => (
        <li key={i}><code>{JSON.stringify(t.args)?.slice(1, -1)}</code> → <code>{JSON.stringify(t.expected)}</code>{t.hidden === true && <span className="muted"> hidden</span>}</li>
      ))}
    </ol>
  );
}
const Part = ({ name, value }: { name: string; value: Json }) => <section><h3>{label(name)}</h3><Show name={name} value={value} /></section>;

/** How the question reads, from what is typed now. Not the app's own round: nothing runs here. */
export function Preview({ kind, question: q }: { kind: string; question: Question }) {
  // Quick coding has no code of its own when the choices are its lines.
  const parts = inOrder(q).filter(([k, v]) => !CARD.includes(k) && !(kind === "quick-coding" && v === ""));
  const first = ([k]: [string, Json]) => FIRST.includes(k) && !LATER[kind]?.includes(k);
  const visible = Array.isArray(q.tests) ? q.tests.filter((t) => is(t) && t.hidden !== true) : [];
  return (
    <div className="preview">
      <article className="card">
        <p className="muted">{kindName(kind)} · {String(q.level)} · {String(q.minutes)} min · {String(q.group)}</p>
        <h2>{String(q.title || "No title yet")}</h2>
        <p>{String(q.about)}</p>
        {parts.filter(first).map(([k, v]) => <Part key={k} name={k} value={v} />)}
        {visible.length > 0 && <section><h3>Tests the person can see</h3><Tests tests={visible} /></section>}
        {kind === "resume" && <p className="muted">The questions come from each person’s own resume, in their browser. Only this card is kept here.</p>}
      </article>
      {parts.some((p) => !first(p)) && (
        <article className="card">
          <h2>Help, answers and checks</h2>
          {parts.filter((p) => !first(p)).map(([k, v]) => <Part key={k} name={k} value={v} />)}
        </article>
      )}
    </div>
  );
}

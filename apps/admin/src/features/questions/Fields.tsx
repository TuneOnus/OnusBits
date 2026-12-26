"use client";
import { createContext, useContext, useEffect, useId, useState } from "react";
import { boardParts } from "@api/questions/boardParts";
import type { Problems } from "@/shared/problems";
import { inOrder, label } from "./kinds";
import type { Json, Question } from "./types";

// One form for every kind, built from the question itself. The rules are the API's, in services/api/src/questions/shapes.ts.

const CHOICES: Record<string, string[]> = {
  level: ["Easy", "Medium", "Hard"], format: ["output", "blank", "bug", "order", "cost", "trace"], severity: ["must", "should", "small"], part: boardParts,
};
/** What one item of these lists is. */
const ITEM: Record<string, string> = { has: "part", link: "has", checks: "checks", tests: "tests", solution: "place" };
/** Lists of a set length, with a name for each place. */
const FIXED: Record<string, string[]> = {
  hintsTa: ["Hint 1", "Hint 2", "Hint 3"], hints: ["Hint 1: the clue", "Hint 2: the idea", "Hint 3: the outline"], followUps: ["Follow-up 1", "Follow-up 2"], lines: ["First line", "Last line"], link: ["From", "To"],
};
/** Values of any type, typed as JSON. */
const RAW = ["args", "expected"];
const CODE = ["solution", "code", "start", "python", "javascript"];
/** Parts a question may leave out: offered in the form, and left out again when empty. */
const OPTIONAL: Record<string, { [key: string]: Json }> = {
  tests: { hidden: false }, time: { fine: [] }, space: { fine: [] }, checks: { ta: "" },
  "low-level-design": { hintsTa: ["", "", ""] }, "quick-coding": { steps: [] },
};
const isEmpty = (v: Json, key: string) => v === false || v === "" || (Array.isArray(v) && (FIXED[key] ? v.every((x) => x === "") : !v.length));

/** An empty copy of the item before, for a new one: the same fields without the words. */
export function blank(value: Json, key = ""): Json {
  if (key === "args") return (value as Json[]).map(() => null);
  if (key === "expected") return null;
  if (typeof value === "string") return CHOICES[key] ? value : "";
  if (typeof value === "boolean") return false;
  if (Array.isArray(value)) return (FIXED[key] ? value : value.slice(0, 1)).map((v) => blank(v, ITEM[key]));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([k]) => k !== "hidden").map(([k, v]) => [k, blank(v, k)]));
  return value;
}
const firstItem = (key: string): Json => (ITEM[key] === "part" ? "cache" : ITEM[key] === "place" ? 0 : "");
/** The fields with one changed. A part that may be left out is left out when it is empty. */
function changed<T extends { [key: string]: Json }>(value: T, extra: { [key: string]: Json }, key: string, next: Json): T {
  const now = { ...value, [key]: next };
  if (key in extra && isEmpty(next, key)) delete now[key];
  return now;
}

type Shared = { problems: Problems; broken: (path: string, is: boolean) => void };
const Context = createContext<Shared>({ problems: {}, broken: () => {} });

type Props = { path: string; name: string; title: string; value: Json; change: (value: Json) => void };

function Said({ id, path }: { id: string; path: string }) {
  const say = useContext(Context).problems[path];
  return say ? <small id={id} className="wrong">{say.join(". ")}</small> : null;
}
function useProblem(path: string) {
  const id = useId();
  const wrong = Boolean(useContext(Context).problems[path]);
  return { id, props: { "aria-invalid": wrong || undefined, "aria-describedby": wrong ? id : undefined } };
}

function Any(p: Props) {
  const { name, value } = p;
  if (RAW.includes(name)) return <JsonField {...p} />;
  if (Array.isArray(value)) return <List {...p} value={value} />;
  if (value && typeof value === "object") return <fieldset><legend>{p.title}</legend><Said id={p.path} path={p.path} /><Group {...p} value={value} /></fieldset>;
  if (typeof value === "boolean") return <label className="check"><input type="checkbox" checked={value} onChange={(e) => p.change(e.target.checked)} /> {p.title}</label>;
  return <Text {...p} />;
}

function Group({ path, name, value, change }: Omit<Props, "value"> & { value: { [key: string]: Json } }) {
  const extra = OPTIONAL[name] ?? {};
  return inOrder({ ...extra, ...value }).map(([key, part]) => (
    <Any key={key} path={`${path}.${key}`} name={key} title={label(key)} value={part}
      change={(next) => change(changed(value, extra, key, next))} />
  ));
}

function List({ path, name, title, value, change }: Omit<Props, "value"> & { value: Json[] }) {
  const fixed = FIXED[name];
  const itemName = ITEM[name] ?? "";
  const words = typeof (value[0] ?? "") === "string";
  return (
    <fieldset>
      <legend>{title}</legend>
      <Said id={path} path={path} />
      {value.map((item, i) => (
        // The length is in the key, so a removed item takes its half-typed text along.
        <div key={`${value.length}.${i}`} className="item">
          <Any path={`${path}.${i}`} name={itemName} title={fixed?.[i] ?? `${title} ${i + 1}`} value={item} change={(next) => change(value.map((v, at) => (at === i ? next : v)))} />
          {/* The last group of fields stays, because the next one is a copy of it. */}
          {!fixed && (words || value.length > 1) && (
            <button type="button" className="button small" aria-label={`Remove ${title} ${i + 1}`} onClick={() => change(value.filter((_, at) => at !== i))}>Remove</button>
          )}
        </div>
      ))}
      {!fixed && <button type="button" className="button small" aria-label={`Add to ${title}`} onClick={() => change([...value, value.length ? blank(value.at(-1)!, itemName) : firstItem(name)])}>Add</button>}
    </fieldset>
  );
}

function Text({ path, name, title, value, change }: Props) {
  const { id, props } = useProblem(path);
  const text = String(value ?? "");
  const code = CODE.includes(name);
  return (
    <div>
      <label className="field">
        <span>{title}</span>
        {CHOICES[name] ? (
          <select {...props} value={text} onChange={(e) => change(e.target.value)}>{CHOICES[name].map((c) => <option key={c}>{c}</option>)}</select>
        ) : typeof value === "number" ? (
          <input {...props} type="number" min={name === "place" ? 0 : 1} value={value || (name === "place" ? 0 : "")} onChange={(e) => change(Number(e.target.value))} />
        ) : (
          <textarea {...props} className={code ? "code" : undefined} spellCheck={!code} value={text} onChange={(e) => change(e.target.value)}
            rows={Math.min(24, Math.max(code ? 4 : 1, text.split("\n").reduce((n, l) => n + 1 + Math.floor(l.length / 90), 0)))} />
        )}
      </label>
      <Said id={id} path={path} />
    </div>
  );
}

/** Half-typed JSON is not a value yet, so the form can't be saved until it is. */
function JsonField({ path, title, value, change }: Props) {
  const [text, setText] = useState(() => JSON.stringify(value) ?? "");
  const [bad, setBad] = useState(false);
  const { broken } = useContext(Context);
  const { id, props } = useProblem(path);
  useEffect(() => {
    broken(path, bad);
    return () => broken(path, false);
  }, [bad, broken, path]);
  return (
    <div>
      <label className="field">
        <span>{title} (JSON)</span>
        <textarea {...props} aria-invalid={bad || props["aria-invalid"]} className="code" spellCheck={false} rows={1 + Math.min(8, Math.floor(text.length / 90))} value={text}
          onChange={(e) => {
            setText(e.target.value);
            try {
              change(JSON.parse(e.target.value) as Json);
              setBad(false);
            } catch {
              setBad(true);
            }
          }} />
      </label>
      {bad ? <small className="wrong">Write this as JSON, for example 3, &quot;text&quot; or [1, 2].</small> : <Said id={id} path={path} />}
    </div>
  );
}

/** Opens by itself when a problem shows up in it, and never closes by itself. */
function Fold({ title, length, unfolded, wrong, children }: { title: string; length?: number; unfolded: boolean; wrong: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(unfolded);
  const [had, setHad] = useState(false);
  if (had !== wrong > 0) {
    setHad(wrong > 0);
    if (wrong) setOpen(true);
  }
  return (
    <details className="card form" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}{length !== undefined && <span className="muted"> · {length}</span>}{wrong > 0 && <strong className="wrong"> · {wrong} to correct</strong>}</summary>
      {children}
    </details>
  );
}

const CARD = ["id", "title", "about", "level", "minutes", "group", "count"];

/** The whole question: its card first, then each part, folded. A part with a problem is marked and open. */
export function Fields({ kind, question, isNew, problems, broken, change }: { kind: string; question: Question; isNew: boolean; change: (q: Question) => void } & Shared) {
  const extra = OPTIONAL[kind] ?? {};
  const parts = inOrder({ ...extra, ...question });
  const field = ([key, value]: [string, Json]) => (
    <Any key={key} path={key} name={key} title={label(key)} value={value} change={(next) => change(changed(question, extra, key, next))} />
  );
  return (
    <Context.Provider value={{ problems, broken }}>
      <section className="card form">
        <h2>Card</h2>
        {parts.filter(([k]) => CARD.includes(k) && (isNew || k !== "id")).map(field)}
      </section>
      {parts.filter(([k]) => !CARD.includes(k)).map((part) => {
        const [key, value] = part;
        return (
          <Fold key={key} title={label(key)} length={Array.isArray(value) ? value.length : undefined} unfolded={isNew}
            wrong={Object.keys(problems).filter((p) => p === key || p.startsWith(`${key}.`)).length}>
            {field(part)}
          </Fold>
        );
      })}
    </Context.Provider>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Mode, Topic } from "@/shared/types";
import { isSolved, levelFor, pickNext, roomPath } from "./plan";
import { useHistory } from "./useHistory";

const all = "All";
const levels = ["Easy", "Medium", "Hard"];
const states = ["New", "Tried", "Solved"];
const FIRST = 20; // how many to show before "Show all"
const none = { search: "", topic: all, level: all, status: all, more: "" };
type Filters = typeof none;

/** The filters live in the address, so that they are still there after coming back from an exercise. */
function fromAddress(groups: string[]): Filters {
  const q = new URLSearchParams(location.search);
  const one = (name: string, of: string[]) => of.find((o) => o === q.get(name)) ?? all;
  return { search: q.get("search") ?? "", topic: one("topic", groups), level: one("level", levels), status: one("status", states), more: q.get("more") ?? "" };
}
function toAddress(f: Filters) {
  const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => v !== none[k as keyof Filters]));
  return q.size ? `?${q}` : "";
}

export function Catalogue({ kind, mode, topics }: { kind: string; mode: Mode; topics: Topic[] }) {
  const history = useHistory();
  const done = history ?? [];
  const [f, setFilters] = useState(none);
  const change = (part: Partial<Filters>) => setFilters({ ...f, ...part });
  const groups = [...new Set(topics.map((t) => t.group))].sort();
  useLayoutEffect(() => setFilters(fromAddress(groups)), []);
  useEffect(() => {
    // Not on every key: browsers limit how often the address may change.
    const t = setTimeout(() => {
      if (toAddress(f) !== location.search) window.history.replaceState(null, "", location.pathname + toAddress(f));
    }, 250);
    return () => clearTimeout(t);
  }, [f]);

  const stateOf = (t: Topic) =>
    isSolved(kind, t.id, done) ? "Solved" : done.some((e) => e.kind === kind && e.topicId === t.id) ? "Tried" : "New";
  const found = topics
    .filter(
      (t) =>
        `${t.title} ${t.about} ${t.group}`.toLowerCase().includes(f.search.trim().toLowerCase()) &&
        (f.topic === all || t.group === f.topic) && (f.level === all || t.level === f.level) && (f.status === all || stateOf(t) === f.status),
    )
    .sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
  const shown = f.more ? found : found.slice(0, FIRST);
  const filtered = toAddress({ ...f, more: "" }) !== "";
  const next = topics.length > 3 ? pickNext(kind, topics, done) : undefined;
  const solved = topics.filter((t) => isSolved(kind, t.id, done)).length;
  const filter = (label: string, name: "topic" | "level" | "status", options: string[]) => (
    <label>
      {label}
      <select value={f[name]} onChange={(e) => change({ [name]: e.target.value })}>{[all, ...options].map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  );
  const of = (level: string) => topics.filter((t) => t.level === level);
  const solvedIn = (level: string) => of(level).filter((t) => isSolved(kind, t.id, done)).length;
  return (
    <>
      {topics.length > 6 && (
        <div className="solved-sheet">
          <p><b>{solved}</b> / {topics.length}<span className="muted">exercises solved</span></p>
          {levels.filter((l) => of(l).length).map((l) => (
            <div key={l} data-level={l}>
              <span><span>{l}</span><span className="muted">{solvedIn(l)}/{of(l).length}</span></span>
              <progress value={solvedIn(l)} max={of(l).length} aria-label={`${l} exercises solved`} />
            </div>
          ))}
        </div>
      )}
      {next && (
        <div className="suggest">
          <div>
            <p className="muted">{done.some((e) => e.kind === kind) ? `Next for you, at your level (${levelFor(kind, done).toLowerCase()})` : "New here? Start with this one"}</p>
            <h2>{next.title}</h2>
            <p className="muted">{next.level} · {next.minutes} min</p>
          </div>
          <Link className="button main" href={roomPath(mode, kind, next.id)}>Open this exercise</Link>
        </div>
      )}
      {topics.length > 6 && (
        <div className="bar filters">
          <input type="search" aria-label="Search" placeholder="Search exercises" value={f.search} onChange={(e) => change({ search: e.target.value })} />
          {groups.length > 1 && filter("Topic", "topic", groups)}
          {filter("Level", "level", levels)}
          {filter("Status", "status", states)}
        </div>
      )}
      {topics.length > 6 && (
        <div className="count">
          <span role="status">{filtered ? `${found.length} of ${topics.length} exercises` : `${topics.length} exercises, easy ones first`}</span>
          {filtered ? <button className="link" onClick={() => setFilters(none)}>Clear filters</button> : solved > 0 && <span className="good">{solved} solved</span>}
        </div>
      )}
      {shown.length > 0 && (
        <ul className="list" aria-label="Exercises">
          {shown.map((t) => (
            <li key={t.id} data-state={stateOf(t)}>
              <Link href={roomPath(mode, kind, t.id)}>
                <span><strong>{t.title}</strong><br /><span className="muted">{t.about}</span></span>
                <span className="level" data-level={t.level}>{t.level}</span>
                <span className="muted">{t.minutes} min</span>
                <span className={stateOf(t) === "Solved" ? "good" : "muted"}>{stateOf(t) !== "New" && stateOf(t)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!found.length && <p>Nothing matches. Try another word, or clear the filters.</p>}
      {shown.length < found.length && <button className="quiet more" onClick={() => change({ more: "1" })}>Show all {found.length} exercises</button>}
    </>
  );
}

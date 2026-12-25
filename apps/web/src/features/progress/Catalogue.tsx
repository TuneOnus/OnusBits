"use client";
import Link from "next/link";
import { useState } from "react";
import type { Mode, Topic } from "@/shared/types";
import { isSolved, levelFor, pickNext, roomPath } from "./plan";
import { useHistory } from "./useHistory";

const all = "All";

export function Catalogue({ kind, mode, topics }: { kind: string; mode: Mode; topics: Topic[] }) {
  const history = useHistory();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState(all);
  const [level, setLevel] = useState(all);
  const [state, setState] = useState(all);
  const groups = [...new Set(topics.map((t) => t.group))].sort();
  const stateOf = (t: Topic) =>
    isSolved(kind, t.id, history ?? []) ? "Solved" : history?.some((e) => e.kind === kind && e.topicId === t.id) ? "Tried" : "New";
  const shown = topics.filter(
    (t) =>
      `${t.title} ${t.about} ${t.group}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (group === all || t.group === group) && (level === all || t.level === level) && (state === all || stateOf(t) === state),
  );
  const filter = (label: string, value: string, set: (v: string) => void, options: string[]) => (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>{[all, ...options].map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  );
  return (
    <>
      {history && topics.length > 3 && (
        <div className="bar">
          <Link className="button main" href={roomPath(mode, kind, pickNext(kind, topics, history).id)}>Pick one at my level</Link>
          <span className="muted">Your level now: {levelFor(kind, history).toLowerCase()}. It moves with your scores.</span>
        </div>
      )}
      {history && topics.length > 6 && (
        <p className="muted">
          Solved: {["Easy", "Medium", "Hard"].map((l) => {
            const some = topics.filter((t) => t.level === l);
            return `${l.toLowerCase()} ${some.filter((t) => isSolved(kind, t.id, history)).length} of ${some.length}`;
          }).join(", ")}
        </p>
      )}
      {topics.length > 6 && (
        <div className="bar filters">
          <input type="search" aria-label="Search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
          {groups.length > 1 && filter("Topic", group, setGroup, groups)}
          {filter("Level", level, setLevel, ["Easy", "Medium", "Hard"])}
          {filter("Status", state, setState, ["New", "Tried", "Solved"])}
        </div>
      )}
      <ul className="list" aria-label="Exercises">
        {shown.map((t) => (
          <li key={t.id}>
            <Link href={roomPath(mode, kind, t.id)}>
              <span><strong>{t.title}</strong><br /><span className="muted">{t.about}</span></span>
              <span className="level" data-level={t.level}>{t.level}</span>
              <span className="muted">{t.minutes} min</span>
              <span className={stateOf(t) === "Solved" ? "good" : "muted"}>{history && stateOf(t)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!shown.length && <p>Nothing matches. Clear a filter to see more.</p>}
    </>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { roomPath } from "@/features/progress";
import type { Topic } from "@/shared/types";
import { pick, useSolved } from "./Questions";
import type { Pattern } from "./types";

type Branch = { name: string; slug?: string; questions: Topic[] };

/** Topic, then pattern, then question. A question that no pattern lists still shows, under "Other". */
export function tree(patterns: Pattern[], questions: Topic[]) {
  const listed = new Set(patterns.flatMap((p) => p.questions));
  const topics = [...new Set([...patterns.map((p) => p.topic), ...questions.map((q) => q.group)])];
  return topics.map((topic) => {
    const branches: Branch[] = patterns.filter((p) => p.topic === topic).map((p) => ({ name: p.name, slug: p.slug, questions: pick(questions, p.questions) }));
    const rest = questions.filter((q) => q.group === topic && !listed.has(q.id));
    if (rest.length) branches.push({ name: "Other", questions: rest });
    return { topic, branches: branches.filter((b) => b.questions.length) };
  }).filter((t) => t.branches.length);
}

export function MindMap({ patterns, questions }: { patterns: Pattern[]; questions: Topic[] }) {
  const solved = useSolved();
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const words = search.trim().toLowerCase();
  const has = (text: string) => text.toLowerCase().includes(words);
  const shown = tree(patterns, questions).map(({ topic, branches }) => ({
    topic,
    branches: branches
      .map((b) => ({ ...b, questions: b.questions.filter((q) => (!level || q.level === level) && (has(topic) || has(b.name) || has(q.title))) }))
      .filter((b) => b.questions.length),
  })).filter((t) => t.branches.length);
  const open = words || level ? true : undefined; // what was found is never left folded away
  return (
    <>
      <div className="bar filters">
        <input type="search" aria-label="Search the map" placeholder="Search topic, pattern or question" value={search} onChange={(e) => setSearch(e.target.value)} />
        {["Easy", "Medium", "Hard"].map((l) => (
          <button key={l} className="level" data-level={l} aria-pressed={level === l} onClick={() => setLevel(level === l ? "" : l)}>{l}</button>
        ))}
      </div>
      <div className="map">
        <p className="node root">Coding patterns</p>
        <ul>
          {shown.map(({ topic, branches }) => (
            <li key={topic}>
              <details open={open}>
                <summary className="node">{topic} <small>{branches.length}</small></summary>
                <ul>
                  {branches.map((b) => (
                    <li key={b.name}>
                      <details open={open}>
                        <summary className="node">{b.name} <small>{b.questions.filter((q) => solved.has(q.id)).length}/{b.questions.length}</small></summary>
                        <ul>
                          {b.slug && <li><Link className="node sheet-link" href={`/learn/patterns/${b.slug}`}>Read the pattern page →</Link></li>}
                          {b.questions.map((q) => (
                            <li key={q.id}>
                              <Link className="node leaf" data-level={q.level} href={roomPath("practice", "coding", q.id)}>
                                {solved.has(q.id) && <span className="good" aria-label="Solved">✓ </span>}{q.title} <small>{q.level}</small>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </div>
      {!shown.length && <p>Nothing matches. Clear the search to see the whole map.</p>}
    </>
  );
}

"use client";
import Link from "next/link";
import { projects, type Roadmap } from "./roadmaps";
import { useDone } from "./useDone";

export type RoadStage = { n: number; name: string; lessons: string[] };

export function Roadmaps({ base, roads }: { base: string; roads: (Omit<Roadmap, "stages"> & { stages: RoadStage[] })[] }) {
  const { done } = useDone();
  return (
    <>
      {roads.map((road) => {
        const all = road.stages.flatMap((s) => s.lessons);
        const finished = all.filter((id) => done.includes(id)).length;
        return (
          <details key={road.id} id={road.id}>
            <summary><strong>{road.title}</strong> <small className="muted">{Math.floor((finished / Math.max(all.length, 1)) * 100)}% · {all.length} lessons</small></summary>
            <p>{road.about}</p>
            <progress className="done" max={Math.max(all.length, 1)} value={finished} aria-label={`${road.title} progress`} />
            <ol>
              {road.stages.map((s) => {
                const read = s.lessons.filter((id) => done.includes(id)).length;
                const next = s.lessons.find((id) => !done.includes(id));
                return (
                  <li key={s.n}>
                    <h3>{s.name} <small className="muted">{read}/{s.lessons.length}</small></h3>
                    {projects[s.n] && <p>Build: {projects[s.n]}</p>}
                    <p><Link href={`${base}/${next ?? s.lessons[0]}`}>{!next ? "Read again" : read ? "Continue" : "Start"}</Link></p>
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
    </>
  );
}

import type { RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { getProblem, problems } from "./problems";
import { appScores, minus, solved } from "./rules";
import type { CodingWork } from "./types";

export const codingInfo: RoundInfo<CodingWork> = {
  kind: "coding",
  name: "Coding",
  about: "Explain the idea, write the code, pass the tests, defend it.",
  topics: problems.map((p) => ({ id: p.id, title: p.title, about: p.track, level: p.level, minutes: p.minutes, group: p.topic })),
  parts: [
    { key: "code", label: "Tests", weight: 40, by: "app" },
    { key: "complexity", label: "Complexity", weight: 15, by: "app" },
    { key: "quality", label: "Clean code", weight: 10, by: "ai" },
    { key: "approach", label: "Approach", weight: 20, by: "ai", needsTalk: true },
    { key: "communication", label: "Communication", weight: 15, by: "ai", needsTalk: true },
  ],
  appScores: (id, work) => appScores(getProblem(id)!, work),
  minus,
  solved: (_id, work) => solved(work),
  keep: true,
  Details,
};

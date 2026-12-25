import type { RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { appScores, minus, solved } from "./rules";
import type { CodingWork, Problem } from "./types";

export const codingInfo: RoundInfo<CodingWork, Problem> = {
  kind: "coding",
  name: "Coding",
  about: "Explain the idea, write the code, pass the tests, defend it.",
  parts: [
    { key: "code", label: "Tests", weight: 40, by: "app" },
    { key: "complexity", label: "Complexity", weight: 15, by: "app" },
    { key: "quality", label: "Clean code", weight: 10, by: "ai" },
    { key: "approach", label: "Approach", weight: 20, by: "ai", needsTalk: true },
    { key: "communication", label: "Communication", weight: 15, by: "ai", needsTalk: true },
  ],
  appScores,
  minus,
  solved: (_id, work) => solved(work),
  keep: true,
  Details,
};

import type { RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { boardScore, minus } from "./rules";
import { getTopic, topics } from "./topics";
import type { DesignWork } from "./types";

export const designInfo: RoundInfo<DesignWork> = {
  kind: "system-design",
  name: "System design",
  about: "Scope the problem, draw it on a board, then defend the weak spots.",
  topics,
  parts: [
    { key: "board", label: "Board check", weight: 25, by: "app" },
    { key: "works", label: "It works", weight: 20, by: "ai" },
    { key: "scale", label: "Scale", weight: 15, by: "ai" },
    { key: "reliability", label: "Reliability", weight: 15, by: "ai" },
    { key: "cost", label: "Cost", weight: 10, by: "ai" },
    { key: "communication", label: "Communication", weight: 15, by: "ai", needsTalk: true },
  ],
  appScores: (id, w) => ({ board: boardScore(getTopic(id)!, w) }),
  minus,
  solved: (id, w) => boardScore(getTopic(id)!, w) >= 80,
  keep: true,
  Details,
};

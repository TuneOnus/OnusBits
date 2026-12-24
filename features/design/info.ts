import type { RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { boardScore, minus } from "./rules";
import type { DesignTopic, DesignWork } from "./types";

export const designInfo: RoundInfo<DesignWork, DesignTopic> = {
  kind: "system-design",
  name: "System design",
  about: "Scope the problem, draw it on a board, then defend the weak spots.",
  parts: [
    { key: "board", label: "Board check", weight: 25, by: "app" },
    { key: "works", label: "It works", weight: 20, by: "ai" },
    { key: "scale", label: "Scale", weight: 15, by: "ai" },
    { key: "reliability", label: "Reliability", weight: 15, by: "ai" },
    { key: "cost", label: "Cost", weight: 10, by: "ai" },
    { key: "communication", label: "Communication", weight: 15, by: "ai", needsTalk: true },
  ],
  appScores: (t, w) => ({ board: boardScore(t, w) }),
  minus,
  solved: (t, w) => boardScore(t, w) >= 80,
  keep: true,
  Details,
};

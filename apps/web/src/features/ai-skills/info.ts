import type { RoundInfo } from "@/shared/types";
import { BuildDetails, ReviewDetails } from "./Details";
import { allPass, buildScores, reviewScores } from "./rules";
import type { BuildTopic, BuildWork, ReviewTopic, ReviewWork } from "./types";

export const reviewInfo: RoundInfo<ReviewWork, ReviewTopic> = {
  kind: "code-review",
  name: "Review AI code",
  about: "Find the mistakes in a change that an assistant wrote, decide, then fix it.",
  parts: [
    { key: "found", label: "Mistakes found", weight: 35, by: "app" },
    { key: "severity", label: "Right severity", weight: 10, by: "app" },
    { key: "decision", label: "Decision", weight: 10, by: "app" },
    { key: "fix", label: "Your fix", weight: 20, by: "app" },
    { key: "comments", label: "Comments", weight: 15, by: "ai" },
    { key: "communication", label: "Communication", weight: 10, by: "ai", needsTalk: true },
  ],
  appScores: reviewScores,
  solved: (t, w) => reviewScores(t, w).found === 100 && allPass(w.result),
  Details: ReviewDetails,
};

export const buildInfo: RoundInfo<BuildWork, BuildTopic> = {
  kind: "ai-build",
  name: "Build with an AI assistant",
  about: "Plan, ask, check every change, and catch the assistant's mistakes.",
  parts: [
    { key: "works", label: "It works", weight: 35, by: "app" },
    { key: "checked", label: "Checked it", weight: 10, by: "app" },
    { key: "planning", label: "Plan", weight: 15, by: "ai" },
    { key: "steering", label: "Steering the AI", weight: 25, by: "ai" },
    { key: "communication", label: "Communication", weight: 15, by: "ai", needsTalk: true },
  ],
  appScores: (_t, w) => buildScores(w),
  solved: (_t, w) => allPass(w.result),
  keep: true,
  Details: BuildDetails,
};

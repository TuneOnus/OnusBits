import type { RoundInfo } from "@/shared/types";
import { builds } from "./builds";
import { BuildDetails, ReviewDetails } from "./Details";
import { getReview, reviews } from "./reviews";
import { allPass, buildScores, reviewScores } from "./rules";
import type { BuildWork, ReviewWork } from "./types";

export const reviewInfo: RoundInfo<ReviewWork> = {
  kind: "code-review",
  name: "Review AI code",
  about: "Find the mistakes in a change that an assistant wrote, decide, then fix it.",
  topics: reviews,
  parts: [
    { key: "found", label: "Mistakes found", weight: 35, by: "app" },
    { key: "severity", label: "Right severity", weight: 10, by: "app" },
    { key: "decision", label: "Decision", weight: 10, by: "app" },
    { key: "fix", label: "Your fix", weight: 20, by: "app" },
    { key: "comments", label: "Comments", weight: 15, by: "ai" },
    { key: "communication", label: "Communication", weight: 10, by: "ai", needsTalk: true },
  ],
  appScores: (id, w) => reviewScores(getReview(id)!, w),
  solved: (id, w) => reviewScores(getReview(id)!, w).found === 100 && allPass(w.result),
  Details: ReviewDetails,
};

export const buildInfo: RoundInfo<BuildWork> = {
  kind: "ai-build",
  name: "Build with an AI assistant",
  about: "Plan, ask, check every change, and catch the assistant's mistakes.",
  topics: builds,
  parts: [
    { key: "works", label: "It works", weight: 35, by: "app" },
    { key: "checked", label: "Checked it", weight: 10, by: "app" },
    { key: "planning", label: "Plan", weight: 15, by: "ai" },
    { key: "steering", label: "Steering the AI", weight: 25, by: "ai" },
    { key: "communication", label: "Communication", weight: 15, by: "ai", needsTalk: true },
  ],
  appScores: (_id, w) => buildScores(w),
  solved: (_id, w) => allPass(w.result),
  keep: true,
  Details: BuildDetails,
};

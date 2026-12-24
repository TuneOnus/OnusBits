import type { CodingRound } from "@/features/coding";

export type AiReview = {
  approachScore: number;
  communicationScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
};

export type Report = CodingRound & {
  id: string;
  at: string;
  review: AiReview | null;
  reviewState: "pending" | "done" | "none"; // none = demo, there is no AI to review it
};

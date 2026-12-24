import type { Test } from "@/features/runner";
import type { Topic } from "@/shared/types";

export type Severity = "must" | "should" | "small";
export type Seniority = "junior" | "mid" | "senior";
export type Result = { passed: number; total: number };

/** Python that can be run and tested. */
type Task = { fn: string; params: string[]; tests: Test[]; solution: string };

export type ReviewTopic = Topic & Task & {
  description: string[];
  ta: string;
  code: string;
  /** Planted mistakes, with the lines where a comment counts as finding them. */
  bugs: { lines: [number, number]; severity: Severity; say: string; ta: string }[];
};
export type Comment = { line: number; severity: Severity; text: string };
export type ReviewWork = {
  seniority: Seniority;
  comments: Comment[];
  decision: "" | "merge" | "change";
  fixed: string;
  result: Result | null;
};

export type BuildTopic = Topic & Task & {
  brief: string[];
  ta: string;
  must: string[];
  start: string;
  /** What the scripted assistant offers, in order. All but the last hold a mistake. */
  steps: { say: string; code: string }[];
  /** The mistakes, for the AI assistant to make once and for the report to explain. */
  traps: string[];
  trapsTa: string;
};
export type Message = { who: "you" | "assistant"; text: string };
export type BuildWork = {
  seniority: Seniority;
  plan: string;
  code: string;
  messages: Message[];
  taken: number;
  refused: number;
  /** Whether the tests ran after the last change. */
  checkedLast: boolean;
  runs: number;
  result: Result | null;
};

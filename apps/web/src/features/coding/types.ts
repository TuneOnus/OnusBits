import type { CodeLang, Test } from "@/features/runner";
import type { Both, Topic } from "@/shared/types";

/** `about` is the track, `group` the topic. */
export type Problem = Topic & {
  pattern: Both;
  statement: string[];
  tamil: string;
  examples: { input: string; output: string; why: string }[];
  limits: string[];
  fn: Record<CodeLang, string>;
  params: string[];
  tests: Test[];
  // What the candidate may claim at submit. `best` is the target, `fine` is accepted too.
  time: { best: string; fine?: string[]; options: string[] };
  space: { best: string; fine?: string[]; options: string[] };
  hints: [Both, Both, Both]; // clue in the question, then the pattern, then the outline
  followUps: [Both, Both];
  explain: { en: string[]; ta: string[] };
  solution: Record<CodeLang, string>;
  /** Ways to solve it, from the brute force to the best, in Python. A question that staff wrote may have none. */
  approaches?: { name: Both; idea: Both; time: string; space: string; python: string }[];
};

export type Submission = {
  passed: number;
  total: number;
  time: string;
  space: string;
  firstProblem: string; // what went wrong first, empty when all pass
};

export type CodingWork = {
  codeLang: CodeLang;
  code: string;
  submission: Submission | null;
  hintsUsed: number;
  explainedFirst: boolean;
  sawSolution: boolean;
};

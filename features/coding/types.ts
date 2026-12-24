import type { Both, Coach, Turn } from "@/shared/types";

export type CodeLang = "python" | "javascript";

export type Test = { args: unknown[]; expected: unknown; hidden?: boolean };

export type Problem = {
  id: string;
  title: string;
  track: "AI engineer" | "Core coding";
  level: "Easy" | "Medium";
  minutes: number;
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
};

export type TestResult = { ok: boolean; got: string | null; error: string; ms: number; log: string };

export type Submission = {
  passed: number;
  total: number;
  time: string;
  space: string;
  firstProblem: string; // what went wrong first, empty when all pass
};

// Everything a finished coding round leaves behind. Scoring starts from this.
export type CodingRound = {
  problemId: string;
  coach: Coach;
  codeLang: CodeLang;
  code: string;
  turns: Turn[];
  submission: Submission | null;
  hintsUsed: number;
  explainedFirst: boolean;
};

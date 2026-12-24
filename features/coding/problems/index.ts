import type { CodeLang, Test } from "@/features/runner";
import type { Problem } from "../types";
import { aiEngineer } from "./ai";
import { core } from "./core";
import { patterns } from "./patterns";

export const problems: Problem[] = [...aiEngineer, ...core, ...patterns];

export const getProblem = (id: string) => problems.find((p) => p.id === id);

export function starter(p: Problem, lang: CodeLang) {
  const args = p.params.join(", ");
  return lang === "python"
    ? `def ${p.fn.python}(${args}):\n    # Write your answer here\n    pass\n`
    : `function ${p.fn.javascript}(${args}) {\n  // Write your answer here\n}\n`;
}

// Large inputs with a known answer. A slow approach runs out of time on these.
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const large: Record<string, () => Test> = {
  "refund-pair": () => ({ args: [range(100_000).map((i) => 2 * i + 2), 7], expected: [-1, -1], hidden: true }),
  "context-window": () => ({ args: [range(200_000).map(() => 1), 100_000], expected: 100_000, hidden: true }),
  "merge-chunks": () => ({
    args: [range(100_000).map((i) => [3 * (99_999 - i), 3 * (99_999 - i) + 3])],
    expected: [[0, 300_000]],
    hidden: true,
  }),
  "embedding-speed": () => ({ args: [range(20_000).map(() => 1_000_000_000), 40_000], expected: 500_000_000, hidden: true }),
};

export const allTests = (p: Problem): Test[] => [...p.tests, ...(large[p.id] ? [large[p.id]()] : [])];
export const sampleTests = (p: Problem): Test[] => p.tests.filter((t) => !t.hidden);

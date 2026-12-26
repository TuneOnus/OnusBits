// Runs a question's own code against its tests, in this browser, with the web app's worker (apps/web/public/runner/worker.js).
import type { Json, Question } from "./types";

export type Lang = "python" | "javascript";
type Test = { args: Json[]; expected: Json };
/** One piece of code. Code with a planted mistake must fail at least one test, or nobody could find the mistake. */
export type CodeCheck = { name: string; lang: Lang; code: string; fn: string; tests: Test[]; mustFail?: true };
export type CodeResult = { check: CodeCheck; ok: boolean; passed: number; problem: string };

const TIME_LIMIT = 10_000; // as in the app
const BOOT_LIMIT = 60_000; // Python is a 13 MB download the first time

/** What to run for a question that has the right shape (check.ts). */
export function codeChecks(kind: string, question: Question): CodeCheck[] {
  const q = question as unknown as {
    tests: Test[]; fn: string & Record<Lang, string>; solution: string & Record<Lang, string>; code: string; steps: { code: string }[];
  };
  const { tests } = q;
  const python = (name: string, code: string, mustFail?: true): CodeCheck => ({ name, lang: "python", code, fn: q.fn, tests, mustFail });
  if (kind === "coding") return (["python", "javascript"] as const).map((lang) => ({ name: lang === "python" ? "Python solution" : "JavaScript solution", lang, code: q.solution[lang], fn: q.fn[lang], tests }));
  if (kind === "code-review") return [python("Solution", q.solution), python("Code with the mistakes", q.code, true)];
  if (kind === "ai-build") return [python("Solution", q.solution), ...q.steps.map((s, i) => (i < q.steps.length - 1 ? python(`Step ${i + 1}, with its mistake`, s.code, true) : python(`Step ${i + 1}, the last`, s.code)))];
  return [];
}

type Answer = { type: string; id?: number; index: number; got: string | null; error: string };
const short = (text: string) => (text.length > 200 ? `${text.slice(0, 200)}…` : text);
const same = (got: string | null, expected: Json) => {
  try { return JSON.stringify(JSON.parse(got ?? "null")) === JSON.stringify(expected); } catch { return false; }
};

function start(lang: Lang): Promise<Worker> {
  return new Promise((resolve, reject) => {
    const worker = new Worker("/runner/worker.js", { type: "module" });
    const fail = () => { clearTimeout(timer); worker.terminate(); reject(new Error(`${lang === "python" ? "Python" : "JavaScript"} did not start in this browser. Try again.`)); };
    const timer = setTimeout(fail, BOOT_LIMIT);
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data.type === "boot-error") fail();
      if (data.type === "ready") { clearTimeout(timer); resolve(worker); }
    };
    worker.postMessage({ type: "boot", lang });
  });
}

/** Stops at the first test that fails. A run that never ends takes its worker along. */
function run(worker: Worker, check: CodeCheck): Promise<CodeResult & { stopped?: true }> {
  return new Promise((resolve) => {
    let passed = 0;
    let problem = "";
    const end = (stopped?: true) => {
      clearTimeout(timer);
      worker.onmessage = null;
      resolve({ check, passed, problem, ok: check.mustFail ? Boolean(problem) : !problem, stopped });
    };
    const timer = setTimeout(() => { problem ||= `Stopped after ${TIME_LIMIT / 1000} seconds: too slow, or it never ends.`; end(true); }, TIME_LIMIT);
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data.type === "load-error") problem = data.error;
      if (data.type === "result") {
        const { args, expected } = check.tests[data.index];
        if (!data.error && same(data.got, expected)) passed++;
        else problem ||= `Test ${data.index + 1}, ${short(JSON.stringify(args).slice(1, -1))}: ${data.error || `expected ${short(JSON.stringify(expected))}, got ${short(data.got ?? "nothing")}`}`;
      }
      if (data.type === "load-error" || data.type === "done") end();
    };
    worker.postMessage({ type: "run", id: 1, lang: check.lang, code: check.code, fn: check.fn, tests: check.tests.map((t) => t.args) });
  });
}

/** One after the other. Code that does not load at all is a problem too, also where a test must fail. */
export async function runChecks(checks: CodeCheck[]): Promise<CodeResult[]> {
  const workers = new Map<Lang, Worker>();
  const results: CodeResult[] = [];
  try {
    for (const check of checks) {
      const worker = workers.get(check.lang) ?? (await start(check.lang));
      workers.set(check.lang, worker);
      const { stopped, ...result } = await run(worker, check);
      if (stopped) { worker.terminate(); workers.delete(check.lang); }
      results.push(result);
    }
  } finally {
    workers.forEach((w) => w.terminate());
  }
  return results;
}

import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useRunner } from "../features/runner";
import { starter } from "../features/questions/starter";
import { allTests } from "../features/coding/tests";
import type { Problem } from "../features/coding/types";
import type { CodeLang } from "../features/runner";
import { BrowserWorker } from "./browser-worker";

// @vitest-environment jsdom
const problems = starter.coding as Problem[];
beforeEach(() => { globalThis.Worker = BrowserWorker as unknown as typeof Worker; });
afterEach(cleanup);

async function ready(lang: CodeLang) {
  const { result } = renderHook(() => useRunner(lang));
  await waitFor(() => expect(result.current.state).toBe("ready"), { timeout: 30_000 });
  return (code: string, fn: string, tests: { args: unknown[]; expected: unknown }[]) =>
    act(() => result.current.run(code, fn, tests));
}

test("the best complexity answers are among the choices", () => {
  for (const p of problems)
    for (const c of [p.time, p.space])
      for (const o of [c.best, ...(c.fine ?? [])]) expect(c.options).toContain(o);
});

for (const lang of ["python", "javascript"] as const)
  test(`${lang}: every reference solution passes every test, large ones too`, async () => {
    const run = await ready(lang);
    for (const p of problems) {
      const tests = allTests(p);
      const { results, loadError } = await run(p.solution[lang], p.fn[lang], tests);
      expect(loadError).toBe("");
      expect([p.id, results.filter((r) => r.ok).length]).toEqual([p.id, tests.length]);
    }
  });

test("python: wrong answers, crashes, typos and prints are reported", async () => {
  const run = await ready("python");
  const one = [{ args: [2], expected: 4 }];
  expect((await run("def f(x):\n  print('hi')\n  return x", "f", one)).results[0]).toMatchObject({ ok: false, got: "2", log: "hi\n" });
  expect((await run("def f(x):\n  return x / 0", "f", one)).results[0].error).toBe("ZeroDivisionError: division by zero (line 2)");
  expect((await run("def f(x)\n  return x", "f", one)).loadError).toMatch(/^SyntaxError.*line 1/);
  expect((await run("x = 1", "f", one)).loadError).toMatch(/f was not found/);
  expect((await run("import js\ndef f(x):\n  return js.fetch('/api/status')", "f", one)).results[0].ok).toBe(false);
});

test("javascript: code can't reach the network", async () => {
  const run = await ready("javascript");
  const { results } = await run("function f() { return [typeof fetch, typeof WebSocket, typeof importScripts]; }", "f",
    [{ args: [], expected: ["undefined", "undefined", "undefined"] }]);
  expect(results[0].ok).toBe(true);
});

test("an endless loop is stopped and the next run still works", async () => {
  const run = await ready("javascript");
  const tests = [{ args: [1], expected: 1 }, { args: [2], expected: 2 }];
  const { results } = await run("function f(x) { while (x === 2) {} return x; }", "f", tests);
  expect(results.map((r) => r.ok)).toEqual([true, false]);
  expect(results[1].error).toMatch(/Stopped after 10 seconds/);
});

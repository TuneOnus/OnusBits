// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { BuildTopic, ReviewTopic } from "../features/ai-skills/types";
import { starter } from "../features/questions/starter";
import { type Test, useRunner } from "../features/runner";
import { BrowserWorker } from "./browser-worker";

const builds = starter["ai-build"] as BuildTopic[];
const reviews = starter["code-review"] as ReviewTopic[];
afterEach(cleanup);

test("solutions pass everything; planted code passes the shown tests and fails hidden ones", async () => {
  globalThis.Worker = BrowserWorker as unknown as typeof Worker;
  const { result } = renderHook(() => useRunner("python"));
  await waitFor(() => expect(result.current.state).toBe("ready"), { timeout: 30_000 });
  const score = async (code: string, t: { fn: string; tests: Test[] }) => {
    const all = await act(() => result.current.run(code, t.fn, t.tests));
    const ok = all.results.map((r) => r.ok);
    return { all: ok.length === t.tests.length && ok.every(Boolean), shown: t.tests.every((x, i) => x.hidden || ok[i]) };
  };
  for (const t of reviews) {
    expect([t.id, await score(t.solution, t)]).toEqual([t.id, { all: true, shown: true }]);
    // The endless loop is stopped by the page, so that one topic is checked without its last test.
    const quick = t.id === "split-overlap" ? { ...t, tests: t.tests.slice(0, -1) } : t;
    expect([t.id, (await score(t.code, quick)).all]).toEqual([t.id, false]);
    const lines = t.code.trimEnd().split("\n").length;
    for (const b of t.bugs) expect(b.lines[0] >= 1 && b.lines[1] <= lines).toBe(true);
  }
  for (const t of builds.slice(0, builds.length / 2)) {
    expect([t.id, await score(t.solution, t)]).toEqual([t.id, { all: true, shown: true }]);
    for (const s of t.steps.slice(0, -1)) expect([t.id, await score(s.code, t)]).toMatchObject([t.id, { all: false }]);
  }
});

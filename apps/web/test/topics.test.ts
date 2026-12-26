import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { rounds } from "@/app/rounds";
import { openRound } from "@/app/server-rounds";
import { partGroups } from "@/features/design/parts";
import { starter } from "@/features/questions/starter";
import { boardParts } from "../../../services/api/src/questions/boardParts";
import { webKinds } from "../../../services/api/src/pages/shapes";
import { shape } from "@/features/talk/input";

test("every kind of round has starter questions, each with its own id and a full card", () => {
  expect(Object.keys(starter).sort()).toEqual(Object.keys(rounds).sort());
  const seeds = readdirSync("../../services/api/seed").filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", ""));
  expect(seeds.filter((k) => k !== "quick-coding").sort()).toEqual(Object.keys(rounds).sort()); // quick coding: only in the mobile app
  expect([...webKinds].sort()).toEqual(Object.keys(rounds).sort());
  for (const list of Object.values(starter)) {
    expect(new Set(list.map((q) => q.id)).size).toBe(list.length);
    for (const q of list)
      expect([q.title && q.about && q.group && true, ["Easy", "Medium", "Hard"].includes(q.level), q.minutes > 0, /^[a-z0-9][a-z0-9-]{0,59}$/.test(q.id)]).toEqual([true, true, true, true]);
  }
});
test("the API knows the same board parts as the app", () => {
  expect(boardParts).toEqual(partGroups.flatMap((g) => g.parts.map((p) => p.id)));
});
test("part weights add up to 100", () => {
  for (const r of Object.values(rounds)) expect(r.parts.reduce((n, p) => n + p.weight, 0)).toBe(100);
});
test("every talk topic has enough questions, in a shape the server accepts", async () => {
  for (const kind of ["behavioral", "tech-talk"])
    for (const t of starter[kind]) {
      expect(t.pool.length).toBeGreaterThanOrEqual(t.count);
      const work = { questions: t.pool.slice(0, 8), at: 0, answers: [], answered: 0, context: "" };
      expect(shape.safeParse(work).error).toBeUndefined();
      expect(await openRound({ kind, topicId: t.id, work })).not.toBeNull();
    }
});

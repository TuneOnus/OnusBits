import { expect, test } from "vitest";
import { rounds } from "../app/rounds";
import { openRound } from "../app/server-rounds";
import { shape } from "../features/talk/input";
import { behavioral } from "../features/talk/topics/behavioral";
import { tech } from "../features/talk/topics/tech";

test("every topic has its own id, and part weights add up to 100", () => {
  for (const r of Object.values(rounds)) {
    expect(new Set(r.topics.map((t) => t.id)).size).toBe(r.topics.length);
    expect(r.parts.reduce((n, p) => n + p.weight, 0)).toBe(100);
  }
});
test("every talk topic has enough questions, in a shape the server accepts", () => {
  for (const [kind, topics] of [["behavioral", behavioral], ["tech-talk", tech]] as const)
    for (const t of topics) {
      expect(t.pool.length).toBeGreaterThanOrEqual(t.count);
      const work = { questions: t.pool.slice(0, 8), at: 0, answers: [], answered: 0, context: "" };
      expect(shape.safeParse(work).error).toBeUndefined();
      expect(openRound({ kind, topicId: t.id, work })).not.toBeNull();
    }
});

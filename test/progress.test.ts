import { expect, test } from "vitest";
import type { Entry } from "../features/progress/history";
import { activity, due, levelFor, pickNext, streak } from "../features/progress/plan";
import type { Level, Topic } from "../shared/types";

const now = Date.parse("2026-06-20T12:00:00");
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();
const e = (topicId: string, days: number, solved = true, score = 80, level: Level = "Easy"): Entry =>
  ({ id: `${topicId}${days}`, kind: "coding", topicId, title: topicId, mode: "practice", level, at: daysAgo(days), score, solved });
const t = (id: string, level: Level): Topic => ({ id, title: id, about: "", level, minutes: 1, group: "" });

test("the level follows the last score", () => {
  expect(levelFor("coding", [])).toBe("Easy");
  expect(levelFor("coding", [e("a", 0)])).toBe("Medium");
  expect(levelFor("coding", [e("a", 0, false, 60, "Medium")])).toBe("Medium");
  expect(levelFor("coding", [e("a", 0, false, 20, "Hard")])).toBe("Medium");
  expect(levelFor("talk", [e("a", 0)])).toBe("Easy");
});
test("the next topic is unsolved, near the level, and not the one just done", () => {
  const topics = [t("a", "Easy"), t("b", "Easy"), t("c", "Medium"), t("d", "Hard")];
  expect(pickNext("coding", topics, [e("a", 0)]).id).toBe("c");
  expect(pickNext("coding", topics, [e("c", 0, false, 60, "Medium")], "c").id).toBe("a");
  expect(pickNext("coding", topics, topics.map((x) => e(x.id, 0)), "c").id).not.toBe("c");
});
test("review comes back after 3, 7 and 21 days, or the next day when unsolved", () => {
  expect(due([e("a", 2), e("b", 4), e("c", 1, false)], now).map((x) => x.topicId)).toEqual(["b", "c"]);
  expect(due([e("a", 5), e("a", 9)], now)).toEqual([]);
  expect(due([e("a", 8), e("a", 20)], now)).toHaveLength(1);
  expect(due([e("a", 40), e("a", 60), e("a", 70), e("a", 80)], now)).toEqual([]);
});
test("a streak counts back from today or yesterday", () => {
  expect(streak([], now)).toBe(0);
  expect(streak([e("a", 0), e("b", 1), e("c", 3)], now)).toBe(2);
  expect(streak([e("b", 1), e("c", 2)], now)).toBe(2);
  expect(activity([e("a", 0), e("b", 0)], 7, now).at(-1)!.count).toBe(2);
});

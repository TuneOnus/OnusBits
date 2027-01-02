import { expect, test } from "vitest";
import { studyPlan } from "@/features/course";

const lessons = ["a", "b", "c", "d", "e"].map((id) => ({ id, title: id }));
const ids = (l: { id: string }[]) => l.map((x) => x.id).join("");
const friday = new Date(2027, 0, 1), saturday = new Date(2027, 0, 2);

test("lessons are shared over study days, skipping days off", () => {
  const p = studyPlan(lessons, [], { course: "x", perDay: 2, week: 5 }, friday, null);
  expect(ids(p.today)).toBe("ab");
  expect(p.coming.map((d) => [d.date.getDate(), ids(d.lessons)])).toEqual([[4, "cd"], [5, "e"]]);
  expect(p.finish.getDate()).toBe(5);
});
test("finishing today's lessons doesn't pull tomorrow's into today", () => {
  const p = studyPlan(lessons, ["a", "b"], { course: "x", perDay: 2, week: 7 }, friday, ["a", "b"]);
  expect(ids(p.today)).toBe("ab");
  expect(ids(p.coming[0]!.lessons)).toBe("cd");
});
test("a day off has no lessons", () => {
  const p = studyPlan(lessons, [], { course: "x", perDay: 2, week: 5 }, saturday, null);
  expect(p.today).toEqual([]);
  expect(ids(p.coming[0]!.lessons)).toBe("ab");
});

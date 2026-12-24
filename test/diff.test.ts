import { expect, test } from "vitest";
import { diff, join } from "../features/ai-skills/diff";

test("taking every change gives the new file, refusing all keeps the old one", () => {
  const [a, b] = ["a\nb\nc\nd\ne", "a\nB\nc\ne\nf"];
  const pieces = diff(a, b);
  expect(join(pieces, () => true)).toBe(b);
  expect(join(pieces, () => false)).toBe(a);
  expect(join(pieces, (i) => i === 1)).toBe("a\nB\nc\nd\ne");
  expect(diff(a, a)).toEqual([{ same: a.split("\n") }]);
});

// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Lesson } from "@/features/course";

afterEach(() => { cleanup(); localStorage.clear(); });

const page = {
  title: "1.1.1 Lists", stage: 1,
  en: { before: "**Words**\n\n| Word | Meaning |\n| --- | --- |\n| list | many items |\n\n```python\nxs = [1]\n```", after: null, qa: [{ q: "What is a list?", a: "Many items in order." }] },
  ta: { before: "List-ன்னா பல items.", after: null, qa: [{ q: "List-ன்னா என்ன?", a: null }] },
};

test("a lesson shows one language at a time, with tables and code to copy", () => {
  render(<Lesson page={page} />);
  expect(screen.getByText("Many items in order.")).toBeTruthy();
  expect(screen.getByRole("cell", { name: "many items" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  expect(screen.queryByText("List-ன்னா என்ன?")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
  expect(screen.getByText("List-ன்னா என்ன?")).toBeTruthy();
  expect(screen.queryByText("Many items in order.")).toBeNull();
  expect(screen.getByText(/இன்னும் தமிழில்/)).toBeTruthy();
});

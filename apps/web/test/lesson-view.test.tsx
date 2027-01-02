// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CourseCards, Lesson, LessonQuestions, LessonView, Outline } from "@/features/course";

beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

const page = (before: string) => ({ title: "Lists", stage: 1, en: { before, after: null, qa: [] }, ta: { before, after: null, qa: [] } });
const course = {
  id: "ai-engineering", title: "AI Engineering", general: [], pages: {},
  stages: [{ n: 1, name: "Programming", hold: false, notes: [], lessons: [{ id: "1-1-1", title: "First" }, { id: "1-1-2", title: "Second" }] }],
} as unknown as Parameters<typeof Outline>[0]["course"];

test("a quiz marks each answer, gives the score and can be taken again", () => {
  render(<Lesson quiz page={page("**1.** What keeps order?\n\n- A. A list\n- B. A set\n\n### Answers\n\n1. **A.** A list keeps order.")} />);
  fireEvent.click(screen.getByRole("button", { name: /A set/ }));
  expect(screen.getByRole("status").textContent).toContain("The answer is A");
  expect(screen.getByText("0 of 1 correct")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  fireEvent.click(screen.getByRole("button", { name: /A list/ }));
  expect(screen.getByText("1 of 1 correct")).toBeTruthy();
});

test("only Python marked to run gets a Try button, and only on a lesson page", () => {
  const code = "```python run\nprint(1)\n```\n\n```python\nimport numpy\n```\n\n```bash\nls\n```";
  render(<LessonView course={course} back={{ href: "/courses", title: "Courses" }} id="1-1-1" page={page(code)} />);
  expect(screen.getAllByRole("button", { name: /Try it yourself/ })).toHaveLength(1);
  cleanup();
  render(<Lesson page={page(code)} />);
  expect(screen.queryByRole("button", { name: /Try it yourself/ })).toBeNull();
});

test("going on marks the lesson done, and the outline and cards show it", () => {
  render(<LessonView course={course} back={{ href: "/courses", title: "Courses" }} id="1-1-1" page={page("Text.")} />);
  expect(screen.getAllByRole("link", { name: "First" })[0]!.getAttribute("aria-current")).toBe("page");
  const next = screen.getByRole("link", { name: "Done, next →" });
  next.addEventListener("click", (e) => e.preventDefault());
  fireEvent.click(next);
  cleanup();
  render(<Outline course={course} />);
  expect(screen.getByText("1 of 2 lessons done")).toBeTruthy();
  expect(screen.getByRole("link", { name: /Continue|தொடருங்க/ }).getAttribute("href")).toBe("/courses/ai-engineering/1-1-2");
  cleanup();
  render(<CourseCards base="/courses/ai-engineering" tracks={[{ id: "python", title: "Python", stages: ["Programming"], lessons: ["1-1-1", "1-1-2"] }]} />);
  expect(screen.getByText("1 of 2 done")).toBeTruthy();
  expect(screen.getByRole("link", { name: /Continue/ }).getAttribute("href")).toBe("/courses/ai-engineering/track/python");
});

test("practice shows a lesson's interview questions with the answers closed", () => {
  const qa = [{ q: "Explain lists in 30 seconds.", a: "They keep order.", short: true }, { q: "Are they mutable?", a: "Yes." }];
  const { container } = render(<LessonQuestions page={{ ...page("Text."), en: { before: "Text.", after: null, qa } }} />);
  expect(screen.getByText("30-second answer ·")).toBeTruthy();
  expect(container.querySelectorAll("details.qa")).toHaveLength(2);
  expect(container.querySelector("details[open]")).toBeNull();
});

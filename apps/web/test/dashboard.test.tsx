// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Home } from "@/app/Home";
import { getTopics } from "@/features/questions/server";
import { record } from "@/features/progress";

afterEach(cleanup);
test("a new person sees the welcome, then what is due, the next round and past scores", async () => {
  localStorage.clear();
  const topics = await getTopics();
  render(<Home topics={topics} welcome={<p>Welcome</p>} />);
  expect(screen.getByText("Welcome")).toBeTruthy();
  cleanup();
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  record({ id: "1", kind: "coding", topicId: "refund-pair", title: "Refund pair", mode: "practice", level: "Easy", at: at(4), score: 90, solved: true });
  record({ id: "2", kind: "coding", topicId: "prompt-brackets", title: "Brackets", mode: "interview", level: "Easy", at: at(0), score: 80, solved: true });
  render(<Home topics={topics} welcome={<p>Welcome</p>} />);
  await screen.findByText("Do these again today");
  expect(screen.getAllByRole("link", { name: /Refund pair/ })[0].getAttribute("href")).toBe("/practice/coding/refund-pair");
  expect(screen.getByText("New coding round at your level")).toBeTruthy();
  expect(screen.getByText("1 day in a row")).toBeTruthy();
  expect(screen.getByText("Last scores: 90, 80")).toBeTruthy();
});

test("mobile results show their outcome without linking to a missing report", async () => {
  localStorage.clear();
  record({ id: "m_one", kind: "mobile", topicId: "quick/slice", title: "Reverse a list", mode: "practice", level: null, at: new Date().toISOString(), score: 100, solved: true });
  render(<Home topics={await getTopics()} welcome={<p>Welcome</p>} />);
  expect(await screen.findByText("Reverse a list")).toBeTruthy();
  expect(screen.getByText("Correct")).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Reverse a list/ })).toBeNull();
});

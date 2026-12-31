// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ContinueHere } from "@/app/Home";
import { CardProgress, Catalogue, record } from "@/features/progress";
import { getTopics } from "@/features/questions/server";

afterEach(() => { cleanup(); localStorage.clear(); });
const solve = () => record({ id: "1", kind: "coding", topicId: "refund-pair", title: "Refund pair", mode: "practice", level: "Easy", at: new Date(Date.now() - 4 * 86_400_000).toISOString(), score: 90, solved: true });

test("a new person sees no progress on cards and no place to go on from", async () => {
  const { container } = render(<><ContinueHere topics={await getTopics()} /><CardProgress kind="coding" ids={["refund-pair"]} /></>);
  expect(container.innerHTML).toBe("");
});

test("after a round the card counts it, Practice offers where to go on and the list marks the row", async () => {
  solve();
  const topics = await getTopics();
  render(<><ContinueHere topics={topics} /><CardProgress kind="coding" ids={["refund-pair", "other"]} /><Catalogue kind="coding" mode="practice" topics={topics.coding} /></>);
  expect(screen.getByRole("link", { name: /Start/ }).getAttribute("href")).toBe("/practice/coding/refund-pair");
  expect(screen.getByText("1 of 2 solved")).toBeTruthy();
  expect(screen.getByRole("progressbar", { name: "Easy exercises solved" }).getAttribute("value")).toBe("1");
  expect(document.querySelector('li[data-state="Solved"] a')!.getAttribute("href")).toBe("/practice/coding/refund-pair");
});

test("the interview card shows the last score of an interview only", async () => {
  solve();
  const { container } = render(<CardProgress kind="coding" ids={["refund-pair"]} mode="interview" />);
  expect(container.innerHTML).toBe("");
  cleanup();
  record({ id: "2", kind: "coding", topicId: "other", title: "Other", mode: "interview", level: "Easy", at: new Date().toISOString(), score: 70, solved: false });
  render(<CardProgress kind="coding" ids={["refund-pair"]} mode="interview" />);
  expect(screen.getByText("1 interview done, last score 70")).toBeTruthy();
});

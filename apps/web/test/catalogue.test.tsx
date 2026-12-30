// @vitest-environment jsdom
import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RoomFrame, useInterview } from "@/features/interviewer";
import { Catalogue, record } from "@/features/progress";
import { getTopics } from "@/features/questions/server";

const topics = (await getTopics()).coding;
const list = () => render(<Catalogue kind="coding" mode="practice" topics={topics} />);
const rows = () => within(screen.getByRole("list", { name: "Exercises" })).getAllByRole("listitem");

beforeEach(() => { localStorage.clear(); history.replaceState(null, "", "/practice/coding"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test("the list starts short and easy, and suggests where to start", () => {
  list();
  expect(rows()).toHaveLength(20);
  expect(rows().every((r) => r.textContent!.includes("Easy"))).toBe(true);
  expect(screen.getByText("New here? Start with this one")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: `Show all ${topics.length} exercises` }));
  expect(rows()).toHaveLength(topics.length);
});

test("filters are still there after coming back, and one press clears them", async () => {
  const { unmount } = list();
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "Hard" } });
  const hard = topics.filter((t) => t.level === "Hard").length;
  expect(screen.getByRole("status").textContent).toBe(`${hard} of ${topics.length} exercises`);
  await waitFor(() => expect(location.search).toBe("?level=Hard"));
  unmount();
  list();
  expect(rows()).toHaveLength(hard);
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(rows()).toHaveLength(20);
  await waitFor(() => expect(location.search).toBe(""));
});

test("a filter in the address that doesn't exist is left out", () => {
  history.replaceState(null, "", "/practice/coding?level=Nope&topic=x");
  list();
  expect(rows()).toHaveLength(20);
});

test("after a good round the suggestion follows the person's level", () => {
  const t = topics.find((x) => x.level === "Easy")!;
  record({ id: "1", kind: "coding", topicId: t.id, title: t.title, mode: "practice", level: "Easy", at: new Date().toISOString(), score: 90, solved: true });
  list();
  expect(screen.getByText("Next for you, at your level (medium)")).toBeTruthy();
  expect(screen.getByText("1 solved")).toBeTruthy();
});

test("a room leads back to its list, and asks before a link throws a live round away", () => {
  const ask = vi.fn(() => false);
  vi.stubGlobal("confirm", ask);
  const Room = () => {
    const iv = useInterview<string, object>({ kind: "coding", question: topics[0] as any, mode: "practice", onFinish() {}, work: () => ({}) });
    return <RoomFrame iv={iv} steps={[]} minutes={20} panes={[{ label: "Problem", className: "problem", body: null }]} onStart={() => iv.begin("code")} />;
  };
  render(<Room />);
  expect(screen.getByRole("link", { name: "← All exercises" }).getAttribute("href")).toBe("/practice/coding");
  fireEvent.click(screen.getByRole("button", { name: "Start practice" }));
  expect(screen.queryByRole("link", { name: "← All exercises" })).toBeNull();
  expect(fireEvent.click(screen.getByRole("link", { name: /OnusBits/ }))).toBe(false); // stopped
  expect(ask).toHaveBeenCalledOnce();
});

// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Board } from "@/features/design/Board";
import { getPart } from "@/features/design/parts";
import { boardScore, boardText, checkBoard } from "@/features/design/rules";
import { starter } from "@/features/questions/starter";
import type { DesignTopic, DesignWork } from "@/features/design/types";

const topics = starter["system-design"] as DesignTopic[];

beforeAll(() => {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as any;
  (globalThis as any).DOMMatrixReadOnly = class { m22 = 1; };
});
afterEach(cleanup);

/** A board that uses the first allowed part of every check, all joined. */
function fullBoard(t: DesignTopic): DesignWork {
  const parts = [...new Set(t.checks.flatMap((c) => (c.has ? [c.has[0]] : [c.link![0][0], c.link![1][0]])))];
  const edges = [...parts.slice(1).map((p) => ({ from: parts[0], to: p })), ...t.checks.flatMap((c) => (c.link ? [{ from: c.link[1][0], to: c.link[0][0] }] : []))];
  return { nodes: parts.map((p) => ({ id: p, part: p, label: getPart(p)!.label, x: 0, y: 0 })), edges, notes: "", hintsUsed: 0 };
}

test("every topic has things for the reviewer to go through", () => {
  for (const t of topics) expect([t.id, t.must.length > 0, t.stories.length > 0]).toEqual([t.id, true, true]);
});
test("every check names real parts and can be met", () => {
  for (const t of topics) {
    for (const c of t.checks) for (const p of [...(c.has ?? []), ...(c.link?.flat() ?? [])]) expect([p, getPart(p)?.id]).toEqual([p, p]);
    expect([t.id, boardScore(t, fullBoard(t))]).toEqual([t.id, 100]);
  }
});
test("an empty board scores 0, and a loose part is named", () => {
  const t = topics[0];
  expect(boardScore(t, { nodes: [], edges: [], notes: "", hintsUsed: 0 })).toBe(0);
  const w = fullBoard(t);
  w.nodes.push({ id: "z", part: "email", label: "Mailer", x: 0, y: 0 });
  expect(checkBoard(t, w).at(-1)).toMatchObject({ ok: false, why: "Not connected: Mailer." });
  expect(boardText(w)).toContain("Mailer (Email service)");
});
test("parts can be found, added, renamed and removed", () => {
  let nodes: DesignWork["nodes"] = [];
  render(<Board locked={false} onChange={(n) => (nodes = n)} />);
  fireEvent.change(screen.getByLabelText("Find a part"), { target: { value: "vector" } });
  expect(screen.queryByText("Queue")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Vector database" }));
  fireEvent.change(screen.getByLabelText("Name of this part"), { target: { value: "Doc pieces" } });
  expect(nodes).toMatchObject([{ part: "vector", label: "Doc pieces" }]);
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  expect(nodes).toEqual([]);
});

test("two parts are connected by taps: select one, press Connect, choose the other", () => {
  let work: Pick<DesignWork, "nodes" | "edges"> = { nodes: [], edges: [] };
  const { container } = render(<Board locked={false} onChange={(nodes, edges) => (work = { nodes, edges })} />);
  fireEvent.click(screen.getByRole("button", { name: "Vector database" }));
  expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Queue" }));
  const [first, second] = work.nodes;
  const box = (id: string) => container.querySelector(`.react-flow__node[data-id="${id}"]`)!;
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  // The other tools make room, or they cover the part to choose on a phone.
  for (const name of ["Remove", "Start over"]) expect(screen.queryByRole("button", { name })).toBeNull();
  fireEvent.click(box(second.id)); // itself: it goes on waiting
  expect(work.edges).toEqual([]);
  fireEvent.click(box(first.id));
  expect(work.edges).toEqual([{ from: second.id, to: first.id }]);
  expect(screen.queryByText(/Now choose the other part/)).toBeNull();
});

test("Undo takes back one change at a time, also a removal", () => {
  let work: Pick<DesignWork, "nodes" | "edges"> = { nodes: [], edges: [] };
  render(<Board locked={false} onChange={(nodes, edges) => (work = { nodes, edges })} />);
  const undo = () => fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Queue" }));
  const name = screen.getByLabelText("Name of this part");
  fireEvent.change(name, { target: { value: "Jo" } });
  fireEvent.change(name, { target: { value: "Jobs" } });
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  expect(work.nodes).toEqual([]);
  undo();
  expect(work.nodes).toMatchObject([{ label: "Jobs" }]);
  undo(); // the whole name at once
  expect(work.nodes).toMatchObject([{ label: "Queue" }]);
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  expect(work.nodes).toEqual([]);
  expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
});

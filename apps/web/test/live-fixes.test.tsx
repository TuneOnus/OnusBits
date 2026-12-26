// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Home } from "@/app/Home";
import { BuildDetails } from "@/features/ai-skills/Details";
import { hintsTa as classHints } from "@/features/classes/hintsTa";
import { Shape } from "@/features/classes/Details";
import { Room as ClassRoom } from "@/features/classes/Room";
import type { ClassTopic } from "@/features/classes/types";
import { Walk } from "@/features/design/Details";
import { hintsTa as designHints } from "@/features/design/hintsTa";
import { checkBoard } from "@/features/design/rules";
import type { DesignTopic } from "@/features/design/types";
import { Lobby } from "@/features/interviewer/Lobby";
import { record } from "@/features/progress";
import { getQuestion, getTopics } from "@/features/questions/server";
import { starter } from "@/features/questions/starter";
import { Studio } from "@/features/resume";
import { StrongAnswer } from "@/features/talk/Details";
import { Ticks } from "@/shared/Ticks";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {} }), useSearchParams: () => new URLSearchParams() }));

const tamil = /[\u0b80-\u0bff]/;
let access = "demo";
beforeEach(() => {
  localStorage.clear();
  location.hash = "";
  access = "demo";
  vi.stubGlobal("fetch", async () => Response.json({ access, freeTier: false, enabled: false, username: null }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const lobby = () => render(<Lobby onStart={() => {}} iv={{ mode: "interview", choose() {}, choices: { coach: "en", company: "Zoho", sound: true }, voice: { canSpeak: true, canListen: true } } as any} />);

test("the lobby promises an AI interviewer only when there is one", async () => {
  lobby();
  await new Promise((r) => setTimeout(r, 20));
  expect(screen.getByText(/It doesn't change the round/)).toBeTruthy();
  expect(screen.queryByText(/AI interviewer/)).toBeNull();
  cleanup();
  access = "ai";
  lobby();
  expect(await screen.findByText(/The AI interviewer leans/)).toBeTruthy();
});

test("the resume page asks people to sign in only where they can", async () => {
  render(<Studio accounts={false} />);
  await screen.findByRole("heading", { name: "Resume builder" });
  expect(screen.queryByText(/Sign in/)).toBeNull();
  cleanup();
  render(<Studio accounts />);
  expect(await screen.findByText(/Sign in before/)).toBeTruthy();
});

test("the Tamil explanation shows only to people who chose Tamil", () => {
  const talk = (starter.behavioral[0] as any).pool.find((q: any) => q.ta);
  const build = starter["ai-build"][0] as any;
  const work = { taken: 0, refused: 0, runs: 0, result: null, code: "", plan: "", messages: [] } as any;
  const all = (coach: "en" | "ta") => [
    <StrongAnswer q={talk} coach={coach} />, <Walk t={starter["system-design"][0] as any} coach={coach} />,
    <Shape t={starter["low-level-design"][0] as any} coach={coach} />, <BuildDetails question={build} work={work} coach={coach} />,
  ];
  for (const x of all("en")) { expect(render(x).container.textContent).not.toMatch(tamil); cleanup(); }
  for (const x of all("ta")) { expect(render(x).container.textContent).toMatch(tamil); cleanup(); }
});

test("every design hint has its Tamil, and none is left over", () => {
  const empty = { nodes: [], edges: [], notes: "", hintsUsed: 0 };
  const design = new Set((starter["system-design"] as DesignTopic[]).flatMap((t) => checkBoard(t, empty).map((c) => c.say)));
  const classes = new Set((starter["low-level-design"] as ClassTopic[]).flatMap((t) => t.hints));
  expect(Object.keys(designHints).sort()).toEqual([...design].sort());
  expect(Object.keys(classHints).sort()).toEqual([...classes].sort());
  for (const ta of [...Object.values(designHints), ...Object.values(classHints)]) expect(ta).toMatch(tamil);
});

test("a hint comes in the chosen language", async () => {
  const t = starter["low-level-design"][0] as ClassTopic;
  render(<ClassRoom question={t} mode="practice" onFinish={() => {}} />);
  fireEvent.click(await screen.findByRole("radio", { name: "தமிழ்" }));
  fireEvent.click(screen.getByRole("button", { name: "Start practice" }));
  fireEvent.click(await screen.findByRole("button", { name: /Show a hint/ }));
  expect(screen.getByText(classHints[t.hints[0]])).toBeTruthy();
  expect(screen.queryByText(t.hints[0])).toBeNull();
});

const last = (kind: string, topicId: string) =>
  record({ id: "r", kind, topicId, title: "Last one", mode: "practice", level: "Easy", at: new Date().toISOString(), score: null, solved: false });

test("home suggests another kind of round after the only resume round", async () => {
  last("resume", "mine");
  render(<Home topics={await getTopics()} welcome={null} />);
  await screen.findByText("Next for you");
  expect(screen.getByRole("link", { name: /New coding round at your level/ }).getAttribute("href")).toMatch(/^\/practice\/coding\//);
});

test("home has no empty heading when the questions are not available", async () => {
  last("resume", "mine");
  render(<Home topics={{}} welcome={null} />);
  await screen.findByText("Recent");
  expect(screen.queryByText("Next for you")).toBeNull();
});

test("a link to a section still lands on it after the past rounds appear", async () => {
  last("coding", "refund-pair");
  const scroll = vi.fn();
  location.hash = "#paths";
  render(<><Home topics={await getTopics()} welcome={null} /><section id="paths" ref={(e) => { if (e) e.scrollIntoView = scroll; }} /></>);
  await screen.findByText("Next for you");
  expect(scroll).toHaveBeenCalledTimes(1);
});

test("text between backticks shows as code", () => {
  const { container } = render(<p><Ticks>{"Each call has `team` and `tokens`."}</Ticks></p>);
  expect(container.innerHTML).toBe("<p>Each call has <code>team</code> and <code>tokens</code>.</p>");
});

test("no two exercises of a kind share a title", async () => {
  for (const [kind, list] of Object.entries(await getTopics())) expect([kind, new Set(list.map((t) => t.title)).size]).toEqual([kind, list.length]);
  expect((await getQuestion("ai-build", "chat-usage-report"))?.title).toBe("Usage report for each team (you write the code)");
});

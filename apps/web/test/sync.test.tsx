// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Home } from "@/app/Home";
import { Report } from "@/app/report/[id]/Report";
import { rounds } from "@/app/rounds";
import { Account, Sync } from "@/features/account";
import { addGuestRounds, sync } from "@/features/account/sync";
import { type Entry, getHistory, getUnsaved } from "@/features/progress";
import { getTopics } from "@/features/questions/server";
import { starter } from "@/features/questions/starter";
import { getReport, openReport } from "@/features/score";
import { getPerson, setPerson } from "@/shared/storage";

// A stand-in for the account on the server: one shelf of rounds for each person.
let shelves: Record<string, Map<string, { entry: Entry; report: any }>>;
let session = "";
let down = false;
beforeEach(() => {
  localStorage.clear();
  shelves = {};
  session = "";
  down = false;
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
    if (down) throw new TypeError("offline");
    const body = init.body ? JSON.parse(String(init.body)) : null;
    const shelf = (shelves[session] ??= new Map());
    const action = path.replace("/api/account/", "");
    if (action === "me") return Response.json({ enabled: true, username: session || null });
    if (action === "login") return Response.json({ username: (session = body.username) });
    if (action === "logout") { session = ""; return Response.json({ ok: true }); }
    if (action === "rounds" && body) {
      for (const r of body.rounds) shelf.set(r.entry.id, { entry: r.entry, report: r.report ?? shelf.get(r.entry.id)?.report ?? null });
      return Response.json({ saved: body.rounds.length });
    }
    if (action === "rounds") return Response.json(session ? { username: session, entries: [...shelf.values()].map((r) => r.entry).sort((a, b) => (a.at < b.at ? 1 : -1)) } : { username: null, entries: [] });
    const one = shelf.get(action.replace("rounds/", ""));
    return one?.report ? Response.json(one.report) : Response.json({ error: "No such report." }, { status: 404 });
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const work = { questions: [starter["tech-talk"][0].pool[0]], at: 0, answers: ["A piece of text"], answered: 1, context: "" };
const finish = (kind = "tech-talk", w: object = work) =>
  openReport(rounds[kind], { kind, question: starter[kind][0], coach: "en", mode: "practice", company: "", seconds: 60, turns: [], work: w as any });
const signIn = (name: string) => { session = name; setPerson(name); };
/** Another device: the same account, an empty browser. */
const otherDevice = () => { cleanup(); localStorage.clear(); };

test("a finished round is saved to the account and shows on another device", async () => {
  signIn("kavin");
  render(<Sync />);
  const id = finish();
  await waitFor(() => expect(shelves.kavin.get(id)?.report.work.answers).toEqual(["A piece of text"]));
  await waitFor(() => expect(getUnsaved()).toEqual({}));
  otherDevice();
  setPerson("kavin");
  const topics = await getTopics();
  render(<><Home topics={topics} welcome={<p>Welcome</p>} /><Sync /></>);
  await screen.findByRole("link", { name: /How language models work.*Tech talk practice/ });
  cleanup();
  expect(getReport(id)).toBeUndefined();
  render(<Report id={id} topics={topics} />);
  await screen.findByText("You answered 1 of 1.");
  expect(getReport(id)).toBeDefined(); // so "Keep working on it" finds it
});

test("without an account nothing is sent", async () => {
  render(<Sync />);
  finish();
  expect(await sync()).toBe(true);
  expect([getHistory().length, Object.keys(getUnsaved()).length, Object.keys(shelves).length]).toEqual([1, 0, 0]);
});

test("a report on a resume stays here; only its score is sent", async () => {
  signIn("kavin");
  const id = finish("resume", { ...work, context: "my private resume" });
  expect(await sync()).toBe(true);
  expect(shelves.kavin.get(id)).toMatchObject({ entry: { kind: "resume" }, report: null });
  expect(JSON.stringify([...shelves.kavin])).not.toContain("private resume");
  otherDevice();
  setPerson("kavin");
  render(<Report id={id} topics={await getTopics()} />);
  await screen.findByText(/stays in the browser where you did the round/);
});

test("a round done offline is kept and sent later", async () => {
  signIn("kavin");
  down = true;
  const id = finish();
  expect(await sync()).toBe(false);
  expect([getHistory()[0].id, Object.keys(getUnsaved())]).toEqual([id, [id]]);
  down = false;
  expect(await sync()).toBe(true);
  expect(shelves.kavin.has(id)).toBe(true);
});

test("many rounds go in several requests, and none is lost", async () => {
  signIn("kavin");
  const ids = Array.from({ length: 5 }, () => finish("tech-talk", { ...work, answers: ["அ".repeat(300_000)] }));
  expect(await sync()).toBe(true);
  expect([...shelves.kavin.keys()].sort()).toEqual(ids.sort());
  expect(getUnsaved()).toEqual({});
});

test("two people on one browser: rounds never cross over, and guest rounds are added only when asked", async () => {
  const guest = finish();
  render(<><Sync /><Account /></>);
  const enter = async (name: string) => {
    fireEvent.change(await screen.findByLabelText("Username"), { target: { value: name } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByText(`Hello, ${name}`);
  };
  await enter("kavin");
  await screen.findByText(/a round done without an account/);
  expect(getHistory()).toEqual([]);
  const own = finish();
  await waitFor(() => expect(getUnsaved()).toEqual({}));
  expect([...shelves.kavin.keys()]).toEqual([own]);
  fireEvent.click(screen.getByRole("button", { name: "Add to my account" }));
  await waitFor(() => expect(shelves.kavin.get(guest)?.report).toBeTruthy());
  expect(getHistory("")).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  await screen.findByRole("heading", { name: "Sign in" });
  expect([getPerson(), getHistory(), JSON.stringify({ ...localStorage })].join()).not.toContain(own);
  await enter("meena");
  expect(await sync()).toBe(true);
  expect([getHistory(), shelves.meena.size]).toEqual([[], 0]);
});

test("signing out with unsaved rounds asks first", async () => {
  signIn("kavin");
  finish();
  render(<Account />);
  const out = await screen.findByRole("button", { name: "Sign out" });
  down = true;
  const ask = vi.fn(() => false);
  vi.stubGlobal("confirm", ask);
  fireEvent.click(out);
  await waitFor(() => expect(ask).toHaveBeenCalled());
  expect([getPerson(), getHistory().length]).toEqual(["kavin", 1]);
});

test("when the session has ended, the rounds stay in the browser until the person is back", async () => {
  signIn("kavin");
  const id = finish();
  session = "";
  expect(await sync()).toBe(false);
  expect([getPerson(), getHistory()]).toEqual(["", []]);
  signIn("kavin");
  expect(await sync()).toBe(true);
  expect(shelves.kavin.has(id)).toBe(true);
});

/** A browser with room for `max` letters in all. */
function smallBrowser(max: number) {
  const real = Storage.prototype.setItem;
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
    const others = Object.keys(this).filter((k) => k !== key).reduce((n, k) => n + k.length + this.getItem(k)!.length, 0);
    if (others + key.length + value.length > max) throw new DOMException("full", "QuotaExceededError");
    real.call(this, key, value);
  });
  return () => spy.mockRestore();
}
const big = { ...work, answers: ["x".repeat(4000)] };

test("in a full browser the newest report is kept and the oldest go", () => {
  const free = smallBrowser(60_000);
  const ids = Array.from({ length: 20 }, () => finish("tech-talk", big));
  free();
  expect(getReport(ids.at(-1)!)).toBeDefined();
  expect(getReport(ids[0])).toBeUndefined();
  expect(getHistory()).toHaveLength(20);
});

test("rounds done without an account are not lost when the browser has no room for two copies", async () => {
  const ids = Array.from({ length: 6 }, () => finish("tech-talk", big));
  signIn("kavin");
  const used = Object.keys(localStorage).reduce((n, k) => n + k.length + localStorage.getItem(k)!.length, 0);
  const free = smallBrowser(used + 3000);
  await addGuestRounds();
  free();
  expect(getHistory()).toHaveLength(6);
  for (const id of ids) expect(shelves.kavin.get(id)?.report?.work.answers[0]).toHaveLength(4000);
});

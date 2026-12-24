// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { POST as interviewer } from "../app/api/interviewer/route";
import { POST as assistant } from "../app/api/assistant/route";
import { POST as report } from "../app/api/report/route";
import { Room } from "../app/[mode]/[kind]/[id]/Room";
import { Report } from "../app/report/[id]/Report";
import { getQuestion, getTopics } from "../features/questions/server";
import { getHistory } from "../features/progress";
import { BrowserWorker } from "./browser-worker";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), useSearchParams: () => new URLSearchParams(location.search) }));

const p = (await getQuestion("coding", "context-window"))!;
const topics = await getTopics();
const enter = async (kind: string, mode: "interview" | "practice", id: string) => render(<Room kind={kind} mode={mode} question={(await getQuestion(kind, id))!} />);
let mic: any;
const spoken: string[] = [];

beforeEach(() => {
  localStorage.clear();
  push.mockClear();
  spoken.length = 0;
  vi.stubEnv("GEMINI_API_KEY", "");
  globalThis.Worker = BrowserWorker as unknown as typeof Worker;
  // As in current Chrome, which returns a promise. An effect must not hand it to React.
  Element.prototype.scrollIntoView = (() => Promise.resolve()) as unknown as Element["scrollIntoView"];
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  // The page talks to the real route handlers.
  vi.stubGlobal("fetch", (path: string, init: RequestInit) => {
    const req = new Request(`http://app.test${path}`, init);
    return (path === "/api/interviewer" ? interviewer : path === "/api/assistant" ? assistant : report)(req);
  });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: Object.assign(new EventTarget(), {
      getVoices: () => [{ lang: "en-IN" }, { lang: "ta-IN" }],
      cancel() {},
      speak(u: any) { spoken.push(`${u.lang}: ${u.text}`); u.onstart?.(); u.onend?.(); },
    }),
  });
  (window as any).webkitSpeechRecognition = class {
    constructor() { mic = this; }
    start() {} abort() {}
    stop() { (this as any).onend?.(); }
  };
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const editor = () => EditorView.findFromDOM(document.querySelector(".cm-editor")!)!;

test("a whole interview by voice, in Tamil: explain, code, submit, discuss, score", async () => {
  await enter("coding", "interview", p.id);
  fireEvent.click(await screen.findByLabelText("தமிழ்"));
  expect(editor().state.readOnly).toBe(true);
  click("Start interview");
  await screen.findByText(/வணக்கம்/);
  expect(spoken[0]).toMatch(/^ta-IN: வணக்கம்/);

  click("Speak");
  expect(mic.lang).toBe("ta-IN");
  fireEvent(window, new Event("noop"));
  act(() => mic.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "Sliding window use பண்ணுவேன்" } }] }));
  click("Stop and send");
  await screen.findByText("Sliding window use பண்ணுவேன்");
  await screen.findByText(/Extra memory எவ்வளவு/);

  click(/Show a clue/);
  click("Start coding");
  await waitFor(() => expect(editor().state.readOnly).toBe(false));
  const write = (code: string) => act(() => editor().dispatch({ changes: { from: 0, to: editor().state.doc.length, insert: code } }));

  write("def longest_run(tokens, limit):\n    return len(tokens)");
  await waitFor(() => expect((screen.getByRole("button", { name: "Run examples" }) as HTMLButtonElement).disabled).toBe(false), { timeout: 30_000 });
  click("Run examples");
  await screen.findByText("1 of 3 tests passed", {}, { timeout: 15_000 });

  write(p.solution.python);
  fireEvent.change(screen.getByLabelText("Time"), { target: { value: "O(n)" } });
  fireEvent.change(screen.getByLabelText("Extra memory"), { target: { value: "O(1)" } });
  click("Submit");
  await screen.findByText("9 of 9 tests passed", {}, { timeout: 15_000 });
  await screen.findByText(/எல்லா tests-ம் pass/);

  click("Finish");
  const id = push.mock.calls[0][0].split("/").pop();
  cleanup();

  render(<Report id={id} topics={topics} />);
  await screen.findByText("This is a demo score, from the parts the app can check by itself.");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("97 out of 100");
  expect(screen.getAllByText("Needs AI")).toHaveLength(3);
  expect(screen.getByText(/Pattern: Sliding window/)).toBeTruthy();
  expect(within(screen.getByRole("main")).getByText(/எல்லா count-ம் positive/)).toBeTruthy();
});

test("practice: the editor opens at once, and opening the solution costs points and isn't a solve", async () => {
  await enter("coding", "practice", p.id);
  await screen.findByText("Before you start");
  click("Start practice");
  await waitFor(() => expect(editor().state.readOnly).toBe(false));
  click(/Show the solution/);
  expect(screen.getByText(/Pattern: Sliding window/)).toBeTruthy();
  const confirmFinish = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  click("Finish");
  expect(push).not.toHaveBeenCalled();
  expect(getHistory()).toHaveLength(0);
  click("Finish");
  confirmFinish.mockRestore();
  const id = push.mock.calls[0][0].split("/").pop();
  cleanup();
  render(<Report id={id} topics={topics} />);
  await screen.findByText("solution opened: −50 points");
  expect(getHistory()[0]).toMatchObject({ topicId: p.id, mode: "practice", level: "Medium", solved: false, score: 0 });
});

test("a talk round moves through its questions, and only answered ones count", async () => {
  await enter("behavioral", "interview", "first-job");
  await screen.findByText("Before you start");
  click("Start interview");
  await screen.findByText(/Hello, welcome/);
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "I built a small attendance app" } });
  click("Send");
  await screen.findByText(/What did you do yourself/);
  click("Next question");
  await screen.findByText("Question 2 of 3");
  await waitFor(() => expect((screen.getByRole("button", { name: "Next question" }) as HTMLButtonElement).disabled).toBe(false));
  click("Next question");
  await waitFor(() => expect(document.querySelectorAll('[data-who="interviewer"]')).toHaveLength(4));
  fireEvent.click(screen.getAllByRole("button", { name: "Finish" })[0]);
  const id = push.mock.calls[0][0].split("/").pop();
  cleanup();
  render(<Report id={id} topics={topics} />);
  await screen.findByText("Not scored");
  expect(screen.getByText("You answered 1 of 3.")).toBeTruthy();
  expect(getHistory()[0]).toMatchObject({ kind: "behavioral", score: null, solved: false });
});

test("practising one question from a report: write it, then compare", async () => {
  window.history.pushState({}, "", `?again=${encodeURIComponent("Explain an embedding to a new teammate.")}`);
  await enter("tech-talk", "practice", "vectors");
  await screen.findByText("Before you start");
  click("Start practice");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Explain an embedding to a new teammate.");
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Numbers that hold meaning" } });
  click("What a strong answer covers");
  expect(screen.getByText(/places text by meaning/)).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Finish" })[0]);
  window.history.pushState({}, "", "/");
  expect(getHistory()[0]).toMatchObject({ kind: "tech-talk", solved: true });
});

test("low-level design: part 2 opens after a first version, and both are kept", async () => {
  await enter("low-level-design", "interview", "clinic");
  fireEvent.click(await screen.findByLabelText("Java"));
  click("Start interview");
  await screen.findByText(/Read the brief/);
  expect(screen.queryByText(/Doctors take leave/)).toBeNull();
  click("Skip and write");
  await waitFor(() => expect(editor().state.readOnly).toBe(false));
  act(() => editor().dispatch({ changes: { from: 0, insert: "class A {}" } }));
  click("Open part 2");
  await screen.findByText(/requirements have just changed/);
  expect(screen.getByText(/Doctors take leave/)).toBeTruthy();
  act(() => editor().dispatch({ changes: { from: 0, insert: "class B {} " } }));
  click("Finish");
  const id = push.mock.calls[0][0].split("/").pop();
  cleanup();
  render(<Report id={id} topics={topics} />);
  await screen.findByText("Not scored");
  expect(screen.getByText("class B {} class A {}")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Keep working on it" }).getAttribute("href")).toBe(`/practice/low-level-design/clinic?from=${id}`);
  cleanup();
  window.history.pushState({}, "", `?from=${id}`);
  await enter("low-level-design", "practice", "clinic");
  await screen.findByText("Before you start");
  click("Start practice");
  await waitFor(() => expect(editor().state.readOnly).toBe(false));
  expect(editor().state.doc.toString()).toBe("class B {} class A {}");
  window.history.pushState({}, "", "/");
});

test("reviewing AI code: comments on lines, a decision, then a fix that is tested", async () => {
  const refund = (await getQuestion("code-review", "refund-batch"))!;
  await enter("code-review", "practice", "refund-batch");
  await screen.findByText("Before you start");
  click("Start practice");
  for (const [line, severity] of [[6, "must"], [9, "should"], [1, "small"]] as const) {
    click(`Comment on line ${line}`);
    fireEvent.change(screen.getByLabelText("Your comment"), { target: { value: `about line ${line}` } });
    fireEvent.change(screen.getByLabelText("How serious is it?"), { target: { value: severity } });
    click("Add comment");
  }
  click("Ask for changes");
  await waitFor(() => expect((screen.getByRole("button", { name: "Run all tests" }) as HTMLButtonElement).disabled).toBe(false), { timeout: 30_000 });
  act(() => editor().dispatch({ changes: { from: 0, to: editor().state.doc.length, insert: refund.solution } }));
  click("Run all tests");
  await screen.findByText("6 of 6 tests passed", {}, { timeout: 15_000 });
  click("Finish");
  const id = push.mock.calls[0][0].split("/").pop();
  cleanup();
  render(<Report id={id} topics={topics} />);
  await screen.findByText("What was wrong in it");
  expect(screen.getAllByText(/^Found, line/)).toHaveLength(2);
  expect(screen.getAllByText(/^Missed, line/)).toHaveLength(1);
  // 2 of 3 serious ones found (67) less 10 for noise = 57; half the severities right; decision and fix full
  expect(getHistory()[0].score).toBe(Math.round((57 * 35 + 50 * 10 + 100 * 10 + 100 * 20) / 75));
});

test("building with the assistant: plan, take one change and refuse another, then submit", async () => {
  await enter("ai-build", "practice", "agent-usage-report");
  await screen.findByText("Before you start");
  click("Start practice");
  fireEvent.change(screen.getByLabelText("Your plan first"), { target: { value: "First totals, then percents, then odd cases" } });
  click("Open the assistant");
  const ask = async (text: string) => {
    fireEvent.change(screen.getByLabelText("Ask the assistant"), { target: { value: text } });
    click("Ask");
    await screen.findByRole("button", { name: "Refuse all" });
  };
  await ask("Write the report");
  expect(screen.getByText(/The assistant follows a script/)).toBeTruthy();
  click("Refuse all");
  expect(editor().state.doc.toString()).toContain("return []");
  await ask("List teams with failed calls too");
  click("Continue with the ticked ones");
  await ask("Percents must add up to 100");
  click("Continue with the ticked ones");
  await waitFor(() => expect((screen.getByRole("button", { name: "Submit" }) as HTMLButtonElement).disabled).toBe(false), { timeout: 30_000 });
  click("Submit");
  await screen.findByText("7 of 7 tests passed", {}, { timeout: 15_000 });
  click("Finish");
  expect(getHistory()[0]).toMatchObject({ kind: "ai-build", solved: true });
});

test("typing works when the browser can't listen or speak", async () => {
  delete (window as any).webkitSpeechRecognition;
  (window.speechSynthesis as any).getVoices = () => [];
  await enter("coding", "interview", p.id);
  expect(await screen.findByText(/can't turn speech into text/)).toBeTruthy();
  expect(screen.getByText(/no English voice/)).toBeTruthy();
  click("Start interview");
  await screen.findByText(/Hello, welcome/);
  expect(screen.queryByRole("button", { name: "Speak" })).toBeNull();
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "I will use two pointers" } });
  click("Send");
  await screen.findByText(/how much extra memory/);
  expect(spoken).toHaveLength(0);
});

test("when the server fails, the page says so and can try again", async () => {
  const real = globalThis.fetch;
  vi.stubGlobal("fetch", async () => Response.json({ error: "The AI service is busy." }, { status: 503 }));
  await enter("coding", "interview", p.id);
  await screen.findByText("Before you start");
  click("Start interview");
  await screen.findByText(/The AI service is busy/);
  vi.stubGlobal("fetch", real);
  click("Try again");
  await screen.findByText(/Hello, welcome/);
});

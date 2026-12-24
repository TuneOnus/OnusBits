// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { POST as interviewer } from "../app/api/interviewer/route";
import { POST as report } from "../app/api/report/route";
import { Interview } from "../app/interview/[id]/Interview";
import { getProblem } from "../features/coding/server";
import { ReportView } from "../features/score";
import { BrowserWorker } from "./browser-worker";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const p = getProblem("context-window")!;
let mic: any;
const spoken: string[] = [];

beforeEach(() => {
  localStorage.clear();
  push.mockClear();
  spoken.length = 0;
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  globalThis.Worker = BrowserWorker as unknown as typeof Worker;
  Element.prototype.scrollIntoView = () => {};
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  // The page talks to the real route handlers.
  vi.stubGlobal("fetch", (path: string, init: RequestInit) => {
    const req = new Request(`http://app.test${path}`, init);
    return path === "/api/interviewer" ? interviewer(req) : report(req);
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
  render(<Interview id={p.id} />);
  fireEvent.click(screen.getByLabelText("தமிழ்"));
  expect(editor().state.readOnly).toBe(true);
  click("Start interview");
  await screen.findByText(/வணக்கம்/);
  expect(spoken[0]).toMatch(/^ta-IN: வணக்கம்/);

  click("Speak");
  expect(mic.lang).toBe("ta-IN");
  fireEvent(window, new Event("noop"));
  const { act } = await import("@testing-library/react");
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

  render(<ReportView id={id} />);
  await screen.findByText("This is a demo score, from your tests and complexity only.");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("97 out of 100");
  expect(screen.getAllByText("Needs AI")).toHaveLength(2);
  expect(screen.getByText(/Pattern: Sliding window/)).toBeTruthy();
  expect(within(screen.getByRole("main")).getByText(/எல்லா count-ம் positive/)).toBeTruthy();
});

test("typing works when the browser can't listen or speak", async () => {
  delete (window as any).webkitSpeechRecognition;
  (window.speechSynthesis as any).getVoices = () => [];
  render(<Interview id={p.id} />);
  expect(screen.getByText(/can't turn speech into text/)).toBeTruthy();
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
  render(<Interview id={p.id} />);
  click("Start interview");
  await screen.findByText(/The AI service is busy/);
  vi.stubGlobal("fetch", real);
  click("Try again");
  await screen.findByText(/Hello, welcome/);
});

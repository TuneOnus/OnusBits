// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangSwitch } from "@/features/learn";
import { inTrack, Lesson, spoken, trackOf, tracksOf } from "@/features/course";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

const page = {
  title: "1.1.1 Lists", stage: 1,
  en: { before: "**Words**\n\n| Word | Meaning |\n| --- | --- |\n| list | many items |\n\n```python\nxs = [1]\n```", after: null, qa: [{ q: "What is a list?", a: "Many items in order." }] },
  ta: { before: "List-ன்னா பல items.", after: null, qa: [{ q: "List-ன்னா என்ன?", a: null }] },
};

test("a lesson shows one language at a time, with tables and code to copy", () => {
  render(<><LangSwitch /><Lesson page={page} /></>);
  expect(screen.getByText("Many items in order.")).toBeTruthy();
  expect(screen.getByRole("cell", { name: "many items" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  expect(screen.queryByText("List-ன்னா என்ன?")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
  expect(screen.getByText("List-ன்னா என்ன?")).toBeTruthy();
  expect(screen.queryByText("Many items in order.")).toBeNull();
  expect(screen.getByText(/இன்னும் தமிழில்/)).toBeTruthy();
});

test("the tutor asks Google with the learner's own key, grounded in the open lesson and in the chosen language", async () => {
  const sent: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    return Response.json({ candidates: [{ content: { parts: [{ text: "A list keeps order." }] } }] });
  }));
  render(<Lesson page={page} />);
  fireEvent.click(screen.getByRole("button", { name: "Ask the tutor" }));
  fireEvent.change(screen.getByLabelText("Your Gemini API key"), { target: { value: "test-key" } });
  fireEvent.click(screen.getByRole("button", { name: "Save key" }));
  fireEvent.change(screen.getByLabelText("Ask about this lesson"), { target: { value: "Why a list?" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByText("A list keeps order.")).toBeTruthy();
  const [{ url, init }] = sent as [(typeof sent)[number]];
  expect(url.startsWith("https://generativelanguage.googleapis.com/")).toBe(true);
  expect(url).not.toContain("test-key");
  expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  const body = JSON.parse(String(init.body));
  expect(body.systemInstruction.parts[0].text).toContain("Many items in order.");
  expect(body.systemInstruction.parts[0].text).toContain("simple, clear English");
  expect(body.contents).toEqual([{ role: "user", parts: [{ text: "Why a list?" }] }]);
  fireEvent.click(screen.getByRole("button", { name: "Forget my key" }));
  expect(screen.getByLabelText("Your Gemini API key")).toBeTruthy();
  expect(localStorage.getItem("onusbits:tutor-key")).toBe('""');
});

test("a refused key is said in the chosen language, and the question is kept", async () => {
  localStorage.setItem("onusbits:tutor-key", '"bad-key"');
  localStorage.setItem("onusbits:choices", JSON.stringify({ coach: "ta", sound: true, company: "" }));
  vi.stubGlobal("fetch", vi.fn(async () => new Response('{"error":{"status":"INVALID_ARGUMENT","details":"API_KEY_INVALID"}}', { status: 400 })));
  render(<Lesson page={page} />);
  fireEvent.click(await screen.findByRole("button", { name: "Tutor-கிட்ட கேளுங்க" }));
  fireEvent.click(screen.getByRole("button", { name: "என்னை ஒரு கேள்வி கேளுங்க" }));
  expect((await screen.findByRole("alert")).textContent).toContain("key-ஐ ஏத்துக்கல");
  expect((screen.getByLabelText("இந்த lesson பத்தி கேளுங்க") as HTMLTextAreaElement).value).toBe("என்னை ஒரு கேள்வி கேளுங்க");
});

test("the test button says whether the key works, and gives Google's reason without showing the key", async () => {
  const key = "AIzaTESTKEY0123456789";
  let reply = new Response(JSON.stringify({ error: { status: "PERMISSION_DENIED", message: `Key ${key} is refused.`, details: [] } }), { status: 403 });
  const sent: RequestInit[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_: string, init: RequestInit) => (sent.push(init), reply)));
  render(<Lesson page={page} />);
  fireEvent.click(screen.getByRole("button", { name: "Ask the tutor" }));
  fireEvent.change(screen.getByLabelText("Your Gemini API key"), { target: { value: key } });
  fireEvent.click(screen.getByRole("button", { name: "Test key" }));
  const bad = await screen.findByText(/403 PERMISSION_DENIED/);
  expect(bad.textContent).toContain("Google refused this key");
  expect(bad.textContent).not.toContain(key);
  expect(localStorage.getItem("onusbits:tutor-key")).toBeNull(); // testing doesn't save
  expect(String(sent[0]!.body)).not.toContain("Many items in order."); // the lesson isn't sent for a test
  reply = Response.json({ candidates: [] });
  fireEvent.click(screen.getByRole("button", { name: "Save key" }));
  fireEvent.click(screen.getByRole("button", { name: "Test key" }));
  expect(await screen.findByText(/The key works/)).toBeTruthy();
});

test("a lesson's lab code says whether it was run, and code that wasn't is marked", () => {
  const lab = { status: "not-run" as const, reason: "package 'x' not installed", run: "python a.py", key: true, what: { en: "Prints a list.", ta: "List-ஐ print பண்ணும்." }, files: [{ name: "a.py", text: "print([1])" }], others: ["a.pdf"], output: "" };
  render(<><LangSwitch /><Lesson page={{ ...page, lab }} /></>);
  expect(screen.getByText("Not run yet")).toBeTruthy();
  expect(screen.queryByText("Run, with its output recorded")).toBeNull();
  expect(screen.getByText("print([1])")).toBeTruthy();
  expect(screen.getByText("Prints a list.")).toBeTruthy();
  expect(screen.queryByText("Output from that run")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
  expect(screen.getByText("இன்னும் ஓட்டல")).toBeTruthy();
  expect(screen.queryByText("Prints a list.")).toBeNull();
});

test("a course with tracks cuts to one track's stages, and a track without lessons is left out", () => {
  const stage = (n: number, ids: string[]) => ({ n, name: `S${n}`, hold: false, lessons: ids.map((id) => ({ id, title: id })), notes: [] });
  const course = {
    id: "c", title: "All", general: [{ id: "about", title: "About" }], stages: [stage(1, ["1-1-1"]), stage(2, ["2-1-1"]), stage(3, [])],
    tracks: [{ id: "two", title: "Two first", stages: [2, 1] }, { id: "empty", title: "Empty", stages: [3] }],
  };
  expect(tracksOf(course).map((t) => t.id)).toEqual(["two"]);
  expect(inTrack(course, course.tracks[0]!).stages.map((s) => s.n)).toEqual([2, 1]);
  expect(inTrack(course, course.tracks[0]!).general).toEqual([]);
  expect(trackOf(course, "1-1-1")?.title).toBe("Two first");
  expect(trackOf(course, "about")).toBeUndefined();
  expect(tracksOf({ ...course, tracks: undefined })).toEqual([]);
});

test("bold text may hold code with two stars in it", () => {
  const { container } = render(<Lesson page={{ ...page, en: { before: "**Q: When should you avoid `**kwargs`?** Rarely.", after: null, qa: [] } }} />);
  expect(container.querySelector("strong")!.textContent).toBe("Q: When should you avoid **kwargs?");
  expect(container.querySelector("strong code")!.textContent).toBe("**kwargs");
});

test("an answer is read aloud without its code and marks", () => {
  expect(spoken("A **queue** is `FIFO`.\n```python\nq = []\n```\nSee [docs](https://x.y).").replace(/\s+/g, " ")).toBe("A queue is FIFO. See docs.");
});

// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { brand } from "@/config/brand";
import { compare, problemWith } from "@/features/resume/honest";
import { piecesToHtml } from "@/features/resume/importFile";
import { getInterview } from "@/features/resume/interview";
import { applyEdits, linesOf } from "@/features/resume/lines";
import { questionsFrom } from "@/features/resume/questions";
import { Studio } from "@/features/resume";
import { shape } from "@/features/talk/input";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), useSearchParams: () => new URLSearchParams() }));
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

// An invented person.
const lines = [
  "Kavin Example",
  "Built a stock report in React and Node.js that 40 shop owners open every morning",
  "Fixed slow pages in the order screen by adding an index to PostgreSQL",
];
const html = `<h1>${lines[0]}</h1><ul><li><p>${lines[1]}</p></li><li><p>${lines[2]}</p></li></ul>`;
const job = "We need a React developer. You will build reports in React with PostgreSQL and Kubernetes. Kubernetes is a must.";

test("a rewritten line may not add, drop or inflate a fact", () => {
  const check = (text: string) => problemWith({ line: 1, text, why: "" }, lines);
  expect(check("Built a daily stock report for 40 shop owners with React and Node.js")).toBe("");
  expect(check("Built a stock report for 400 shop owners with React and Node.js")).toBe("a new number: 400");
  expect(check("Built a stock report for shop owners with React and Node.js")).toBe("a number went missing");
  expect(check("Built a report for 40 owners with React, Node.js and Kubernetes")).toBe("not in the resume: Kubernetes");
  expect(check("Built a stock report for 40 shop owners in React")).toBe("left out: Node.js");
  expect(check("Architected a React and Node.js report for 40 shop owners")).toBe("a bigger claim: architected");
  expect(problemWith({ line: 9, text: "x", why: "" }, lines)).toBe("no such line");
});
test("lines go in and out of the page without touching the rest", () => {
  expect(linesOf(html)).toEqual(lines);
  expect(linesOf("<h1>A</h1><ul><li>From Word</li></ul>")).toEqual(["A", "From Word"]);
  expect(applyEdits(html, [{ line: 2, text: "Made <b>orders</b> quick", why: "" }])).toContain("<li><p>Made &lt;b&gt;orders&lt;/b&gt; quick</p></li>");
});
test("the comparison names what the job wants and the resume lacks", () => {
  const { found, missing } = compare(job, lines);
  expect(found).toEqual(expect.arrayContaining(["react", "postgresql"]));
  expect(missing).toContain("kubernetes");
});
test("interview questions come from their own lines and the gaps, in a shape the server accepts", () => {
  const questions = questionsFrom(lines, job);
  expect(questions[1].ask.en).toContain(lines[1]);
  expect(questions.at(-1)!.ask.en).toContain("kubernetes");
  expect(shape.safeParse({ questions, at: 0, answers: [], answered: 0, context: "" }).success).toBe(true);
});
test("a PDF's loose text becomes a name, sections and points", () => {
  const p = (text: string, y: number, size = 10) => ({ text, x: 0, y, size });
  expect(piecesToHtml([[p("Kavin Example", 800, 20), p("EXPERIENCE", 760), p("Developer, ", 740), p("Sample Shop", 740), p("• Built a report", 720), p("that owners open", 708), p("• Fixed <slow> pages", 690)]])).toBe(
    "<h1>Kavin Example</h1><h2>EXPERIENCE</h2><p>Developer, Sample Shop</p><ul><li><p>Built a report that owners open</p></li><li><p>Fixed &lt;slow&gt; pages</p></li></ul>",
  );
});

test("on a free key nothing is sent before their yes; then changes are chosen one by one into a new version", async () => {
  const sent: any[] = [];
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (path === "/api/status") return Response.json({ access: "ai", freeTier: true });
    sent.push(JSON.parse(String(init!.body)));
    return Response.json({ edits: [
      { line: 1, text: "Built a React report that 40 shop owners open daily, on Node.js", why: "Puts React first" },
      { line: 2, text: "Sped up the order screen with a PostgreSQL index", why: "Shorter" }], missing: ["Kubernetes"], refused: 1 });
  });
  localStorage.setItem(`${brand.id}:resumes`, JSON.stringify([{ id: "a", name: "Kavin", html, at: "2026-01-01" }]));
  render(<Studio accounts />);
  fireEvent.click(await screen.findByRole("button", { name: "Kavin" }));
  fireEvent.change(await screen.findByLabelText("Paste the job description"), { target: { value: job } });
  const go = (await screen.findByRole("button", { name: "Suggest changes" })) as HTMLButtonElement;
  const consent = await screen.findByLabelText(/Google may use my resume/);
  expect(go.disabled).toBe(true);
  fireEvent.click(consent);
  fireEvent.click(go);
  await screen.findByText("Take only what is true");
  expect(sent[0]).toMatchObject({ lines, agreed: true });
  expect(screen.getByText(/1 more suggestion was thrown away/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Shorter"));
  fireEvent.change(screen.getByLabelText("Name for this version"), { target: { value: "Sample Shop" } });
  fireEvent.click(screen.getByRole("button", { name: "Save as a new version" }));
  await screen.findByRole("button", { name: "Made from Kavin" });
  const docs = JSON.parse(localStorage.getItem(`${brand.id}:resumes`)!);
  expect(docs[0].name).toBe("Sample Shop, tailored");
  expect(linesOf(docs[0].html)).toEqual([lines[0], "Built a React report that 40 shop owners open daily, on Node.js", lines[2]]);
  expect(linesOf(docs[1].html)).toEqual(lines);
  fireEvent.click(await screen.findByLabelText(/Google may use my resume/));
  await waitFor(() => fireEvent.click(screen.getByRole("button", { name: "Interview me on this" })));
  expect(getInterview()!.questions.length).toBeGreaterThan(3);
  expect(push).toHaveBeenCalledWith("/interview/resume/mine");
});

test("a failed save keeps the draft open until a successful retry", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ access: "demo" }));
  render(<Studio accounts />);
  fireEvent.click(await screen.findByText("Start from scratch"));
  const store = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
  try {
    fireEvent.change(await screen.findByLabelText("Name of this resume"), { target: { value: "Edited" } });
    fireEvent.click(screen.getByText("All resumes"));
    expect(screen.getByText(/Not saved/)).toBeTruthy();
    expect(screen.queryByText("Saved")).toBeNull();
    expect(screen.getByDisplayValue("Edited")).toBeTruthy();
  } finally {
    store.mockRestore();
  }
  fireEvent.click(screen.getByText("Retry save"));
  expect(screen.getByText("Saved")).toBeTruthy();
  fireEvent.click(screen.getByText("All resumes"));
  expect(screen.getByText("Edited")).toBeTruthy();
});

test("resume drafts and interview context stay with the active profile", async () => {
  const { setPerson } = await import("@/shared/storage");
  const { getDocs, saveDoc } = await import("@/features/resume/docs");
  const { setInterview } = await import("@/features/resume/interview");
  setPerson("sample");
  saveDoc({ id: "test", name: "Private", html, at: "2026-01-01" }, "sample");
  setInterview({ questions: [], context: "private" });
  for (const owner of ["", "other"]) {
    setPerson(owner);
    expect(getDocs(owner)).toEqual([]);
    expect(getInterview()).toBeNull();
  }
  setPerson("sample");
  expect(getDocs("sample")[0].name).toBe("Private");
  expect(getInterview()?.context).toBe("private");
});

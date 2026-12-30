// @vitest-environment jsdom
// The admin's own screens against the real API code. Only TuneOnus core's sign-in is a stand-in.
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Shell } from "@/app/Shell";
import { AiLimits } from "@/features/ai-limits";
import { ChangeLog } from "@/features/change-log";
import { CourseList, EditLesson, NewLesson } from "@/features/course";
import { Dashboard } from "@/features/dashboard";
import { HomePage, SitePage } from "@/features/home-page";
import { Payments } from "@/features/payments";
import { EditQuestion, ImportQuestions, NewQuestion, QuestionList } from "@/features/questions";
import { SessionGate, SessionProvider } from "@/features/session";
import { Settings } from "@/features/settings";
import { Users } from "@/features/users";
import { BrowserWorker } from "../../web/test/browser-worker";
import { browserFetch, PAGE, startApi, startCore, startCourse, WEB_SECRET } from "./servers";

const at = vi.hoisted(() => ({ target: {} as Record<string, unknown>, query: "", went: [] as string[] }));
vi.mock("@/config/target", () => ({ currentTarget: () => at.target }));
vi.mock("next/navigation", () => {
  const router = { push: (to: string) => at.went.push(to), replace: (to: string) => at.went.push(to) };
  return { useRouter: () => router, usePathname: () => "/", useSearchParams: () => new URLSearchParams(at.query) };
});

let core: Awaited<ReturnType<typeof startCore>>;
let api: Awaited<ReturnType<typeof startApi>>;
let courseFile: Awaited<ReturnType<typeof startCourse>>;
let browser: ReturnType<typeof browserFetch>;
beforeAll(async () => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
  core = await startCore();
  courseFile = await startCourse();
  api = await startApi(core.url, { COURSE_URL: courseFile.url });
  at.target = { env: "local", origin: PAGE, core: core.url, api: api.url, payments: "https://central.example.test/commerce" };
});
afterAll(() => { core.stop(); api.stop(); courseFile.stop(); });
beforeEach(() => {
  browser = browserFetch();
  vi.stubGlobal("fetch", browser.fetch);
  at.query = "";
  at.went = [];
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); core.commerce = null; });

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
/** The confirm button of the open dialog. */
const confirm = async (name: string) => fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name }));

async function open(page: React.ReactNode, who = "owner") {
  browser.jar.clear(); // or the last person would still be signed in
  render(<SessionProvider><SessionGate><Shell>{page}</Shell></SessionGate></SessionProvider>);
  await screen.findByRole("heading", { name: "Sign in" });
  type("Email", `${who}@example.test`);
  type("Password", "right password");
  press("Sign in");
  if (who === "owner") {
    fireEvent.change(await screen.findByLabelText(/6-digit code/), { target: { value: "123456" } });
    press("Sign in");
  }
}
/** What a learner's app gets: only the web server may ask, as in production. */
const learner = (kind: string, id: string) => browser.real(`${api.url}/questions/${kind}/${id}`, { headers: { "x-onusbits-web": WEB_SECRET } });
const seed = (kind: string) => JSON.parse(readFileSync(`../../services/api/seed/${kind}.json`, "utf8")) as Record<string, unknown>[];

test("a superadmin signs in with the two-step code and sees the server's real numbers", async () => {
  await open(<Dashboard />);
  const table = await screen.findByRole("table", { name: "Questions by kind" });
  const total = ["coding", "low-level-design", "system-design", "tech-talk", "behavioral", "ai-build", "code-review", "quick-coding", "resume"].map((k) => seed(k).length);
  expect(within(table).getAllByRole("row").slice(1).map((r) => Number(r.lastElementChild!.textContent))).toEqual(total);
  const sum = total.reduce((a, b) => a + b, 0);
  await waitFor(() => expect(screen.getByLabelText("Now").textContent).toBe(`Published questions${sum}of ${sum}Drafts0Hidden0Accounts00 blockedAI calls today0Daily limit not known yet`));
  expect(screen.getByText("Test Owner")).toBeTruthy();
  // The token goes in a header, the cookie to core only, and neither into an address or the browser's storage.
  const toApi = browser.calls.filter((c) => c.url.startsWith(api.url));
  expect(toApi.length).toBeGreaterThan(2);
  for (const c of toApi) expect([c.headers.authorization?.startsWith("Bearer token"), c.headers.cookie]).toEqual([true, undefined]);
  for (const c of browser.calls) expect(c.url).not.toMatch(/token|password/);
  expect(localStorage.length + sessionStorage.length).toBe(0);
});

test("a wrong password says so", async () => {
  render(<SessionProvider><SessionGate><p>secret</p></SessionGate></SessionProvider>);
  await screen.findByRole("heading", { name: "Sign in" });
  type("Email", "owner@example.test");
  type("Password", "wrong");
  press("Sign in");
  await screen.findByText("Invalid credentials");
  expect(screen.queryByText("secret")).toBeNull();
});

test("the API decides who gets in: staff of another product are refused, an OnusBits editor is not", async () => {
  await open(<Dashboard />, "other");
  await screen.findByRole("heading", { name: "No access to OnusBits" });
  expect(screen.queryByRole("table")).toBeNull();
  expect(browser.calls.filter((c) => c.url.startsWith(api.url)).map((c) => c.url)).toEqual([`${api.url}/admin/ai-limits`]);
  press("Sign out");
  await confirm("Sign out");
  await screen.findByText("You are signed out.");
  cleanup();
  await open(<Dashboard />, "editor");
  await screen.findByRole("table", { name: "Questions by kind" });
});

test("a new question: checked here, saved as a draft, published for learners, then hidden", async () => {
  await open(<NewQuestion kind="behavioral" />);
  await screen.findByRole("heading", { name: "New question: Behavioral" });
  press("Save as a draft");
  await screen.findByText(/Correct these first/);
  expect(browser.calls.some((c) => c.method === "POST" && c.url.startsWith(api.url))).toBe(false);
  type("ID", "test-story");
  type("Title", "A test story");
  type("About", "Only for this test");
  type("Group", "Tests");
  type("Questions asked in one round", "1");
  type("Skill", "Testing");
  type("English", "Tell me about a test.");
  type("Points 1", "Says what was tested");
  for (const tamil of screen.getAllByLabelText("Tamil")) fireEvent.change(tamil, { target: { value: "சோதனை" } });
  expect(screen.queryByText(/Correct/)).toBeNull();
  press("Save as a draft");
  await waitFor(() => expect(at.went).toEqual(["/questions?kind=behavioral&done=added"]));
  expect((await learner("behavioral", "test-story")).status).toBe(404);

  cleanup();
  await open(<EditQuestion kind="behavioral" id="test-story" />);
  fireEvent.click(await screen.findByRole("button", { name: "Publish: A test story" }));
  expect((await learner("behavioral", "test-story")).status).toBe(404); // nothing happens before the confirmation
  await confirm("Publish");
  await screen.findByText("“A test story” is published.");
  expect(await (await learner("behavioral", "test-story")).json()).toMatchObject({ title: "A test story", count: 1, pool: [{ skill: "Testing", ta: "சோதனை" }] });

  // A change to a published question asks first, and learners get it.
  type("Title", "A better story");
  expect(button("Hide: A test story")).toHaveProperty("disabled", true);
  press("Save");
  await confirm("Save");
  await screen.findByRole("heading", { name: /A better story/ });
  expect(await (await learner("behavioral", "test-story")).json()).toMatchObject({ title: "A better story" });

  fireEvent.click(await screen.findByRole("button", { name: "Hide: A better story" }));
  await confirm("Hide");
  await screen.findByText("“A better story” is hidden.");
  expect((await learner("behavioral", "test-story")).status).toBe(404);
});

test("two people edit one question: the second is told, keeps the text, and can open the latest", async () => {
  await open(<EditQuestion kind="coding" id="context-window" />);
  const title = await screen.findByLabelText("Title");
  const before = (title as HTMLTextAreaElement).value;
  type("Title", "Mine");
  // Someone else saves first, through the same API.
  const [token] = [...core.tokens.keys()].slice(-1);
  const at1 = `${api.url}/admin/questions/coding/context-window`;
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const { question, version } = await (await browser.real(at1, { headers })).json();
  expect((await browser.real(at1, { method: "PUT", headers, body: JSON.stringify({ version, question: { ...question, title: "Theirs" } }) })).status).toBe(200);
  press("Save");
  await confirm("Save");
  await screen.findByText(/Someone else changed this question/);
  expect((screen.getByLabelText("Title") as HTMLTextAreaElement).value).toBe("Mine");
  press("Open the latest version");
  await confirm("Open it");
  await waitFor(() => expect((screen.getByLabelText("Title") as HTMLTextAreaElement).value).toBe("Theirs"));
  type("Title", before);
  press("Save");
  await confirm("Save");
  await screen.findByText("Saved.");
});

test("each kind opens in the form, as JSON and as a preview, without a change to save", async () => {
  for (const kind of ["coding", "low-level-design", "system-design", "tech-talk", "behavioral", "ai-build", "code-review", "quick-coding", "resume"]) {
    const [q] = seed(kind);
    await open(<EditQuestion kind={kind} id={String(q.id)} />);
    await screen.findByLabelText("Title");
    press("JSON");
    expect(JSON.parse((screen.getByLabelText("The whole question") as HTMLTextAreaElement).value)).toEqual(q);
    press("Preview");
    expect(screen.getAllByText(String(q.title)).length).toBeGreaterThan(1);
    expect(screen.queryByText("Empty")).toBeNull();
    press("Form");
    expect(button("Save")).toHaveProperty("disabled", true);
    cleanup();
  }
});

test("the Tamil of a hint: written in the form, sent to learners, and left out when it is empty", async () => {
  const [q] = seed("low-level-design");
  const read = async () => (await learner("low-level-design", String(q.id))).json();
  const save = async () => { press("Save"); await confirm("Save"); await screen.findByText("Saved."); };
  await open(<EditQuestion kind="low-level-design" id={String(q.id)} />);
  await screen.findByLabelText("Title");
  const hints = () => within(screen.getByRole("group", { name: "Hints in Tamil", hidden: true })).getAllByRole("textbox", { hidden: true });
  for (const h of hints()) fireEvent.change(h, { target: { value: "" } });
  await save();
  expect((await read()).hintsTa).toBeUndefined();
  fireEvent.change(hints()[0], { target: { value: "புது hint" } });
  press("Save");
  await screen.findByText(/Correct these first/); // all three, or none
  hints().slice(1).forEach((h, i) => fireEvent.change(h, { target: { value: (q.hintsTa as string[])[i + 1] } }));
  await save();
  expect((await read()).hintsTa).toEqual(["புது hint", ...(q.hintsTa as string[]).slice(1)]);

  cleanup();
  const [d] = seed("system-design") as { id: string; checks: { ta: string }[] }[];
  await open(<EditQuestion kind="system-design" id={d.id} />);
  await screen.findByLabelText("Title");
  const first = screen.getByDisplayValue(d.checks[0].ta);
  fireEvent.change(first, { target: { value: "" } });
  await save();
  expect((await (await learner("system-design", d.id)).json()).checks.filter((c: object) => !("ta" in c))).toHaveLength(1);
});

test("quick coding: a new one is added in the form, and only the phones' list has it", async () => {
  await open(<NewQuestion kind="quick-coding" />);
  await screen.findByText(/Only in the mobile app/);
  type("ID", "last-item");
  type("Title", "The last item");
  type("About", "Predict the output in Python");
  for (const en of screen.getAllByLabelText("English")) fireEvent.change(en, { target: { value: "What does this print?" } });
  for (const ta of screen.getAllByLabelText("Tamil")) fireEvent.change(ta, { target: { value: "என்ன வரும்?" } });
  type("Code", "print([1, 2, 3][-1])");
  ["1", "2", "3", "3"].forEach((v, i) => type(`Choices ${i + 1}`, v));
  type("Solution 1", "2");
  press("Save as a draft");
  await screen.findAllByText(/Two choices are the same/);
  type("Choices 4", "Error");
  press("Save as a draft");
  await waitFor(() => expect(at.went).toEqual(["/questions?kind=quick-coding&done=added"]));
  cleanup();
  await open(<EditQuestion kind="quick-coding" id="last-item" />);
  fireEvent.click(await screen.findByRole("button", { name: "Publish: The last item" }));
  await confirm("Publish");
  await screen.findByText(/is published/);
  const { questions } = await (await learner("all", "")).json();
  expect(questions.at(-1).kind + questions.find((q: { id: string }) => q.id === "last-item").solution).toBe("tech-talk2");
});

test("code tests: solutions pass, a wrong one is named, and code with a mistake must fail a test", async () => {
  vi.stubGlobal("Worker", BrowserWorker);
  const results = () => within(screen.getByRole("region", { name: "Code tests" })).findAllByRole("listitem", undefined, { timeout: 25_000 }).then((all) => all.map((x) => x.textContent));
  const [q] = seed("coding") as { id: string; tests: object[]; solution: { javascript: string } }[];
  await open(<EditQuestion kind="coding" id={q.id} />);
  fireEvent.click(await screen.findByRole("button", { name: "Run the tests" }));
  const all = `${q.tests.length} of ${q.tests.length} tests passed`;
  expect(await results()).toEqual([`OK Python solution: ${all}`, `OK JavaScript solution: ${all}`]);
  fireEvent.change(screen.getAllByLabelText("Javascript").at(-1)!, { target: { value: "function nothing() {}" } });
  await screen.findByText(/changed after this run/);
  cleanup();

  const [r] = seed("code-review") as { id: string; tests: object[]; code: string; solution: string }[];
  await open(<EditQuestion kind="code-review" id={r.id} />);
  fireEvent.click(await screen.findByRole("button", { name: "Run the tests" }));
  const [good, planted] = await results();
  expect(good).toMatch(/^OK Solution/);
  expect(planted).toMatch(/^OK Code with the mistakes: .*a test finds the mistake$/);
  fireEvent.change(screen.getByLabelText("Code"), { target: { value: r.solution } });
  fireEvent.change(screen.getByLabelText("Solution"), { target: { value: r.code } });
  press("Run the tests");
  await waitFor(async () => expect((await results())[0]).toMatch(/^Problem Solution: .*Test \d+/), { timeout: 25_000 });
  expect((await results())[1]).toMatch(/No test finds the mistake/);
}, 90_000);

test("a draft nobody saw can be deleted, a published one can not, and the log says who did what", async () => {
  await open(<ImportQuestions kind="tech-talk" />);
  await screen.findByLabelText("Questions");
  type("Questions", JSON.stringify({ ...seed("tech-talk")[0], id: "to-delete", title: "To delete" }));
  press("Check the list");
  fireEvent.click(await screen.findByRole("button", { name: "Add 1 as a draft" }));
  await waitFor(() => expect(at.went).toHaveLength(1));
  cleanup();
  await open(<EditQuestion kind="tech-talk" id={String(seed("tech-talk")[1].id)} />);
  await screen.findByLabelText("Title");
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  cleanup();
  await open(<EditQuestion kind="tech-talk" id="to-delete" />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  await confirm("Delete");
  await waitFor(() => expect(at.went.at(-1)).toBe("/questions?kind=tech-talk&done=deleted"));
  cleanup();
  await open(<ChangeLog />);
  const rows = within(await screen.findByRole("table", { name: "Changes" })).getAllByRole("row").slice(1).map((r) => [...r.children].slice(1).map((c) => c.textContent).join(" | "));
  expect(rows.slice(0, 2)).toEqual(["Test Owner | Deleted | Tech talk: to-delete (To delete)", "Test Owner | Added | Tech talk: to-delete"]);
});

test("home page: words change on the website, wrong ones are marked, and a stale page is told", async () => {
  const words = async () => (await browser.real(`${api.url}/pages/home`, { headers: { "x-onusbits-web": WEB_SECRET } })).json();
  const before = await words();
  await open(<HomePage />);
  await screen.findByLabelText("Question it opens");
  expect(button("Save")).toHaveProperty("disabled", true);
  type("Heading, first line", "");
  type("Question it opens", "coding/merge-chunks");
  press("Save");
  await screen.findByText(/One field needs a correction/);
  expect(screen.getByLabelText("Heading, first line").getAttribute("aria-invalid")).toBe("true");
  type("Heading, first line", "Learn more.");
  press("Remove Behavioral");
  press("Move AI build up");
  press("Add a question");
  const group = within(screen.getByRole("group", { name: "Question 4" }));
  fireEvent.change(group.getByLabelText("Question"), { target: { value: "Is it free?" } });
  fireEvent.change(group.getByLabelText("Answer"), { target: { value: "See [this](https://evil.example)." } });
  press("Save");
  await screen.findByText(/A link goes to a page of the app/);
  fireEvent.change(group.getByLabelText("Answer"), { target: { value: "Yes. Start [here](/practice)." } });
  press("Save");
  await screen.findByText(/within a minute/);
  expect(await words()).toEqual(before); // nothing happens before the confirmation
  await confirm("Save");
  await screen.findByText(/^Saved\. People see it/);
  const now = await words();
  expect([now.hero.title, now.challenge.kind, now.challenge.id, now.faq.items.length, now.paths.items.map((p: { kind: string }) => p.kind)]).toEqual(
    ["Learn more.", "coding", "merge-chunks", 4, ["ai-build", "coding", "system-design", "tech-talk", "low-level-design", "code-review", "resume"]]);

  // Someone else saves first.
  type("Heading, first line", "Mine");
  const [token] = [...core.tokens.keys()].slice(-1);
  const put = await browser.real(`${api.url}/admin/pages/home`, { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ version: 2, body: before }) });
  expect(put.status).toBe(200);
  press("Save");
  await confirm("Save");
  await screen.findByText(/Someone else changed the home page/);
  expect((screen.getByLabelText("Heading, first line") as HTMLInputElement).value).toBe("Mine");
  press("Open the latest version");
  await confirm("Open it");
  await waitFor(() => expect((screen.getByLabelText("Heading, first line") as HTMLInputElement).value).toBe(before.hero.title));
});

test("import: problems are named and nothing is saved; then all are added as drafts", async () => {
  await open(<ImportQuestions kind="coding" />);
  const [a, b] = seed("coding");
  const list = [{ ...a, id: "import-a" }, { ...b, id: "import-b" }];
  await screen.findByLabelText("Questions");
  type("Questions", "[{]");
  press("Check the list");
  await screen.findByText(/not valid JSON/);
  type("Questions", JSON.stringify([a, { ...list[1], tests: [] }, list[0], list[0]]));
  press("Check the list");
  await screen.findByText(/3 questions have something to correct/);
  screen.getByText("ID: Already used by another question of this kind");
  expect(screen.getAllByText(/^Tests: /).length).toBeGreaterThan(0);
  screen.getByText("ID: Used twice in this list");
  type("Questions", JSON.stringify(list));
  press("Check the list");
  fireEvent.click(await screen.findByRole("button", { name: "Add 2 as drafts" }));
  await waitFor(() => expect(at.went).toEqual(["/questions?kind=coding&status=draft&done=imported"]));
  expect((await learner("coding", "import-a")).status).toBe(404);
  cleanup();
  at.query = "kind=coding&status=draft";
  await open(<QuestionList />);
  await screen.findByText(/^2 of \d+ questions$/);
  // From the list too, publishing warns that code was not run.
  fireEvent.click(screen.getByRole("button", { name: `Publish: ${a.title}` }));
  await screen.findByText(/was not tested/);
  await confirm("Publish");
  await screen.findByText(`“${a.title}” is published.`);
  expect((await learner("coding", "import-a")).status).toBe(200);
});

test("users: search, block and unblock, and nothing private is shown", async () => {
  const web = { "content-type": "application/json", "x-onusbits-web": WEB_SECRET };
  const account = (action: string, body: object) => browser.real(`${api.url}/account/${action}`, { method: "POST", headers: web, body: JSON.stringify(body) });
  for (const username of ["kavin_test", "meena_test"]) expect((await account("register", { username, password: "a long enough one" })).status).toBe(201);
  await open(<Users />);
  await screen.findByText("2 accounts, 0 blocked");
  type("Username", "Kavin");
  press("Search");
  await screen.findByText(/^1 account with/);
  expect(screen.queryByText("meena_test")).toBeNull();
  expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Username", "Joined", "Finished rounds", "AI calls today", "Status", "Action"]);
  press("Block kavin_test");
  await confirm("Cancel");
  expect((await account("login", { username: "kavin_test", password: "a long enough one" })).status).toBe(200);
  press("Block kavin_test");
  await confirm("Block");
  await screen.findByText("kavin_test is blocked.");
  type("Username", "");
  press("Search");
  await screen.findByText("2 accounts, 1 blocked");
  fireEvent.click(screen.getByLabelText("Only blocked"));
  await screen.findByText("1 account, all blocked");
  expect(screen.queryByText("meena_test")).toBeNull();
  expect((await account("login", { username: "kavin_test", password: "a long enough one" })).status).toBe(403);
  fireEvent.click(await screen.findByRole("button", { name: "Unblock kavin_test" }));
  await confirm("Unblock");
  await screen.findByText("kavin_test is not blocked any more.");
  expect((await account("login", { username: "kavin_test", password: "a long enough one" })).status).toBe(200);
});

test("AI limits: wrong numbers are refused, 0 turns the AI off for the app, and a stale page is told", async () => {
  // No AI company is called: this is the question the app asks before it would call one.
  const mayCall = async () => (await browser.real(`${api.url}/ai/use`, { method: "POST", headers: { "content-type": "application/json", "x-onusbits-web": WEB_SECRET }, body: '{"appCallsPerDay":5}' })).json();
  expect(await mayCall()).toEqual({ allowed: true });
  await open(<AiLimits />);
  await screen.findByRole("heading", { name: "Change the limits" });
  expect(screen.getByLabelText("AI usage").textContent).toContain("Calls today1Daily limit5The app's own setting");
  for (const wrong of ["-1", "1.5", "1000001", "many"]) {
    type(/whole app/, wrong);
    expect(button("Save limits")).toHaveProperty("disabled", true);
  }
  type(/whole app/, "0");
  press("Save limits");
  await screen.findByRole("heading", { name: "Turn the AI off?" });
  expect(await mayCall()).toEqual({ allowed: true });
  await confirm("Save limits");
  await screen.findByText(/^Limits saved/);
  await screen.findByText("The AI is off: a limit is 0.");
  expect(await mayCall()).toEqual({ allowed: false, reason: "day" });
  expect(within(screen.getByRole("table", { name: "AI calls today by person" })).getByText("Without an account, from 1 address")).toBeTruthy();
  expect(within(screen.getByRole("table", { name: "AI calls by day" })).getAllByRole("row")).toHaveLength(2);

  type(/whole app/, "20");
  type(/one person/, "2");
  const [token] = [...core.tokens.keys()].slice(-1);
  await browser.real(`${api.url}/admin/ai-limits`, { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: '{"version":2,"callsPerDay":7,"callsPerPerson":null}' });
  press("Save limits");
  await confirm("Save limits");
  await screen.findByText(/Someone else changed the limits/);
  press("Show the latest limits");
  await waitFor(() => expect((screen.getByLabelText(/whole app/) as HTMLInputElement).value).toBe("7"));
});

test("payments: unavailable where OnusBuy is off, real figures where it is on, and nothing to press", async () => {
  await open(<Payments />);
  await screen.findByText(/not switched on for this server/);
  core.commerce = [{ product: "skillonus", orders: 9, captured: 9, requests: 0, unresolved: 0, refunded: 0 }, { product: "onusbits", orders: 3, captured: 2, requests: 1, unresolved: 0, refunded: 100 }];
  cleanup();
  await open(<Payments />);
  await waitFor(() => expect(screen.getByLabelText("OnusBits orders in OnusBuy").textContent).toBe("Orders3Paid2Refund requests1To look into0Refunded₹1.00"));
  expect(within(screen.getByRole("main")).queryAllByRole("button")).toEqual([]);
  cleanup();
  await open(<Payments />, "editor");
  await screen.findByText("Only a TuneOnus superadmin may see OnusBuy orders.");
});

test("settings: the servers, the role core reports, and a real check of both", async () => {
  await open(<Settings />);
  await waitFor(() => expect(screen.getAllByText(/^Working, \d+ ms$/)).toHaveLength(3));
  const text = screen.getByRole("main").textContent;
  for (const part of [core.url, api.url, "superadmin", "Two-step sign-inOn"]) expect(text).toContain(part);
});

test("an expired session: a new token is fetched quietly; when that fails, the same page waits behind a sign-in", async () => {
  await open(<Users />);
  await screen.findByText(/accounts?, \d+ blocked$/);
  core.tokens.clear(); // the short token has run out, the cookie is still good
  type("Username", "nobody");
  press("Search");
  await waitFor(() => expect(browser.calls.filter((c) => c.url.endsWith("/auth/refresh")).length).toBeGreaterThan(1));
  await screen.findByText(/^0 accounts with/);
  type("Username", "typed before");
  core.tokens.clear();
  core.cookies.clear();
  press("Search");
  const dialog = await screen.findByRole("dialog", { name: "Your session has ended" });
  fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "owner@example.test" } });
  fireEvent.change(within(dialog).getByLabelText("Password"), { target: { value: "right password" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Sign in" }));
  fireEvent.change(await within(dialog).findByLabelText(/6-digit/), { target: { value: "123456" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Sign in" }));
  await waitFor(() => expect(screen.queryByText("Your session has ended")).toBeNull());
  expect((screen.getByLabelText("Username") as HTMLInputElement).value).toBe("typed before");
});

test("signing out while core is down clears everything here, and is finished on the next visit", async () => {
  await open(<Users />);
  await screen.findByText(/accounts?, \d+ blocked$/);
  core.down = true;
  press("Sign out");
  await confirm("Sign out");
  await screen.findByText(/session may still be open there/);
  expect(screen.queryByText("Test Owner")).toBeNull();
  expect(browser.jar.size).toBe(1); // the cookie is still there, so a reload could have signed in again
  cleanup();
  core.down = false;
  render(<SessionProvider><SessionGate><p>secret</p></SessionGate></SessionProvider>);
  await screen.findByRole("heading", { name: "Sign in" });
  expect([browser.jar.size, localStorage.length, core.cookies.size]).toEqual([0, 0, expect.any(Number)]);
  expect(screen.queryByText("secret")).toBeNull();
});

test("a server that does not answer: said, with a way to try again", async () => {
  await open(<Dashboard />);
  await waitFor(() => expect(button("Refresh")).toHaveProperty("disabled", false));
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => (url.includes("/admin/users") ? Promise.reject(new TypeError("offline")) : browser.fetch(url, init)));
  press("Refresh");
  await screen.findByText(/The OnusBits server did not answer/);
  screen.getByRole("table", { name: "Questions by kind" }); // the other parts stay
  vi.stubGlobal("fetch", browser.fetch);
  press("Try again");
  await waitFor(() => expect(screen.queryByText(/did not answer/)).toBeNull());
});

/** What the website gets for a page. */
const words = async (name: string) => {
  const res = await browser.real(`${api.url}/pages/${name}`);
  return { status: res.status, body: (await res.json()) as { title?: string; en?: { before: string }; stages?: { lessons: { title: string }[] }[] } };
};
const titles = async () => (await words("course")).body.stages![0]!.lessons.map((l) => l.title);

test("a lesson is changed as a draft, then published; lessons are put in order and hidden", async () => {
  await open(<EditLesson id="1-1-1" />);
  await screen.findByRole("form", { name: "Lesson editor" });
  type("Title", "First, my way");
  type(/^LessonMarkdown/, "My words.");
  press("Add file");
  type("File name", "a.py");
  type("Code", "print(1)");
  press("Save draft");
  await screen.findByText("Draft saved. Publish it when it is ready.");
  expect((await words("course-1-1-1")).body.en!.before).toBe("About First.");
  press("Publish");
  await confirm("Publish");
  await screen.findByText("Published.");
  expect((await words("course-1-1-1")).body.en!.before).toBe("My words.");
  expect(await titles()).toEqual(["First, my way", "Second"]);
});

test("the course list shows each lesson's state, saves a new order and hides", async () => {
  await open(<CourseList />);
  await screen.findByRole("table", { name: "Lessons of stage 1" });
  expect(screen.getByText("Changed here")).toBeTruthy();
  press("Move up: Second");
  press("Save order");
  await confirm("Save");
  await screen.findByText("The new order is saved.");
  expect(await titles()).toEqual(["Second", "First, my way"]);
  press("Hide: Second");
  await confirm("Hide");
  await screen.findByText("“Second” is hidden.");
  expect(await titles()).toEqual(["First, my way"]);
  expect((await words("course-1-1-2")).status).toBe(404);
  press("Show: Second");
  await screen.findByText("“Second” is shown again.");
  expect(await titles()).toEqual(["Second", "First, my way"]);
});

test("a new lesson needs a title, and is not on the website until it is published", async () => {
  await open(<NewLesson stage={1} />);
  await screen.findByRole("form", { name: "Lesson editor" });
  press("Save draft");
  await screen.findByText("Not saved. Correct these first.");
  type("Title", "Brand new");
  type(/^LessonMarkdown/, "Fresh.");
  press("Save draft");
  await waitFor(() => expect(at.went.at(-1)).toMatch(/^\/course\/a-1-/));
  expect(await titles()).not.toContain("Brand new");
});

test("a new course and stage are added from the course screen", async () => {
  await open(<CourseList />);
  fireEvent.click(await screen.findByText("Courses and stages"));
  type("New course name", "Data Science");
  press("Add course");
  press("Add stage");
  const added = screen.getByDisplayValue("Data Science").closest("fieldset")!;
  fireEvent.click(within(added).getByLabelText(/New stage/));
  press("Save courses");
  await confirm("Save");
  await screen.findByText("Courses and stages are saved.");
  expect(await screen.findByText("Courses and stages")).toBeTruthy();
  // The new stage is listed, ready for its first lesson.
  expect(screen.getByRole("link", { name: "New lesson in stage 2", hidden: true })).toBeTruthy();
});

test("the words of the Practice and Interview pages are changed", async () => {
  await open(<SitePage />);
  await screen.findByRole("form", { name: "Practice pages" });
  fireEvent.change(screen.getAllByLabelText("Heading")[0]!, { target: { value: "Interview practice" } });
  press("Move AI build up");
  press("Save");
  await confirm("Save");
  await screen.findByText("Saved. People see it on the website within a minute.");
  const res = await browser.real(`${api.url}/pages/site`);
  const site = (await res.json()) as { interview: { title: string }; rounds: { kind: string }[] };
  expect([site.interview.title, site.rounds[0]!.kind]).toEqual(["Interview practice", "ai-build"]);
});

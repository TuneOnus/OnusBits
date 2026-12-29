// Turns a Markdown export of the handbook into the course the website reads.
// Neither the handbook nor what comes out of this is kept in the repository.
//   node scripts/handbook.mjs <handbook.md> <words-folder> <course.json>
// In <words-folder>, all optional: redact.json ([[from, to], ...]), questions.ta.txt (one Tamil question per
// English one, in order) and <lesson>.md, the other language of one lesson (=== before, === answers, === after).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [source, words, out] = process.argv.slice(2);
if (!out) throw new Error("Use: node scripts/handbook.mjs <handbook.md> <words-folder> <course.json>");
const read = (name) => (existsSync(path.join(words, name)) ? readFileSync(path.join(words, name), "utf8") : "");

let text = readFileSync(source, "utf8");
for (const [from, to] of JSON.parse(read("redact.json") || "[]")) text = text.replaceAll(from, to);
text = text
  .replace(/^.*@[A-Z][^\n]*\n/m, "") // the date and author line under the title
  .replace(/\[([^\]]+)\]\(https:\/\/claude\.ai\/[^)]*\)/g, "$1 (private doc)")
  .replace(/https:\/\/claude\.ai\/\S+/g, "(private doc)")
  .replace(/\/(media|home\/(?!ravi)|Users)\/[^\s)]+/g, "<project folder>");

// A prompt pasted by mistake into the middle of a lesson's first heading gets a page of its own.
let pasted = "";
text = text.replace(/\*\*1\. Enna, edhuk\*\*(Project folder:[\s\S]*?)\*\*ku\?\*\*/, (_, prompt) => {
  pasted = prompt.trim();
  return "**1. Enna, edhukku?**";
});

const unescape = (s) => s.replace(/\\([_*[\]|.+#!()>~`-])/g, "$1");
const plain = (s) => unescape(s).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*|`/g, "").trim();
const inCode = () => { let open = false; return (line) => (line.startsWith("```") ? ((open = !open), true) : open); };

const blocks = [];
const fenced = inCode();
for (const line of text.split("\n")) {
  if (!fenced(line) && /^#{2,3} /.test(line)) blocks.push({ level: line.indexOf(" "), title: plain(line.replace(/^#+ /, "")), lines: [] });
  else blocks.at(-1)?.lines.push(line);
}

function split(lines) {
  const code = inCode();
  const flags = lines.map((l) => code(l));
  const find = (rx) => lines.findIndex((l, i) => !flags[i] && rx.test(l));
  const start = find(/^\*\*8\. Interview Q&A/);
  if (start < 0) return { before: lines.join("\n"), qa: [], after: "" };
  const english = find(/^\*\*9\. English Corner/);
  const end = english > start ? english : lines.length;
  const qa = [], lead = [];
  let now = null;
  for (let i = start + 1; i < end; i++) {
    const line = lines[i];
    const q = !flags[i] && line.match(/^(?:[-*] )?(?:\*\*)?Q\d*[.:)](?:\*\*)? *(.*)$/);
    const short = !flags[i] && line.match(/^(?:\d\. )?(?:\*\*)?30[- ]second answer(.*)$/);
    if (q) {
      const rest = q[1];
      const cut = rest.includes("**") ? rest.indexOf("**") : rest.includes("?") ? rest.indexOf("?") + 1 : rest.includes(". ") ? rest.indexOf(". ") + 1 : rest.length;
      now = { q: plain(rest.slice(0, cut)), a: [rest.slice(cut).replace(/^\*\*/, "").replace(/^\s*(A:|:|-)?\s*/, "")] };
      qa.push(now);
    } else if (short) {
      const rest = short[1].replace(/^:?\*\*/, "");
      const ask = rest.match(/^:?\s*["“](.+?)["”][:.]?\s*(?:\*\*)?(.*)$/);
      now = { q: ask ? plain(ask[1]) : "", short: true, a: [(ask ? ask[2] : rest).replace(/^\s*:\s*/, "").replace(/\*\*\s*/, "")] };
      qa.push(now);
    } else if (now) now.a.push(line);
    else lead.push(line);
  }
  return {
    before: [...lines.slice(0, start), ...lead].join("\n"),
    qa: qa.map((x) => ({ ...x, a: x.a.join("\n").trim() })),
    after: lines.slice(end).join("\n"),
  };
}

/** A lesson's other language. `@code3` on a line stands for the third code block of the original. */
function other(num, original) {
  const file = read(`${num}.md`);
  if (!file) return null;
  const codes = original.match(/^```[\s\S]*?^```$/gm) ?? [];
  const part = (name) => (file.split(new RegExp(`^=== ${name}$`, "m"))[1]?.split(/^=== /m)[0] ?? "").trim()
    .replace(/^@code(\d+)$/gm, (_, n) => codes[n - 1] ?? "");
  return { before: part("before"), answers: part("answers").split(/^@@$/m).map((s) => s.trim()), after: part("after") };
}

const questions = read("questions.ta.txt").split("\n").filter(Boolean);
let asked = 0;
const stageNames = { 1: "Programming", 2: "AI/ML foundation", 3: "Generative AI", 4: "LLM application engineering", 5: "RAG", 6: "AI agents", 7: "Agent orchestration" };
const stages = Object.entries(stageNames).map(([n, name]) => ({ n: Number(n), name, hold: n === "2", lessons: [], notes: [] }));
const general = [], pages = {};
let stage = 0;

const add = (list, id, page) => {
  if (pages[id]) throw new Error(`Two pages are called ${id}`);
  pages[id] = page;
  list.push({ id, title: page.title });
};

for (const block of blocks) {
  const body = block.lines.join("\n").trim();
  const lesson = block.title.match(/^(\d)\.(\d+)\.(\d+) (.*)$/);
  const real = lesson && !/^(Add-on|Doubt)/.test(lesson[4]);
  const top = block.title.match(/^(?:Stage )?0(\d)\b/);
  if (block.level === 2 && top) stage = Number(top[1]);
  else if (block.level === 2) stage = 0;
  const own = lesson ? Number(lesson[1]) : Number(block.title.match(/^Stage 0(\d)/)?.[1] ?? stage);
  const id = lesson && real ? lesson.slice(1, 4).join("-")
    : (own ? `s${own}-` : "") + block.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
  if (!body) continue;
  if (!real) {
    add(own ? stages[own - 1].notes : general, id, { title: block.title, stage: own, ta: { before: body, qa: [], after: "" }, en: null });
    continue;
  }
  const num = lesson.slice(1, 4).join(".");
  const src = split(block.lines);
  const made = other(num, body);
  const ta = src.qa.map((x) => (x.short ? `${lesson[4]} பத்தி 30 வினாடியில சொல்லுங்க.` : questions[asked++] ?? ""));
  add(stages[own - 1].lessons, id, {
    title: `${num} ${lesson[4]}`,
    stage: own,
    en: {
      before: made?.before || null,
      qa: src.qa.map((x) => ({ q: x.q || `Explain ${lesson[4]} in 30 seconds.`, a: x.a, short: x.short })),
      after: made?.after || null,
    },
    ta: {
      before: src.before.trim(),
      qa: src.qa.map((x, i) => ({ q: ta[i] || x.q, a: made?.answers[i] || null, short: x.short })),
      after: src.after.trim(),
    },
  });
}

if (pasted) add(stages[4].notes, "s5-run-and-verify-prompt", { title: "Stage 05: run and verify prompt", stage: 5, en: null, ta: { before: "```text\n" + pasted.replace(/\\([_.[\]])/g, "$1") + "\n```", qa: [], after: "" } });
if (questions.length && asked !== questions.length) throw new Error(`${questions.length} Tamil questions, ${asked} English ones`);

writeFileSync(out, JSON.stringify({ id: "ai-engineering", title: "AI Engineering", stages: stages.filter((s) => s.lessons.length || s.notes.length), general, pages }));
const lessons = Object.values(pages).filter((p) => p.en);
console.log({
  lessons: lessons.length,
  notes: Object.keys(pages).length - lessons.length,
  questions: lessons.reduce((n, p) => n + p.en.qa.length, 0),
  englishExplanations: lessons.filter((p) => p.en.before).length,
  tamilAnswered: lessons.reduce((n, p) => n + p.ta.qa.filter((q) => q.a).length, 0),
  emptyAnswers: lessons.flatMap((p) => p.en.qa.filter((q) => !q.a).map(() => p.title)),
});

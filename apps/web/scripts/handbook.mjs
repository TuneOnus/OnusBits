// Turns a Markdown export of the handbook into the course the website reads.
// Neither the handbook nor what comes out of this is kept in the repository.
//   node scripts/handbook.mjs <handbook.md> <words-folder> <course.json> [lab-code-folder] [added-topics-folder]
// The lab code folder is the code repository, with its manifest.json.
// The added topics folder holds lessons the handbook doesn't have, one <number>.md each, and their own manifest.json.
// In <words-folder>, all optional: redact.json ([[from, to], ...]), questions.ta.txt (one Tamil question per
// English one, in order) and <lesson>.md, the other language of one lesson (=== before, === answers, === after).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const [source, words, out, labs, added] = process.argv.slice(2);
if (!out) throw new Error("Use: node scripts/handbook.mjs <handbook.md> <words-folder> <course.json> [lab-code-folder]");
const read = (name) => (existsSync(path.join(words, name)) ? readFileSync(path.join(words, name), "utf8") : "");

let text = readFileSync(source, "utf8");
const redact = JSON.parse(read("redact.json") || "[]");
for (const [from, to] of redact) text = text.replaceAll(from, to);
text = text
  .replace(/^.*@[A-Z][^\n]*\n/m, "") // the date and author line under the title
  .replace(/\[([^\]]+)\]\(https:\/\/claude\.ai\/[^)]*\)/g, "$1 (private doc)")
  .replace(/https:\/\/claude\.ai\/\S+/g, "(private doc)")
  .replace(/\/(media|home\/(?!ravi)|Users)\/[^\s)]+/g, "<project folder>");

// A prompt pasted by mistake into the middle of a lesson's first heading is taken out.
text = text.replace(/\*\*1\. Enna, edhuk\*\*Project folder:[\s\S]*?\*\*ku\?\*\*/, "**1. Enna, edhukku?**");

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
const stageNames = { 1: "Programming", 2: "AI/ML foundation", 3: "Generative AI", 4: "LLM application engineering", 5: "RAG", 6: "AI agents", 7: "Agent orchestration", 8: "Evaluation", 9: "Observability", 10: "Security", 11: "GenAI Ops", 12: "Cloud", 13: "AI System Design", 14: "MLOps", 15: "Git & GitHub", 16: "Prime numbers", 17: "GCD & LCM", 18: "Euler's totient function", 19: "Binary exponentiation", 20: "Combinatorics", 21: "Arrays", 22: "Strings", 23: "String hashing", 24: "Pattern searching", 25: "Linked lists", 26: "Binary & ternary search", 27: "Greedy algorithms", 28: "Stacks", 29: "Queues", 30: "Priority queue & heaps", 31: "Trees & binary search trees", 32: "Graphs" };
const stages = Object.entries(stageNames).map(([n, name]) => ({ n: Number(n), name, hold: false, lessons: [], notes: [] }));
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
    // A note page's English is `notes/<id>.md` in the words folder, and `notes/<id>.ta.md` rewrites its Tamil.
    const english = read(`notes/${id}.md`).trim();
    add(own ? stages[own - 1].notes : general, id, { title: block.title, stage: own, ta: { before: read(`notes/${id}.ta.md`).trim() || body, qa: [], after: "" }, en: english ? { before: english, qa: [], after: null } : null });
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

const labFolders = new Map(); // the code folder of each lesson that has one
if (added) addTopics();
if (labs) addLabs(labs);
if (added && existsSync(path.join(added, "manifest.json"))) addLabs(added);
if (added && existsSync(path.join(added, "format"))) addFormat(path.join(added, "format"));
fixPaths();
// The author's own notes about where a lesson came from are not for the reader.
for (const page of Object.values(pages)) for (const side of [page.en, page.ta]) if (side?.before) side.before = side.before.replace(/^_[^\n]*handbook[^\n]*_\n+/i, "");
// Added lessons go where their number says, not after the handbook's last one.
for (const stage of stages) stage.lessons.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
if (questions.length && asked !== questions.length) throw new Error(`${questions.length} Tamil questions, ${asked} English ones`);

// The courses people choose from on the website, each one some of the stages. The stages and lesson addresses
// stay as they are, so a course file without `tracks` is the same thing as one course.
const tracks = [
  { id: "python-programming", title: "Python & Programming", stages: [1] },
  { id: "dsa", title: "Data Structures & Algorithms", stages: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32] },
  { id: "git-github", title: "Git & GitHub", stages: [15] },
  { id: "machine-learning", title: "Machine Learning & Deep Learning", stages: [2] },
  { id: "genai-agentic", title: "Generative AI & Agentic AI", stages: [3, 4, 5, 6, 7] },
  { id: "llmops", title: "LLMOps", stages: [8, 9, 11, 12] },
  { id: "mlops", title: "MLOps", stages: [14] },
  { id: "ai-security", title: "AI Security", stages: [10] },
  { id: "ai-system-design", title: "AI System Design", stages: [13] },
];
writeFileSync(out, JSON.stringify({ id: "ai-engineering", title: "AI Engineering", stages: stages.filter((s) => s.lessons.length || s.notes.length), general, tracks, pages }));
const lessons = Object.values(pages).filter((p) => p.en);
console.log({
  lessons: lessons.length,
  notes: Object.keys(pages).length - lessons.length,
  questions: lessons.reduce((n, p) => n + p.en.qa.length, 0),
  englishExplanations: lessons.filter((p) => p.en.before).length,
  tamilAnswered: lessons.reduce((n, p) => n + p.ta.qa.filter((q) => q.a).length, 0),
  emptyAnswers: lessons.flatMap((p) => p.en.qa.filter((q) => !q.a).map(() => p.title)),
});

/**
 * Lessons added to the handbook's stages. Each file has `=== name` parts: title, en, ta, after.en, after.ta and qa.
 * In qa, `@@` separates questions, each with Q, A, TQ and TA lines. A block with a 30S line is the 30-second answer.
 */
function addTopics() {
  const files = readdirSync(added).filter((f) => /^\d+\.\d+\.\d+\.md$/.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  for (const file of files) {
    const num = file.slice(0, -3);
    const parts = partsOf(file);
    for (const name of ["title", "en", "ta", "after.en", "after.ta", "qa"]) if (!parts[name]) throw new Error(`${file} has no "${name}" part`);
    const qa = parts.qa.split(/^@@$/m).map((block) => {
      const get = (key) => block.match(new RegExp(`^${key}: (.+)$`, "m"))?.[1].trim();
      const short = /^30S$/m.test(block) || undefined;
      const x = {
        short, a: get("A"), ta: get("TA"),
        q: get("Q") ?? (short && `Explain ${parts.title} in 30 seconds.`),
        tq: get("TQ") ?? (short && `${parts.title} பத்தி 30 வினாடியில சொல்லுங்க.`),
      };
      if (!x.q || !x.a || !x.tq || !x.ta) throw new Error(`${file} has a question missing a line`);
      return x;
    });
    const n = Number(num.split(".")[0]);
    add(stages[n - 1].lessons, num.replaceAll(".", "-"), {
      title: `${num} ${parts.title}`,
      stage: n,
      en: { before: parts.en, qa: qa.map((x) => ({ q: x.q, a: x.a, short: x.short })), after: parts["after.en"] },
      ta: { before: parts.ta, qa: qa.map((x) => ({ q: x.tq, a: x.ta, short: x.short })), after: parts["after.ta"] },
    });
  }
  // A stage's quiz is one `quiz-<stage>.md` file with title, en and ta parts, listed with the stage's notes.
  for (const file of readdirSync(added).filter((f) => /^quiz-\d+\.md$/.test(f))) {
    const parts = partsOf(file);
    const n = Number(file.match(/\d+/)[0]);
    add(stages[n - 1].notes, `s${n}-quiz`, {
      title: parts.title, stage: n,
      en: { before: parts.en, qa: [], after: null },
      ta: { before: parts.ta, qa: [], after: "" },
    });
  }
}

/**
 * Step-by-step code and "Try it" changes for a lesson that was written without them. Each `format/<number>.md`
 * has `=== en` and `=== ta` parts, put in just before the lesson's "Advanced" part.
 */
function addFormat(folder) {
  for (const file of readdirSync(folder).filter((f) => /^\d+\.\d+\.\d+\.md$/.test(f))) {
    const page = pages[file.slice(0, -3).replaceAll(".", "-")];
    if (!page) throw new Error(`format/${file} has no lesson`);
    const parts = partsOf(`format/${file}`);
    for (const lang of ["en", "ta"]) {
      const at = page[lang].before.indexOf("**6. Advanced**");
      if (!parts[lang] || at < 0) throw new Error(`format/${file} cannot be placed in the ${lang} lesson`);
      page[lang].before = `${page[lang].before.slice(0, at)}${parts[lang]}\n\n${page[lang].before.slice(at)}`;
    }
  }
}

/**
 * The handbook names its code by an older folder layout (`stage01_programming/01_fundamentals/cart_bill.py`),
 * which is not the one the lab code has (`stage-01/1.1.1-fundamentals/cart_bill.py`). The text is given the real
 * folders, so that what it says to run works. A folder belongs to the first lesson that names it.
 */
function fixPaths() {
  const sides = () => Object.entries(pages).flatMap(([id, page]) => ["en", "ta"].filter((l) => page[l]?.before).map((l) => ({ id, page, side: page[l] })));
  const moved = new Map(); // old folder -> real folder
  // Some of the handbook's paths carry Markdown escapes (`stage03\_generative\_ai`).
  for (const { side } of sides()) side.before = side.before.replace(/\bstage\d\d\\_[\w\\./]*/g, (m) => m.replaceAll("\\_", "_"));
  for (const { id, side } of sides()) {
    const folder = labFolders.get(id);
    if (!folder) continue;
    for (const [, old] of side.before.matchAll(/\b(stage\d\d_[a-z_]+\/\d\d_\w+)/g)) if (!moved.has(old)) moved.set(old, folder);
  }
  for (const { page, side } of sides()) {
    let text = side.before.replace(/\bstage\d\d_[a-z_]+\/\d\d_\w+/g, (old) => moved.get(old) ?? old);
    // The stage's own folder, and a lesson folder named without it.
    text = text.replace(/\bstage(\d\d)_[a-z_]+\//g, "stage-$1/");
    for (const [old, folder] of moved) {
      if (Number(old.slice(5, 7)) !== page.stage) continue;
      text = text.replace(new RegExp(`(?<![\\w/-])${old.split("/")[1]}(?=[/\`])`, "g"), path.posix.basename(folder));
    }
    side.before = text;
  }
}

/** The `=== name` parts of one added file. */
function partsOf(file) {
  return Object.fromEntries(readFileSync(path.join(added, file), "utf8").split(/^=== /m).slice(1)
    .map((s) => [s.slice(0, s.indexOf("\n")).trim(), s.slice(s.indexOf("\n") + 1).trim()]));
}

/** Puts each lesson's lab code on its page, and each larger project on a page of its own. */
function addLabs(folder) {
  const root = path.resolve(folder);
  const inside = (name) => {
    const full = path.resolve(root, name);
    if (!full.startsWith(root + path.sep)) throw new Error(`${name} is outside the code folder`);
    return full;
  };
  const text = (name) => {
    const body = readFileSync(inside(name), "utf8");
    // The code is shown as written, so a personal detail in it stops the build instead of being rewritten.
    const found = redact.find(([from]) => body.includes(from));
    if (found) throw new Error(`${name} holds "${found[0]}"`);
    return body.replace(/\n+$/, "");
  };
  const readable = (name) => /(\.(py|sh|yml|yaml|toml|jsonl|json|md|txt|co|ini)|Dockerfile|\.dockerignore)$/.test(name) && statSync(inside(name)).size <= 30_000;
  const manifest = JSON.parse(text("manifest.json"));
  for (const lab of manifest.lessons) {
    const page = pages[lab.id.replaceAll(".", "-")];
    if (!page) throw new Error(`The code has lesson ${lab.id}, the handbook doesn't`);
    // `needs` are files of other lessons that this one imports, so that the lesson shows everything it runs.
    const names = [...lab.files.map((f) => `${lab.folder}/${f}`), ...(lab.needs ?? []), ...(lab.common_module ? [lab.common_module] : [])];
    const requirements = `${lab.folder}/requirements.txt`;
    if (!names.includes(requirements) && existsSync(inside(requirements))) names.push(requirements);
    labFolders.set(lab.id.replaceAll(".", "-"), lab.folder);
    const about = existsSync(inside(`${lab.folder}/README.md`)) ? text(`${lab.folder}/README.md`) : "";
    page.lab = {
      status: lab.status === "run" ? "run" : "not-run",
      reason: lab.reason ?? "",
      run: lab.run ?? "",
      key: Boolean(lab.needs_api_key),
      what: { en: about.match(/^\*\*What it does:\*\* *(.+)$/m)?.[1] ?? "", ta: about.match(/^\*\*இது என்ன செய்யுது:\*\* *(.+)$/m)?.[1] ?? "" },
      files: names.filter(readable).map((n) => ({ name: n.replace(`${lab.folder}/`, ""), text: text(n) })),
      others: names.filter((n) => !readable(n)).map((n) => path.basename(n)),
      output: lab.status === "run" && existsSync(inside(`${lab.folder}/output.txt`)) ? text(`${lab.folder}/output.txt`) : "",
    };
  }
  const walk = (dir) => readdirSync(inside(dir), { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.isFile() ? [`${dir}/${e.name}`] : []));
  const optional = (name, fallback) => (existsSync(inside(name)) ? text(name) : fallback);
  for (const [folder, project] of Object.entries(manifest.projects ?? {})) {
    const n = Number(folder.match(/stage-0?(\d+)/)?.[1]);
    const name = folder.split("/").pop().replace(/^stage-\d+-/, "").replaceAll("-", " ");
    const ran = project.status === "run";
    const skip = ran ? /(README(\.ta)?\.md|README\.txt|output\.txt|\.gitignore|\.python-version|__init__\.py)$/ : /(README(\.ta)?\.md|README\.txt|\.gitignore|\.python-version|__init__\.py)$/;
    add(stages[n - 1].notes, project.id ?? `s${n}-project-code`, {
      title: project.title ?? `Stage ${String(n).padStart(2, "0")} project code: ${name}`,
      stage: n,
      en: { before: optional(`${folder}/README.md`, project.description), qa: [], after: null },
      ta: { before: optional(`${folder}/README.ta.md`, `Stage ${String(n).padStart(2, "0")} lab project-ஓட code. கீழே ஒவ்வொரு file-ஐயும் திறந்து copy பண்ணலாம்.`), qa: [], after: "" },
      lab: {
        status: ran ? "run" : "unknown", reason: "", run: project.run ?? "", key: project.needs_api_key ?? true, what: { en: "", ta: "" },
        files: walk(folder).filter((f) => !skip.test(f) && readable(f)).sort().map((f) => ({ name: f.replace(`${folder}/`, ""), text: text(f) })),
        others: [], output: ran ? optional(`${folder}/output.txt`, "") : "",
      },
    });
  }
  console.log({ labRun: manifest.lessons.filter((l) => l.status === "run").length, labNotRun: manifest.lessons.filter((l) => l.status !== "run").length, projects: Object.keys(manifest.projects ?? {}).length });
}

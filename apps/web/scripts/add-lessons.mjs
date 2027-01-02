// Puts the lessons of services/api/course/added into the built course file, and checks each one first.
//   node scripts/add-lessons.mjs --check <file or folder> ...   only checks
//   node scripts/add-lessons.mjs                                checks all and rewrites the course file
// Afterwards run scripts/tag-runnable.mjs on the file. Running it again replaces the same lessons and nothing else.
// A lesson is <stage>.<part>.<number>.md and a stage's quiz is quiz-<stage>.md, in the parts that handbook.mjs reads:
// ways/<id>.md ("=== en", "=== ta") adds the ways from brute force to best to an older lesson, before its "Try it" part.
// "=== title", "=== en", "=== ta", "=== after.en", "=== after.ta", "=== qa". outline.json has the new stages and courses.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const course = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../services/api/course");
const added = path.join(course, "added");
const isLesson = (f) => /^\d+\.\d+\.\d+\.md$/.test(f);
const isQuiz = (f) => /^quiz-\d+\.md$/.test(f);
const byNumber = (a, b) => a.localeCompare(b, "en", { numeric: true });

const tamil = (s) => (s.match(/[\u0B80-\u0BFF]/g) ?? []).length;
const codeOf = (s) => s.match(/^```[\s\S]*?^```$/gm) ?? [];
const partsOf = (file) => Object.fromEntries(readFileSync(file, "utf8").replaceAll("\r", "").split(/^=== /m).slice(1)
  .map((s) => [s.slice(0, s.indexOf("\n")).trim(), s.slice(s.indexOf("\n") + 1).trim()]));

function questions(text, title, say) {
  return text.split(/^@@$/m).map((block, i) => {
    const get = (key) => block.match(new RegExp(`^${key}: (.+)$`, "m"))?.[1].trim();
    const short = /^30S$/m.test(block) || undefined;
    const x = { short, a: get("A"), ta: get("TA"), q: get("Q") ?? (short && `Explain ${title} in 30 seconds.`), tq: get("TQ") ?? (short && `${title} பத்தி 30 வினாடியில சொல்லுங்க.`) };
    if (!x.q || !x.a || !x.tq || !x.ta) say(`question ${i + 1} needs Q, A, TQ and TA on one line each (or 30S, A and TA)`);
    return x;
  });
}

/** The lesson or quiz as the course file holds it, and what is wrong with it. */
function read(file) {
  const problems = [], say = (p) => problems.push(p);
  const name = path.basename(file), parts = partsOf(file);
  const stage = Number(name.match(/\d+/)[0]);
  const needed = isQuiz(name) ? ["title", "en", "ta"] : ["title", "en", "ta", "after.en", "after.ta", "qa"];
  for (const n of needed) if (!parts[n]) say(`no "${n}" part`);
  if (problems.length) return { problems };
  const { en, ta } = parts;
  if (tamil(en) > 0) say("the English part has Tamil letters");
  if (tamil(ta) < (isQuiz(name) ? 60 : 250)) say("the Tamil part has too little Tamil");
  if (/—|&nbsp;|<\/?[a-z]+>/.test(en.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, ""))) say("a long dash or HTML in the English");
  if (((en.match(/^```/gm) ?? []).length + (ta.match(/^```/gm) ?? []).length) % 2) say("a code block is not closed");
  if (isQuiz(name)) {
    for (const [lang, text] of [["en", en], ["ta", ta]]) {
      const [asked, answers] = text.split(/^### .*$/m);
      const n = (asked?.match(/^\*\*\d+\.\*\* .+$/gm) ?? []).length, right = (answers?.match(/^\d+\. \*\*[A-D]\.\*\* ?.*$/gm) ?? []).length;
      if (n < 5 || n !== right) say(`${lang}: ${n} questions and ${right} answers (5 or more, one answer each)`);
    }
    return { problems, id: `s${stage}-quiz`, stage, quiz: true, page: { title: parts.title, stage, en: { before: en, qa: [], after: null }, ta: { before: ta, qa: [], after: "" } } };
  }
  if (codeOf(en).map((c) => c.replace(/^```.*\n/, "")).join() !== codeOf(ta).map((c) => c.replace(/^```.*\n/, "")).join()) say("the code blocks differ between English and Tamil");
  for (const [lang, text] of [["en", en], ["ta", ta]]) {
    const steps = text.match(/^\*\*\d+\. .+\*\*$/gm) ?? [];
    if (steps.length < 5 || steps.some((s, i) => !s.startsWith(`**${i + 1}. `))) say(`${lang}: needs 5 or more sections **1. ...** in order, each on its own line`);
    if (text.replace(/```[\s\S]*?```/g, "").length < 900) say(`${lang}: the text is too short to teach from`);
  }
  const qa = questions(parts.qa, parts.title, say);
  if (qa.length < 3 || !qa.some((x) => x.short)) say("needs 3 or more questions, one of them 30S");
  const num = name.slice(0, -3);
  return {
    problems, id: num.replaceAll(".", "-"), stage,
    page: {
      title: `${num} ${parts.title}`, stage,
      en: { before: en, qa: qa.map((x) => ({ q: x.q, a: x.a, ...(x.short && { short: true }) })), after: parts["after.en"] },
      ta: { before: ta, qa: qa.map((x) => ({ q: x.tq, a: x.ta, ...(x.short && { short: true }) })), after: parts["after.ta"] },
    },
  };
}

const checking = process.argv[2] === "--check";
const places = checking ? process.argv.slice(3) : [added];
const files = places.flatMap((p) => (statSync(p).isDirectory() ? readdirSync(p).map((f) => path.join(p, f)) : [p]))
  .filter((f) => isLesson(path.basename(f)) || isQuiz(path.basename(f))).sort(byNumber);
const all = files.map((f) => ({ file: path.basename(f), ...read(f) }));
const wrong = all.filter((x) => x.problems.length);
for (const x of wrong) console.log(`${x.file}: ${x.problems.join("; ")}`);
console.log(`${all.length} files, ${wrong.length} with problems`);
if (wrong.length) process.exit(1);

if (!checking) {
  const file = path.join(course, "course-tracks.json");
  const data = JSON.parse(readFileSync(file, "utf8"));
  const outline = JSON.parse(readFileSync(path.join(added, "outline.json"), "utf8"));
  // A stage whose lessons are not written yet is left out, also of its course.
  for (const s of outline.stages) if (!data.stages.some((d) => d.n === s.n) && all.some((x) => x.stage === s.n && !x.quiz)) data.stages.push({ n: s.n, name: s.name, hold: false, lessons: [], notes: [] });
  data.stages.sort((a, b) => a.n - b.n);
  for (const x of all) {
    const stage = data.stages.find((s) => s.n === x.stage);
    if (!stage) throw new Error(`${x.file}: there is no stage ${x.stage} in outline.json`);
    const list = x.quiz ? stage.notes : stage.lessons;
    const link = { id: x.id, title: x.page.title }, at = list.findIndex((l) => l.id === x.id);
    if (at < 0) list.push(link); else list[at] = link;
    data.pages[x.id] = { ...x.page, ...(data.pages[x.id]?.lab && { lab: data.pages[x.id].lab }) };
  }
  // Mistakes found in older lessons: the same words are changed in both languages, or in one.
  for (const { id, lang, from, to } of JSON.parse(readFileSync(path.join(added, "corrections.json"), "utf8")))
    for (const l of lang ? [lang] : ["en", "ta"]) {
      const side = data.pages[id][l];
      if (side.before.includes(to)) continue;
      if (side.before.split(from).length !== 2) throw new Error(`corrections.json: ${id} ${l} does not have "${from.slice(0, 40)}" once`);
      side.before = side.before.replace(from, () => to);
    }
  const folder = path.join(added, "ways"), START = "**All the ways, from brute force to best**", TRY = "**Try it**";
  for (const f of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith(".md")) : []) {
    const page = data.pages[f.slice(0, -3)], parts = partsOf(path.join(folder, f));
    if (!page || !parts.en || !parts.ta || tamil(parts.en) || tamil(parts.ta) < 150 || codeOf(parts.en).join() !== codeOf(parts.ta).join()) throw new Error(`ways/${f} has no lesson, or its languages don't match`);
    for (const lang of ["en", "ta"]) {
      const rest = (page[lang].after ?? "").replace(START, "\0").replace(/\0[\s\S]*?(?=\*\*Try it\*\*|$)/, "").trim();
      page[lang].after = `${START}\n\n${parts[lang]}\n\n${rest || TRY}`.trim();
    }
  }
  for (const s of data.stages) s.lessons.sort((a, b) => byNumber(a.id, b.id));
  data.tracks = outline.tracks.map((t) => ({ id: t.id, title: t.title, stages: t.stages.filter((n) => data.stages.some((s) => s.n === n) || !outline.stages.some((s) => s.n === n)) }));
  const known = new Set(data.stages.map((s) => s.n));
  const lost = [...known].filter((n) => !data.tracks.some((t) => t.stages.includes(n))), odd = data.tracks.flatMap((t) => t.stages).filter((n) => !known.has(n));
  if (lost.length || odd.length) throw new Error(`Stages in no course: ${lost}. Stages that don't exist: ${odd}`);
  writeFileSync(file, JSON.stringify(data));
  console.log(`${data.stages.reduce((n, s) => n + s.lessons.length, 0)} lessons in ${data.stages.length} stages and ${data.tracks.length} courses`);
}

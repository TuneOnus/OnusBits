// Marks the lesson code that runs in the browser, by running it in the same worker the website uses.
//   node scripts/tag-runnable.mjs <course.json>
// A Python block in a lesson gets "run" after its language, and a lab gets `browser: true`. Code that needs a
// package, a key or a server stays unmarked, and the page offers only to copy it.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";

const file = process.argv[2];
if (!file) throw new Error("Use: node scripts/tag-runnable.mjs <course.json>");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(path.join(root, "public/runner/worker.js"), "utf8")
  .replace('import("/pyodide/pyodide.mjs")', `import(${JSON.stringify(path.join(root, "node_modules/pyodide/pyodide.mjs"))})`)
  .replace('indexURL: "/pyodide/"', `indexURL: ${JSON.stringify(path.join(root, "node_modules/pyodide") + "/")}`);
const shim = `
const { parentPort } = require("node:worker_threads");
globalThis.self = globalThis;
globalThis.postMessage = (m) => parentPort.postMessage(m);
parentPort.on("message", (data) => self.onmessage({ data }));
`;

let worker = null;
const start = () => new Promise((resolve, reject) => {
  const w = new Worker(shim + source, { eval: true });
  w.once("message", (m) => (m.type === "ready" ? resolve(w) : reject(new Error(m.error))));
  w.postMessage({ type: "boot", lang: "python", script: true });
});

let count = 0;
async function run(job) {
  worker ??= await start();
  const id = ++count;
  return new Promise((resolve) => {
    let out = "";
    const timer = setTimeout(() => {
      void worker.terminate();
      worker = null;
      resolve({ ok: false, out });
    }, 8_000);
    const hear = (m) => {
      if (m.id !== id) return;
      if (m.type === "out") out += m.line + "\n";
      if (m.type !== "done") return;
      clearTimeout(timer);
      worker.off("message", hear);
      resolve({ ok: m.ok, out });
    };
    worker.on("message", hear);
    worker.postMessage({ type: "script", id, ...job });
  });
}

const course = JSON.parse(readFileSync(file, "utf8"));
const seen = new Map();
const works = async (code) => {
  if (!seen.has(code)) {
    const { ok, out } = await run({ code });
    seen.set(code, ok && out.trim() !== "");
  }
  return seen.get(code);
};

let blocks = 0, labs = 0;
for (const page of Object.values(course.pages)) {
  for (const words of [page.en, page.ta]) {
    for (const part of ["before", "after"]) {
      if (!words?.[part]) continue;
      const found = [...words[part].matchAll(/^```python(?: run)?\n([\s\S]*?)^```$/gm)];
      for (const m of found.reverse()) {
        const mark = (await works(m[1])) ? " run" : "";
        if (mark) blocks++;
        words[part] = words[part].slice(0, m.index) + "```python" + mark + "\n" + m[1] + "```" + words[part].slice(m.index + m[0].length);
      }
    }
  }
  const lab = page.lab;
  if (!lab) continue;
  delete lab.browser;
  const target = lab.run.trim().match(/^(?:python3?|uv run(?: python)?) +([\w./-]+\.py)$/)?.[1];
  if (!target || lab.key) continue;
  const folder = path.posix.dirname(target), name = path.posix.basename(target);
  const main = lab.files.find((f) => f.name === name);
  if (!main) continue;
  const files = Object.fromEntries(lab.files.map((f) => [f.name.includes("/") ? f.name : path.posix.join(folder, f.name), f.text]));
  const { ok, out } = await run({ code: main.text, files, folder: folder === "." ? "" : folder, name });
  if (ok && out.trim()) {
    lab.browser = true;
    labs++;
  }
}
void worker?.terminate();
writeFileSync(file, JSON.stringify(course));
console.log({ blocksThatRun: blocks, labsThatRun: labs, different: seen.size });

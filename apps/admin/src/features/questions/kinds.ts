import type { Json, Question } from "./types";

type Kind = {
  name: string;
  /** It holds code and tests, which nothing in the admin or the API runs. */
  code?: true;
  /** What a new one starts with: every field it must have, empty. None for the resume card, which can't be added to. */
  start?: () => Question;
  /** What to know while writing one. */
  note?: string;
};
const both = () => ({ en: "", ta: "" });
const card = (id = "") => ({ id, title: "", about: "", level: "Easy", minutes: 20, group: "" });
const task = () => ({ fn: "", params: [""], tests: [{ args: [null], expected: null }], solution: "" });
const cost = () => ({ best: "", options: ["", ""] });
const talk = (): Question => ({ ...card(), count: 3, pool: [{ skill: "", ask: both(), points: [""], ta: "" }] });

export const KINDS: Record<string, Kind> = {
  coding: {
    name: "Coding", code: true,
    start: () => ({
      ...card(), pattern: both(), statement: [""], tamil: "", examples: [{ input: "", output: "", why: "" }], limits: [],
      ...task(), fn: { python: "", javascript: "" }, time: cost(), space: cost(), hints: [both(), both(), both()], followUps: [both(), both()],
      explain: { en: [""], ta: [""] }, solution: { python: "", javascript: "" },
    }),
  },
  "low-level-design": {
    name: "Low-level design",
    start: () => ({ ...card(), brief: [""], ta: "", must: [""], scenarios: [""], change: [""], hints: ["", "", ""], shape: [""], shapeTa: "" }),
  },
  "system-design": {
    name: "System design",
    start: () => ({
      ...card(), brief: [""], ta: "", numbers: [""], deeper: [""], must: [""], stories: [""], walk: [""], walkTa: "",
      checks: [{ say: "", why: "", has: ["cache"] }, { say: "", why: "", link: [["web"], ["api"]] }] as Json,
    }),
  },
  "tech-talk": { name: "Tech talk", start: talk },
  behavioral: { name: "Behavioral", start: talk },
  "ai-build": {
    name: "AI build", code: true,
    start: () => ({ ...card("agent-"), brief: [""], ta: "", must: [""], start: "", steps: [{ say: "", code: "" }], traps: [""], trapsTa: "", ...task() }),
  },
  "code-review": {
    name: "Code review", code: true,
    start: () => ({ ...card(), description: [""], ta: "", code: "", bugs: [{ lines: [1, 1], severity: "must", say: "", ta: "" }], ...task() }),
  },
  "quick-coding": {
    name: "Quick coding",
    start: () => ({ ...card(), minutes: 1, group: "Python", format: "output", ask: both(), why: both(), code: "", choices: ["", "", "", ""], solution: [0] }),
    note: "Only in the mobile app. The group is the language: Python or JavaScript. The solution is the place of the right choice, counted from 0. For “order” and “bug” the choices are the lines of the code; “order” needs the place of every line, in the right order. “blank” marks its gap with ___ in the code. “trace” needs steps.",
  },
  resume: { name: "Resume card" },
};
export const kindName = (kind: string) => KINDS[kind]?.name ?? kind;
export const ADDABLE = Object.keys(KINDS).filter((k) => KINDS[k].start);

export const STATUSES = { draft: "Draft", published: "Published", hidden: "Hidden" } as const;

// Fields in the order a person reads them: the database does not keep an order.
const ORDER = `id title about level minutes group count format ask pattern statement tamil description brief ta numbers must scenarios change
  examples input output why limits fn params python javascript start code steps tests args expected hidden time space best fine options
  hints hintsTa followUps explain en shape shapeTa deeper checks say has link stories walk walkTa pool skill points
  bugs lines severity traps trapsTa choices solution`.split(/\s+/);
const place = (key: string) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);
export const inOrder = (value: { [key: string]: Json }) => Object.entries(value).sort(([a], [b]) => place(a) - place(b));
export function ordered(value: Json): Json {
  if (Array.isArray(value)) return value.map(ordered);
  return value && typeof value === "object" ? Object.fromEntries(inOrder(value).map(([k, v]) => [k, ordered(v)])) : value;
}

const NAMES: Record<string, string> = {
  format: "Type of question", ta: "Tamil", en: "English", fn: "Function name", id: "ID", say: "What to say", params: "Arguments", args: "Argument values", why: "Why",
  expected: "Expected answer", hidden: "Hidden from the person", count: "Questions asked in one round", has: "One of these parts is on the board",
  link: "An arrow leads from one of these to one of those", best: "Best", fine: "Also accepted", options: "Choices shown",
};
export function label(key: string) {
  if (NAMES[key]) return NAMES[key];
  const words = key.replace(/Ta$/, "").replace(/[A-Z]/g, (c) => " " + c.toLowerCase());
  return words[0].toUpperCase() + words.slice(1) + (key.endsWith("Ta") ? " in Tamil" : "");
}

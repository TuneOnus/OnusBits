// The API's own check, run here first, so that every problem shows before anything is sent. The API runs it again.
import { check } from "@api/questions/shapes";
import { label } from "./kinds";
import type { Json, Question } from "./types";

export type Problems = Record<string, string[]>; // by path: "tests.0.args"

export const MAX_LIST = 200;
export const MAX_BYTES = 3 * 1024 * 1024; // what the API reads

/** The two most common problems, in plain words. */
const plain = (say: string) => say.replace(/^Too small: expected string to have >=1 characters$/, "Write something here").replace(/^Too small: expected (?:number to be|array to have) >=(\d+)(?: items)?$/, "At least $1");

export function byPath(problems: string[]): Problems {
  const found: Problems = {};
  for (const p of problems) {
    const [, path = "question", say = p] = /^([\w.-]+): ([\s\S]*)$/.exec(p) ?? [];
    (found[path] ??= []).push(plain(say));
  }
  return found;
}
export const problemsIn = (kind: string, question: Json) => check(kind, question).problems ?? [];

/** "tests.0.args" as the form names it: "Tests › 1 › Argument values". */
export const pathName = (path: string) =>
  path === "question" ? "Question" : path.split(".").map((p) => (/^\d+$/.test(p) ? String(Number(p) + 1) : label(p))).join(" › ");
export const readable = (problem: string) =>
  Object.entries(byPath([problem])).map(([path, [say]]) => `${pathName(path)}: ${say}`)[0];

/** Pasted JSON: a list of questions, or one. */
export function parseList(text: string): { questions: Question[] } | { error: string } {
  let value: Json;
  try {
    value = JSON.parse(text) as Json;
  } catch (e) {
    return { error: `This is not valid JSON. ${(e as Error).message}` };
  }
  const questions = Array.isArray(value) ? value : [value];
  if (!questions.length || questions.length > MAX_LIST) return { error: `Add 1 to ${MAX_LIST} questions at a time.` };
  if (questions.some((q) => !q || typeof q !== "object" || Array.isArray(q))) return { error: "Each question must be a JSON object: { … }." };
  return { questions: questions as Question[] };
}

export type Finding = { index: number; id: string; problems: string[] };
/** What would stop this list from being saved: wrong shapes, and ids that are used twice or already taken. */
export function checkList(kind: string, questions: Question[], taken: Set<string>): Finding[] {
  const seen = new Set<string>();
  return questions.flatMap((q, index) => {
    const id = typeof q.id === "string" ? q.id : "";
    const problems = problemsIn(kind, q);
    if (seen.has(id)) problems.push("id: Used twice in this list");
    if (taken.has(id)) problems.push("id: Already used by another question of this kind");
    seen.add(id);
    return problems.length ? [{ index, id, problems }] : [];
  });
}

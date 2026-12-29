import type { Coach } from "@/shared/types";

export type Words = { before: string | null; after: string | null; qa: { q: string; a: string | null; short?: boolean }[] };
/** A lesson's runnable code, as its repository records it. `unknown` is a project whose runs aren't recorded. */
export type Lab = {
  status: "run" | "not-run" | "unknown"; reason: string; run: string; key: boolean; what: Record<Coach, string>;
  files: { name: string; text: string }[]; others: string[]; output: string;
};
/** One lesson or note, in each language it is written in. `en` is null for a note that only has Tamil. */
export type CoursePage = { title: string; stage: number; lab?: Lab } & Record<Coach, Words | null>;
type Link = { id: string; title: string };
export type Course = { id: string; title: string; stages: { n: number; name: string; hold: boolean; lessons: Link[]; notes: Link[] }[]; general: Link[] };

// A lesson as the form holds it (every box filled, empty when there is nothing) and back.
import type { Lab, Lesson, Words } from "./service";

export type Lang = "en" | "ta";
export type Qa = { q: string; a: string; short: boolean };
export type Form = { title: string; en: { before: string; after: string; qa: Qa[] }; ta: { before: string; after: string; qa: Qa[] }; lab: Lab };

const NO_LAB: Lab = { status: "unknown", reason: "", run: "", key: false, what: { en: "", ta: "" }, files: [], others: [], output: "" };
const open = (w: Words | null | undefined) => ({ before: w?.before ?? "", after: w?.after ?? "", qa: (w?.qa ?? []).map((x) => ({ q: x.q, a: x.a ?? "", short: Boolean(x.short) })) });

export const toForm = (page?: Lesson): Form => ({ title: page?.title ?? "", en: open(page?.en), ta: open(page?.ta), lab: page?.lab ?? NO_LAB });

/** `was` keeps a language or a lab that was never there from appearing as an empty one. */
export function toLesson(form: Form, stage: number, was?: Lesson): Lesson {
  const words = (lang: Lang): Words | null => {
    const { before, after, qa } = form[lang];
    if (was && was[lang] === null && !before && !after && !qa.length) return null;
    return { before: before || null, after: after || null, qa: qa.map((x) => ({ q: x.q, a: x.a || null, ...(x.short && { short: true }) })) };
  };
  const lab = form.lab;
  const used = was?.lab !== undefined || lab.files.length > 0 || Boolean(lab.run || lab.output || lab.what.en || lab.what.ta);
  return { title: form.title, stage, en: words("en"), ta: words("ta"), ...(used && { lab }) };
}

/** Changed code was not run yet, so the lesson must stop saying that it was. */
export function withCode(lab: Lab, next: Partial<Pick<Lab, "files" | "run">>): Lab {
  // Changed code has not been run, in the lab or in the browser.
  return { ...lab, ...next, status: lab.status === "run" ? "unknown" : lab.status, browser: undefined };
}

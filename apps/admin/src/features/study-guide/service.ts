// The website's study guide: pattern pages, level paths and the rest. The rules are the API's own, run here first.
import { checkLearn, type Learn } from "@api/pages/shapes";
import { api } from "@/shared/api";

export type Saved = { body: Learn; version: number; updatedAt: string };

export const readGuide = () => api<Saved>("/pages/learn");
export const saveGuide = (version: number, body: Learn) => api<Omit<Saved, "body">>("/pages/learn", "PUT", { version, body });

export const PARTS = [
  ["patterns", "Pattern pages"], ["paths", "Level paths"], ["before", "Before you start"], ["guide", "Find your level"], ["coach", "Design coach questions"],
] as const;
export type Part = (typeof PARTS)[number][0];

/** The whole guide with one part replaced by what was typed, or what is wrong with it. */
export function withPart(whole: Learn, part: Part, text: string): { learn: Learn; problems?: undefined } | { learn?: undefined; problems: string[] } {
  try {
    return checkLearn({ ...whole, [part]: JSON.parse(text) }) as { learn: Learn };
  } catch (e) {
    return { problems: [`This is not correct JSON: ${(e as Error).message}`] };
  }
}

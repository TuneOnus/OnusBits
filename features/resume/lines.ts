import type { Edit } from "./types";

// Word files give list items without a paragraph inside.
const blocks = (page: Document) =>
  [...page.querySelectorAll("p, h1, h2, h3, h4, li")].filter((b) => b.textContent?.trim() && !b.querySelector("p, li"));
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

/** The resume as plain lines, in reading order. */
export const linesOf = (html: string) => blocks(parse(html)).map((b) => b.textContent!.trim());

/** The same resume with some lines said another way. Everything else stays as it was. */
export function applyEdits(html: string, edits: Edit[]) {
  const page = parse(html);
  const all = blocks(page);
  for (const e of edits) if (all[e.line]) all[e.line].textContent = e.text;
  return page.body.innerHTML;
}

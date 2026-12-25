import type { Edit } from "./types";

// Words that make a claim bigger than the line it came from.
const loud = ["expert", "expertise", "led", "leading", "architected", "spearheaded", "mastered", "world-class", "advanced", "extensive", "proven", "senior", "owned", "pioneered", "managed", "headed"];
const words = (s: string): string[] => s.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+#./-]*/gu)?.map((w) => w.replace(/[./-]+$/, "")) ?? [];
const numbers = (s: string): string[] => s.match(/\d+(?:[.,]\d+)*/g) ?? [];
/** Names of tools, products and companies: capitals inside or at the start, digits, or signs such as + and #. */
const names = (s: string): string[] =>
  (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+#./-]*/gu) ?? []).filter((w, i) => /[+#]|\d|\p{Ll}\p{Lu}|^\p{Lu}{2,}/u.test(w) || (i > 0 && /^\p{Lu}/u.test(w))).map((w) => w.replace(/[./-]+$/, ""));

/** Why a new line can't be trusted, or an empty text. The AI's word is never enough. */
export function problemWith(e: Edit, lines: string[]) {
  const old = lines[e.line];
  if (!old || !e.text.trim()) return "no such line";
  const extra = numbers(e.text).find((n) => !numbers(old).includes(n));
  if (extra) return `a new number: ${extra}`;
  if (numbers(old).some((n) => !numbers(e.text).includes(n))) return "a number went missing";
  const whole = new Set(words(lines.join("\n")));
  const name = names(e.text).find((n) => !whole.has(n.toLowerCase()));
  if (name) return `not in the resume: ${name}`;
  const lost = names(old).find((n) => !words(e.text).includes(n.toLowerCase()));
  if (lost) return `left out: ${lost}`;
  const big = loud.find((w) => words(e.text).includes(w) && !words(old).includes(w));
  return big ? `a bigger claim: ${big}` : "";
}

const common = new Set("a an and or the of in to for with on by is are be as at from we you your our will this that have has who can must should work working team teams role job experience years year strong good knowledge skills skill ability plus using use build building including such other new all etc not it its their they looking required preferred requirements responsibilities candidate about more into within across between day degree engineer developer software apply join company help well both least understanding hands-on".split(" "));

/** What the job names again and again, or by a proper name, and whether the resume has it. */
export function compare(job: string, lines: string[]) {
  const have = new Set(words(lines.join("\n")));
  const count = new Map<string, number>();
  for (const w of words(job)) if (w.length > 1 && !common.has(w) && !/^\d+$/.test(w)) count.set(w, (count.get(w) ?? 0) + 1);
  const named = new Set(names(job).map((n) => n.toLowerCase()));
  const asked = [...count].filter(([w, n]) => n > 1 || named.has(w)).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([w]) => w);
  return { found: asked.filter((w) => have.has(w)), missing: asked.filter((w) => !have.has(w)) };
}

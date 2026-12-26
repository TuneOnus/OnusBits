import { getPart } from "./parts";
import type { Check, DesignTopic, DesignWork } from "./types";

export const POINTS_PER_HINT = 5;

function passes(c: Check, w: DesignWork) {
  const partOf = new Map(w.nodes.map((n) => [n.id, n.part]));
  if (c.has) return w.nodes.some((n) => c.has!.includes(n.part));
  const [from, to] = c.link!;
  // An arrow may be drawn either way round: what matters is that the two talk.
  return w.edges.some((e) => {
    const [a, b] = [partOf.get(e.from) ?? "", partOf.get(e.to) ?? ""];
    return (from.includes(a) && to.includes(b)) || (from.includes(b) && to.includes(a));
  });
}

export function checkBoard(t: DesignTopic, w: DesignWork) {
  const joined = new Set(w.edges.flatMap((e) => [e.from, e.to]));
  const loose = w.nodes.filter((n) => !joined.has(n.id));
  return [
    ...t.checks.map((c) => ({ say: c.say, ta: c.ta, why: c.why, ok: passes(c, w) })),
    {
      say: "Every part is connected",
      ta: "எல்லா parts-ம் arrow-ஆல இணைஞ்சிருக்கணும்",
      why: loose.length ? `Not connected: ${loose.map((n) => n.label).join(", ")}.` : "An arrow shows who talks to whom.",
      ok: w.nodes.length > 1 && !loose.length,
    },
  ];
}

export function boardScore(t: DesignTopic, w: DesignWork) {
  const checks = checkBoard(t, w);
  return Math.round((100 * checks.filter((c) => c.ok).length) / checks.length);
}

export const minus = ({ hintsUsed }: DesignWork) => ({
  points: hintsUsed * POINTS_PER_HINT,
  why: `${hintsUsed} ${hintsUsed === 1 ? "hint" : "hints"}`,
});

/** The board in words, for the interviewer. */
export function boardText(w: DesignWork) {
  if (!w.nodes.length) return "The board is empty.";
  const name = new Map(w.nodes.map((n) => [n.id, n.label]));
  const parts = w.nodes.map((n) => {
    const type = getPart(n.part)!.label;
    return n.label === type ? type : `${n.label} (${type})`;
  });
  return `Parts: ${parts.join("; ")}\nArrows: ${w.edges.map((e) => `${name.get(e.from)} -> ${name.get(e.to)}`).join("; ") || "none"}`;
}

export type Ask = { q: string; options: { key: string; text: string }[]; answer: string; why: string };

/** A stage quiz as its page writes it: numbered questions with lettered options, then "### Answers". */
export function parseQuiz(text: string): Ask[] | null {
  const [asked, answers] = text.split(/^### .*$/m);
  if (!asked || !answers) return null;
  const all: Ask[] = [];
  for (const line of asked.split('\n')) {
    const q = line.match(/^\*\*(\d+)\.\*\* (.+)$/);
    const option = line.match(/^- ([A-D])\. (.+)$/);
    if (q) all.push({ q: q[2], options: [], answer: '', why: '' });
    else if (option) all.at(-1)?.options.push({ key: option[1], text: option[2] });
  }
  for (const [, n, answer, why] of answers.matchAll(/^(\d+)\. \*\*([A-D])\.\*\* ?(.*)$/gm)) {
    const x = all[Number(n) - 1];
    if (x) Object.assign(x, { answer, why });
  }
  const whole = all.every((x) => x.options.length > 1 && x.options.some((o) => o.key === x.answer));
  return all.length > 0 && whole ? all : null;
}

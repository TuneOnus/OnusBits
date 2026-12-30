// The study guide's words, shared with the website: services/api/seed/pages/learn.json.
type Both = { en: string; ta: string };
export type Pattern = {
  slug: string;
  topic: string;
  name: string;
  spot: Both;
  move: Both;
  stop: Both;
  mistakes: Both;
  questions: string[];
};
export type Path = {
  id: string;
  name: string;
  about: Both;
  steps: { title: string; questions: string[] }[];
};
export type Learn = {
  patterns: Pattern[];
  paths: Path[];
  before: { title: string; why: Both; link: string; url: string }[];
  guide: {
    questions: { ask: Both; options: Both[] }[];
    results: { path: string; upTo: number; say: Both }[];
  };
};

const both = (v: Both) => typeof v.en === 'string' && typeof v.ta === 'string';
/** null when the app could not work with it. */
export function readLearn(given: unknown): Learn | null {
  try {
    const { patterns, paths, before, guide } = given as Learn;
    const whole =
      patterns.length > 0 &&
      patterns.every(
        (p) =>
          [p.slug, p.topic, p.name].every((t) => typeof t === 'string') &&
          [p.spot, p.move, p.stop, p.mistakes].every(both) &&
          Array.isArray(p.questions),
      ) &&
      paths.length > 0 &&
      paths.every((p) => both(p.about) && p.steps.every((s) => Array.isArray(s.questions))) &&
      before.every((b) => both(b.why) && b.url.startsWith('https://')) &&
      guide.questions.every((q) => both(q.ask) && q.options.every(both)) &&
      guide.results.length > 0 &&
      guide.results.every((r) => both(r.say) && paths.some((p) => p.id === r.path));
    return whole ? { patterns, paths, before, guide } : null;
  } catch {
    return null;
  }
}

/** The first answer counts 0, the next 1, the last 2. */
export function resultFor(guide: Learn['guide'], answers: number[]) {
  const total = answers.reduce((a, b) => a + b, 0);
  return guide.results.find((r) => total <= r.upTo) ?? guide.results.at(-1)!;
}

/** The questions the app has of a list of ids, in that order, as ids of the app. */
export const roundsOf = (ids: string[], known: (id: string) => boolean) =>
  ids.map((id) => 'coding/' + id).filter(known);

// Turns the questions of the API (or of its seed files) into the prompts of this app.
import type { Drill } from './drills';

export const formats = {
  output: 'Predict the output',
  blank: 'Fill the gap',
  bug: 'Spot the bug',
  order: 'Arrange the lines',
  cost: 'Time complexity',
  trace: 'Dry run',
};
export const tracks = {
  coding: ['Coding', 'code', '#ffe0c8'],
  quick: ['Quick coding', 'zap', '#ffe699'],
  system: ['System design', 'server', '#cce8df'],
  tech: ['Tech talk', 'mic', '#dcd7fc'],
  behavior: ['Behavioral', 'users', '#ffe699'],
  classes: ['Low-level design', 'layers', '#cfe4fb'],
  review: ['Code review', 'git-pull-request', '#ffd8d4'],
  build: ['AI skills', 'cpu', '#dbe9b3'],
} as const;
type Both = { en: string; ta: string };
export type Track = keyof typeof tracks;
export const trackIds = Object.keys(tracks) as Track[];
export type Question = {
  id: string;
  track: Track;
  title: string;
  level: string;
  minutes: number;
  prompt: string;
  tamil: string;
  review: string[];
  reviewTa: string[];
  code?: string;
  requirements?: string[];
  /** Limits of the input, or the size of the system. */
  facts?: string[];
  hints?: Both[];
  /** Shown after answering. */
  after?: { title: string; points: Both[] };
  cost?: { time: string; space: string };
  /** The code of a good answer in each language. A copy from an older API has none. */
  solution?: Record<string, string>;
  /** Ways to solve it, from the brute force to the best. */
  approaches?: Approach[];
};
export type Approach = { name: Both; idea: Both; time: string; space: string; python: string };
/** A question as the API keeps it: services/api/src/questions/shapes.ts has each kind's shape. */
export type Entry = { kind: string; id: string; title: string; level: string; minutes: number };

type Quick = Entry & {
  group: Drill['language'];
  format: Drill['kind'];
  ask: Both;
  why: Both;
  code: string;
  choices: string[];
  solution: number[];
  steps?: string[];
};
type Coding = Entry & {
  statement: string[];
  tamil: string;
  examples: { input: string; output: string; why?: string }[];
  limits: string[];
  hints: Both[];
  followUps: Both[];
  time: { best: string };
  space: { best: string };
  solution?: { python: string; javascript: string };
  approaches?: Approach[];
  explain: { en: string[]; ta: string[] };
};
type System = Entry & {
  must: string[];
  numbers: string[];
  checks: { say: string; ta?: string }[];
  brief: string[]; ta: string; walk: string[];
  walkTa: string;
};
type Talk = Entry & { count: number; pool: { ask: Both; points: string[]; ta: string }[] };
type Classes = Entry & {
  brief: string[];
  ta: string;
  must: string[];
  change: string[];
  hints: string[];
  hintsTa?: string[];
  shape: string[];
  shapeTa: string;
};
type Code = Entry & {
  description: string[];
  ta: string;
  code: string;
  bugs: { lines: [number, number]; say: string; ta: string }[];
  solution?: string;
};
type Build = Entry & {
  brief: string[];
  ta: string;
  must: string[];
  traps: string[];
  trapsTa: string;
  solution?: string;
};

// Some lists are only written in English.
const same = (lines: string[] = []) => lines.map((en) => ({ en, ta: en }));
const python = (code?: string) => (code ? { Python: code } : undefined);

function base(track: Track, { id, title, level, minutes }: Entry) {
  return { id: track + '/' + id, track, title, level, minutes };
}
const spoken = (track: 'tech' | 'behavior') => (t: Talk) =>
  t.pool.map((q, i) => ({
    ...base(track, t),
    id: track + '/' + t.id + '/' + i,
    minutes: Math.ceil(t.minutes / t.count),
    title: t.title + ' · ' + (i + 1),
    prompt: q.ask.en,
    tamil: q.ask.ta,
    review: q.points,
    reviewTa: [q.ta],
  }));
const at = (lines?: [number, number]) =>
  !lines ? '' : lines[0] === lines[1] ? `Line ${lines[0]}: ` : `Lines ${lines[0]}–${lines[1]}: `;
const drill = (q: Quick): Drill => ({
  id: q.id,
  title: q.title,
  language: q.group,
  kind: q.format,
  ask: [q.ask.en, q.ask.ta],
  why: [q.why.en, q.why.ta],
  code: q.code,
  choices: q.choices,
  solution: q.solution,
  steps: q.steps,
});

// In the order people see them. A kind that is not here is left out.
const readers: Record<string, (q: never) => Question[]> = {
  'quick-coding': (q: Quick) => [
    {
      ...base('quick', q),
      level: q.group,
      prompt: q.ask.en + ' ' + formats[q.format],
      tamil: q.ask.ta,
      review: [q.why.en],
      reviewTa: [q.why.ta],
    },
  ],
  coding: (q: Coding) => [
    {
      ...base('coding', q),
      prompt: q.statement.join('\n\n'),
      tamil: q.tamil,
      code: q.examples
        .map((e) => e.input + '\n→ ' + e.output + (e.why ? '\n# ' + e.why : ''))
        .join('\n\n'),
      facts: q.limits,
      hints: q.hints,
      after: { title: 'Follow-up questions', points: q.followUps ?? [] },
      cost: q.time && q.space && { time: q.time.best, space: q.space.best },
      solution: q.solution && { Python: q.solution.python, JavaScript: q.solution.javascript },
      approaches: q.approaches,
      review: q.explain.en,
      reviewTa: q.explain.ta,
    },
  ],
  'system-design': (q: System) => [
    {
      ...base('system', q),
      requirements: q.must,
      facts: q.numbers,
      after: {
        title: 'What a good design shows',
        points: (q.checks ?? []).map((c) => ({ en: c.say, ta: c.ta ?? c.say })),
      },
      prompt: q.brief.join('\n\n'),
      tamil: q.ta,
      review: q.walk,
      reviewTa: [q.walkTa],
    },
  ],
  'tech-talk': spoken('tech'),
  behavioral: spoken('behavior'),
  'low-level-design': (q: Classes) => [
    {
      ...base('classes', q),
      prompt: q.brief.join('\n\n'),
      tamil: q.ta,
      requirements: q.must,
      hints: q.hints?.map((en, i) => ({ en, ta: q.hintsTa?.[i] ?? en })),
      after: { title: 'Then the requirements change', points: same(q.change) },
      review: q.shape,
      reviewTa: [q.shapeTa],
    },
  ],
  'code-review': (q: Code) => [
    {
      ...base('review', q),
      prompt: q.description.join('\n\n'),
      tamil: q.ta,
      code: q.code,
      solution: python(q.solution),
      review: q.bugs.map((b) => at(b.lines) + b.say),
      reviewTa: q.bugs.map((b) => at(b.lines) + b.ta),
    },
  ],
  'ai-build': (q: Build) => [
    {
      ...base('build', q),
      prompt: q.brief.join('\n\n'),
      tamil: q.ta,
      requirements: q.must,
      solution: python(q.solution),
      review: q.traps,
      reviewTa: [q.trapsTa],
    },
  ],
};

export type Library = { questions: Question[]; drills: Drill[] };
/** null when the app could not work with these: something is missing, or Home would have nothing to offer. */
export function readLibrary(entries: unknown): Library | null {
  try {
    // A newer API may have a format that this version of the app can't draw.
    const usable = (entries as Entry[]).filter(
      (e) => e.kind !== 'quick-coding' || Object.hasOwn(formats, (e as Quick).format),
    );
    const of = (kind: string) => usable.filter((e) => e.kind === kind);
    const questions = Object.entries(readers).flatMap(([kind, read]) => of(kind).flatMap((e) => read(e as never)));
    const drills = of('quick-coding').map((e) => drill(e as Quick));
    const texts = questions.flatMap((q) => [q.title, q.prompt, q.tamil, ...q.review, ...q.reviewTa]);
    const whole =
      texts.every((t) => typeof t === 'string') &&
      drills.every((d) => Array.isArray(d.choices) && Array.isArray(d.solution) && typeof d.code === 'string');
    return whole && drills.length && questions.some((q) => q.track === 'coding') ? { questions, drills } : null;
  } catch {
    return null;
  }
}

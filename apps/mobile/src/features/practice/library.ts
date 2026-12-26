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
  hint?: { en: string; ta: string };
};
/** A question as the API keeps it: services/api/src/questions/shapes.ts has each kind's shape. */
export type Entry = { kind: string; id: string; title: string; level: string; minutes: number };
type Both = { en: string; ta: string };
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
  examples: { input: string; output: string }[];
  hints: Both[];
  explain: { en: string[]; ta: string[] };
};
type System = Entry & { must: string[]; brief: string[]; ta: string; walk: string[]; walkTa: string };
type Talk = Entry & { count: number; pool: { ask: Both; points: string[]; ta: string }[] };
type Classes = Entry & { brief: string[]; ta: string; shape: string[]; shapeTa: string };
type Code = Entry & { description: string[]; ta: string; code: string; bugs: { say: string; ta: string }[] };
type Build = Entry & { brief: string[]; ta: string; traps: string[]; trapsTa: string };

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
      code: q.examples.map((e) => e.input + ' → ' + e.output).join('\n'),
      hint: q.hints[0],
      review: q.explain.en,
      reviewTa: q.explain.ta,
    },
  ],
  'system-design': (q: System) => [
    {
      ...base('system', q),
      requirements: q.must,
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
      review: q.bugs.map((b) => b.say),
      reviewTa: q.bugs.map((b) => b.ta),
    },
  ],
  'ai-build': (q: Build) => [
    {
      ...base('build', q),
      prompt: q.brief.join('\n\n'),
      tamil: q.ta,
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

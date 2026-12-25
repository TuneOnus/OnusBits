import { drills, drillId, formats } from './drills';
import coding from '../../../../../services/api/seed/coding.json';
import systems from '../../../../../services/api/seed/system-design.json';
import classes from '../../../../../services/api/seed/low-level-design.json';
import talk from '../../../../../services/api/seed/tech-talk.json';
import behavior from '../../../../../services/api/seed/behavioral.json';
import reviews from '../../../../../services/api/seed/code-review.json';
import builds from '../../../../../services/api/seed/ai-build.json';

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
type Base = { id: string; title: string; level: string; minutes: number };
function base(track: Track, { id, title, level, minutes }: Base) {
  return { id: track + '/' + id, track, title, level, minutes };
}
function spoken(track: 'tech' | 'behavior', topics: typeof talk | typeof behavior) {
  return topics.flatMap((t) =>
    t.pool.map((q, i) => ({
      ...base(track, t),
      id: track + '/' + t.id + '/' + i,
      minutes: Math.ceil(t.minutes / t.count),
      title: t.title + ' · ' + (i + 1),
      prompt: q.ask.en,
      tamil: q.ask.ta,
      review: q.points,
      reviewTa: [q.ta],
    })),
  );
}
export const questions: Question[] = [
  ...drills.map((d) => ({
    id: drillId(d),
    track: 'quick' as const,
    title: d.title,
    level: d.language,
    minutes: 1,
    prompt: d.ask[0] + ' ' + formats[d.kind],
    tamil: d.ask[1],
    review: [d.why[0]],
    reviewTa: [d.why[1]],
  })),
  ...coding.map((q) => ({
    ...base('coding', q),
    prompt: q.statement.join('\n\n'),
    tamil: q.tamil,
    code: q.examples.map((e) => e.input + ' → ' + e.output).join('\n'),
    hint: q.hints[0],
    review: q.explain.en,
    reviewTa: q.explain.ta,
  })),
  ...systems.map((q) => ({
    ...base('system', q),
    requirements: q.must,
    prompt: q.brief.join('\n\n'),
    tamil: q.ta,
    review: q.walk,
    reviewTa: [q.walkTa],
  })),
  ...spoken('tech', talk),
  ...spoken('behavior', behavior),
  ...classes.map((q) => ({
    ...base('classes', q),
    prompt: q.brief.join('\n\n'),
    tamil: q.ta,
    review: q.shape,
    reviewTa: [q.shapeTa],
  })),
  ...reviews.map((q) => ({
    ...base('review', q),
    prompt: q.description.join('\n\n'),
    tamil: q.ta,
    code: q.code,
    review: q.bugs.map((b) => b.say),
    reviewTa: q.bugs.map((b) => b.ta),
  })),
  ...builds.map((q) => ({
    ...base('build', q),
    prompt: q.brief.join('\n\n'),
    tamil: q.ta,
    review: q.traps,
    reviewTa: [q.trapsTa],
  })),
];
export const byId = new Map(questions.map((q) => [q.id, q]));

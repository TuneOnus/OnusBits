import type { Question } from '@/features/practice/library';

type Round = { id: string; time: number; confident: boolean };
const DAY = 86_400_000;
// Come back 3, 7 and 21 days after a good round, or the next day after a weak one, as on the website.
const gaps = [3, 7, 21];

/** Questions to do again today, the longest overdue first. Rounds are newest first. */
export function due(attempts: Round[], now = Date.now()): string[] {
  const seen = new Map<string, { last: Round; good: number }>();
  for (const a of attempts) {
    const s = seen.get(a.id) ?? { last: a, good: 0 };
    seen.set(a.id, { ...s, good: s.good + Number(a.confident) });
  }
  return [...seen]
    .filter(([, { last, good }]) => !(last.confident && good > gaps.length)) // remembered for good
    .map(([id, { last, good }]) => ({
      id,
      late: now - last.time - (last.confident ? gaps[good - 1] : 1) * DAY,
    }))
    .filter((x) => x.late >= 0)
    .sort((a, b) => b.late - a.late)
    .map((x) => x.id);
}

const levels = ['Easy', 'Medium', 'Hard'];
/** The next one of the same kind: new ones first, near the same level, then the ones that went badly. */
export function following(questions: Question[], latest: Map<string, boolean>, now: Question) {
  const level = levels.indexOf(now.level);
  const far = (q: Question) => Math.abs(levels.indexOf(q.level) - level);
  const rank = (q: Question) => (latest.has(q.id) ? 1 : 0);
  return questions
    .filter((q) => q.track === now.track && q.id !== now.id && latest.get(q.id) !== true)
    .sort((a, b) => rank(a) - rank(b) || far(a) - far(b))[0];
}

export const states = ['New', 'To retry', 'Done'] as const;
export type Progress = (typeof states)[number];
export const progressOf = (latest: Map<string, boolean>, id: string): Progress =>
  !latest.has(id) ? 'New' : latest.get(id) ? 'Done' : 'To retry';

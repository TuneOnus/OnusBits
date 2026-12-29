// The course: what a lesson that staff save must hold, and how their changes are laid over the course file.
import { z } from 'zod';

const text = (max: number) => z.string().max(max);
const words = z.strictObject({
  before: text(100_000).nullable(),
  after: text(20_000).nullable(),
  qa: z.array(z.strictObject({ q: z.string().min(1).max(1_000), a: text(20_000).nullable(), short: z.boolean().optional() })).max(40),
});
const lab = z.strictObject({
  status: z.enum(['run', 'not-run', 'unknown']),
  reason: text(1_000), run: text(2_000), key: z.boolean(), what: z.strictObject({ en: text(2_000), ta: text(2_000) }),
  files: z.array(z.strictObject({ name: z.string().trim().min(1).max(200), text: text(60_000) })).max(30),
  others: z.array(text(200)).max(100),
  output: text(20_000),
});
const lesson = z.strictObject({
  title: z.string().trim().min(1).max(200),
  stage: z.number().int().min(0).max(99),
  lab: lab.optional(),
  en: words.nullable(),
  ta: words.nullable(),
});
export type Lesson = z.infer<typeof lesson>;

export type CheckedLesson = { lesson: Lesson; problems?: undefined } | { lesson?: undefined; problems: string[] };
export function checkLesson(given: unknown): CheckedLesson {
  const r = lesson.safeParse(given);
  return r.success ? { lesson: r.data } : { problems: r.error.issues.slice(0, 20).map((i) => `${i.path.join('.') || 'lesson'}: ${i.message}`) };
}

export type Link = { id: string; title: string };
export type Outline = {
  id: string; title: string; stages: { n: number; name: string; hold: boolean; lessons: Link[]; notes: Link[] }[]; general: Link[];
  tracks?: { id: string; title: string; stages: number[] }[];
};
/** What staff changed of one page. `title` is the published one, or null when nothing is published. */
export type Change = { id: string; stage: number; added: boolean; title: string | null; hidden: boolean; position: number | null };

/** The list in the order staff chose. A page that has no chosen place stays after the one it follows. */
export function inOrder<T extends { id: string }>(list: T[], position: (id: string) => number | null | undefined): T[] {
  const placed = list.filter((l) => position(l.id) != null).sort((a, b) => position(a.id)! - position(b.id)!);
  list.forEach((l, i) => {
    if (position(l.id) == null) placed.splice(i ? placed.findIndex((p) => p.id === list[i - 1]!.id) + 1 : 0, 0, l);
  });
  return placed;
}

/** The list of lessons as people get it: published titles and added lessons, no hidden ones. */
export function publicOutline(file: Outline, changes: Change[]): Outline {
  const by = new Map(changes.map((c) => [c.id, c]));
  const shown = (list: Link[]) => list.filter((l) => !by.get(l.id)?.hidden).map((l) => ({ id: l.id, title: by.get(l.id)?.title ?? l.title }));
  return {
    ...file,
    general: shown(file.general),
    stages: file.stages.map((s) => {
      const added = changes.filter((c) => c.added && c.stage === s.n && c.title !== null).map((c) => ({ id: c.id, title: c.title! }));
      return { ...s, notes: shown(s.notes), lessons: shown(inOrder([...s.lessons, ...added], (id) => by.get(id)?.position)) };
    }),
  };
}

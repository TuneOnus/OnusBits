import { z } from 'zod';

// What the words of a page must hold before they are saved. Unknown fields are refused.
const words = (max: number) => z.string().trim().min(1).max(max);
/** Text that may hold links to pages of the app, as [words](/path). Other addresses are refused. */
const linked = words(1_000).refine((v) => [...v.matchAll(/\]\(([^)]*)\)/g)].every(([, to]) => /^\/(?!\/)[a-z0-9/#-]*$/.test(to!)), 'A link goes to a page of the app: [words](/path)');

/** The kinds of round that the website has a page for. */
export const webKinds = ['coding', 'ai-build', 'system-design', 'tech-talk', 'low-level-design', 'code-review', 'behavioral', 'resume'] as const;
const kind = z.enum(webKinds);
const tool = z.strictObject({ title: words(60), text: words(200), button: words(40) });

const home = z.strictObject({
  search: z.strictObject({ title: words(70), description: words(200) }),
  hero: z.strictObject({ label: words(40), title: words(60), accent: words(60), text: words(300), paths: words(40), interview: words(40) }),
  paths: z.strictObject({ title: words(60), items: z.array(z.strictObject({ kind, title: words(60), about: words(120) })).min(1).max(webKinds.length) })
    .refine((p) => new Set(p.items.map((i) => i.kind)).size === p.items.length, { message: 'Two paths have the same kind', path: ['items'] }),
  challenge: z.strictObject({ label: words(40), kind, id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/, 'The id of a question'), title: words(80), text: words(400), button: words(40) }),
  career: z.strictObject({ title: words(60), resume: tool, interview: tool }),
  faq: z.strictObject({ title: words(60), items: z.array(z.strictObject({ ask: words(160), answer: linked })).min(1).max(12) }),
});
export type Home = z.infer<typeof home>;

export type CheckedHome = { home: Home; problems?: undefined } | { home?: undefined; problems: string[] };
/** The words, or what is wrong with them, field by field. */
export function checkHome(given: unknown): CheckedHome {
  const r = home.safeParse(given);
  return r.success ? { home: r.data } : { problems: r.error.issues.slice(0, 20).map((i) => `${i.path.join('.') || 'page'}: ${i.message}`) };
}

// The words above and on the cards of the Practice and Interview pages. The cards' order is the order shown.
const top = z.strictObject({ label: words(40), title: words(60), text: words(300), heading: words(60) });
const site = z.strictObject({
  interview: top,
  practice: top,
  rounds: z.array(z.strictObject({ kind, title: words(60), about: words(120) })).min(1).max(webKinds.length)
    .refine((all) => new Set(all.map((r) => r.kind)).size === all.length, 'Two cards have the same kind'),
});
export type Site = z.infer<typeof site>;

export type CheckedSite = { site: Site; problems?: undefined } | { site?: undefined; problems: string[] };
export function checkSite(given: unknown): CheckedSite {
  const r = site.safeParse(given);
  return r.success ? { site: r.data } : { problems: r.error.issues.slice(0, 20).map((i) => `${i.path.join('.') || 'page'}: ${i.message}`) };
}

// The study guide of the website. A question is named by its id; one that isn't published is left out there.
const both = z.strictObject({ en: words(600), ta: words(600) });
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/, 'Use small letters, digits and -');
const ids = z.array(id).min(1).max(60);
const level = z.enum(['fresher', 'sde-1', 'sde-2']);
/** True when no two of them have the same key. */
const apart = <T>(list: T[], key: (x: T) => string) => new Set(list.map(key)).size === list.length;

const learn = z.strictObject({
  patterns: z.array(z.strictObject({ slug: id, topic: words(60), name: words(80), spot: both, move: both, stop: both, mistakes: both, questions: ids }))
    .min(1).max(150).refine((all) => apart(all, (p) => p.slug), 'Two patterns have the same slug'),
  paths: z.array(z.strictObject({ id: level, name: words(40), about: both, steps: z.array(z.strictObject({ title: words(80), questions: ids })).min(1).max(20) }))
    .min(1).max(3).refine((all) => apart(all, (p) => p.id), 'Two paths have the same id'),
  before: z.array(z.strictObject({ title: words(80), why: both, link: words(80), url: z.string().max(300).regex(/^https:\/\/[^\s/]+\.[^\s]+$/, 'A full https:// address') }))
    .min(1).max(20).refine((all) => apart(all, (x) => x.title), 'Two items have the same title'),
  guide: z.strictObject({
    questions: z.array(z.strictObject({ ask: both, options: z.tuple([both, both, both]) })).min(1).max(10),
    results: z.array(z.strictObject({ path: level, upTo: z.number().int().min(0).max(20), say: both })).min(1).max(3),
  }),
  coach: z.strictObject({ start: z.array(both).min(1).max(10), parts: z.record(z.string().max(30), both), link: both, loose: both, other: both }),
});
export type Learn = z.infer<typeof learn>;

export type CheckedLearn = { learn: Learn; problems?: undefined } | { learn?: undefined; problems: string[] };
export function checkLearn(given: unknown): CheckedLearn {
  const r = learn.safeParse(given);
  return r.success ? { learn: r.data } : { problems: r.error.issues.slice(0, 20).map((i) => `${i.path.join('.') || 'page'}: ${i.message}`) };
}

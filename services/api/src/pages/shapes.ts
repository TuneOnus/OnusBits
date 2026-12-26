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

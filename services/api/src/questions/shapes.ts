import { z } from 'zod';
import { boardParts } from './boardParts';

// What each kind of question must hold before it is saved: the shapes in the app's features/<kind>/types.ts.
// Unknown fields are refused, so a misspelt one is noticed.
const line = z.string().trim().min(1).max(600);
const long = z.string().trim().min(1).max(2_000);
const code = z.string().min(1).max(20_000).refine((v) => v.trim() !== '', 'Write some code');
const lines = z.array(long).min(1).max(20);
const both = z.strictObject({ en: line, ta: line });
const name = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,59}$/, 'Use a plain function or argument name');

export const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/, 'Use small letters, digits and -');
const card = {
  id: slug, title: z.string().trim().min(1).max(120), about: z.string().trim().min(1).max(200),
  level: z.enum(['Easy', 'Medium', 'Hard']), minutes: z.number().int().min(1).max(240), group: z.string().trim().min(1).max(60),
};

const tests = z.array(z.strictObject({ args: z.array(z.unknown()).max(10), expected: z.unknown(), hidden: z.boolean().optional() })).min(1).max(40)
  .refine((all) => all.some((t) => !t.hidden), 'At least one test must be visible')
  .refine((all) => all.every((t) => t.expected !== undefined), 'Every test needs an expected answer');
const params = z.array(name).max(10);
const rightArgs = (q: { params: string[]; tests: { args: unknown[] }[] }) => q.tests.every((t) => t.args.length === q.params.length);
const argsSay = { message: 'Every test needs one value for each argument', path: ['tests'] };

const cost = z.strictObject({ best: z.string().min(1).max(40), fine: z.array(z.string().min(1).max(40)).max(5).optional(), options: z.array(z.string().min(1).max(40)).min(2).max(10) })
  .refine((c) => [c.best, ...(c.fine ?? [])].every((x) => c.options.includes(x)), 'The right answers must be among the options');

const coding = z.strictObject({
  ...card, pattern: both, statement: lines, tamil: long,
  examples: z.array(z.strictObject({ input: long, output: long, why: z.string().max(600) })).min(1).max(6),
  limits: z.array(line).max(10), fn: z.strictObject({ python: name, javascript: name }), params, tests, time: cost, space: cost,
  hints: z.tuple([both, both, both]), followUps: z.tuple([both, both]),
  explain: z.strictObject({ en: lines, ta: lines }), solution: z.strictObject({ python: code, javascript: code }),
  approaches: z.array(z.strictObject({ name: both, idea: both, time: z.string().min(1).max(40), space: z.string().min(1).max(40), python: code })).min(1).max(6).optional(),
}).refine(rightArgs, argsSay);

const classes = z.strictObject({
  ...card, brief: lines, ta: long, must: lines, scenarios: lines, change: lines, hints: z.array(line).length(3), hintsTa: z.array(line).length(3).optional(), shape: lines, shapeTa: long,
});

const part = z.enum(boardParts as [string, ...string[]]);
const parts = z.array(part).min(1);
const design = z.strictObject({
  ...card, brief: lines, ta: long, numbers: lines, deeper: lines, must: lines, stories: lines, walk: lines, walkTa: long,
  checks: z.array(z.strictObject({ say: line, ta: line.optional(), why: line, has: parts.optional(), link: z.tuple([parts, parts]).optional() })
    .refine((c) => Boolean(c.has) !== Boolean(c.link), 'A check has either `has` or `link`')).min(1).max(12),
});

// The limits of the app's features/talk/input.ts: a round with more would be refused there.
const talk = z.strictObject({
  ...card, count: z.number().int().min(1).max(8),
  pool: z.array(z.strictObject({ skill: z.string().trim().min(1).max(60), ask: both, points: z.array(line).min(1).max(5), ta: line })).min(1).max(100),
}).refine((t) => t.pool.length >= t.count, { message: 'The pool has fewer questions than `count`', path: ['pool'] });

const build = z.strictObject({
  ...card, id: slug.regex(/^(agent|chat)-/, 'Start the id with agent- (the assistant edits) or chat- (it only talks)'),
  brief: lines, ta: long, must: lines, start: code, steps: z.array(z.strictObject({ say: long, code })).min(1).max(6),
  traps: lines, trapsTa: long, fn: name, params, tests, solution: code,
}).refine(rightArgs, argsSay);

const review = z.strictObject({
  ...card, description: lines, ta: long, code, fn: name, params, tests, solution: code,
  bugs: z.array(z.strictObject({ lines: z.tuple([z.number().int().min(1), z.number().int().max(500)]), severity: z.enum(['must', 'should', 'small']), say: long, ta: long })).min(1).max(10),
}).refine(rightArgs, argsSay).refine((q) => {
  const last = q.code.trimEnd().split('\n').length;
  return q.bugs.every((b) => b.lines[0] <= b.lines[1] && b.lines[1] <= last);
}, { message: 'A mistake points to lines that are not in the code', path: ['bugs'] });

// One tap to answer, in the mobile app only. The website has no page for this kind.
const formats = ['output', 'blank', 'bug', 'order', 'cost', 'trace'] as const;
const quick = z.strictObject({
  ...card, group: z.enum(['Python', 'JavaScript'], 'The group is the language: Python or JavaScript'), format: z.enum(formats), ask: both, why: both,
  code: z.string().max(2_000), choices: z.array(z.string().max(300).refine((v) => v.trim() !== '', 'Write something here')).min(2).max(8),
  solution: z.array(z.number().int().min(0)).min(1).max(8), steps: z.array(line).min(2).max(12).optional(),
}).superRefine((q, c) => {
  const wrong = (path: string, message: string) => c.addIssue({ code: 'custom', path: [path], message });
  const lines = q.format === 'order' || q.format === 'bug'; // the choices are the lines of the code
  if (new Set(q.choices).size < q.choices.length) wrong('choices', 'Two choices are the same');
  if (!lines && q.choices.length > 4) wrong('choices', 'At most 4 choices');
  if (new Set(q.solution).size < q.solution.length || q.solution.some((i) => i >= q.choices.length)) wrong('solution', 'Give the places of the choices, counted from 0');
  if (q.solution.length !== (q.format === 'order' ? q.choices.length : 1)) wrong('solution', q.format === 'order' ? 'Give the place of every line, in the right order' : 'One choice is right');
  if (!lines && !q.code.trim()) wrong('code', 'Write some code');
  if (q.format === 'blank' && !q.code.includes('___')) wrong('code', 'Mark the gap with ___');
  if ((q.format === 'trace') !== Boolean(q.steps)) wrong('steps', q.format === 'trace' ? 'A dry run needs its steps' : 'Only a dry run has steps');
});

// "Your resume" has no questions of its own: they come from the person's resume. Only its card can change.
const resume = z.strictObject({ ...card, id: z.literal('mine', 'This kind has only one entry, `mine`') });

const shapes: Record<string, z.ZodType<Question>> = {
  coding, 'low-level-design': classes, 'system-design': design, 'tech-talk': talk, behavioral: talk, 'ai-build': build, 'code-review': review, 'quick-coding': quick, resume,
};
export type Question = { id: string; title: string; about: string; level: string; minutes: number; group: string } & Record<string, unknown>;

export type Checked = { question: Question; problems?: undefined } | { question?: undefined; problems: string[] };

/** The question, or what is wrong with it, field by field. */
export function check(kind: string, given: unknown): Checked {
  if (!Object.hasOwn(shapes, kind)) return { problems: [`There is no kind "${kind.slice(0, 40)}"`] };
  const r = shapes[kind]!.safeParse(given);
  return r.success ? { question: r.data } : { problems: r.error.issues.slice(0, 20).map((i) => `${i.path.join('.') || 'question'}: ${i.message}`) };
}

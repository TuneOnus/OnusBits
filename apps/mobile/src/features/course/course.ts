// The courses and lessons as the website gives them: apps/web/src/features/course/types.ts.
export type Link = { id: string; title: string };
export type Stage = { n: number; name: string; hold: boolean; lessons: Link[]; notes: Link[] };
export type Track = { id: string; title: string; stages: number[] };
export type Course = { id: string; title: string; stages: Stage[]; general: Link[]; tracks?: Track[] };
export type Words = {
  before: string | null;
  after: string | null;
  qa: { q: string; a: string | null; short?: boolean }[];
};
export type Lab = {
  status: 'run' | 'not-run' | 'unknown';
  what: { en: string; ta: string };
  run: string;
  files: { name: string; text: string }[];
  output: string;
};
export type Page = { title: string; stage: number; lab?: Lab; en: Words | null; ta: Words | null };

const text = (v: unknown) => typeof v === 'string';
const links = (v: unknown) =>
  Array.isArray(v) && v.every((l) => l && text(l.id) && /^[\w.-]+$/.test(l.id) && text(l.title));
const words = (v: unknown) => {
  if (v === null) return true;
  const w = v as Words;
  return (
    !!w &&
    (w.before === null || text(w.before)) &&
    (w.after === null || text(w.after)) &&
    Array.isArray(w.qa) &&
    w.qa.every((x) => x && text(x.q) && (x.a === null || text(x.a)))
  );
};

/** null when this is not a course list the app can show. */
export function readCourse(given: unknown): Course | null {
  const c = given as Course | null;
  const good =
    !!c &&
    text(c.id) &&
    text(c.title) &&
    links(c.general) &&
    Array.isArray(c.stages) &&
    c.stages.every(
      (s) => s && Number.isInteger(s.n) && text(s.name) && links(s.lessons) && links(s.notes),
    ) &&
    (c.tracks === undefined ||
      (Array.isArray(c.tracks) &&
        c.tracks.every((t) => t && text(t.id) && text(t.title) && Array.isArray(t.stages))));
  return good ? c : null;
}
export function readPage(given: unknown): Page | null {
  const p = given as Page | null;
  if (!p || !text(p.title) || !words(p.en) || !words(p.ta) || !(p.en || p.ta)) return null;
  const lab = p.lab;
  const whole =
    !!lab &&
    !!lab.what &&
    Array.isArray(lab.files) &&
    lab.files.every((f) => f && text(f.name) && text(f.text)) &&
    text(lab.output);
  return whole ? p : { ...p, lab: undefined };
}

/** The courses people choose from, each with its stages in order. A list without tracks is one course. */
export function coursesOf(course: Course) {
  const tracks = course.tracks ?? [
    { id: course.id, title: course.title, stages: course.stages.map((s) => s.n) },
  ];
  return tracks
    .map((t) => {
      const stages = t.stages.flatMap((n) => course.stages.filter((s) => s.n === n));
      return { id: t.id, title: t.title, stages, lessons: stages.flatMap((s) => s.lessons) };
    })
    .filter((t) => t.lessons.length > 0);
}
export type OneCourse = ReturnType<typeof coursesOf>[number];

/** Where a lesson is: its course, its stage and the ones beside it. */
export function placeOf(course: Course, id: string) {
  const has = (s: Stage) => [...s.lessons, ...s.notes].some((l) => l.id === id);
  const track = coursesOf(course).find((t) => t.stages.some(has));
  const all = track?.stages.flatMap((s) => [...s.lessons, ...s.notes]) ?? [];
  const at = all.findIndex((l) => l.id === id);
  return {
    track,
    stage: track?.stages.find(has),
    before: at > 0 ? all[at - 1] : undefined,
    next: at >= 0 ? all[at + 1] : undefined,
  };
}

/** The lesson they were reading, or the first one not yet done. */
export function goOn(lessons: Link[], done: string[], last: string) {
  const open = lessons.filter((l) => !done.includes(l.id));
  return open.find((l) => l.id === last) ?? open[0];
}

export function minutes(words: Words) {
  const all = [words.before, words.after, ...words.qa.map((x) => x.a)].join(' ');
  return Math.max(1, Math.round(all.split(/\s+/).length / 180));
}

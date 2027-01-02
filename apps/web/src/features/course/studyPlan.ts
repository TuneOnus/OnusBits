/** What to study each day: the course's unfinished lessons, shared out over the days the person studies. */
export type PlanLesson = { id: string; title: string };
export type Settings = { course: string; perDay: number; week: 5 | 6 | 7 };
export type Day = { date: Date; lessons: PlanLesson[] };

/** Five days a week rests on Saturday and Sunday, six rests on Sunday. */
export const studies = (date: Date, week: Settings["week"]) =>
  week === 7 || (date.getDay() !== 0 && (week === 6 || date.getDay() !== 6));

const nextStudyDay = (after: Date, week: Settings["week"]) => {
  const d = new Date(after.getFullYear(), after.getMonth(), after.getDate() + 1);
  while (!studies(d, week)) d.setDate(d.getDate() + 1);
  return d;
};

export const dayKey = (d: Date) => d.toLocaleDateString("en-CA");

/**
 * `today` is what was set for today, so that finishing it doesn't bring tomorrow's lessons forward.
 * `coming` is every later study day until the course is finished.
 */
export function studyPlan(lessons: PlanLesson[], done: string[], s: Settings, now: Date, fixed: string[] | null) {
  const left = lessons.filter((l) => !done.includes(l.id));
  const today = !studies(now, s.week) ? []
    : fixed ? lessons.filter((l) => fixed.includes(l.id))
    : left.slice(0, s.perDay);
  const rest = left.filter((l) => !today.some((t) => t.id === l.id));
  const coming: Day[] = [];
  for (let i = 0, date = now; i < rest.length; i += s.perDay) {
    date = nextStudyDay(date, s.week);
    coming.push({ date, lessons: rest.slice(i, i + s.perDay) });
  }
  return { today, coming, left: left.length, finish: coming.at(-1)?.date ?? now };
}

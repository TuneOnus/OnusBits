import type { Level, Mode, Topic } from "@/shared/types";
import type { Entry } from "./history";

const levels: Level[] = ["Easy", "Medium", "Hard"];
const DAY = 86_400_000;

/** The level to try next: up after a good round, down after a weak one. */
export function levelFor(kind: string, history: Entry[]): Level {
  const last = history.find((e) => e.kind === kind && e.level && e.score !== null);
  if (!last) return "Easy";
  const step = last.score! >= 75 ? 1 : last.score! < 45 ? -1 : 0;
  return levels[Math.max(0, Math.min(2, levels.indexOf(last.level!) + step))];
}

/** A topic at the person's level that they haven't solved; the nearest level when that one is used up. */
export function pickNext(kind: string, topics: Topic[], history: Entry[], not?: string): Topic {
  const want = levels.indexOf(levelFor(kind, history));
  const times = (t: Topic) => history.filter((e) => e.kind === kind && e.topicId === t.id).length;
  const far = (t: Topic) => Math.abs(levels.indexOf(t.level) - want);
  const rest = topics.filter((t) => t.id !== not);
  return [...rest].sort((a, b) => Number(isSolved(kind, a.id, history)) - Number(isSolved(kind, b.id, history)) || far(a) - far(b) || times(a) - times(b))[0];
}

export const isSolved = (kind: string, topicId: string, history: Entry[]) =>
  history.some((e) => e.kind === kind && e.topicId === topicId && e.solved);

// Come back 3, 7 and 21 days after solving something, or the next day when it wasn't solved.
const gaps = [3, 7, 21];

/** Topics to do again today, the longest overdue first. */
export function due(history: Entry[], now: number): Entry[] {
  const byTopic = Map.groupBy(history, (e) => `${e.kind}/${e.topicId}`);
  const list: { e: Entry; late: number }[] = [];
  for (const [e, ...older] of byTopic.values()) {
    const solves = [e, ...older].filter((x) => x.solved).length;
    if (e.solved && solves > gaps.length) continue; // remembered for good
    const late = now - Date.parse(e.at) - (e.solved ? gaps[solves - 1] : 1) * DAY;
    if (late >= 0) list.push({ e, late });
  }
  return list.sort((a, b) => b.late - a.late).map((x) => x.e);
}

const dayKey = (t: number) => new Date(t).toLocaleDateString("en-CA");

/** Rounds finished on each of the last `days` days, oldest first. */
export function activity(history: Entry[], days: number, now: number) {
  const count = new Map<string, number>();
  for (const e of history) count.set(dayKey(Date.parse(e.at)), (count.get(dayKey(Date.parse(e.at))) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const day = dayKey(now - (days - 1 - i) * DAY);
    return { day, count: count.get(day) ?? 0 };
  });
}

/** Days in a row with practice. Today still counts as open until it ends. */
export function streak(history: Entry[], now: number) {
  const days = activity(history, 366, now).reverse();
  let n = 0;
  for (const d of days[0].count ? days : days.slice(1)) {
    if (!d.count) break;
    n++;
  }
  return n;
}

export const roomPath = (mode: Mode, kind: string, topicId: string) => `/${mode}/${kind}/${topicId}`;

export type Attempt = { id: string; time: number; confident: boolean; roundId?: string };
export type Remote = {
  id: string;
  kind: string;
  topicId: string;
  at: string;
  solved: boolean;
  title: string;
  score: number | null;
};
export function roundId(time: number) {
  return 'm_' + time.toString(36) + '_' + Math.random().toString(36).slice(2, 12);
}
export function entryFor(a: Attempt, title: string) {
  return {
    entry: {
      id: a.roundId,
      kind: 'mobile',
      topicId: a.id,
      at: new Date(a.time).toISOString(),
      title,
      mode: 'practice',
      level: null,
      score: a.id.startsWith('quick/') ? (a.confident ? 100 : 0) : null,
      solved: a.confident,
    },
    report: null,
  };
}
export function combine(local: Attempt[], remote: Remote[], known: (id: string) => boolean) {
  // Pre-sync attempts have no round ID. Keep each one without making it uploadable.
  const records = new Map<string | number, Attempt>();
  local.forEach((a, index) => records.set(a.roundId ?? index, a));
  for (const e of remote) {
    if (
      e.kind !== 'mobile' ||
      typeof e.id !== 'string' || !e.id ||
      !known(e.topicId) ||
      !Number.isFinite(Date.parse(e.at)) ||
      typeof e.solved !== 'boolean'
    )
      continue;
    records.set(e.id, { id: e.topicId, time: Date.parse(e.at), confident: e.solved, roundId: e.id });
  }
  return [...records.values()].sort((a, b) => b.time - a.time).slice(0, 3000);
}
/** A guest's rounds added to an account's own. Older ones get the ID that an upload needs. */
export function adopt(mine: Attempt[], guest: Attempt[]) {
  const ids = new Set(mine.map((a) => a.roundId));
  const added = guest
    .filter((a) => !a.roundId || !ids.has(a.roundId))
    .map((a) => ({ ...a, roundId: a.roundId ?? roundId(a.time) }));
  return [...mine, ...added].sort((a, b) => b.time - a.time).slice(0, 3000);
}
export function pending(local: Attempt[], remote: Remote[]) {
  const ids = new Set(remote.map((e) => e.id));
  return local.filter((a) => a.roundId && !ids.has(a.roundId));
}

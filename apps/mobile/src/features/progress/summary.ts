export function day(time: number) {
  const date = new Date(time);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
export function summary(attempts: { id: string; time: number; confident: boolean }[], now = Date.now()) {
  const days = new Set(attempts.map((a) => day(a.time)));
  const today = day(now);
  let streak = 0;
  const last = days.has(today) ? today : today - 1;
  while (days.has(last - streak)) streak++;
  const latest = new Map([...attempts].reverse().map((a) => [a.id, a.confident]));
  return {
    streak,
    latest,
    week: Array.from({ length: 7 }, (_, i) => ({
      label: 'SMTWTFS'[(today + i - 6 + 4) % 7],
      done: days.has(today + i - 6),
    })),
  };
}

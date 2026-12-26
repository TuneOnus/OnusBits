import type { formats } from './library';
export type Drill = {
  id: string;
  title: string;
  language: 'Python' | 'JavaScript';
  kind: keyof typeof formats;
  ask: [string, string];
  why: [string, string];
  code: string;
  choices: string[];
  solution: number[];
  steps?: string[];
};
export const drillId = (d: Drill) => 'quick/' + d.id;
export function selectChoice(d: Drill, picks: number[], index: number) {
  if (d.kind !== 'order') return [index];
  return picks.includes(index) ? picks.filter((i) => i !== index) : [...picks, index];
}
export function correct(d: Drill, picks: number[]) {
  return d.solution.length === picks.length && d.solution.every((v, i) => picks[i] === v);
}
export function nextDrill(drills: Drill[], latest: Map<string, boolean>, current?: Drill) {
  const pool = drills.filter((d) => d !== current);
  return pool.find((d) => !latest.has(drillId(d))) ?? pool.find((d) => !latest.get(drillId(d)));
}

import { record } from "@/features/progress";
import { api } from "@/shared/api";
import { getPerson, readOwn, removeOwn, writeOwn } from "@/shared/storage";
import type { Finished, RoundInfo } from "@/shared/types";
import { overall } from "./score";
import type { Report } from "./types";

const MAX_REPORTS = 60;
const getReports = (who?: string) => readOwn<Report[]>("reports", [], who).filter((r) => r.question); // the first reports didn't keep the question
export const getReport = (id: string) => getReports().find((r) => r.id === id);
const keep = (r: Report) => writeOwn("reports", [r, ...getReports().filter((x) => x.id !== r.id)].slice(0, MAX_REPORTS));

/** From this browser, or else from the account of whoever is signed in. */
export async function loadReport(id: string): Promise<Report | null> {
  const here = getReport(id);
  if (here || !getPerson()) return here ?? null;
  const r = await api<Report>(`/api/account/rounds/${encodeURIComponent(id)}`).catch(() => null);
  if (r) keep(r);
  return r;
}

/** Joins another person's reports in this browser ("" = nobody signed in) to one's own. */
export function moveReports(from: string) {
  writeOwn("reports", [...getReports(), ...getReports(from)].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, MAX_REPORTS));
  removeOwn("reports", from);
}

export function saveReport(info: RoundInfo<any, any>, r: Report) {
  keep(r);
  record({
    id: r.id, kind: r.kind, topicId: r.question.id, title: r.question.title, level: r.question.level, mode: r.mode, at: r.at,
    score: overall(info, r),
    solved: info.solved(r.question, r.work),
  });
}

/** Saves a finished round as a report that still waits for its review. Returns the report's id. */
export function openReport(info: RoundInfo<any, any>, round: Finished) {
  const id = crypto.randomUUID();
  saveReport(info, { ...round, id, at: new Date().toISOString(), review: null, reviewState: "pending" });
  return id;
}

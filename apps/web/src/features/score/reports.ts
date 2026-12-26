import { record } from "@/features/progress";
import { api } from "@/shared/api";
import { getPerson, readOwn, removeOwn, writeOwn } from "@/shared/storage";
import type { Finished, RoundInfo } from "@/shared/types";
import { overall } from "./score";
import type { Report } from "./types";

const MAX_REPORTS = 60;
const getReports = (who?: string) => readOwn<Report[]>("reports", [], who).filter((r) => r.question); // the first reports didn't keep the question
export const getReport = (id: string) => getReports().find((r) => r.id === id);
/** Writes the newest reports that fit: a full browser drops the oldest ones, never the one just made. */
function store(reports: Report[]) {
  let all = reports.slice(0, MAX_REPORTS);
  while (!writeOwn("reports", all)) {
    if (all.length < 2) return false;
    all = fewer(all);
  }
  return true;
}
const fewer = (all: Report[]) => all.slice(0, Math.floor(all.length * 0.8));
const keep = (r: Report) => store([r, ...getReports().filter((x) => x.id !== r.id)]);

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
  const theirs = getReports(from);
  const all = [...getReports(), ...theirs].sort((a, b) => (a.at < b.at ? 1 : -1));
  // Removed first, because the browser may not have room for both copies.
  removeOwn("reports", from);
  if (!store(all)) writeOwn("reports", theirs, from);
}

export function saveReport(info: RoundInfo<any, any>, r: Report) {
  keep(r);
  const entry = {
    id: r.id, kind: r.kind, topicId: r.question.id, title: r.question.title, level: r.question.level, mode: r.mode, at: r.at,
    score: overall(info, r),
    solved: info.solved(r.question, r.work),
  };
  // The line in the history matters more than the oldest reports.
  while (!record(entry)) {
    const all = getReports();
    if (all.length < 2 || !writeOwn("reports", fewer(all))) return;
  }
}

/** Saves a finished round as a report that still waits for its review. Returns the report's id. */
export function openReport(info: RoundInfo<any, any>, round: Finished) {
  const id = crypto.randomUUID();
  saveReport(info, { ...round, id, at: new Date().toISOString(), review: null, reviewState: "pending" });
  return id;
}

import { record } from "@/features/progress";
import { read, write } from "@/shared/storage";
import type { Finished, RoundInfo } from "@/shared/types";
import { overall } from "./score";
import type { Report } from "./types";

const MAX_REPORTS = 60;
const getReports = () => read<Report[]>("reports", []).filter((r) => r.question); // the first reports didn't keep the question
export const getReport = (id: string) => getReports().find((r) => r.id === id);

export function saveReport(info: RoundInfo<any, any>, r: Report) {
  write("reports", [r, ...getReports().filter((x) => x.id !== r.id)].slice(0, MAX_REPORTS));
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

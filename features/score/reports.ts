import { record } from "@/features/progress";
import { read, write } from "@/shared/storage";
import type { Finished, RoundInfo } from "@/shared/types";
import { overall } from "./score";
import type { Report } from "./types";

const MAX_REPORTS = 60;
const getReports = () => read<Report[]>("reports", []);
export const getReport = (id: string) => getReports().find((r) => r.id === id);

export function saveReport(info: RoundInfo<any>, r: Report) {
  write("reports", [r, ...getReports().filter((x) => x.id !== r.id)].slice(0, MAX_REPORTS));
  record({
    id: r.id, kind: r.kind, topicId: r.topicId, title: r.title, mode: r.mode, at: r.at,
    level: info.topics.find((t) => t.id === r.topicId)?.level ?? null,
    score: overall(info, r),
    solved: info.solved(r.topicId, r.work),
  });
}

/** Saves a finished round as a report that still waits for its review. Returns the report's id. */
export function openReport(info: RoundInfo<any>, round: Finished) {
  const id = crypto.randomUUID();
  saveReport(info, { ...round, id, at: new Date().toISOString(), review: null, reviewState: "pending" });
  return id;
}

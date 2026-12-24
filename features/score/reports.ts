import type { CodingRound } from "@/features/coding";
import { read, write } from "@/shared/storage";
import type { Report } from "./types";

const MAX_REPORTS = 50;
export const getReports = () => read<Report[]>("reports", []);
export const getReport = (id: string) => getReports().find((r) => r.id === id);
export const saveReport = (r: Report) =>
  write("reports", [r, ...getReports().filter((x) => x.id !== r.id)].slice(0, MAX_REPORTS));

/** Saves a finished round as a report that still waits for its review. Returns the report's id. */
export function openReport(round: CodingRound) {
  const id = crypto.randomUUID();
  saveReport({ ...round, id, at: new Date().toISOString(), review: null, reviewState: "pending" });
  return id;
}

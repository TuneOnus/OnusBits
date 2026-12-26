import { api } from "@/shared/api";

/** null: the app's own daily setting (`appCallsPerDay`, unknown until the first AI call), or no limit for one person. */
export type Limits = { callsPerDay: number | null; callsPerPerson: number | null; appCallsPerDay: number | null; usedToday: number; version: number };
export type Change = Pick<Limits, "callsPerDay" | "callsPerPerson">;

export const readLimits = () => api<Limits>("/ai-limits");
export const saveLimits = (version: number, change: Change) => api<Limits>("/ai-limits", "PUT", { version, ...change });

/** The daily limit that counts now. null: not known yet. */
export const dayLimit = (l: Limits) => l.callsPerDay ?? l.appCallsPerDay;
export const aiOff = (l: Change) => l.callsPerDay === 0 || l.callsPerPerson === 0;

const MAX = 1_000_000; // as in the API
/** A typed limit: empty is null, anything but a whole number from 0 to a million is refused. */
export function readLimit(text: string): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  return /^\d{1,7}$/.test(t) && Number(t) <= MAX ? Number(t) : undefined;
}

import { codingInfo } from "@/features/coding";
import type { RoundInfo } from "@/shared/types";

// Every kind of round, in the order people see them. A new kind joins here, in rooms.ts and in server-rounds.ts.
const all: RoundInfo<any>[] = [codingInfo];
export const rounds = Object.fromEntries(all.map((r) => [r.kind, r]));
export const isMode = (m: string) => m === "interview" || m === "practice";

import { buildInfo, reviewInfo } from "@/features/ai-skills";
import { classesInfo } from "@/features/classes";
import { codingInfo } from "@/features/coding";
import { designInfo } from "@/features/design";
import { behavioralInfo, resumeInfo, techInfo } from "@/features/talk";
import type { RoundInfo } from "@/shared/types";

// Every kind of round, in the order people see them. A new kind joins here, in rooms.ts and in server-rounds.ts.
const all: RoundInfo<any, any>[] = [codingInfo, classesInfo, designInfo, techInfo, behavioralInfo, resumeInfo, buildInfo, reviewInfo];
export const rounds = Object.fromEntries(all.map((r) => [r.kind, r]));
export const isMode = (m: string) => m === "interview" || m === "practice";

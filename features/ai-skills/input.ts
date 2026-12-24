import { z } from "zod";
import type { BuildWork, ReviewWork } from "./types";

const code = z.string().max(20_000);
const seniority = z.enum(["junior", "mid", "senior"]);
const result = z.object({ passed: z.number().int().min(0), total: z.number().int().min(1) }).nullable();
const messages = z.array(z.object({ who: z.enum(["you", "assistant"]), text: z.string().max(12_000) })).max(60);
const count = z.number().int().min(0).max(1_000);

export const reviewShape: z.ZodType<ReviewWork> = z.object({
  seniority, fixed: code, result,
  comments: z.array(z.object({ line: z.number().int().min(1).max(500), severity: z.enum(["must", "should", "small"]), text: z.string().max(1_000) })).max(40),
  decision: z.enum(["", "merge", "change"]),
});
export const buildShape: z.ZodType<BuildWork> = z.object({
  seniority, code, result, messages, plan: z.string().max(3_000), taken: count, refused: count, runs: count, checkedLast: z.boolean(),
});
export const AssistInput = z.object({
  topicId: z.string().max(60), coach: z.enum(["en", "ta"]), plan: z.string().max(3_000), code, messages: messages.min(1),
});

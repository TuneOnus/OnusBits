import { z } from "zod";
import type { TalkWork } from "./types";

const text = z.string().max(600);
export const shape: z.ZodType<TalkWork> = z.object({
  questions: z.array(z.object({ skill: z.string().max(60), ask: z.object({ en: text, ta: text }), points: z.array(text).max(5), ta: text })).min(1).max(8),
  at: z.number().int().min(0).max(7),
  answers: z.array(z.string().max(4_000)).max(8),
  answered: z.number().int().min(0).max(8),
  context: z.string().max(16_000),
});

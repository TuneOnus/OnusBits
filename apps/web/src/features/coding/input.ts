import { z } from "zod";
import type { CodingWork } from "./types";

export const shape: z.ZodType<CodingWork> = z.object({
  codeLang: z.enum(["python", "javascript"]),
  code: z.string().max(20_000),
  hintsUsed: z.number().int().min(0).max(3),
  explainedFirst: z.boolean(),
  sawSolution: z.boolean(),
  submission: z
    .object({
      passed: z.number().int().min(0),
      total: z.number().int().min(1),
      time: z.string().max(40),
      space: z.string().max(40),
      firstProblem: z.string().max(1_000),
    })
    .nullable(),
});

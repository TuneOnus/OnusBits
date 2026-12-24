import { z } from "zod";
import { RoundInput } from "@/features/coding/server";

export const ReportInput = RoundInput.extend({
  hintsUsed: z.number().int().min(0).max(3),
  explainedFirst: z.boolean(),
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

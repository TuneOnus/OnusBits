import { z } from "zod";

export const RoundInput = z.object({
  problemId: z.string().max(60),
  coach: z.enum(["en", "ta"]),
  codeLang: z.enum(["python", "javascript"]),
  code: z.string().max(20_000),
  turns: z
    .array(z.object({ who: z.enum(["interviewer", "candidate", "event"]), text: z.string().max(4_000) }))
    .max(120),
});

export const InterviewerInput = RoundInput.extend({ stage: z.enum(["explain", "code", "discuss"]) });

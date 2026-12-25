import { z } from "zod";

const common = {
  kind: z.string().max(30),
  topicId: z.string().max(60),
  coach: z.enum(["en", "ta"]),
  company: z.string().max(60),
  turns: z
    .array(z.object({ who: z.enum(["interviewer", "candidate", "event"]), text: z.string().max(4_000) }))
    .max(120),
  mode: z.enum(["interview", "practice"]),
  work: z.unknown(),
};
export const AskInput = z.object({ ...common, stage: z.string().max(20) });
export const ReviewInput = z.object(common);

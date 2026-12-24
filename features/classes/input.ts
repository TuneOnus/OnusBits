import { z } from "zod";
import type { ClassWork } from "./types";

const code = z.string().max(40_000);
export const shape: z.ZodType<ClassWork> = z.object({
  lang: z.enum(["python", "javascript", "typescript", "java", "cpp", "go"]),
  first: code,
  code,
  hintsUsed: z.number().int().min(0).max(3),
});

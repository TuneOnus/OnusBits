import { z } from "zod";
import { getPart } from "./parts";
import type { DesignWork } from "./types";

const id = z.string().max(60);
export const shape: z.ZodType<DesignWork> = z.object({
  nodes: z.array(z.object({ id, part: id.refine((p) => getPart(p)), label: z.string().max(60), x: z.number(), y: z.number() })).max(120),
  edges: z.array(z.object({ from: id, to: id })).max(300),
  notes: z.string().max(8_000),
  hintsUsed: z.number().int().min(0).max(20),
});

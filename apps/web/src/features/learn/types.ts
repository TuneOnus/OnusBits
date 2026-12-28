import type first from "@seed/pages/learn.json";
import type { Both } from "@/shared/types";

type Words = typeof first;
/** The study pages, changed from the admin. Their shape is checked by the API (services/api/src/pages/shapes.ts). */
export type Learn = Omit<Words, "coach"> & {
  coach: { start: Both[]; parts: Record<string, Both | undefined>; link: Both; loose: Both; other: Both };
};
export type Pattern = Learn["patterns"][number];
export type StudyPath = Learn["paths"][number];

import type { Topic } from "@/shared/types";
import type { EditorLang } from "@/shared/Editor";

export type ClassTopic = Topic & {
  brief: string[];
  ta: string;
  must: string[];
  /** Small stories to follow through the code. */
  scenarios: string[];
  /** Part 2: what changes after the first version is submitted. */
  change: string[];
  hints: string[];
  /** The same hints in Tamil. Without them, the English shows. */
  hintsTa?: string[];
  /** One good shape, class by class, and how part 2 fits it. */
  shape: string[];
  shapeTa: string;
};

export type ClassWork = {
  lang: EditorLang;
  /** The first version, kept when part 2 opens. Empty until then. */
  first: string;
  code: string;
  hintsUsed: number;
};

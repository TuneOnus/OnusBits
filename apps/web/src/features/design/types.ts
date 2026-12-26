import type { Topic } from "@/shared/types";

/** A rule the app can check on the board: one of these parts is there, or an arrow leads from one group to another.
 * `ta` is `say` in Tamil. Without it, the English shows. */
export type Check = { say: string; ta?: string; why: string; has?: string[]; link?: [from: string[], to: string[]] };

export type DesignTopic = Topic & {
  brief: string[];
  ta: string;
  numbers: string[];
  /** Asked after the board is submitted, one at a time. */
  deeper: string[];
  checks: Check[];
  /** What the reviewer goes through on the board: things it must do, then small stories to follow along the arrows. */
  must: string[];
  stories: string[];
  /** How a strong design works, step by step. */
  walk: string[];
  walkTa: string;
};

export type Node = { id: string; part: string; label: string; x: number; y: number };
export type Edge = { from: string; to: string };
export type DesignWork = { nodes: Node[]; edges: Edge[]; notes: string; hintsUsed: number };

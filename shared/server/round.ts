import type { z } from "zod";
import type { Coach, Turn } from "../types";

/** What the server needs to run one kind of round. `W` is the round's own data, checked by `shape`. */
export type ServerRound<W> = {
  shape: z.ZodType<W>;
  /** Null when the topic doesn't exist. */
  facts: (topicId: string, work: W) => string | null;
  /** How the interviewer runs this round, on top of the rules for every round. */
  rules: string;
  now: (work: W) => string;
  demo: (topicId: string, work: W, stage: string, coach: Coach, turns: Turn[]) => string;
  /** The parts the AI scores: key, then what the score means. */
  scores: Record<string, string>;
  /** Scores that make no sense when nothing was said. */
  talkScores: string[];
  /** Things the reviewer goes through one by one, with proof from the work. */
  checklist?: (topicId: string, work: W) => string[];
  result: (topicId: string, work: W) => string;
};

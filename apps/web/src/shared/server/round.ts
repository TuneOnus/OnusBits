import type { z } from "zod";
import type { Coach, Topic, Turn } from "../types";

/** What the server needs to run one kind of round. `W` is the round's own data, checked by `shape`. */
export type ServerRound<W, Q extends Topic = Topic> = {
  shape: z.ZodType<W>;
  facts: (question: Q, work: W) => string;
  /** How the interviewer runs this round, on top of the rules for every round. */
  rules: string;
  now: (work: W) => string;
  demo: (question: Q, work: W, stage: string, coach: Coach, turns: Turn[]) => string;
  /** The parts the AI scores: key, then what the score means. */
  scores: Record<string, string>;
  /** Scores that make no sense when nothing was said. */
  talkScores: string[];
  /** Things the reviewer goes through one by one, with proof from the work. */
  checklist?: (question: Q, work: W) => string[];
  result: (question: Q, work: W) => string;
};

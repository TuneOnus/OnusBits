import type { Both, Topic } from "@/shared/types";

export type Question = {
  skill: string;
  ask: Both;
  /** What a strong answer covers. Shown after answering, and given to the interviewer. */
  points: string[];
  ta: string;
};

/** A set to talk through: `count` questions are drawn from `pool` each time. */
export type TalkTopic = Topic & { pool: Question[]; count: number };

export type TalkWork = {
  questions: Question[];
  at: number;
  /** Written answers, in practice only. */
  answers: string[];
  answered: number;
  /** The person's resume and the job, when the questions come from them. */
  context: string;
};

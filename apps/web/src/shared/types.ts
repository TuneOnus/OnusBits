import type { ReactNode } from "react";

export type Coach = "en" | "ta";
export type Both = { en: string; ta: string };
export type Level = "Easy" | "Medium" | "Hard";
// interview = a voice interviewer leads. practice = work alone, then get it scored.
export type Mode = "interview" | "practice";

// `event` lines are things that happened in the app (code submitted), not speech.
export type Turn = { who: "interviewer" | "candidate" | "event"; text: string };

export type Topic = { id: string; title: string; about: string; level: Level; minutes: number; group: string };

/** A question of any kind: its card, and the parts only its own feature knows. */
export type Question = Topic & Record<string, any>;

/** Everything a finished round leaves behind. `work` belongs to the feature that made it. */
export type Finished<W = unknown> = {
  kind: string;
  /** As it was in this round, so that a later edit never changes an old report. */
  question: Topic;
  coach: Coach;
  mode: Mode;
  company: string;
  seconds: number;
  turns: Turn[];
  work: W;
};

export type Part = { key: string; label: string; weight: number; by: "app" | "ai"; needsTalk?: true };

/** `enabled` is false when the app runs without accounts. `chat`: this person may use the support chat (staging only). */
export type Me = { enabled: boolean; username: string | null; chat?: true };

/** The AI interviewer as something to buy (amount in paise). `state` is null for someone who isn't signed in;
 * "review" means that money arrived but gave no access, and a person has to look. */
export type Purchase = { offer: { title: string; amount: number } | null; state: "none" | "paid" | "review" | null };

/** What a kind of round tells the rest of the app about itself. */
export type RoundInfo<W, Q extends Topic = Topic> = {
  kind: string;
  name: string;
  about: string;
  parts: Part[];
  appScores: (question: Q, work: W) => Record<string, number>;
  /** Points taken off for help used, with the reason. */
  minus?: (work: W) => { points: number; why: string };
  solved: (question: Q, work: W) => boolean;
  /** The work can be opened again and carried on. */
  keep?: true;
  Details: (p: { question: Q; work: W; coach: Coach }) => ReactNode;
};

export type RoomProps<W, Q extends Topic = Topic> = { question: Q; mode: Mode; onFinish: (f: Finished<W>) => void; initial?: W };

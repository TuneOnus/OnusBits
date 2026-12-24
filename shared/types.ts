import type { ReactNode } from "react";

export type Coach = "en" | "ta";
export type Both = { en: string; ta: string };
export type Level = "Easy" | "Medium" | "Hard";
// interview = a voice interviewer leads. practice = work alone, then get it scored.
export type Mode = "interview" | "practice";

// `event` lines are things that happened in the app (code submitted), not speech.
export type Turn = { who: "interviewer" | "candidate" | "event"; text: string };

export type Topic = { id: string; title: string; about: string; level: Level; minutes: number; group: string };

/** Everything a finished round leaves behind. `work` belongs to the feature that made it. */
export type Finished<W = unknown> = {
  kind: string;
  topicId: string;
  title: string;
  coach: Coach;
  mode: Mode;
  company: string;
  seconds: number;
  turns: Turn[];
  work: W;
};

export type Part = { key: string; label: string; weight: number; by: "app" | "ai"; needsTalk?: true };

/** What a kind of round tells the rest of the app about itself. */
export type RoundInfo<W> = {
  kind: string;
  name: string;
  about: string;
  topics: Topic[];
  parts: Part[];
  appScores: (topicId: string, work: W) => Record<string, number>;
  /** Points taken off for help used, with the reason. */
  minus?: (work: W) => { points: number; why: string };
  solved: (topicId: string, work: W) => boolean;
  /** The work can be opened again and carried on. */
  keep?: true;
  Details: (p: { topicId: string; work: W; coach: Coach }) => ReactNode;
};

export type RoomProps<W> = { id: string; mode: Mode; onFinish: (f: Finished<W>) => void; initial?: W };

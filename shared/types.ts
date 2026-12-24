export type Coach = "en" | "ta";
export type Both = { en: string; ta: string };

// `event` lines are things that happened in the app (code submitted), not speech.
export type Turn = { who: "interviewer" | "candidate" | "event"; text: string };

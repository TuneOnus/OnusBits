import type { z } from "zod";
import type { Turn } from "../types";

/** What every AI company's file must offer. */
export type Provider = {
  /** The interviewer's next spoken line. */
  say: (system: string, turns: Turn[], now: string) => Promise<string>;
  /** An assessment in a fixed shape. */
  judge: <T extends z.ZodType>(system: string, material: string, shape: T) => Promise<z.infer<T>>;
};

/** A failure with words to show the person. Details stay in the server log, never the key. */
export class AiError extends Error {
  constructor(readonly status: number, readonly say: string, detail = "") {
    super(detail || say);
  }
}
export const noAnswer = (why: unknown) => new AiError(502, "The interviewer had no answer this time. Try again.", `no answer: ${why}`);
export const unreachable = () => new AiError(504, "The AI service didn't answer. Check the connection and try again.");
export const badKey = (name: string) => new AiError(502, `The API key was not accepted. Check ${name}.`);
export const busy = () => new AiError(503, "The AI service is busy or its limit is used up. Wait a minute and try again.");
export const failed = (status: unknown) => new AiError(502, `The AI service returned an error (${status}). Try again.`);

/** The day's allowance is used up: waiting a minute won't help. */
export class OutOfQuota extends AiError {
  constructor(say = "இன்னைக்கான AI limit முடிஞ்சது, நாளைக்கு மறுபடி கிடைக்கும். (Today's AI limit is used up. It opens again tomorrow.)") {
    super(429, say);
  }
}
/** One person's share of the day is used up. */
export class PersonQuota extends OutOfQuota {
  constructor() {
    super("உங்களுக்கான இன்னைக்கு AI limit முடிஞ்சது, நாளைக்கு மறுபடி கிடைக்கும். (Your AI limit for today is used up. It opens again tomorrow.)");
  }
}

/** The admin's limits can't be read, so nothing is spent: the cost must stay within them. */
export class LimitUnknown extends OutOfQuota {
  constructor() {
    super("AI limit-ஐ இப்போ சரிபார்க்க முடியல, கொஞ்ச நேரம் கழிச்சு மறுபடி முயற்சி பண்ணுங்க. (The AI limit can't be checked just now. Try again in a while.)");
  }
}

export const START = "The candidate joined the interview and can see the screen.";
export const spoken = (t: Turn) => (t.who === "event" ? `<event>${t.text}</event>` : t.text);

import { z } from "zod";
import { judge, say } from "@/shared/server/ai";
import type { ServerRound } from "@/shared/server/round";
import type { Coach, Mode, Turn } from "@/shared/types";
import { interviewerPrompt, reviewerPrompt, transcript } from "./prompts";
import type { Review } from "./types";

export { AskInput, ReviewInput } from "./input";

type Common = { topicId: string; coach: Coach; company: string; mode: Mode; turns: Turn[] };

export const nextLine = <W>(round: ServerRound<W>, work: W, facts: string, r: Common & { stage: string }) =>
  say(
    interviewerPrompt(r.coach, r.company, round.rules, facts),
    r.turns,
    `<now>\nStage: ${r.stage}\n${round.now(work)}\n</now>\nSay your next line.`,
  );

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export async function review<W>(round: ServerRound<W>, work: W, facts: string, r: Common): Promise<Review> {
  const scores = Object.fromEntries(
    Object.entries(round.scores).filter(([k]) => r.mode === "interview" || !round.talkScores.includes(k)),
  );
  const keys = Object.keys(scores);
  const shape = z.object({
    scores: z.object(Object.fromEntries(keys.map((k) => [k, z.number()]))),
    summary: z.string().describe("Two sentences on how it went"),
    strengths: z.array(z.string()).describe("One to three"),
    improvements: z.array(z.string()).describe("Two or three"),
    sampleAnswer: z.string().describe("How a strong candidate would say it aloud, in four to six sentences"),
    answers: z.array(z.object({ question: z.string(), score: z.number(), feedback: z.string(), better: z.string() })),
  });
  const res = await judge(
    reviewerPrompt(r.coach, r.company, scores, facts),
    `${transcript(r.turns)}\n<result>\n${round.result(r.topicId, work)}\n</result>`,
    shape,
  );
  return { ...res, answers: res.answers.map((a) => ({ ...a, score: clamp(a.score) })), scores: Object.fromEntries(keys.map((k) => [k, clamp(res.scores[k])])) };
}

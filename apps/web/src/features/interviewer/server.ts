import { z } from "zod";
import { judge, say } from "@/shared/server/ai";
import type { ServerRound } from "@/shared/server/round";
import type { Coach, Mode, Topic, Turn } from "@/shared/types";
import { interviewerPrompt, reviewerPrompt, transcript } from "./prompts";
import type { Review } from "./types";

export { AskInput, ReviewInput } from "./input";
export { language } from "./prompts";

type Common = { coach: Coach; company: string; mode: Mode; turns: Turn[] };

export const nextLine = <W>(round: ServerRound<W, any>, work: W, facts: string, r: Common & { stage: string }) =>
  say(
    interviewerPrompt(r.coach, r.company, round.rules, facts),
    r.turns,
    `<now>\nStage: ${r.stage}\n${round.now(work)}\n</now>\nSay your next line.`,
  );

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export async function review<W, Q extends Topic>(round: ServerRound<W, Q>, question: Q, work: W, facts: string, r: Common): Promise<Review> {
  const scores = Object.fromEntries(
    Object.entries(round.scores).filter(([k]) => r.mode === "interview" || !round.talkScores.includes(k)),
  );
  const keys = Object.keys(scores);
  const list = round.checklist?.(question, work) ?? [];
  const result = round.result(question, work);
  const shape = z.object({
    scores: z.object(Object.fromEntries(keys.map((k) => [k, z.number()]))),
    summary: z.string().describe("Two sentences on how it went"),
    strengths: z.array(z.string()).describe("One to three"),
    improvements: z.array(z.string()).describe("Two or three"),
    sampleAnswer: z.string().describe("How a strong candidate would say it aloud, in four to six sentences"),
    checks: z.array(z.object({ number: z.number(), state: z.enum(["met", "partly", "missed"]), why: z.string(), quote: z.string() })),
    answers: z.array(z.object({ question: z.string(), score: z.number(), feedback: z.string(), better: z.string() })),
  });
  const res = await judge(
    reviewerPrompt(r.coach, r.company, scores, facts, list),
    `${transcript(r.turns)}\n<result>\n${result}\n</result>`,
    shape,
  );
  const checks = list.map((say, i) => {
    const c = res.checks.find((x) => x.number === i + 1);
    // A quote that isn't in the work is no proof, so it isn't shown.
    return { say, state: c?.state ?? ("missed" as const), why: c?.why ?? "", quote: c && result.includes(c.quote) ? c.quote : "" };
  });
  return { ...res, checks, answers: res.answers.map((a) => ({ ...a, score: clamp(a.score) })), scores: Object.fromEntries(keys.map((k) => [k, clamp(res.scores[k])])) };
}

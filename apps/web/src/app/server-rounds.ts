import { buildRound, reviewRound } from "@/features/ai-skills/server";
import { classesRound } from "@/features/classes/server";
import { codingRound } from "@/features/coding/server";
import { designRound } from "@/features/design/server";
import { behavioralRound, techRound } from "@/features/talk/server";
import { getQuestion } from "@/features/questions/server";
import type { ServerRound } from "@/shared/server/round";

const rounds: Record<string, ServerRound<any, any>> = {
  coding: codingRound,
  "ai-build": buildRound,
  "code-review": reviewRound,
  "low-level-design": classesRound,
  "system-design": designRound,
  "tech-talk": techRound,
  behavioral: behavioralRound,
  resume: behavioralRound,
};

/** The round and its checked data, or null when the request makes no sense. */
export async function openRound(input: { kind: string; topicId: string; work?: unknown }) {
  const round = Object.hasOwn(rounds, input.kind) ? rounds[input.kind] : null;
  const work = round?.shape.safeParse(input.work);
  if (!round || !work?.success) return null;
  const question = await getQuestion(input.kind, input.topicId);
  return question && { round, question, work: work.data, facts: round.facts(question, work.data) };
}

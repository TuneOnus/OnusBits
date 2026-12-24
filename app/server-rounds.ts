import { buildRound, reviewRound } from "@/features/ai-skills/server";
import { classesRound } from "@/features/classes/server";
import { codingRound } from "@/features/coding/server";
import { designRound } from "@/features/design/server";
import { behavioralRound, techRound } from "@/features/talk/server";
import type { ServerRound } from "@/shared/server/round";

const rounds: Record<string, ServerRound<any>> = {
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
export function openRound(input: { kind: string; topicId: string; work?: unknown }) {
  const round = Object.hasOwn(rounds, input.kind) ? rounds[input.kind] : null;
  const work = round?.shape.safeParse(input.work);
  if (!round || !work?.success) return null;
  const facts = round.facts(input.topicId, work.data);
  return facts === null ? null : { round, work: work.data, facts };
}

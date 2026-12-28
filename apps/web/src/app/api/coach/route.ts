import { openRound } from "@/app/server-rounds";
import { accessFor } from "@/features/access/server";
import { coachPrompt, type DesignTopic, scriptedQuestion } from "@/features/design/server";
import { AskInput, language } from "@/features/interviewer/server";
import { getLearn } from "@/features/learn/server";
import { say } from "@/shared/server/ai";
import { answer } from "@/shared/server/http";

// Only system design has a coach. It is under the same access rules and limits as the interviewer.
async function open(input: { kind: string; topicId: string; work?: unknown }) {
  if (input.kind !== "system-design") return null;
  const round = await openRound(input);
  return round && { ...round, question: round.question as DesignTopic, bank: (await getLearn()).coach };
}

export const POST = (req: Request) =>
  answer(req, AskInput, open, async () => (await accessFor(req)) === "ai", {
    demo: (r, { bank, question, work }) => ({ say: scriptedQuestion(bank, question, work, r.coach, r.turns), demo: "You are in demo mode." }),
    whenOut: (r, { bank, question, work }, note) => ({ say: scriptedQuestion(bank, question, work, r.coach, r.turns), demo: note }),
    ai: async (r, { round, work, facts }) => ({
      say: await say(coachPrompt(language(r.coach), facts), r.turns, `<now>\n${round.now(work)}\n</now>\nAsk your next question.`),
      demo: "",
    }),
  });

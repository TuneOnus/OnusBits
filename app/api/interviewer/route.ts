import { openRound } from "@/app/server-rounds";
import { AskInput, nextLine } from "@/features/interviewer/server";
import { answer } from "@/shared/server/http";
import { accessFor } from "@/features/access/server";

export const POST = (req: Request) =>
  answer(req, AskInput, openRound, accessFor(req) === "ai", {
    demo: (r, { round, work }) => ({ say: round.demo(r.topicId, work, r.stage, r.coach, r.turns), demo: "You are in demo mode." }),
    whenOut: (r, { round, work }, note) => ({ say: round.demo(r.topicId, work, r.stage, r.coach, r.turns), demo: note }),
    ai: async (r, { round, work, facts }) => ({ say: await nextLine(round, work, facts, r), demo: "" }),
  });

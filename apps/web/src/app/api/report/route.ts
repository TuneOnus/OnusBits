import { openRound } from "@/app/server-rounds";
import { accessFor } from "@/features/access/server";
import { review, ReviewInput } from "@/features/interviewer/server";
import { answer } from "@/shared/server/http";

export const POST = (req: Request) =>
  answer(req, ReviewInput, openRound, async () => (await accessFor(req)) === "ai", {
    // Without AI there is no honest way to score an explanation, so there is no review.
    demo: () => ({ review: null }),
    ai: async (r, { round, question, work, facts }) => ({ review: await review(round, question, work, facts, r) }),
  });

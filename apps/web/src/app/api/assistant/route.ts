import { accessFor } from "@/features/access/server";
import { assist, AssistInput, type BuildTopic, scripted } from "@/features/ai-skills/server";
import { getQuestion } from "@/features/questions/server";
import { answer } from "@/shared/server/http";

export const POST = (req: Request) =>
  answer(req, AssistInput, (r) => getQuestion("ai-build", r.topicId) as Promise<BuildTopic | null>, async () => (await accessFor(req)) === "ai", {
    demo: (r, t) => ({ ...scripted(t, r.messages), demo: "You are in demo mode." }),
    whenOut: (r, t, note) => ({ ...scripted(t, r.messages), demo: note }),
    ai: async (r, t) => ({ ...(await assist(t, r)), demo: "" }),
  });

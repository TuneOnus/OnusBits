import { accessFor } from "@/features/access/server";
import { assist, AssistInput, getBuild, scripted } from "@/features/ai-skills/server";
import { answer } from "@/shared/server/http";

export const POST = (req: Request) =>
  answer(req, AssistInput, (r) => getBuild(r.topicId) ?? null, accessFor(req) === "ai", {
    demo: (r, t) => ({ ...scripted(t, r.messages), demo: "You are in demo mode." }),
    whenOut: (r, t, note) => ({ ...scripted(t, r.messages), demo: note }),
    ai: async (r, t) => ({ ...(await assist(t, r)), demo: "" }),
  });

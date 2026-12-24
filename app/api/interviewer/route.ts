import { ai } from "@/config/ai";
import { accessFor } from "@/features/access/server";
import { askInterviewer, demoLine, getProblem, InterviewerInput } from "@/features/coding/server";
import { explainError } from "@/shared/server/ai";
import { dailyLimitReached, fromElsewhere, problem, readJson, tooMany } from "@/shared/server/http";

export async function POST(req: Request) {
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  if (tooMany(req, "ai", ai.callsPerPersonPer10Min)) return problem(429, "Too many messages. Wait a few minutes.");
  const input = await readJson(req, InterviewerInput);
  const p = input && getProblem(input.problemId);
  if (!p) return problem(400, "That request wasn't understood. Reload the page.");
  if (accessFor(req) !== "ai")
    return Response.json({ say: demoLine(p, input.coach, input.stage, input.turns), demo: true });
  if (dailyLimitReached()) return problem(429, "Today's AI limit is used up. It opens again tomorrow.");
  try {
    return Response.json({ say: await askInterviewer({ ...input, problem: p }), demo: false });
  } catch (e) {
    console.error("interviewer failed:", e instanceof Error ? `${e.name}: ${e.message}` : e);
    return problem(...explainError(e));
  }
}

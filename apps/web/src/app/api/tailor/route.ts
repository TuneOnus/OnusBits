import { accessFor } from "@/features/access/server";
import { tailor, TailorInput } from "@/features/resume/server";
import { answer, fromElsewhere, problem } from "@/shared/server/http";

export async function POST(req: Request) {
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  if ((await accessFor(req)) !== "ai") return problem(403, "Suggesting changes needs the AI, and it is off.");
  // Without their yes, the resume goes nowhere.
  return answer(req, TailorInput, (r) => (r.agreed ? r : null), async () => true, { demo: () => ({}), ai: (r) => tailor(r) });
}

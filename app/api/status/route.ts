import { ai } from "@/config/ai";
import { accessFor } from "@/features/access/server";
import { problem, tooMany } from "@/shared/server/http";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  // Also slows down guessing the access code.
  if (tooMany(req, "status", 60)) return problem(429, "Too many tries. Wait ten minutes.");
  return Response.json({ access: accessFor(req), freeTier: ai.freeTier });
}

import { getPage } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { problem } from "@/shared/server/http";

/** One lesson, for the mobile app. */
export async function GET(_req: Request, { params }: { params: Promise<{ lesson: string }> }) {
  const page = await available(getPage((await params).lesson));
  if (page === undefined) return problem(503, "This lesson can't be reached just now.");
  return page ? Response.json(page, { headers: { "cache-control": "public, max-age=60" } }) : problem(404, "This lesson is not available.");
}

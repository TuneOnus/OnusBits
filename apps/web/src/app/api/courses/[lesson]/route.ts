import { getPage } from "@/features/course/server";
import { problem } from "@/shared/server/http";

/** One lesson, for the mobile app. */
export async function GET(_req: Request, { params }: { params: Promise<{ lesson: string }> }) {
  const page = await getPage((await params).lesson);
  return page ? Response.json(page, { headers: { "cache-control": "public, max-age=60" } }) : problem(404, "This lesson is not available.");
}

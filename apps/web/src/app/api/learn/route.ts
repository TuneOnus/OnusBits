import { getLearn } from "@/features/learn/server";

/** The study guide's words, for the mobile app. */
export async function GET() {
  return Response.json(await getLearn(), { headers: { "cache-control": "public, max-age=60" } });
}

import { getCourse } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { problem } from "@/shared/server/http";

/** The list of courses and lessons, for the mobile app. It keeps its last copy, so a refusal here is no problem for it. */
export async function GET() {
  const course = await available(getCourse());
  if (course === undefined) return problem(503, "The courses can't be reached just now.");
  return course ? Response.json(course, { headers: { "cache-control": "public, max-age=60" } }) : problem(404, "There are no courses here yet.");
}

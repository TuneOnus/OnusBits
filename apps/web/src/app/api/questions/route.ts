import { available, getAll } from "@/features/questions/server";

/** Every published question, for the mobile app. It works offline from its last copy, so a refusal here is no problem for it. */
export async function GET() {
  const all = await available(getAll());
  if (all) return Response.json(all, { headers: { "cache-control": "public, max-age=60" } });
  return Response.json({ error: "The questions are not available here." }, { status: all === null ? 404 : 503, headers: { "cache-control": "no-store" } });
}

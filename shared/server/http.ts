import type { z } from "zod";
import { ai } from "@/config/ai";
import { explainError } from "./ai";

// Kept in memory: enough for one server. Several servers need a shared store.
const hits = new Map<string, number[]>();
let day = "";
let callsToday = 0;

export function tooMany(req: Request, bucket: string, max: number) {
  const now = Date.now();
  const key = `${bucket}:${req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= max) return true;
  recent.push(now);
  if (hits.size > 10_000) hits.clear();
  hits.set(key, recent);
  return false;
}

function dailyLimitReached() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, callsToday] = [today, 0];
  return ++callsToday > ai.callsPerDay;
}

export const problem = (status: number, error: string) => Response.json({ error }, { status });

// Other websites must not be able to spend the credit through a visitor's browser.
function fromElsewhere(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin";
}

async function readJson<T>(req: Request, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const body = await req.text();
    if (body.length > 600_000) return null;
    return schema.parse(JSON.parse(body));
  } catch {
    return null;
  }
}

/** The steps every AI route shares: guards, limits, then the demo or the AI answer. */
export async function answer<T, X>(
  req: Request,
  schema: z.ZodType<T>,
  open: (input: T) => X | null,
  mayUseAi: boolean,
  run: { demo: (input: T, x: X) => object; ai: (input: T, x: X) => Promise<object> },
) {
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  if (tooMany(req, "ai", ai.callsPerPersonPer10Min)) return problem(429, "Too many messages. Wait a few minutes.");
  const input = await readJson(req, schema);
  const x = input && open(input);
  if (!input || !x) return problem(400, "That request wasn't understood. Reload the page.");
  if (!mayUseAi) return Response.json(run.demo(input, x));
  if (dailyLimitReached()) return problem(429, "Today's AI limit is used up. It opens again tomorrow.");
  try {
    return Response.json(await run.ai(input, x));
  } catch (e) {
    console.error("AI call failed:", e instanceof Error ? `${e.name}: ${e.message}` : e);
    return problem(...explainError(e));
  }
}

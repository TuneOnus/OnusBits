import type { z } from "zod";
import { ai } from "@/config/ai";
import { AiError, OutOfQuota } from "./provider";

// Kept in memory: enough for one server. Several servers need a shared store.
const hits = new Map<string, number[]>();
let day = "";
let callsToday = 0;

export const addressOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

export function tooMany(req: Request, bucket: string, max: number) {
  const now = Date.now();
  const key = `${bucket}:${addressOf(req)}`;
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
export function fromElsewhere(req: Request) {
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
  open: (input: T) => X | null | Promise<X | null>,
  mayUseAi: boolean,
  /** `whenOut` answers when the day's AI allowance is used up. Without it, the person sees the limit. */
  run: { demo: (input: T, x: X) => object; ai: (input: T, x: X) => Promise<object>; whenOut?: (input: T, x: X, note: string) => object },
) {
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  if (tooMany(req, "ai", ai.callsPerPersonPer10Min)) return problem(429, "Too many messages. Wait a few minutes.");
  const input = await readJson(req, schema);
  let x: X | null;
  try {
    x = input && (await open(input));
  } catch (e) {
    console.error("The question didn't load:", e instanceof Error ? e.message : e);
    return problem(503, "The question couldn't be loaded just now. Try again in a minute.");
  }
  if (!input || !x) return problem(400, "That request wasn't understood. Reload the page.");
  if (!mayUseAi) return Response.json(run.demo(input, x));
  try {
    if (dailyLimitReached()) throw new OutOfQuota();
    return Response.json(await run.ai(input, x));
  } catch (e) {
    console.error("AI call failed:", e instanceof Error ? `${e.name}: ${e.message}` : e);
    if (e instanceof OutOfQuota && run.whenOut) return Response.json(run.whenOut(input, x, e.say));
    return e instanceof AiError ? problem(e.status, e.say) : problem(500, "Something went wrong on the server. Try again.");
  }
}

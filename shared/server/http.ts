import type { z } from "zod";
import { ai } from "@/config/ai";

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

export function dailyLimitReached() {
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

export async function readJson<T>(req: Request, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const body = await req.text();
    if (body.length > 600_000) return null;
    return schema.parse(JSON.parse(body));
  } catch {
    return null;
  }
}

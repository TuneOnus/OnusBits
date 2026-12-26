import { ai } from "@/config/ai";
import { backend, hasBackend, onBehalfOf } from "./backend";
import { LimitUnknown, OutOfQuota, PersonQuota } from "./provider";

// Kept in memory, for a server that runs without the API.
let day = "";
let callsToday = 0;

/** Counts one AI call, or throws when today's are used up. The admin's limits hold. When they can't be read, no call is
 * made: this server's own count knows nothing of the others. An app that runs without the API counts by itself. */
export async function countAiCall(req: Request) {
  if (hasBackend()) {
    const { allowed, reason } = await ask(req);
    if (allowed) return;
    throw reason === "person" ? new PersonQuota() : new OutOfQuota();
  }
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, callsToday] = [today, 0];
  if (++callsToday > ai.callsPerDay) throw new OutOfQuota();
}

async function ask(req: Request): Promise<{ allowed: boolean; reason?: string }> {
  try {
    const res = await backend("/ai/use", {
      // Short: an interview shouldn't wait for a sleeping server.
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8_000),
      headers: { "content-type": "application/json", ...onBehalfOf(req) }, body: JSON.stringify({ appCallsPerDay: ai.callsPerDay }),
    });
    const data = await res.json();
    if (res.ok && typeof data.allowed === "boolean") return data;
    throw new Error(`The API answered ${res.status}`);
  } catch (e) {
    console.error("The admin's AI limits weren't read, so no AI call was made:", e instanceof Error ? e.message : e);
    throw new LimitUnknown();
  }
}

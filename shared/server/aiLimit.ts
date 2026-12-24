import { ai } from "@/config/ai";
import { backend, hasBackend, onBehalfOf } from "./backend";
import { OutOfQuota, PersonQuota } from "./provider";

// Kept in memory: enough for one server, and for when the API can't be reached.
let day = "";
let callsToday = 0;

/** Counts one AI call, or throws when today's are used up. The admin's limits hold; without the API, the app's own. */
export async function countAiCall(req: Request) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, callsToday] = [today, 0];
  callsToday++;
  const answer = hasBackend() ? await ask(req) : null;
  if (answer?.reason === "person") throw new PersonQuota();
  if (answer ? !answer.allowed : callsToday > ai.callsPerDay) throw new OutOfQuota();
}

async function ask(req: Request): Promise<{ allowed: boolean; reason?: string } | null> {
  try {
    const res = await backend("/ai/use", {
      // Short: an interview shouldn't wait for a sleeping server.
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(4_000),
      headers: { "content-type": "application/json", ...onBehalfOf(req) }, body: JSON.stringify({ appCallsPerDay: ai.callsPerDay }),
    });
    const data = await res.json();
    if (res.ok && typeof data.allowed === "boolean") return data;
    throw new Error(`The API answered ${res.status}`);
  } catch (e) {
    console.error("The admin's AI limits weren't read, so the app's own limit holds:", e instanceof Error ? e.message : e);
    return null;
  }
}

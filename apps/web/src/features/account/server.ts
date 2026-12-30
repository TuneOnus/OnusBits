import { type NextRequest, NextResponse } from "next/server";
import { ai } from "@/config/ai";
import { chatAt } from "@/config/support";
import { backend, hasBackend, isSignedIn, onBehalfOf, SESSION } from "@/shared/server/backend";
import { fromElsewhere, problem } from "@/shared/server/http";
import type { Me, Purchase } from "@/shared/types";

const actions = ["register", "login", "logout", "reset", "recovery", "delete"];
const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;

// Only fixed categories may appear in diagnostics: never log URLs, messages, headers or bodies.
function accountFetchFailure(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  const category = ["TypeError", "AbortError", "TimeoutError", "NetworkError"].includes(name) ? name : "other";
  console.warn("OnusBits account upstream fetch failed", { category });
}

function accountResponseFailure(res: Response) {
  const type = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const content = type === "application/json" || type.endsWith("+json") ? "json"
    : type === "text/html" ? "html" : type === "" ? "missing" : "other";
  console.warn("OnusBits account upstream response unusable", { status: res.status, content });
}

async function ask(req: Request, action: string, init: RequestInit = {}): Promise<Response | null> {
  let headers: Headers;
  try {
    headers = new Headers({ "content-type": "application/json", ...onBehalfOf(req) });
  } catch {
    // Only the secret can be at fault: the session is hex, and the address was a header already.
    console.warn("OnusBits account request not sent: API_SECRET is not a valid header value (a line break inside it?)");
    return null;
  }
  try {
    return await backend(`/account/${action}`, { ...init, cache: "no-store", headers });
  } catch (error) {
    accountFetchFailure(error);
    return null;
  }
}

async function accountJson(res: Response | null) {
  if (!res) return null;
  try {
    return await res.json();
  } catch {
    accountResponseFailure(res);
    return null;
  }
}
const answer = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
const away = () => problem(503, "Accounts can't be reached just now. Try again in a minute.");

export async function whoIsIt(req: NextRequest) {
  const me = (username: string | null) => answer({
    enabled: hasBackend(), username, ...(username && chatAt(req.headers.get("host"))?.user === username && { chat: true as const }),
  } satisfies Me);
  if (!hasBackend() || !req.cookies.has(SESSION)) return me(null);
  const res = await ask(req, "me");
  if (res?.ok) {
    const data = await accountJson(res);
    return data ? me(data.username) : away();
  }
  if (res?.status !== 401) {
    if (res) accountResponseFailure(res);
    return away();
  }
  const out = me(null);
  out.cookies.delete(SESSION);
  return out;
}

/** The username behind a request, or null when nobody is signed in. Throws when the API gives no answer. */
export async function whoAsks(req: Request): Promise<string | null> {
  if (!hasBackend() || !isSignedIn(req)) return null;
  const res = await ask(req, "me", { signal: AbortSignal.timeout(20_000) });
  if (res?.status === 401) return null;
  const data = res?.ok ? await accountJson(res) : null;
  if (typeof data?.username !== "string") throw new Error("The account could not be checked");
  return data.username;
}

export async function change(req: NextRequest, action: string) {
  if (!hasBackend() || !actions.includes(action)) return problem(404, "Not found.");
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  const res = await ask(req, action, { method: "POST", body: (await req.text()).slice(0, 2_000) });
  const data = await accountJson(res);
  if (!res || !data) return away();
  const { session, ...rest } = data;
  const out = answer(rest, res.status);
  if (session) out.cookies.set(SESSION, session, { ...cookie, maxAge: 30 * 86_400 });
  if (res.ok && (action === "logout" || action === "delete")) out.cookies.delete(SESSION);
  return out;
}

/** Has the signed-in person paid for the AI interviewer? The API asks OnusBuy. No clear yes is a no. */
export async function hasPaid(req: Request): Promise<boolean> {
  if (!hasBackend() || !isSignedIn(req)) return false;
  const res = await ask(req, "purchase", { signal: AbortSignal.timeout(10_000) });
  return res?.ok ? (await accountJson(res))?.state === "paid" : false;
}

/** What can be bought, and whether this person has it. Nothing is offered while there is no AI to unlock. */
export async function purchase(req: NextRequest) {
  const nothing: Purchase = { offer: null, state: null };
  if (!hasBackend() || !ai.key()) return answer(nothing);
  const res = await ask(req, "purchase");
  const data = await accountJson(res);
  return res && data ? answer(data, res.status) : away();
}
export async function openCheckout(req: NextRequest) {
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  if (!ai.key()) return problem(404, "Nothing is sold here.");
  return pass(req, "purchase", { method: "POST" }); // what the page sent is not passed on
}

/** Passes a request for the signed-in person's rounds on, and its answer back. */
async function pass(req: NextRequest, path: string, init?: RequestInit) {
  if (!hasBackend() || !req.cookies.has(SESSION)) return problem(401, "Sign in first.");
  const res = await ask(req, path, init);
  const data = await accountJson(res);
  return res && data ? answer(data, res.status) : away();
}

export async function listRounds(req: NextRequest) {
  const res = await pass(req, "rounds");
  return res.status === 401 ? answer({ username: null, entries: [] }) : res;
}
export const oneReport = (req: NextRequest, id: string) => pass(req, `rounds/${encodeURIComponent(id)}`);
export async function saveRounds(req: NextRequest) {
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  return pass(req, "rounds", { method: "POST", body: await req.text() });
}

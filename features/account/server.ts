import { type NextRequest, NextResponse } from "next/server";
import { backend, hasBackend, onBehalfOf } from "@/shared/server/backend";
import { fromElsewhere, problem } from "@/shared/server/http";
import type { Me } from "@/shared/types";

// The session stays in a cookie that page code can't read. The browser never talks to the API itself.
const COOKIE = "session";
const actions = ["register", "login", "logout", "reset", "recovery", "delete"];
const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;

const ask = (req: NextRequest, action: string, init: RequestInit = {}) => {
  const session = req.cookies.get(COOKIE)?.value;
  return backend(`/account/${action}`, {
    ...init, cache: "no-store",
    headers: { "content-type": "application/json", ...onBehalfOf(req), ...(session && { authorization: `Bearer ${session}` }) },
  });
};
const answer = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
const away = () => problem(503, "Accounts can't be reached just now. Try again in a minute.");

export async function whoIsIt(req: NextRequest) {
  const me = (username: string | null) => answer({ enabled: hasBackend(), username } satisfies Me);
  if (!hasBackend() || !req.cookies.has(COOKIE)) return me(null);
  const res = await ask(req, "me").catch(() => null);
  if (res?.ok) return me((await res.json()).username);
  if (res?.status !== 401) return away();
  const out = me(null);
  out.cookies.delete(COOKIE);
  return out;
}

export async function change(req: NextRequest, action: string) {
  if (!hasBackend() || !actions.includes(action)) return problem(404, "Not found.");
  if (fromElsewhere(req)) return problem(403, "Open the app itself to use this.");
  const res = await ask(req, action, { method: "POST", body: (await req.text()).slice(0, 2_000) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res || !data) return away();
  const { session, ...rest } = data;
  const out = answer(rest, res.status);
  if (session) out.cookies.set(COOKIE, session, { ...cookie, maxAge: 30 * 86_400 });
  if (res.ok && (action === "logout" || action === "delete")) out.cookies.delete(COOKIE);
  return out;
}

/** Passes a request for the signed-in person's rounds on, and its answer back. */
async function pass(req: NextRequest, path: string, init?: RequestInit) {
  if (!hasBackend() || !req.cookies.has(COOKIE)) return problem(401, "Sign in first.");
  const res = await ask(req, path, init).catch(() => null);
  const data = await res?.json().catch(() => null);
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

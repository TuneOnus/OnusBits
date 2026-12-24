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
const away = () => problem(503, "Accounts can't be reached just now. Try again in a minute.");

export async function whoIsIt(req: NextRequest) {
  const me = (username: string | null) => NextResponse.json({ enabled: hasBackend(), username } satisfies Me, { headers: { "cache-control": "no-store" } });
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
  const out = NextResponse.json(rest, { status: res.status, headers: { "cache-control": "no-store" } });
  if (session) out.cookies.set(COOKIE, session, { ...cookie, maxAge: 30 * 86_400 });
  if (res.ok && (action === "logout" || action === "delete")) out.cookies.delete(COOKIE);
  return out;
}

import type { NextRequest } from "next/server";
import { chatAt } from "@/config/support";
import { whoAsks } from "@/features/account/server";
import { SESSION } from "@/shared/server/backend";
import { fromElsewhere } from "@/shared/server/http";
import { hasPrivateDetails, notSent, publicChatId } from "./words";

// The only way to the chat. The browser's SDK calls this site, which checks who is signed in and passes the call on.
const id = "[0-9a-f-]{36}";
const routes = {
  GET: new RegExp(`^(config|conversations|conversations/${id}|conversations/${id}/messages)$`),
  POST: new RegExp(`^(sessions|sessions/refresh|logout|conversations|conversations/${id}/(messages|handoff|handoff/return-to-ai))$`),
};
const passed = ["authorization", "idempotency-key", "x-refresh-operation-id"];
const noStore = { "cache-control": "no-store" };
// The shape and codes that the SDK reads.
const refuse = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status, headers: noStore });

// The chat asks every five seconds. One yes is remembered for a minute, a no never.
let known = { session: "", until: 0 };
async function allowed(req: NextRequest, user: string) {
  const session = req.cookies.get(SESSION)?.value;
  if (!session) return false;
  if (known.session === session && known.until > Date.now()) return true;
  if ((await whoAsks(req)) !== user) return false;
  known = { session, until: Date.now() + 60_000 };
  return true;
}

export async function passOn(req: NextRequest, method: "GET" | "POST", path: string) {
  const host = req.headers.get("host");
  const chat = chatAt(host);
  if (!chat || !routes[method].test(path)) return new Response(null, { status: 404, headers: noStore });
  const origin = req.headers.get("origin");
  if (fromElsewhere(req) || (origin ? !URL.canParse(origin) || new URL(origin).host !== host : method === "POST"))
    return refuse(403, "WEB_ORIGIN_DENIED", "This website is not allowed to use the chat.");
  try {
    if (!(await allowed(req, chat.user))) return refuse(403, "WEB_APP_DISABLED", "This chat is not available for this account.");
  } catch {
    return refuse(503, "SERVICE_UNAVAILABLE", "Support is temporarily unavailable.");
  }

  let body: string | undefined;
  if (method === "POST") {
    const text = await req.text();
    if (text.length > 16_000) return refuse(413, "VALIDATION_ERROR", "The message is too long.");
    let input: Record<string, unknown>;
    try {
      input = text ? JSON.parse(text) : {};
    } catch {
      return refuse(400, "VALIDATION_ERROR", "Invalid request.");
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) return refuse(400, "VALIDATION_ERROR", "Invalid request.");
    // The page checks this first. Again here, so that nothing else can send such details to the AI.
    if ([input.content, input.reason].some((v) => typeof v === "string" && hasPrivateDetails(v))) return refuse(400, "VALIDATION_ERROR", notSent.en);
    if (path.startsWith("sessions")) input.publicAppId = chat.appId;
    body = text || path.startsWith("sessions") ? JSON.stringify(input) : undefined;
  }
  const url = new URL(`${chat.url}/api/v1/web/${path}`);
  url.search = req.nextUrl.search;
  if (path === "config") url.searchParams.set("publicAppId", chat.appId);
  const protocol = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  // Named one by one: the account's cookie and the visitor's address stay here.
  const headers = new Headers({ accept: "application/json", origin: origin ?? `${protocol}://${host}` });
  if (body !== undefined) headers.set("content-type", "application/json");
  for (const name of passed) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const reply = await fetch(url, { method, headers, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(95_000) });
    const retry = reply.headers.get("retry-after");
    return new Response((await reply.text()).replaceAll(chat.appId, publicChatId), {
      status: reply.status,
      headers: { ...noStore, "content-type": "application/json", ...(retry && { "retry-after": retry }) },
    });
  } catch {
    return refuse(503, "SERVICE_UNAVAILABLE", "Support is temporarily unavailable.");
  }
}

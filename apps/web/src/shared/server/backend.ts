import { addressOf } from "./address";

// The OnusBits API (services/api). Without API_URL the app runs alone: starter questions, no accounts.
const base = () => (process.env.API_URL ?? "").replace(/\/+$/, "");
export const hasBackend = () => base() !== "";

// A sleeping free server takes about a minute to wake.
export const backend = (path: string, init: RequestInit = {}) =>
  fetch(base() + path, { redirect: "error", signal: AbortSignal.timeout(70_000), ...init });

/**
 * A read that waits out a sleeping server. One request at a time: it has the whole wait to answer, and there is a second
 * only after a quick failure. Undefined means the server gave no answer.
 */
export async function read(path: string) {
  const until = Date.now() + 65_000;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1500));
    const left = until - Date.now();
    if (left <= 0) break;
    try {
      const res = await backend(path, { next: { revalidate: 60 }, signal: AbortSignal.timeout(left) });
      if (res.status < 500) return res;
    } catch {
      // Not awake, or not reachable.
    }
  }
}

/** The session stays in a cookie that page code can't read. The browser never talks to the API itself. */
export const SESSION = "session";
const sessionOf = (req: Request) => req.headers.get("cookie")?.match(/(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/)?.[1];

/** Carries a session. Whether it is still a good one, only the API knows. */
export const isSignedIn = (req: Request) => sessionOf(req) !== undefined;

/** Who a call is made for: their session, and their address, which the API believes only with the secret. */
export const onBehalfOf = (req: Request) => ({
  ...(sessionOf(req) && { authorization: `Bearer ${sessionOf(req)}` }),
  "x-onusbits-web": process.env.API_SECRET ?? "",
  "x-onusbits-client-ip": addressOf(req),
});

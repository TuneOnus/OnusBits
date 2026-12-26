import { currentTarget } from "@/config/target";

// The two servers: core, where staff sign in, and the OnusBits API. The access token lives in memory only.
// The refresh token is core's httpOnly cookie, which this code can't read.

export class ApiError extends Error {
  /** `status` is 0 when there was no answer. `body` is what the server sent with the refusal. */
  constructor(message: string, public status: number, public body: Record<string, unknown> = {}) {
    super(message);
  }
}

export type Staff = { id: number; name: string; email: string; role: string; twoFactor?: boolean; products?: Record<string, string> };
type Session = { accessToken: string; user: Staff };

const PENDING = "onusbits-admin.signing-out";
const remember = (value: string | null) => {
  try {
    if (value) localStorage.setItem(PENDING, value);
    else localStorage.removeItem(PENDING);
  } catch { /* Without storage, signing out still works in this tab. */ }
};
const unfinished = () => {
  try { return localStorage.getItem(PENDING) !== null; } catch { return false; }
};

let token: string | null = null;
let refreshing: Promise<Staff | null> | null = null;
let leaving = false;
let onExpired = () => {};
export const whenExpired = (run: () => void) => { onExpired = run; };

async function send<T>(server: "core" | "api", path: string, method: string, body?: unknown): Promise<T> {
  const target = currentTarget();
  if (!target) throw new ApiError("This address is not set up for the OnusBits admin.", 0);
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch((server === "core" ? `${target.core}/api` : target.api) + path, {
      method, headers, cache: "no-store", redirect: "error",
      // Only core gets its own cookie.
      credentials: server === "core" ? "include" : "omit",
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(90_000), // a sleeping server takes about a minute to wake
    });
  } catch {
    throw new ApiError(
      `${server === "core" ? "TuneOnus sign-in" : "The OnusBits server"} did not answer. It can take a minute to wake up.` +
        (method === "GET" || server === "core" ? "" : " Check whether your change was saved before you try it again."), 0);
  }
  const answer = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(String(answer?.message || answer?.error || `The server answered with an error (${res.status}).`), res.status, answer ?? {});
  return answer as T;
}

/** A new access token from the cookie: who it is, or null when nobody is signed in. Throws when core can't be asked. */
export function refresh(): Promise<Staff | null> {
  if (leaving) return Promise.resolve(null);
  refreshing ??= send<Session>("core", "/auth/refresh", "POST")
    .then(({ accessToken, user }) => {
      token = accessToken;
      return user;
    })
    .catch((e) => {
      if (e instanceof ApiError && [401, 403].includes(e.status)) {
        token = null;
        return null;
      }
      throw e;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

async function signedIn<T>(server: "core" | "api", path: string, method = "GET", body?: unknown): Promise<T> {
  try {
    return await send<T>(server, path, method, body);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    // The token is short-lived. A 401 means that nothing was done, so asking again is safe.
    if (!(await refresh())) {
      onExpired();
      throw new ApiError("Your session has ended. Sign in again.", 401);
    }
    return send<T>(server, path, method, body).catch((again) => {
      if (server === "api" && again instanceof ApiError && again.status === 401)
        throw new ApiError("The OnusBits server does not accept this sign-in. It may be set to another TuneOnus core.", 401);
      throw again;
    });
  }
}
export const core = <T>(path: string) => signedIn<T>("core", path);
export const api = <T>(path: string, method?: string, body?: unknown) => signedIn<T>("api", `/admin${path}`, method, body);

/** Whether the OnusBits server has all it needs, as its own host asks. False until the database is set up for this version. */
export async function serverReady(): Promise<boolean> {
  const res = await fetch(new URL("/ready", currentTarget()!.api), { cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(90_000) })
    .catch(() => { throw new ApiError("The OnusBits server did not answer. It can take a minute to wake up.", 0); });
  return res.ok;
}

export async function signIn(email: string, password: string, code: string): Promise<Staff> {
  const s = await send<Session>("core", "/auth/login", "POST", { email, password, code: code || undefined });
  token = s.accessToken;
  remember(null);
  return s.user;
}

/** Forgets the session here in any case. False when core could not end it too: then it is tried again on the next visit. */
export async function signOut(): Promise<boolean> {
  leaving = true;
  remember("yes");
  try {
    await refreshing?.catch(() => null); // a cookie on its way would undo the sign-out
    await send("core", "/auth/logout", "POST");
    remember(null);
    return true;
  } catch {
    return false;
  } finally {
    token = null;
    leaving = false;
  }
}

/** On opening the page. A sign-out that core did not hear of is finished first, never undone. */
export async function restore(): Promise<{ user: Staff | null; stillOpen?: true }> {
  if (unfinished()) return { user: null, ...(!(await signOut()) && { stillOpen: true as const }) };
  return { user: await refresh() };
}

/** Signing out in one tab signs the others out. */
export function whenLeftElsewhere(run: () => void) {
  const heard = (e: StorageEvent) => {
    if (e.key !== PENDING || !e.newValue) return;
    token = null;
    run();
  };
  window.addEventListener("storage", heard);
  return () => window.removeEventListener("storage", heard);
}

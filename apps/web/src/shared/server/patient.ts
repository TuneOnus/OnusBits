import { connection } from "next/server";
import { backend } from "./backend";

/** The API gave no usable answer. Different from null, which means that it has no such thing. */
export class Unavailable extends Error {}

const PATIENCE = 70_000; // a sleeping free server takes about a minute to wake
const ATTEMPT = 35_000;
const PAUSE = 4_000;
// What the host answers while the server behind it starts. 429 is Render's, to a shared address that would wake a
// sleeping free server: the API itself sets no limit on what is read here, and app/Waking.tsx wakes it.
const starting = new Set([429, 502, 503, 504]);

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Reads from the API, one request at a time, and waits while the server is starting. null when it answers 404.
 * Answers are kept for a minute, so an edit shows up within that time and a short outage goes unnoticed.
 */
export async function patient<T>(path: string): Promise<T | null> {
  await connection(); // read when the page is asked for, never while the app is being built
  const until = Date.now() + PATIENCE;
  for (let failed = 0; ; ) {
    let status = 0;
    try {
      const res = await backend(path, { next: { revalidate: 60 }, signal: AbortSignal.timeout(Math.min(ATTEMPT, Math.max(1, until - Date.now()))) });
      if (res.status === 404) return null;
      if (res.ok) return await res.json();
      status = res.status;
    } catch {
      // No connection, or a request that a starting server lost.
    }
    // An error of the API itself gets one more try; a refusal gets none.
    if (status && !starting.has(status) && (status < 500 || ++failed > 1)) break;
    if (Date.now() + PAUSE >= until) break;
    await pause(PAUSE);
  }
  throw new Unavailable();
}

/** undefined when the API can't be reached, so that a page can say so. */
export async function available<T>(request: Promise<T>): Promise<T | undefined> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof Unavailable) return undefined;
    throw error;
  }
}

/** The same, for a page that is useful without the answer: it waits only a moment. The request goes on for the parts that wait. */
export function soon<T>(request: Promise<T>, ms = 4_000): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<undefined>((done) => { timer = setTimeout(() => done(undefined), ms); });
  return Promise.race([available(request), late]).finally(() => clearTimeout(timer));
}

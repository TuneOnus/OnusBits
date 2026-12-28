import { connection } from "next/server";
import { backend, hasBackend } from "./backend";

/** The words of a page that the admin can change. Without the API, or while it can't be reached, the words the app came with. */
export async function pageWords<T>(name: string, first: T): Promise<T> {
  if (!hasBackend()) return first;
  await connection(); // read when the page is asked for, never while the app is being built
  try {
    const res = await backend(`/pages/${name}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    if (res.ok) return await res.json();
  } catch {
    // Old words are better than no page.
  }
  return first;
}

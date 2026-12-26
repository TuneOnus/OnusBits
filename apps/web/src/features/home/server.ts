import { cache } from "react";
import { connection } from "next/server";
import first from "@seed/pages/home.json";
import { backend, hasBackend } from "@/shared/server/backend";

/** The words of the home page, changed from the admin. Its shape is checked by the API (services/api/src/pages/shapes.ts). */
export type HomeWords = typeof first;

/** Without the API, or while it can't be reached, the words the app came with. */
export const getHome = cache(async (): Promise<HomeWords> => {
  if (!hasBackend()) return first;
  await connection(); // read when the page is asked for, never while the app is being built
  try {
    const res = await backend("/pages/home", { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    if (res.ok) return await res.json();
  } catch {
    // Old words are better than no page.
  }
  return first;
});

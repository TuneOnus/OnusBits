// The words of the website's home page. The rules are the API's own, run here first; the API runs them again.
import { checkHome, checkSite, type Home, type Site, webKinds } from "@api/pages/shapes";
import { api } from "@/shared/api";

export type { Home };
export type { Site };
export type Saved<T = Home> = { body: T; version: number; updatedAt: string };

export const WEB_KINDS: readonly string[] = webKinds;
export const problemsIn = (home: Home) => checkHome(home).problems ?? [];
export const readHome = () => api<Saved>("/pages/home");
export const saveHome = (version: number, body: Home) => api<Omit<Saved, "body">>("/pages/home", "PUT", { version, body });

type Tree = { [key: string]: unknown };
export const siteProblems = (site: Site) => checkSite(site).problems ?? [];
export const readSite = () => api<Saved<Site>>("/pages/site");
export const saveSite = (version: number, body: Site) => api<Omit<Saved, "body">>("/pages/site", "PUT", { version, body });

export const read = (home: object, path: string) => path.split(".").reduce<unknown>((at, key) => (at as Tree)[key], home) as string;
/** A copy with one value changed: "hero.title", "faq.items.0.ask". */
export function write<T extends object>(home: T, path: string, value: unknown): T {
  const set = (at: unknown, [key, ...rest]: string[]): unknown => {
    const next = rest.length ? set((at as Tree)[key], rest) : value;
    return Array.isArray(at) ? at.map((v, i) => (i === Number(key) ? next : v)) : { ...(at as Tree), [key]: next };
  };
  return set(home, path.split(".")) as T;
}

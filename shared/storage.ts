import { brand } from "@/config/brand";

// The only file that saves data in the browser.
const key = (name: string) => `${brand.id}:${name}`;

export function read<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key(name)) ?? "") as T;
  } catch {
    return fallback;
  }
}
export function write(name: string, value: unknown) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
  } catch {
    // Private mode or full storage: the page still works, it just won't remember.
  }
}

// Rounds are kept apart for each person who signs in here, and for whoever isn't signed in (""),
// so that nobody's rounds end up in another person's account.
const CHANGED = "own-data-changed";
const own = (name: string, who = getPerson()) => (who ? `${who}/${name}` : name);

export const getPerson = () => read<string>("person", "");
export function setPerson(name: string) {
  if (name === getPerson()) return;
  write("person", name);
  dispatchEvent(new Event(CHANGED));
}
export const readOwn = <T>(name: string, fallback: T, who?: string) => read<T>(own(name, who), fallback);
export function writeOwn(name: string, value: unknown, who?: string) {
  write(own(name, who), value);
  dispatchEvent(new Event(CHANGED));
}
export function removeOwn(name: string, who: string) {
  localStorage.removeItem(key(own(name, who)));
  dispatchEvent(new Event(CHANGED));
}
/** Runs when a person's rounds change, in this tab or another. Returns how to stop. */
export function onOwnChange(run: () => void) {
  addEventListener(CHANGED, run);
  addEventListener("storage", run);
  return () => {
    removeEventListener(CHANGED, run);
    removeEventListener("storage", run);
  };
}

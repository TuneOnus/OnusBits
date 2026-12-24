import { brand } from "@/config/brand";

// The only file that saves data. Everything stays in this browser until the app has logins.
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

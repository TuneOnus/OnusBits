import { read, write } from "./storage";

export const getAccessCode = () => read<string>("access", "");
export const saveAccessCode = (code: string) => write("access", code);

export class ApiError extends Error {}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const code = getAccessCode();
  let res: Response;
  try {
    res = await fetch(path, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json", ...(code && { "x-access-code": encodeURIComponent(code) }) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(data?.error ?? "Something went wrong. Try again.");
  return data as T;
}

import { createHash, timingSafeEqual } from "node:crypto";
import { ai } from "@/config/ai";
import type { Access } from "./types";

// Who gets the paid AI interviewer. Today: the owner, by access code.
// Logins, free practice and paid plans replace `accessFor` later; nothing else needs to change.
const digest = (s: string) => createHash("sha256").update(s).digest();
const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return "";
  }
};

export function accessFor(req: Request): Access {
  if (!ai.key()) return "demo";
  const code = process.env.APP_ACCESS_CODE;
  // On a public server with no code set, stay closed, or anyone could spend the credit.
  if (!code) return process.env.NODE_ENV === "production" ? "demo" : "ai";
  const given = decode(req.headers.get("x-access-code") ?? "");
  return timingSafeEqual(digest(given), digest(code)) ? "ai" : "needs-code";
}

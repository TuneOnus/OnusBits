import { createHash, timingSafeEqual } from "node:crypto";
import { ai } from "@/config/ai";
import { hasPaid } from "@/features/account/server";
import type { Access } from "./types";

// Who gets the paid AI interviewer: the owner, by access code, and people who paid. Practice and the demo are free.
const digest = (s: string) => createHash("sha256").update(s).digest();
const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return "";
  }
};

/** Asked again for every AI call, so a refund ends the access too. The daily AI limits hold for everyone. */
export async function accessFor(req: Request): Promise<Access> {
  const access = byCode(req);
  return ai.key() && access !== "ai" && (await hasPaid(req)) ? "ai" : access;
}

function byCode(req: Request): Access {
  if (!ai.key()) return "demo";
  const code = process.env.APP_ACCESS_CODE;
  // On a public server with no code set, stay closed, or anyone could spend the credit.
  if (!code) return process.env.NODE_ENV === "production" ? "demo" : "ai";
  const given = decode(req.headers.get("x-access-code") ?? "");
  return timingSafeEqual(digest(given), digest(code)) ? "ai" : "needs-code";
}

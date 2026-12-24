"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "./api";
import type { Me } from "./types";

/** Shows nothing when the app runs without accounts. */
export function AccountLink() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => void api<Me>("/api/account/me").then(setMe, () => {}), []);
  return me?.enabled ? <Link href="/account">{me.username ? "Account" : "Sign in"}</Link> : null;
}

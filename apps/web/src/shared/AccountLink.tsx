"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "./api";
import { getPerson, onOwnChange, setPerson } from "./storage";
import { TabIcon } from "./TabIcon";
import type { Me } from "./types";

/** Shows nothing when the app runs without accounts. `expected` is what the server knew, so that the link is there from the start. */
export function AccountLink({ expected, here }: { expected: boolean; here?: "page" }) {
  const [enabled, setEnabled] = useState(expected);
  const [person, show] = useState("");
  useEffect(() => {
    show(getPerson());
    void api<Me>("/api/account/me").then((me) => { setEnabled(me.enabled); setPerson(me.username ?? ""); }, () => {});
    return onOwnChange(() => show(getPerson()));
  }, []);
  return enabled ? <Link href="/account" aria-current={here}><TabIcon d="M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0" />{person ? "Account" : "Sign in"}</Link> : null;
}

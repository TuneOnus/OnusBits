"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "./api";
import { getPerson, onOwnChange, setPerson } from "./storage";
import type { Me } from "./types";

/** Shows nothing when the app runs without accounts. `expected` is what the server knew, so that the link is there from the start. */
export function AccountLink({ expected }: { expected: boolean }) {
  const [enabled, setEnabled] = useState(expected);
  const [person, show] = useState("");
  useEffect(() => {
    show(getPerson());
    void api<Me>("/api/account/me").then((me) => { setEnabled(me.enabled); setPerson(me.username ?? ""); }, () => {});
    return onOwnChange(() => show(getPerson()));
  }, []);
  return enabled ? <Link href="/account">{person ? "Account" : "Sign in"}</Link> : null;
}

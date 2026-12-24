"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { api } from "@/shared/api";
import { getPerson, onOwnChange, setPerson } from "@/shared/storage";
import type { Me } from "@/shared/types";

// A cached name alone must not unlock the last person's documents on a shared device.
export function useResumeOwner() {
  const person = useSyncExternalStore(onOwnChange, getPerson, () => null);
  const [verified, setVerified] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!person) {
      setVerified(null);
      setFailed(false);
      return;
    }
    let active = true;
    setFailed(false);
    api<Me>("/api/account/me").then((me) => {
      if (!active || person !== getPerson()) return;
      const name = me.username ?? "";
      if (name !== person) setPerson(name);
      setVerified(name);
    }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [person]);
  return { owner: !person || person === verified ? person : null, failed };
}

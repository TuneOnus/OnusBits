"use client";
import { useEffect } from "react";
import { getUnsaved } from "@/features/progress";
import { getPerson, onOwnChange } from "@/shared/storage";
import { sync } from "./sync";

/** Shows nothing. Fetches a signed-in person's rounds when the app opens, and saves each finished one. */
export function Sync() {
  useEffect(() => {
    let who = "";
    const check = () => {
      const now = getPerson();
      if (now && (now !== who || Object.keys(getUnsaved()).length)) void sync();
      who = now;
    };
    check();
    return onOwnChange(check);
  }, []);
  return null;
}

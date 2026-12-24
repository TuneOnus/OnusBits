"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/shared/api";
import type { Purchase } from "@/shared/types";

const EVERY = 10_000; // how often to look while the checkout is open
const FOR = 16 * 60_000; // a checkout stays open for 15 minutes

const rupees = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

/** Buying the AI interviewer. The page never decides that something was paid: it asks the server. */
export function Unlock({ onPaid }: { onPaid: () => void }) {
  const [now, setNow] = useState<Purchase | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const look = useCallback(async () => {
    const p = await api<Purchase>("/api/account/purchase");
    setNow(p);
    if (p.state && p.state !== "none") setWaiting(false);
    if (p.state === "paid") onPaid();
    return p;
  }, []);
  useEffect(() => void look().catch(() => {}), [look]);
  useEffect(() => {
    if (!waiting) return;
    const end = Date.now() + FOR;
    const timer = setInterval(() => {
      if (Date.now() > end) setWaiting(false);
      else if (!document.hidden) void look().catch(() => {});
    }, EVERY);
    return () => clearInterval(timer);
  }, [waiting, look]);

  const say = (e: unknown) => setNote(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
  async function buy() {
    // Opened right at the click, or the browser blocks it. It can't reach back into this page.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    setBusy(true);
    setNote("");
    try {
      const r = await api<{ url: string } | { state: Purchase["state"] | "processing" }>("/api/account/purchase", {});
      if ("url" in r) {
        if (tab) tab.location.href = r.url;
        else location.href = r.url;
        setWaiting(true);
      } else {
        tab?.close();
        await look();
        if (r.state === "processing") setNote("An earlier payment is still being checked. Don't pay again. Look here in a few minutes.");
      }
    } catch (e) {
      tab?.close();
      say(e);
    } finally {
      setBusy(false);
    }
  }
  async function check() {
    setBusy(true);
    setNote("");
    try {
      if ((await look()).state === "none") setNote("No payment has arrived yet. If you just paid, wait a minute and check again. Don't pay twice.");
    } catch (e) {
      say(e);
    } finally {
      setBusy(false);
    }
  }

  if (!now?.offer || now.state === "paid") return null;
  const price = rupees(now.offer.amount);
  return (
    <div className="unlock">
      {now.state === null ? (
        <p>The AI interviewer can be unlocked for {price}. <Link href="/account">Sign in or create an account</Link> first.</p>
      ) : now.state === "review" ? (
        <p role="status">We received a payment that needs a check by a person. Don&apos;t pay again.</p>
      ) : (
        <>
          <p>Unlock the AI interviewer for your account. The same daily AI limits apply. Test mode: no real money is taken.</p>
          {waiting && <p role="status">Pay in the tab that opened. This page changes by itself when the payment is confirmed.</p>}
          <span className="bar">
            <button className="main" disabled={busy} onClick={buy}>{waiting ? "Open the checkout again" : `Unlock for ${price}`}</button>
            {waiting && <button className="quiet" disabled={busy} onClick={check}>I have paid, check now</button>}
          </span>
        </>
      )}
      {note && <p role="alert" className="bad">{note}</p>}
    </div>
  );
}

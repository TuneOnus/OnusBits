"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { brand } from "@/config/brand";

// Loaded on request: until someone starts a chat, this page sends nothing to OnusSync.
const Chat = dynamic(() => import("./Chat").then((m) => m.Chat), { ssr: false, loading: () => <p role="status">Opening the chat…</p> });

export function SupportChat(props: { url: string; appId: string }) {
  const [started, setStarted] = useState(false);
  if (started) return <Chat {...props} onEnd={() => setStarted(false)} />;
  return (
    <>
      <p>A person from {brand.parent} answers, not an AI. We can&apos;t promise how fast. Your messages go to OnusSync, our support service, which keeps them so that we can reply. Leave out passwords and private details.</p>
      <p>This browser remembers the chat until you end it, so don&apos;t start one on a shared computer.</p>
      <button className="main" onClick={() => setStarted(true)}>Start a chat</button>
    </>
  );
}

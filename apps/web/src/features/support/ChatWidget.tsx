"use client";
import type { FloatingChatHandle } from "@onussync/react/ui";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { api } from "@/shared/api";
import { getPerson, onOwnChange } from "@/shared/storage";
import type { Me } from "@/shared/types";

// A file of its own, so that nobody else downloads the SDK.
const Window = dynamic(() => import("./ChatWindow").then((m) => m.ChatWindow), { ssr: false });

/**
 * The support chat on every page. The root layout keeps it, so a chat goes on while the person moves between pages.
 * Shown only to the account that the server names, and the server checks again on every request.
 */
export function ChatWidget() {
  const [on, setOn] = useState(false);
  const chat = useRef<FloatingChatHandle>(null);
  useEffect(() => {
    let person = "";
    const look = async () => {
      const now = getPerson();
      if (now === person) return;
      person = now;
      // Someone else, or nobody: this browser forgets the chat.
      await chat.current?.end();
      if (person === now) setOn(false);
      const me = now ? await api<Me>("/api/account/me").catch(() => null) : null;
      if (person === now && me?.username === now) setOn(me.chat === true);
    };
    void look();
    return onOwnChange(() => void look());
  }, []);
  return on && <Window chat={chat} />;
}

"use client";
import { useCallback, useEffect, useState } from "react";
import { OnusSyncClient, OnusSyncProvider, type Conversation } from "@onussync/react";
import { OnusChat } from "@onussync/react/ui";
import { brand } from "@/config/brand";

const local = /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/;

export function Chat({ url, appId, onEnd }: { url: string; appId: string; onEnd: () => void }) {
  const [client] = useState(() => new OnusSyncClient({ baseUrl: url, publicAppId: appId, allowInsecureHttp: local.test(url) }));
  const [chat, setChat] = useState<Conversation>();
  const [failed, setFailed] = useState(false);

  // Asks for a person before anything can be written. In a chat that waits for a person, no message goes to an AI.
  const open = useCallback(async () => {
    setFailed(false);
    setChat(undefined);
    try {
      await client.initialize();
      const [latest] = (await client.conversations.list({ limit: 1 })).conversations;
      let next = latest && latest.status !== "closed" ? latest : await client.conversations.create();
      if (next.status === "active") next = (await client.conversations.requestHandoff(next.id, `Support chat on ${brand.name}`)).conversation;
      setChat(next);
    } catch {
      setFailed(true);
    }
  }, [client]);
  useEffect(() => { void open(); }, [open]);

  const changed = useCallback((now: Conversation | null) => {
    if (!now) return;
    if (now.status === "active") void open(); // Staff gave it back to the AI: ask for a person again.
    else setChat((old) => (old?.id === now.id && old.status !== now.status ? now : old));
  }, [open]);

  const end = async () => {
    await client.logout().catch(() => undefined);
    onEnd();
  };

  if (failed) return (
    <div role="alert">
      <p>The chat can&apos;t be reached now. Try again, or write to <a href={`mailto:${brand.email}`}>{brand.email}</a>.</p>
      <button className="main" onClick={open}>Try again</button>
    </div>
  );
  if (!chat) return <p role="status">Opening the chat… The first time can take a minute.</p>;
  return (
    <>
      <OnusSyncProvider client={client} autoInitialize={false}>
        <OnusChat
          key={chat.id}
          conversationId={chat.id}
          title={`${brand.name} help`}
          welcomeMessage="Write your question. A person will answer here."
          useRemoteConfig={false}
          showHandoffControls={false}
          showHistoryButton={false}
          showNewChatButton={false}
          onConversationChange={changed}
          style={{ height: "min(560px, 75vh)" }}
        />
      </OnusSyncProvider>
      <div className="bar">
        {chat.status === "closed" && <button className="main" onClick={open}>Start another chat</button>}
        <button className="quiet" onClick={end}>End chat on this device</button>
      </div>
    </>
  );
}

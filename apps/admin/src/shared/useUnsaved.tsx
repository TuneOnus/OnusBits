"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ui";

/** While `dirty`, a link on the page asks before it leaves, and the browser asks before a reload. Render what it returns. */
export function useUnsaved(dirty: boolean) {
  const router = useRouter();
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    if (!dirty) return;
    const reload = (e: BeforeUnloadEvent) => e.preventDefault();
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("target") || e.metaKey || e.ctrlKey || e.shiftKey || !link.getAttribute("href")!.startsWith("/")) return;
      e.preventDefault();
      e.stopPropagation();
      setTo(link.getAttribute("href"));
    };
    window.addEventListener("beforeunload", reload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", reload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  return (
    <ConfirmDialog
      open={to !== null} danger title="Leave without saving?" message="The changes you did not save are lost." confirmLabel="Leave"
      onCancel={() => setTo(null)} onConfirm={() => router.push(to!)}
    />
  );
}

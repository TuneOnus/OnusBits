"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { rooms } from "@/app/rooms";
import { rounds } from "@/app/rounds";
import { getReport, openReport } from "@/features/score";
import type { Mode } from "@/shared/types";

// Joins features that don't know each other: a finished round becomes a report.
export function Room({ kind, mode, id }: { kind: string; mode: Mode; id: string }) {
  const router = useRouter();
  const from = useSearchParams().get("from");
  // Work carried on from a report. Read after the page has loaded, because only the browser has it.
  const [initial, setInitial] = useState<unknown>(from ? null : undefined);
  useEffect(() => {
    const r = from ? getReport(from) : undefined;
    setInitial(r?.kind === kind && r.topicId === id ? r.work : undefined);
  }, [from, kind, id]);
  if (initial === null) return null;
  const RoomOfKind = rooms[kind];
  return <RoomOfKind id={id} mode={mode} initial={initial} onFinish={(f) => router.push(`/report/${openReport(rounds[kind], f)}`)} />;
}

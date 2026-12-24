"use client";
import { useRouter } from "next/navigation";
import { rooms } from "@/app/rooms";
import { rounds } from "@/app/rounds";
import { openReport } from "@/features/score";
import type { Mode } from "@/shared/types";

// Joins features that don't know each other: a finished round becomes a report.
export function Room({ kind, mode, id }: { kind: string; mode: Mode; id: string }) {
  const router = useRouter();
  const RoomOfKind = rooms[kind];
  return <RoomOfKind id={id} mode={mode} onFinish={(f) => router.push(`/report/${openReport(rounds[kind], f)}`)} />;
}

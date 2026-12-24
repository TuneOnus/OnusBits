"use client";
import { useRouter } from "next/navigation";
import { Room } from "@/features/coding";
import { openReport } from "@/features/score";

// Joins two features that don't know each other: a finished round becomes a report.
export function Interview({ id }: { id: string }) {
  const router = useRouter();
  return <Room id={id} onFinish={(round) => router.push(`/report/${openReport(round)}`)} />;
}

"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getProblem } from "@/features/coding";
import { getReports } from "./reports";
import { overall } from "./score";
import type { Report } from "./types";

export function PastInterviews() {
  const [reports, setReports] = useState<Report[]>([]);
  useEffect(() => setReports(getReports().slice(0, 5)), []);
  if (!reports.length) return null;
  return (
    <section>
      <h2>Your last interviews</h2>
      <ul className="problems">
        {reports.map((r) => {
          const p = getProblem(r.problemId);
          return p && (
            <li key={r.id}>
              <Link href={`/report/${r.id}`}>
                <span className="problem-title">{p.title}</span>
                <span className="muted">{new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                <span>{overall(p, r)} / 100</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

"use client";
import type { RoundInfo, Topic } from "@/shared/types";
import { steps } from "./next";
import { NextStep } from "./NextStep";
import { useHistory } from "./useHistory";

/** For someone coming back to the Practice page: where to go on, above the kinds of round. */
export function Continue({ rounds, topics }: { rounds: Record<string, RoundInfo<any, any>>; topics: Record<string, Topic[]> }) {
  const history = useHistory();
  const first = history && steps(history, topics, rounds, Date.now()).list[0];
  return first ? <div className="continue"><NextStep step={first} /></div> : null;
}

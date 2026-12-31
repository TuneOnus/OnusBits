import Link from "next/link";
import type { Step } from "./next";

/** The one thing to do now, big enough to see at once. */
export function NextStep({ step }: { step: Step }) {
  return (
    <Link className="next-step" href={step.href}>
      <span className="next-line">{step.line}</span>
      <strong>{step.title}</strong>
      <span className={step.solved ? "good" : "muted"}>{step.state}</span>
      <b>Start →</b>
    </Link>
  );
}

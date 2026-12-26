import type { Metadata } from "next";
import { AiLimits } from "@/features/ai-limits";

export const metadata: Metadata = { title: "AI usage & limits" };
export default function Page() {
  return <AiLimits />;
}

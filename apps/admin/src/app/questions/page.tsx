import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestionList } from "@/features/questions";

export const metadata: Metadata = { title: "Questions" };
export default function Page() {
  return <Suspense><QuestionList /></Suspense>;
}

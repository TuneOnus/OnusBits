import type { Metadata } from "next";
import { StudyGuide } from "@/features/study-guide";

export const metadata: Metadata = { title: "Study guide" };
export default function Page() {
  return <StudyGuide />;
}

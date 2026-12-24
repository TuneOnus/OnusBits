import type { Metadata } from "next";
import { ReportView } from "@/features/score";

export const metadata: Metadata = { title: "Your score" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReportView id={(await params).id} />;
}

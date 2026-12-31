import type { Metadata } from "next";
import { getTopics, soon } from "@/features/questions/server";
import { Report } from "./Report";

export const metadata: Metadata = { title: "Your score" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Report id={(await params).id} topics={await soon(getTopics()) ?? {}} />;
}

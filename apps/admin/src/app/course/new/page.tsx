import type { Metadata } from "next";
import { NewLesson } from "@/features/course";

export const metadata: Metadata = { title: "New lesson" };
export default async function Page({ searchParams }: { searchParams: Promise<{ stage?: string | string[] }> }) {
  return <NewLesson stage={Number((await searchParams).stage) || 1} />;
}

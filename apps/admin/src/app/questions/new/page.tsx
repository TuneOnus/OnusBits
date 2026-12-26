import type { Metadata } from "next";
import { NewQuestion } from "@/features/questions";

export const metadata: Metadata = { title: "New question" };
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string | string[] }> }) {
  return <NewQuestion kind={String((await searchParams).kind ?? "")} />;
}

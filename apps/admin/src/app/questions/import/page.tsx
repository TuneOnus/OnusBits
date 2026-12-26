import type { Metadata } from "next";
import { ImportQuestions } from "@/features/questions";

export const metadata: Metadata = { title: "Import questions" };
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string | string[] }> }) {
  return <ImportQuestions kind={String((await searchParams).kind ?? "")} />;
}

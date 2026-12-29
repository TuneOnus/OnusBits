import type { Metadata } from "next";
import { EditLesson } from "@/features/course";

export const metadata: Metadata = { title: "Edit a lesson" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <EditLesson id={decodeURIComponent((await params).id)} />;
}

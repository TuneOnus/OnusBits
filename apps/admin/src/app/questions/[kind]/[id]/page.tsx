import type { Metadata } from "next";
import { EditQuestion } from "@/features/questions";

export const metadata: Metadata = { title: "Edit a question" };
export default async function Page({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  return <EditQuestion kind={decodeURIComponent(kind)} id={decodeURIComponent(id)} />;
}

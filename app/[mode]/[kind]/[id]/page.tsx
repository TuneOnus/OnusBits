import { notFound } from "next/navigation";
import { isMode, rounds } from "@/app/rounds";
import type { Mode } from "@/shared/types";
import { Room } from "./Room";

type Props = { params: Promise<{ mode: string; kind: string; id: string }> };
const find = (kind: string, id: string) => (Object.hasOwn(rounds, kind) ? rounds[kind].topics.find((t) => t.id === id) : undefined);
export const generateMetadata = async ({ params }: Props) => {
  const { kind, id } = await params;
  return { title: find(kind, id)?.title };
};

export default async function Page({ params }: Props) {
  const { mode, kind, id } = await params;
  if (!isMode(mode) || !find(kind, id)) notFound();
  return <Room mode={mode as Mode} kind={kind} id={id} />;
}

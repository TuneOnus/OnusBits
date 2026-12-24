import { Header } from "@/shared/Header";
import { QuestionNotice } from "@/app/QuestionNotice";
import { notFound } from "next/navigation";
import { isMode, rounds } from "@/app/rounds";
import { available, getQuestion } from "@/features/questions/server";
import type { Mode } from "@/shared/types";
import { Room } from "./Room";

type Props = { params: Promise<{ mode: string; kind: string; id: string }> };
const find = async (kind: string, id: string) => (Object.hasOwn(rounds, kind) ? available(getQuestion(kind, id)) : null);
export const generateMetadata = async ({ params }: Props) => {
  const { kind, id } = await params;
  return { title: (await find(kind, id))?.title };
};

export default async function Page({ params }: Props) {
  const { mode, kind, id } = await params;
  const question = isMode(mode) ? await find(kind, id) : null;
  if (question === undefined) return <><Header /><main className="page"><QuestionNotice /></main></>;
  if (!question) notFound();
  return <Room mode={mode as Mode} kind={kind} question={question} />;
}

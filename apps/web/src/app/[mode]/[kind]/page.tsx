import { QuestionNotice } from "@/app/QuestionNotice";
import { Waiting } from "@/app/Waiting";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isMode, rounds } from "@/app/rounds";
import { Catalogue } from "@/features/progress";
import { available, getTopics } from "@/features/questions/server";
import type { Mode } from "@/shared/types";

type Props = { params: Promise<{ mode: string; kind: string }> };
export const generateStaticParams = () => ["interview", "practice"].flatMap((mode) => Object.keys(rounds).map((kind) => ({ mode, kind })));
export const generateMetadata = async ({ params }: Props) => ({ title: rounds[(await params).kind]?.name });

async function Exercises({ kind, mode }: { kind: string; mode: Mode }) {
  const topics = await available(getTopics());
  return topics ? <Catalogue kind={kind} mode={mode} topics={topics[kind] ?? []} /> : <QuestionNotice />;
}

export default async function Page({ params }: Props) {
  const { mode, kind } = await params;
  const info = Object.hasOwn(rounds, kind) && rounds[kind];
  if (!isMode(mode) || !info) notFound();
  return (
    <main className="page catalogue">
      <div>
        <Link className="back" href={`/${mode}`}>← {mode === "practice" ? "Practice hub" : "Mock interviews"}</Link>
        <h1>{info.name}</h1>
        <p className="muted">{info.about}</p>
      </div>
      <Suspense fallback={<Waiting what="exercises" />}><Exercises kind={kind} mode={mode as Mode} /></Suspense>
    </main>
  );
}

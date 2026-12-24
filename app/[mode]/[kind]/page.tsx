import { notFound } from "next/navigation";
import { isMode, rounds } from "@/app/rounds";
import { Catalogue } from "@/features/progress";
import { Header } from "@/shared/Header";
import type { Mode } from "@/shared/types";

type Props = { params: Promise<{ mode: string; kind: string }> };
export const generateStaticParams = () => ["interview", "practice"].flatMap((mode) => Object.keys(rounds).map((kind) => ({ mode, kind })));
export const generateMetadata = async ({ params }: Props) => ({ title: rounds[(await params).kind]?.name });

export default async function Page({ params }: Props) {
  const { mode, kind } = await params;
  const info = Object.hasOwn(rounds, kind) && rounds[kind];
  if (!isMode(mode) || !info) notFound();
  return (
    <>
      <Header />
      <main className="page">
        <div>
          <h1>{info.name} {mode}</h1>
          <p className="muted">{info.about}</p>
        </div>
        <Catalogue kind={kind} mode={mode as Mode} topics={info.topics} />
      </main>
    </>
  );
}

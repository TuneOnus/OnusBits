import Link from "next/link";
import { notFound } from "next/navigation";
import { isMode, rounds } from "@/app/rounds";
import { Header } from "@/shared/Header";

type Props = { params: Promise<{ mode: string }> };
export const generateStaticParams = () => [{ mode: "interview" }, { mode: "practice" }];
export const generateMetadata = async ({ params }: Props) => ({ title: (await params).mode === "interview" ? "Interview" : "Practice" });

export default async function Page({ params }: Props) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  return (
    <>
      <Header />
      <main className="page">
        <div>
          <h1>{mode === "interview" ? "Interview" : "Practice"}</h1>
          <p className="muted">
            {mode === "interview"
              ? "A voice interviewer asks, listens and pushes back, then you get a score."
              : "Work alone at your own pace, with hints. Finish to see how you did."}
          </p>
        </div>
        <ul className="list">
          {Object.values(rounds).map((r) => (
            <li key={r.kind}>
              <Link href={`/${mode}/${r.kind}`}>
                <span><strong>{r.name}</strong><br /><span className="muted">{r.about}</span></span>
                <span className="muted">{r.topics.length > 1 && `${r.topics.length} to choose from`}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}

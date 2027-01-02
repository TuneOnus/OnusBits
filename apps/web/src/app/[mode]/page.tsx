import Link from "next/link";
import { LearningPaths } from "../LearningPaths";
import { Waking } from "../Waking";
import s from "../landing.module.css";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isMode } from "@/app/rounds";
import { ContinueHere } from "@/app/Home";
import { AccessNotice } from "@/features/access";
import { available, getTopics } from "@/features/questions/server";
import { getSite } from "@/features/home/server";

type Props = { params: Promise<{ mode: string }> };
export const generateStaticParams = () => [{ mode: "interview" }, { mode: "practice" }];
export const generateMetadata = async ({ params }: Props) => ({ title: (await params).mode === "interview" ? "Interview" : "Practice" });

async function Next() {
  const topics = await available(getTopics());
  return topics ? <ContinueHere topics={topics} /> : null;
}

export default async function Page({ params }: Props) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  const interview = mode === "interview";
  const words = (await getSite())[interview ? "interview" : "practice"];
  return (
    <div className={s.site}>
      <main className="directory">
        <div className="banner" data-mode={mode}>
          <div className={s.wrap}>
            <div>
              <p className={s.label}><i /> {words.label}</p>
              <h1>{words.title}</h1>
              <p>{words.text}</p>
            </div>
            <svg viewBox="0 0 210 140" aria-hidden="true">
              <circle fill={interview ? "#d6cbff" : "#ffda9e"} cx="105" cy="70" r="67" stroke="none"/>
              <path d="M21 26l14 10M9 54l19 2m154 46 15 10m-11-29 18 2"/>
              {interview ? <>
                <path fill="#ff7846" d="M78 57h91v53h-16v17l-21-17H78z"/>
                <path fill="#fffefa" d="M39 22h106v62H80L55 103V84H39z"/>
                <path d="M61 49v9m13-17v24m13-32v40m13-30v20m13-25v30m13-20v10"/>
              </> : <g transform="rotate(-7 105 70)">
                <rect x="48" y="29" width="130" height="94" rx="9" fill="#252321"/>
                <rect x="40" y="21" width="130" height="94" rx="9" fill="#fffefa"/>
                <path d="M40 43h130M54 32h1m9 0h1m9 0h1M83 62L64 78l19 15m42-31 19 16-19 15"/>
                <path stroke="#ef5928" strokeWidth="6" d="M111 56L97 99"/>
              </g>}
            </svg>
          </div>
        </div>
        <section className={s.wrap}>
          {!interview && <Suspense><Next /></Suspense>}
          {interview && <div className="continue"><AccessNotice /></div>}
          <h2>{words.heading}</h2>
          <Suspense fallback={<Waking what="exercises" shape="cards" />}><LearningPaths mode={mode} /></Suspense>
          {!interview && <ul className="list"><li><Link href="/practice/interview-questions"><strong>Interview questions from the lessons</strong><span>30-second answers too</span></Link></li></ul>}
        </section>
      </main>
    </div>
  );
}

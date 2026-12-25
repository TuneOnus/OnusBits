import Link from "next/link";
import { brand } from "@/config/brand";
import { AccessNotice } from "@/features/access";
import { hasBackend } from "@/shared/server/backend";
import { available, getTopics } from "@/features/questions/server";
import { Home } from "./Home";
import { Header } from "@/shared/Header";
import { LearningPaths } from "./LearningPaths";
import s from "./landing.module.css";

export const metadata = {
  title: "Learn tech in English and Tamil",
  description: "Practise programming, AI and system design with hands-on exercises. Prepare for interviews in English and Tamil.",
};

const arrow = <span aria-hidden="true">→</span>;

export default async function Page() {
  const topics = await available(getTopics());
  return (
    <div className={s.site}>
      <Header current="home" />
      <main>
        <div className={s.hero}>
          <div className={s.wrap}>
            <div>
              <p className={s.label}><i /> ENGLISH &amp; TAMIL</p>
              <h1>Learn tech.<br/><em>Build real skills.</em></h1>
              <p className={s.copy}>Write code, explore AI and design systems with hands-on exercises. Practise at your own pace in English or Tamil.</p>
              <div className={s.actions}>
                <a href="#paths">Explore learning paths {arrow}</a>
                <Link href="/interview">Mock interview</Link>
              </div>
            </div>
            <div className={s.art} aria-hidden="true" />
          </div>
        </div>
        <div className={s.wrap}>
          <div className={s.progress}><Home topics={topics ?? {}} welcome={null} /></div>
          <section id="paths" className={s.paths}>
            <div className={s.heading}>
              <h2>Learning paths</h2>
              <Link href="/practice">View all practice {arrow}</Link>
            </div>
            <LearningPaths />
          </section>
        </div>
        <section className={s.challenge} id="challenge">
          <div className={s.wrap}>
            <div>
              <p className={s.label}><i /> FEATURED CHALLENGE</p>
              <h2>Exam results day</h2>
              <p>At 10 AM, 900,000 students can check their marks. How would you design a site that handles five million page views in the first hour?</p>
              <p className={s.meta}>System design · Easy · 35 min</p>
              <Link href="/practice/system-design/result-day">Open the design board {arrow}</Link>
            </div>
            <div className={s.diagram} aria-hidden="true" />
          </div>
        </section>
        <div className={s.wrap}>
          <section className={s.career} id="career">
            <h2>Career toolkit</h2>
            <div className={s.tools}>
              <Link href="/resume">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <path fill="#fffefa" d="M11 4h32l11 11v45H11z"/>
                  <path d="M42 4v13h12M20 36h25M20 43h25M20 50h16"/>
                  <circle cx="26" cy="18" r="5" fill="#ff895d"/>
                  <path d="M17 29q9-12 18 0" fill="#ff895d"/>
                </svg>
                <h3>Build your résumé</h3>
                <p>Import a PDF or Word file and tailor your experience to a job description.</p>
                <strong>Open resume builder {arrow}</strong>
              </Link>
              <Link href="/interview">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <rect x="18" y="4" width="28" height="37" rx="14" fill="#fffefa"/>
                  <path d="M10 28a22 22 0 0 0 44 0M32 50v10M21 60h22M18 18h8m-8 8h8m12-8h8m-8 8h8"/>
                </svg>
                <h3>Try a mock interview</h3>
                <p>Choose a topic, explain your thinking aloud and review your score after the round.</p>
                <strong>Choose an interview {arrow}</strong>
              </Link>
            </div>
            <AccessNotice />
          </section>
          <section className={s.faq} id="help">
            <h2>Common questions</h2>
            <div>
              <details>
                <summary>Where should I start?</summary>
                <p>Try an easy <Link href="/practice/coding">programming exercise</Link> to practise writing code. If you prefer explaining a concept, choose a <Link href="/practice/tech-talk">tech talk</Link>.</p>
              </details>
              <details>
                <summary>Can I practise in Tamil?</summary>
                <p>Yes. Choose Tamil for coaching when you set up a round. You can also practise in English.</p>
              </details>
              <details>
                <summary>Do I need a microphone?</summary>
                <p>You can work through coding and design exercises without speaking. For voice input, use Chrome and allow microphone access. Chrome uses Google to turn speech into text.</p>
              </details>
              <details>
                <summary>Where is my progress saved?</summary>
                <p>{hasBackend()
                  ? "In your account, if you sign in: scores and reports, with your answers and code. Without an account, they stay in this browser, and clearing site data removes them. Your resume always stays in this browser."
                  : "Reports and practice history stay in this browser. Return here on the same device to see your scores and suggested exercises. Clearing site data removes that history."}</p>
              </details>
            </div>
          </section>
        </div>
      </main>
      <footer className={s.footer}>
        <div className={s.wrap}>
          <a className={s.logo} href="#top"><b aria-hidden="true">&lt;/&gt;</b>{brand.name}</a>
          <nav aria-label="Footer">
            <a href="#paths">Learning paths</a>
            <a href="#challenge">Challenge</a>
            <a href="#career">Career toolkit</a>
            <a href="#help">FAQ</a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
          <a href="#top">Back to top ↑</a>
          <p>{brand.name} by {brand.parent}</p>
        </div>
      </footer>
    </div>
  );
}

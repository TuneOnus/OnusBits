import Link from "next/link";
import { Suspense } from "react";
import { brand } from "@/config/brand";
import { AccessNotice } from "@/features/access";
import { Linked } from "@/features/home";
import { getHome } from "@/features/home/server";
import { cardsOf, CourseCards } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { hasBackend } from "@/shared/server/backend";
import { getTopics, soon } from "@/features/questions/server";
import { Home } from "./Home";
import { LearningPaths } from "./LearningPaths";
import { Waking } from "./Waking";
import { rounds } from "./rounds";
import s from "./landing.module.css";

export async function generateMetadata() {
  return (await getHome()).search;
}

const arrow = <span aria-hidden="true">→</span>;

export default async function Page() {
  const [topics, { hero, paths, challenge, career, faq }, course] = await Promise.all([soon(getTopics()), getHome(), soon(getCourse())]);
  const courses = course ? cardsOf(course) : [];
  const exercises = Object.values(topics ?? {}).reduce((n, list) => n + list.length, 0);
  const ways = [
    { href: "/courses", name: "Learn", text: courses.length ? `${courses.length} courses, in English or Tamil, with code you can run` : "Courses and a study guide, in English or Tamil" },
    { href: "/practice", name: "Practise", text: exercises ? `${exercises} exercises: write, draw and explain` : "Write, draw and explain" },
    { href: "/interview", name: "Interview", text: "A timed round, then a report on what to fix" },
  ];
  const task = topics?.[challenge.kind]?.find((t) => t.id === challenge.id);
  const challengeOpen = !topics || Boolean(task); // a question that was hidden takes its section along
  return (
    <div className={s.site}>
      <main>
        <div className={s.hero}>
          <div className={s.wrap}>
            <div>
              <p className={s.label}><i /> {hero.label}</p>
              <h1>{hero.title}<br/><em>{hero.accent}</em></h1>
              <p className={s.copy}>{hero.text}</p>
              <div className={s.actions}>
                <a href="#paths">{hero.paths} {arrow}</a>
                <Link href="/interview">{hero.interview}</Link>
              </div>
            </div>
            <div className={s.art} aria-hidden="true" />
          </div>
        </div>
        <div className={s.wrap}>
          <ol className={s.ways} aria-label="How to use OnusBits">
            {ways.map((w, i) => (
              <li key={w.href}>
                <Link href={w.href}>
                  <b aria-hidden="true">{i + 1}</b>
                  <span><strong>{w.name}</strong> {w.text}</span>
                </Link>
              </li>
            ))}
          </ol>
          <div className={s.progress}><Home topics={topics ?? {}} welcome={null} /></div>
          {course && courses.length > 0 && <section className={s.paths} id="courses">
            <div className={s.heading}>
              <h2>Courses</h2>
              <Link href="/courses">View all courses {arrow}</Link>
            </div>
            <CourseCards base={`/courses/${course.id}`} tracks={courses} />
          </section>}
          <section id="paths" className={s.paths}>
            <div className={s.heading}>
              <h2>{paths.title}</h2>
              <Link href="/practice">View all practice {arrow}</Link>
            </div>
            <Suspense fallback={<Waking what="exercises" shape="cards" />}><LearningPaths items={paths.items} /></Suspense>
          </section>
        </div>
        {challengeOpen && <section className={s.challenge} id="challenge">
          <div className={s.wrap}>
            <div>
              <p className={s.label}><i /> {challenge.label}</p>
              <h2>{challenge.title}</h2>
              <p>{challenge.text}</p>
              {task && <p className={s.meta}>{rounds[challenge.kind].name} · {task.level} · {task.minutes} min</p>}
              <Link href={`/practice/${challenge.kind}/${challenge.id}`}>{challenge.button} {arrow}</Link>
            </div>
            <div className={s.diagram} aria-hidden="true" />
          </div>
        </section>}
        <div className={s.wrap}>
          <section className={s.career} id="career">
            <h2>{career.title}</h2>
            <div className={s.tools}>
              <Link href="/resume">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <path style={{ fill: "var(--surface)" }} d="M11 4h32l11 11v45H11z"/>
                  <path d="M42 4v13h12M20 36h25M20 43h25M20 50h16"/>
                  <circle cx="26" cy="18" r="5" fill="#ff895d"/>
                  <path d="M17 29q9-12 18 0" fill="#ff895d"/>
                </svg>
                <h3>{career.resume.title}</h3>
                <p>{career.resume.text}</p>
                <strong>{career.resume.button} {arrow}</strong>
              </Link>
              <Link href="/interview">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <rect x="18" y="4" width="28" height="37" rx="14" style={{ fill: "var(--surface)" }}/>
                  <path d="M10 28a22 22 0 0 0 44 0M32 50v10M21 60h22M18 18h8m-8 8h8m12-8h8m-8 8h8"/>
                </svg>
                <h3>{career.interview.title}</h3>
                <p>{career.interview.text}</p>
                <strong>{career.interview.button} {arrow}</strong>
              </Link>
            </div>
            <AccessNotice />
          </section>
          <section className={s.faq} id="help">
            <h2>{faq.title}</h2>
            <div>
              {faq.items.map(({ ask, answer }) => (
                <details key={ask}>
                  <summary>{ask}</summary>
                  <p><Linked text={answer} /></p>
                </details>
              ))}
              {/* Not in the admin: it must say what the app really does with the data. */}
              <details>
                <summary>Where is my progress saved?</summary>
                <p>{hasBackend()
                  ? "In your account, if you sign in: scores and reports, with your answers and code. Without an account, they stay in this browser, and clearing site data removes them. Your resume, bookmarks and notes always stay in this browser."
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
            <a href="#paths">{paths.title}</a>
            {challengeOpen && <a href="#challenge">Challenge</a>}
            <a href="#career">{career.title}</a>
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

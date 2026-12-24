import { brand } from "@/config/brand";
import { AccessNotice } from "@/features/access";
import { problems } from "@/features/coding";
import { PastInterviews } from "@/features/score";
import { Header } from "@/shared/Header";
import Link from "next/link";

const tracks = [
  { name: "AI engineer", about: "Everyday problems from chat apps, search and model pipelines." },
  { name: "Core coding", about: "The patterns that come up in most first rounds." },
] as const;

export default function Home() {
  return (
    <>
      <Header />
      <main className="home">
        <section className="intro">
          <h1>{brand.tagline}</h1>
          <p>
            Getting the code right is half of an interview. Here you explain your idea aloud first, write the code, defend
            it, and then see a score.
          </p>
          <p lang="ta">Code மட்டும் போதாது, அதை விளக்கவும் தெரியணும். ரெண்டையும் இங்க practice பண்ணலாம், தமிழ்லயும்.</p>
          <AccessNotice />
        </section>
        <PastInterviews />
        {tracks.map((t) => (
          <section key={t.name}>
            <h2>{t.name}</h2>
            <p className="muted">{t.about}</p>
            <ul className="problems">
              {problems.filter((p) => p.track === t.name).map((p) => (
                <li key={p.id}>
                  <Link href={`/interview/${p.id}`}>
                    <span className="problem-title">{p.title}</span>
                    <span className="muted">{p.level}</span>
                    <span className="muted">{p.minutes} min</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <footer className="muted">
          {brand.name} by {brand.parent}. Your code runs in your own browser, and your reports stay in it. In Chrome, speech
          input is turned into text by Google.
        </footer>
      </main>
    </>
  );
}

import Link from "next/link";
import { brand } from "@/config/brand";
import { AccessNotice } from "@/features/access";
import { Header } from "@/shared/Header";
import { Home } from "./Home";

export default function Page() {
  return (
    <>
      <Header />
      <main className="page">
        <Home
          welcome={
            <section className="intro">
              <h1>{brand.tagline}</h1>
              <p>Getting the answer right is half of an interview. Here you also explain it aloud, defend it, and then see a score.</p>
              <p lang="ta">பதில் தெரிஞ்சா மட்டும் போதாது, அதை விளக்கவும் தெரியணும். ரெண்டையும் இங்க practice பண்ணலாம், தமிழ்லயும்.</p>
              <div className="bar">
                <Link className="button main" href="/interview">Start an interview</Link>
                <Link className="button quiet" href="/practice">Practise alone</Link>
              </div>
            </section>
          }
        />
        <AccessNotice />
        <footer className="muted">
          {brand.name} by {brand.parent}. Your code runs in your own browser, and your reports stay in it. In Chrome, speech
          input is turned into text by Google.
        </footer>
      </main>
    </>
  );
}

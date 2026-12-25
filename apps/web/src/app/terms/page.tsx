import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/config/brand";
import { Header } from "@/shared/Header";

export const metadata: Metadata = { title: "Terms", description: `The rules for using ${brand.name}.` };

export default function Page() {
  return (
    <>
      <Header />
      <main className="page legal">
        <div>
          <h1>Terms</h1>
          <p>By using the {brand.name} website by {brand.parent}, you agree to these terms.</p>
          <p className="muted">Last updated: {brand.legalDate}</p>
        </div>
        <section>
          <h2>What it is for</h2>
          <p>{brand.name} helps you practise for tech interviews. Scores, feedback and solutions are practice aids and can be wrong. They don&apos;t promise a job, an interview or a result.</p>
          <p>The questions are our own. They are not leaked from any company, and no company named here is a partner.</p>
        </section>
        <section>
          <h2>Your work</h2>
          <p>Your answers, code and resumes stay yours. Keep your own copy of anything important: what is saved in a browser is lost when its data is cleared.</p>
        </section>
        <section>
          <h2>Please don&apos;t</h2>
          <ul>
            <li>attack or overload the site, or try to get into other people&apos;s data</li>
            <li>copy the questions and solutions to sell them or publish them as your own</li>
            <li>use the site to break the law or to harm someone</li>
          </ul>
        </section>
        <section>
          <h2>Our side</h2>
          <p>The site is offered as it is. We may change it, and it may be unavailable at times. As far as the law allows, we are not responsible for losses from using it.</p>
        </section>
        <section>
          <h2>More</h2>
          <p>What happens to your data is on the <Link href="/privacy">privacy page</Link>. For questions, write to <a href={`mailto:${brand.email}`}>{brand.email}</a>.</p>
        </section>
      </main>
    </>
  );
}

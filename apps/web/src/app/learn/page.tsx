import type { Metadata } from "next";
import Link from "next/link";
import { getLearn } from "@/features/learn/server";

export const metadata: Metadata = { title: "Study guide" };

const cards = [
  ["/learn/plan", "My study plan", "Build your plan: what to study each day."],
  ["/learn/roadmaps", "Job roadmaps", "The stages and projects for each AI job."],
  ["/learn/start", "Before you start", "What to know first, with places to learn it."],
  ["/learn/guide", "Find your level", "Five questions, then the path to take."],
  ["/learn/paths", "Level paths", "Fresher, SDE-1 and SDE-2, ticked off as you solve."],
  ["/learn/map", "Mind map", "Topic, pattern and question in one view."],
  ["/learn/saved", "Saved and notes", "What you marked to come back to."],
  ["/practice/system-design", "System design coach", "Open a problem, press Start, then Coach me. It asks, you think."],
];

export default async function Page() {
  const { patterns } = await getLearn();
  const topics = [...new Set(patterns.map((p) => p.topic))];
  return (
    <>
      <div>
        <h1>Study guide</h1>
        <p>Learn the pattern first, then practise it.</p>
      </div>
      <ul className="list choices">
        {cards.map(([href, title, about]) => (
          <li key={href}>
            <Link href={href}><span><strong>{title}</strong><br /><span className="muted">{about}</span></span></Link>
          </li>
        ))}
      </ul>
      <section>
        <h2>Coding patterns</h2>
        {topics.map((topic) => (
          <div key={topic} className="topic">
            <h3>{topic}</h3>
            <ul>
              {patterns.filter((p) => p.topic === topic).map((p) => <li key={p.slug}><Link href={`/learn/patterns/${p.slug}`}>{p.name}</Link></li>)}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}

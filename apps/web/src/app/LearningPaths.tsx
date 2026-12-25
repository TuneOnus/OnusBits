import { QuestionNotice } from "./QuestionNotice";
import Link from "next/link";
import { available, getTopics } from "@/features/questions/server";
import type { Mode } from "@/shared/types";
import { rounds } from "./rounds";
import s from "./landing.module.css";

const paths = [
  ["coding", "Programming", "Solve coding challenges in Python or JavaScript.", "M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"],
  ["ai-build", "AI development", "Build with an AI assistant and check its work.", "M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v6m-3-3h6m-3 11v6m-3-3h6"],
  ["system-design", "System design", "Sketch how services, databases and queues work together.", "M8 2h8v6H8zM2 16h7v6H2zm13 0h7v6h-7zM12 8v4m-7 4v-4h14v4"],
  ["tech-talk", "Tech concepts", "Explain topics from React to AI agents in your own words.", "M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15"],
  ["low-level-design", "Object-oriented design", "Model a problem with classes and adapt to new requirements.", "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"],
  ["code-review", "Code review", "Find bugs and fix mistakes in AI-generated changes.", "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 7 7M7 10l2 2 4-4"],
  ["behavioral", "Communication", "Practise telling stories about your work and decisions.", "M3 3h18v14H9l-6 5zM7 8h10M7 12h6"],
  ["resume", "Career prep", "Answer questions about your résumé and target role.", "M5 2h10l4 4v16H5zM14 2v5h5M9 12h6m-6 4h5"],
];

export async function LearningPaths({ mode }: { mode?: Mode }) {
  const topics = await available(getTopics());
  if (!topics) return <QuestionNotice />;
  const count = (kind: string) => topics[kind]?.length ?? 0;
  return (
    <div className={s.grid}>
      {paths.map(([kind, title, description, icon]) => (
        <Link key={kind} href={"/" + (mode ?? "practice") + "/" + kind} className={s.card}>
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon}/></svg>
            <span aria-hidden="true">↗</span>
          </div>
          <h3>{mode ? rounds[kind].name : title}</h3>
          <p>{mode ? rounds[kind].about : description}</p>
          <small>{count(kind)} {count(kind) === 1 ? "exercise" : "exercises"}</small>
        </Link>
      ))}
    </div>
  );
}

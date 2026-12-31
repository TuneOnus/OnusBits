import { QuestionNotice } from "./QuestionNotice";
import Link from "next/link";
import { CardProgress } from "@/features/progress";
import { available, getTopics } from "@/features/questions/server";
import { getSite, type HomeWords } from "@/features/home/server";
import type { Mode } from "@/shared/types";
import s from "./landing.module.css";

const icons: Record<string, string> = {
  "coding": "M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18",
  "ai-build": "M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v6m-3-3h6m-3 11v6m-3-3h6",
  "system-design": "M8 2h8v6H8zM2 16h7v6H2zm13 0h7v6h-7zM12 8v4m-7 4v-4h14v4",
  "tech-talk": "M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15",
  "low-level-design": "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5",
  "code-review": "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 7 7M7 10l2 2 4-4",
  "behavioral": "M3 3h18v14H9l-6 5zM7 8h10M7 12h6",
  "resume": "M5 2h10l4 4v16H5zM14 2v5h5M9 12h6m-6 4h5",
};

/** The kinds of round, with the words from the admin: the home page has its own, Practice and Interviews share theirs. */
export async function LearningPaths({ mode, items }: { mode: Mode; items?: undefined } | { mode?: undefined; items: HomeWords["paths"]["items"] }) {
  const topics = await available(getTopics());
  if (!topics) return <QuestionNotice />;
  const count = (kind: string) => topics[kind]?.length ?? 0;
  return (
    <div className={s.grid}>
      {(items ?? (await getSite()).rounds).map(({ kind, title, about }) => (
        <Link key={kind} href={"/" + (mode ?? "practice") + "/" + kind} className={s.card}>
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[kind]}/></svg>
            <span aria-hidden="true">→</span>
          </div>
          <h3>{title}</h3>
          <p>{about}</p>
          <small>{count(kind)} {count(kind) === 1 ? "exercise" : "exercises"}</small>
          <CardProgress kind={kind} ids={(topics[kind] ?? []).map((t) => t.id)} mode={mode} />
        </Link>
      ))}
    </div>
  );
}

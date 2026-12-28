"use client";
import { Ticks } from "@/shared/Ticks";
import type { Topic } from "@/shared/types";
import { pick, Questions, useSolved } from "./Questions";
import type { Pattern } from "./types";
import { useLang } from "./useLang";

const parts = [["spot", "How to recognise it"], ["move", "The key move"], ["stop", "When to stop"], ["mistakes", "Common mistakes"]] as const;

export function Sheet({ pattern, questions }: { pattern: Pattern; questions: Topic[] }) {
  const [lang, toggle] = useLang();
  const solved = useSolved();
  return (
    <>
      {toggle}
      <dl className="sheet" lang={lang}>
        {parts.map(([key, title]) => (
          <div key={key}>
            <dt>{title}</dt>
            <dd><Ticks>{pattern[key][lang]}</Ticks></dd>
          </div>
        ))}
      </dl>
      <section>
        <h2>Practise this pattern</h2>
        <Questions questions={pick(questions, pattern.questions)} solved={solved} />
      </section>
    </>
  );
}

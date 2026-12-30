"use client";
import { useLang } from "@/features/learn";
import { LabCode } from "./LabCode";
import { inline, Markdown } from "./Markdown";
import { parseQuiz, Quiz } from "./Quiz";
import { Tutor } from "./Tutor";
import type { CoursePage } from "./types";

const says = {
  en: { questions: "Interview questions", short: "30-second answer", noExplain: "The English explanation of this page is not written yet.", noAnswer: "" },
  ta: { questions: "Interview கேள்விகள்", short: "30 வினாடி பதில்", noExplain: "", noAnswer: "இந்தப் பதில் இன்னும் தமிழில் எழுதப்படவில்லை." },
};

export function Lesson({ page, quiz = false }: { page: CoursePage; quiz?: boolean }) {
  const [lang, toggle] = useLang();
  const words = page[lang];
  const say = says[lang];
  // Code reads the same in every language, so it shows even where the explanation is not written yet.
  const code = words && words.before !== null ? [] : `${page.ta?.before}\n${page.ta?.after}`.match(/^```[\s\S]*?^```$/gm) ?? [];
  const questions = quiz && words?.before ? parseQuiz(words.before) : null;
  return (
    <>
      {toggle}
      <div className="lesson" lang={lang}>
        {questions ? <Quiz key={lang} questions={questions} ta={lang === "ta"} /> : words?.before ? <Markdown>{words.before}</Markdown> : (!words || words.before === null) && <p className="muted">{say.noExplain}</p>}
        {code.length > 0 && <section><h2>Code</h2><Markdown>{code.join("\n\n")}</Markdown></section>}
        {page.lab && <LabCode lab={page.lab} lang={lang} />}
        {words && words.qa.length > 0 && (
          <section>
            <h2>{say.questions}</h2>
            {words.qa.map((x, i) => (
              <article key={i} className="qa">
                {x.short && <small>{say.short}</small>}
                <h3>{inline(x.q)}</h3>
                {x.a ? <Markdown>{x.a}</Markdown> : <p className="muted">{say.noAnswer}</p>}
              </article>
            ))}
          </section>
        )}
        {words?.after && <Markdown>{words.after}</Markdown>}
      </div>
      <Tutor page={page} lang={lang} />
    </>
  );
}

"use client";
import { useLang } from "@/features/learn";
import { inline, Markdown } from "./Markdown";
import type { CoursePage } from "./types";

const says = {
  en: { short: "30-second answer", none: "This lesson has no interview questions in English yet.", noAnswer: "No answer written yet.", hint: "Say your answer aloud first, then open the question to compare." },
  ta: { short: "30 வினாடி பதில்", none: "இந்த lesson-க்கு தமிழில் interview கேள்விகள் இன்னும் இல்லை.", noAnswer: "இந்தப் பதில் இன்னும் தமிழில் எழுதப்படவில்லை.", hint: "முதலில் சத்தமாக பதில் சொல்லுங்க, பிறகு கேள்வியைத் திறந்து ஒப்பிடுங்க." },
};

/** A lesson's interview questions alone, for practice: each answer stays closed until it is asked for. */
export function LessonQuestions({ page }: { page: CoursePage }) {
  const lang = useLang();
  const say = says[lang];
  const questions = page[lang]?.qa ?? [];
  if (!questions.length) return <p className="muted" lang={lang}>{say.none}</p>;
  return (
    <div className="lesson" lang={lang}>
      <p className="muted">{say.hint}</p>
      {questions.map((x, i) => (
        <details key={`${lang}-${i}`} className="qa">
          <summary>
            {x.short && <small>{say.short} · </small>}
            {inline(x.q)}
          </summary>
          {x.a ? <Markdown>{x.a}</Markdown> : <p className="muted">{say.noAnswer}</p>}
        </details>
      ))}
    </div>
  );
}

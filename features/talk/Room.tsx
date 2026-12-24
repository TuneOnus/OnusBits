"use client";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { RoomFrame, useInterview } from "@/features/interviewer";
import type { Finished, Mode, RoomProps } from "@/shared/types";
import { StrongAnswer } from "./Details";
import { behavioral } from "./topics/behavioral";
import { tech } from "./topics/tech";
import type { Question, TalkTopic, TalkWork } from "./types";

const star = [
  ["Situation", "Where and when was it, and what was wrong?"],
  ["Task", "What were you yourself responsible for?"],
  ["Action", "What did you do, step by step? Say I, not we."],
  ["Result", "What changed? Give a number if you can."],
];

function draw({ pool, count }: TalkTopic) {
  const left = [...pool];
  return Array.from({ length: count }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}

/** A round of questions to answer aloud, or in writing when practising. */
export function Talk({ kind, topicId, title, mode, questions, context = "", stories, onFinish }: {
  kind: string; topicId: string; title: string; mode: Mode; questions: Question[]; context?: string; stories: boolean;
  onFinish: (f: Finished<TalkWork>) => void;
}) {
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const now = useRef(0); // a ref: the interviewer is asked before the next render
  const heardFor = useRef(new Set<number>());
  const iv = useInterview<"talk", TalkWork>({
    kind, topicId, title, mode, onFinish,
    work: () => ({
      questions, at: now.current, context, answers,
      answered: mode === "practice" ? answers.filter((a) => a?.trim()).length : heardFor.current.size,
    }),
  });
  const { voice } = iv;
  if (iv.live && mode === "interview" && iv.turns.at(-1)?.who === "candidate") heardFor.current.add(at);

  const q = questions[at];
  const { coach } = iv.choices;
  const answer = answers[at] ?? "";
  const write = (text: string) => setAnswers(Array.from({ length: questions.length }, (_, i) => (i === at ? text.slice(0, 4000) : (answers[i] ?? ""))));

  const go = (to: number) => {
    voice.hush();
    if (voice.listening) voice.stopListening();
    voice.setHeard("");
    now.current = to;
    setAt(to);
    setShown(false);
    if (mode === "interview") iv.note(`Question ${to + 1} of ${questions.length}`, "talk", "react");
  };

  const question = (
    <>
      <p className="muted">Question {at + 1} of {questions.length}: {q.skill}</p>
      <h1 lang={coach}>{q.ask[coach]}</h1>
      {mode === "practice" && (
        <>
          <textarea
            aria-label="Your answer" rows={9} maxLength={4000} readOnly={voice.listening}
            placeholder={voice.canListen ? "Press Speak, or type your answer here" : "Type your answer here"}
            value={voice.listening ? `${answer} ${voice.heard}`.trim() : answer} onChange={(e) => write(e.target.value)}
          />
          {voice.micError && <p className="bad" role="alert">{voice.micError}</p>}
          <div className="bar">
            {voice.canListen && (voice.listening
              ? <button className="main" onClick={() => { voice.stopListening(); write(`${answer} ${voice.heard}`.trim()); voice.setHeard(""); }}>Stop</button>
              : <button className="quiet" onClick={voice.listen}>Speak</button>)}
            <button className="quiet" aria-pressed={shown} onClick={() => setShown(!shown)}>What a strong answer covers</button>
          </div>
          {shown && <div className="hint"><StrongAnswer q={q} /></div>}
        </>
      )}
      <div className="bar">
        {mode === "practice" && at > 0 && <button className="quiet" onClick={() => go(at - 1)}>Previous question</button>}
        {at + 1 < questions.length
          ? <button className="main" disabled={iv.thinking} onClick={() => go(at + 1)}>Next question</button>
          : <button className="main" onClick={iv.finish}>Finish</button>}
      </div>
      {stories && (
        <details className="guide" open>
          <summary>How to tell it</summary>
          <dl>{star.map(([part, ask]) => <div key={part}><dt>{part}</dt><dd>{ask}</dd></div>)}</dl>
          <p className="muted">Two to three minutes is enough.</p>
        </details>
      )}
    </>
  );

  return (
    <RoomFrame
      iv={iv}
      minutes={questions.length * (stories ? 6 : 5)}
      steps={questions.map((_, i) => [String(i), String(i + 1)])}
      step={String(at)}
      onStart={() => iv.begin("talk")}
      together
      panes={[{
        label: "Question", className: "problem question",
        body: iv.live ? question : (
          <>
            <h1>{title}</h1>
            <p>{questions.length === 1 ? "One question" : `${questions.length} questions, one at a time`}. {mode === "interview" ? "Answer aloud; the interviewer asks follow-ups." : "Speak or type each answer, then compare it with what a strong one covers."}</p>
          </>
        ),
      }]}
    />
  );
}

const talkRoom = (kind: string, topics: TalkTopic[], stories: boolean) =>
  function TalkRoom({ id, ...rest }: RoomProps<TalkWork>) {
    const topic = topics.find((t) => t.id === id)!;
    const again = useSearchParams().get("again"); // one question, straight from a report
    const [questions] = useState(() => {
      const one = topic.pool.find((q) => q.ask.en === again);
      return one ? [one] : draw(topic);
    });
    return <Talk {...rest} kind={kind} topicId={id} title={topic.title} questions={questions} stories={stories} />;
  };

export const BehavioralRoom = talkRoom("behavioral", behavioral, true);
export const TechRoom = talkRoom("tech-talk", tech, false);

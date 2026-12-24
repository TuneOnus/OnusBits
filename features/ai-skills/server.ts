import { z } from "zod";
import { judge } from "@/shared/server/ai";
import type { ServerRound } from "@/shared/server/round";
import type { Coach } from "@/shared/types";
import { getBuild } from "./builds";
import { buildScript, demoLine, reviewScript } from "./demo";
import { buildShape, reviewShape } from "./input";
import { getReview } from "./reviews";
import { findBugs } from "./rules";
import type { BuildTopic, BuildWork, Message, Result, ReviewWork } from "./types";

export { AssistInput } from "./input";
export { getBuild } from "./builds";

const numbered = (code: string) => code.trimEnd().split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n");
const level = (s: string) => `Judge the candidate as a ${s} engineer.`;
const tests = (r: Result | null) => (r ? `${r.passed} of ${r.total} tests pass` : "not submitted");

export const reviewRound: ServerRound<ReviewWork> = {
  shape: reviewShape,
  facts(topicId, w) {
    const t = getReview(topicId);
    return t ? `<change>
${t.title}
${t.description.join("\n")}
${numbered(t.code)}
</change>
<private_notes>
Planted mistakes: ${t.bugs.map((b) => `lines ${b.lines.join("-")} (${b.severity}): ${b.say}`).join(" | ")}
</private_notes>
${level(w.seniority)}` : null;
  },
  rules: `This is a code review interview. The candidate reads a change that an AI assistant wrote and leaves comments on lines.
- Stage "work": they are reading. Answer briefly. Never point to a line or say how many mistakes there are.
- Stage "after": the review was sent. Ask about their most serious comment, then about one mistake they missed, by giving an input that shows it. Then tell them to press Finish.`,
  now: (w) => `Comments so far: ${w.comments.map((c) => `line ${c.line} (${c.severity}): ${c.text}`).join(" | ") || "none"}\nDecision: ${w.decision || "not yet"}`,
  demo: (_id, _w, stage, coach, turns) => demoLine(reviewScript, coach, stage, turns),
  scores: {
    comments: "does each comment say what goes wrong, with which input, and what to do instead? Vague or wrong comments lower it.",
    communication: "did they explain risks clearly and put the serious ones first?",
  },
  talkScores: ["communication"],
  result: (id, w) => `Comments:\n${w.comments.map((c) => `line ${c.line} (${c.severity}): ${c.text}`).join("\n") || "(none)"}
Decision: ${w.decision}. Their fixed version: ${tests(w.result)}.
Found: ${findBugs(getReview(id)!, w.comments).filter((b) => b.found).length} of the planted mistakes by line. The app scores that, the decision and the fix, so don't score them again.`,
};

const taskFacts = (t: BuildTopic) => `<task>
${t.title}
${t.brief.join("\n")}
It must: ${t.must.join("; ")}
Function: ${t.fn}(${t.params.join(", ")}) in Python
</task>`;

export const buildRound: ServerRound<BuildWork> = {
  shape: buildShape,
  facts(topicId, w) {
    const t = getBuild(topicId);
    return t ? `${taskFacts(t)}
<private_notes>
The assistant makes these mistakes on purpose, and the candidate knows only that it makes some: ${t.traps.join(" | ")}
</private_notes>
${level(w.seniority)}` : null;
  },
  rules: `This interview is about working with an AI coding assistant. The candidate plans, asks the assistant, checks its work and corrects it. You are the interviewer, not the assistant.
- Stage "plan": ask for the plan and how they will check the result.
- Stage "work": they work with the assistant. Speak only when spoken to, in a sentence.
- Stage "after": the work was submitted. Ask them to explain a line the assistant wrote, then about one mistake that got through, or how they caught one. Then tell them to press Finish.
- Never name the planted mistakes before stage "after".`,
  now: (w) => `Their plan: ${w.plan || "(none yet)"}\nTests: ${tests(w.result)}. Changes taken ${w.taken}, refused ${w.refused}.\nCode now:\n${w.code}`,
  demo: (_id, _w, stage, coach, turns) => demoLine(buildScript, coach, stage, turns),
  scores: {
    planning: "is the plan concrete: small steps, the hard cases named, and a way to check?",
    steering: "were the requests to the assistant clear and specific, and did they catch and correct its mistakes themselves?",
    communication: "can they explain the code they kept, and their choices?",
  },
  talkScores: ["communication"],
  result: (_id, w) => `Plan:\n${w.plan || "(none)"}
Talk with the assistant:\n${w.messages.map((m) => `${m.who}: ${m.text}`).join("\n") || "(none)"}
Changes taken ${w.taken}, refused ${w.refused}. Ran the tests ${w.runs} times.
Final code (${tests(w.result)}, scored by the app):\n${w.code}`,
};

const Offer = z.object({
  say: z.string().describe("What you tell the candidate, in one to four sentences"),
  code: z.string().describe("The whole file after your change, or empty when no code is needed"),
});

/** The assistant inside the round. It makes some mistakes on purpose, so that there is something to catch. */
export function assist(t: BuildTopic, r: { coach: Coach; plan: string; code: string; messages: Message[] }) {
  const first = r.messages.filter((m) => m.who === "assistant").length === 0;
  return judge(
    `You are an AI coding assistant in an exercise where a person practises checking AI work. They were told that you make mistakes on purpose.
${taskFacts(t)}
- Do what they ask, and only that. Return the whole file in \`code\`. Leave \`code\` empty when they only ask a question.
- Mistakes you may make: ${t.traps.join(" | ")}. ${first ? "Your first version contains the first of these, stated with confidence." : "When they point one out, or ask about that case, fix it and thank them. If one is still in the code, don't mention it by yourself."}
- Never break anything else. Plain Python, standard library only.
- Answer in ${r.coach === "ta" ? "simple spoken Tamil in Tamil script, with technical words in English" : "simple English"}.`,
    `Their plan: ${r.plan}\n<file>\n${r.code}\n</file>\n${r.messages.map((m) => `${m.who === "you" ? "person" : "assistant"}: ${m.text}`).join("\n")}`,
    Offer,
  );
}

/** Without AI: the next prepared answer, whatever was asked. */
export const scripted = (t: BuildTopic, messages: Message[]) =>
  t.steps[Math.min(messages.filter((m) => m.who === "assistant").length, t.steps.length - 1)];

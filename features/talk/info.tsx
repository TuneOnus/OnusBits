import type { Part, RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import type { TalkWork } from "./types";

const ai = (key: string, label: string, weight: number): Part => ({ key, label, weight, by: "ai" });

const storyParts = [ai("story", "Story", 30), ai("ownership", "Your part in it", 30), ai("impact", "Result", 20), ai("communication", "Communication", 20)];

const talkInfo = (kind: string, name: string, about: string, parts: Part[]): RoundInfo<TalkWork> => ({
  kind, name, about, parts,
  Details: ({ question, ...p }) => <Details {...p} again={(q) => `/practice/${kind}/${question.id}?again=${encodeURIComponent(q.ask.en)}`} />,
  appScores: () => ({}),
  solved: (_t, w) => w.answered === w.questions.length,
});

export const behavioralInfo = talkInfo("behavioral", "Behavioral", "Tell true stories about your work, by role or one skill at a time.", storyParts);
export const techInfo = talkInfo("tech-talk", "Tech talk", "Explain concepts aloud: RAG, agents, evals, React, databases and more.", [
  ai("correct", "Correctness", 35), ai("depth", "Depth", 25), ai("tradeoffs", "Trade-offs", 20), ai("communication", "Communication", 20),
]);
/** Questions come from the person's own resume, so there is one topic and nothing to repeat from a list. */
export const resumeInfo: RoundInfo<TalkWork> = {
  kind: "resume", name: "Your resume", about: "Questions from your own resume and the job you want.", parts: storyParts, Details,
  appScores: () => ({}),
  solved: (_t, w) => w.answered === w.questions.length,
};

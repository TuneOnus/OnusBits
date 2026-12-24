import type { Part, RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { behavioral } from "./topics/behavioral";
import { tech } from "./topics/tech";
import type { TalkTopic, TalkWork } from "./types";

const ai = (key: string, label: string, weight: number): Part => ({ key, label, weight, by: "ai" });

const storyParts = [ai("story", "Story", 30), ai("ownership", "Your part in it", 30), ai("impact", "Result", 20), ai("communication", "Communication", 20)];

const talkInfo = (kind: string, name: string, about: string, topics: TalkTopic[], parts: Part[]): RoundInfo<TalkWork> => ({
  kind, name, about, parts,
  Details: ({ topicId, ...p }) => <Details {...p} again={(q) => `/practice/${kind}/${topicId}?again=${encodeURIComponent(q.ask.en)}`} />,
  topics: topics.map(({ pool: _pool, count: _count, ...t }) => t),
  appScores: () => ({}),
  solved: (_id, w) => w.answered === w.questions.length,
});

export const behavioralInfo = talkInfo("behavioral", "Behavioral", "Tell true stories about your work, by role or one skill at a time.", behavioral, storyParts);
export const techInfo = talkInfo("tech-talk", "Tech talk", "Explain concepts aloud: RAG, agents, evals, React, databases and more.", tech, [
  ai("correct", "Correctness", 35), ai("depth", "Depth", 25), ai("tradeoffs", "Trade-offs", 20), ai("communication", "Communication", 20),
]);
/** Questions come from the person's own resume, so there is one topic and nothing to repeat from a list. */
export const resumeInfo: RoundInfo<TalkWork> = {
  kind: "resume", name: "Your resume", about: "Questions from your own resume and the job you want.", parts: storyParts, Details,
  topics: [{ id: "mine", title: "Your resume and the job", about: "Open Resume first to pick a resume and a job", level: "Medium", minutes: 30, group: "Yours" }],
  appScores: () => ({}),
  solved: (_id, w) => w.answered === w.questions.length,
};

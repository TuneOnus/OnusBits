import { cache } from "react";
import { hasBackend } from "@/shared/server/backend";
import { patient, Unavailable } from "@/shared/server/patient";
import type { Question, Topic } from "@/shared/types";
import { starter } from "./starter";

/** The cards of every kind of round, without the content. */
export type Topics = Record<string, Topic[]>;

// A missing exercise (null) is not the same as a server that can't be reached (undefined).
export { available, soon } from "@/shared/server/patient";

// Each "Build with an AI assistant" task comes twice under one title: the assistant edits the file, or it only talks.
const named = <T extends Topic>(kind: string, q: T): T =>
  kind === "ai-build" && q.id.startsWith("chat-") ? { ...q, title: `${q.title} (you write the code)` } : q;

const card = ({ id, title, about, level, minutes, group }: Topic): Topic => ({ id, title, about, level, minutes, group });

export const getTopics = cache(async (): Promise<Topics> => {
  const all = hasBackend()
    ? (await patient<{ questions: (Topic & { kind: string })[] }>("/questions"))?.questions
    : Object.entries(starter).flatMap(([kind, list]) => list.map((q) => ({ ...q, kind })));
  if (!Array.isArray(all)) throw new Unavailable();
  const topics: Topics = {}; // without the kinds that only the mobile app has
  for (const q of all) if (Object.hasOwn(starter, q.kind)) (topics[q.kind] ??= []).push(card(named(q.kind, q)));
  return topics;
});

export const getQuestion = cache(async (kind: string, id: string): Promise<Question | null> => {
  const q = hasBackend()
    ? await patient<Question>(`/questions/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`)
    : Object.hasOwn(starter, kind) && starter[kind].find((x) => x.id === id);
  return q ? named(kind, q) : null;
});

/** Everything published, for the mobile app. null when there is no API, or an older one: phones keep the copy they have. */
export const getAll = async () => (hasBackend() ? patient<{ questions: unknown[] }>("/questions/all") : null);

import { cache } from "react";
import { connection } from "next/server";
import { backend, hasBackend } from "@/shared/server/backend";
import type { Question, Topic } from "@/shared/types";
import { starter } from "./starter";

/** The cards of every kind of round, without the content. */
export type Topics = Record<string, Topic[]>;

class QuestionsUnavailable extends Error {}

const card = ({ id, title, about, level, minutes, group }: Topic): Topic => ({ id, title, about, level, minutes, group });

// Answers are kept for a minute, so an edit shows up within that time and a short outage goes unnoticed.
async function load<T>(path: string): Promise<T | null> {
  await connection(); // read when the page is asked for, never while the app is being built
  // Only retry read requests. Never expose seed questions hidden by the publisher.
  for (const timeout of [8000, 16000]) {
    try {
      const res = await backend(path, { next: { revalidate: 60 }, signal: AbortSignal.timeout(timeout) });
      if (res.status === 404) return null;
      if (res.ok) return await res.json();
      if (res.status < 500) break;
    } catch {
      // A cold service may not answer the first request.
    }
  }
  throw new QuestionsUnavailable();
}

export const getTopics = cache(async (): Promise<Topics> => {
  const all = hasBackend()
    ? (await load<{ questions: (Topic & { kind: string })[] }>("/questions"))?.questions
    : Object.entries(starter).flatMap(([kind, list]) => list.map((q) => ({ ...q, kind })));
  if (!Array.isArray(all)) throw new QuestionsUnavailable();
  const topics: Topics = {};
  for (const q of all) (topics[q.kind] ??= []).push(card(q));
  return topics;
});

export const getQuestion = cache(async (kind: string, id: string): Promise<Question | null> =>
  hasBackend()
    ? load<Question>(`/questions/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`)
    : ((Object.hasOwn(starter, kind) && starter[kind].find((q) => q.id === id)) || null));

// Keep a missing exercise (null) distinct from a temporarily unreachable service.
export async function available<T>(request: Promise<T>): Promise<T | undefined> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof QuestionsUnavailable) return undefined;
    throw error;
  }
}

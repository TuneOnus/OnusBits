import { cache } from "react";
import { connection } from "next/server";
import { backend, hasBackend } from "@/shared/server/backend";
import type { Question, Topic } from "@/shared/types";
import { starter } from "./starter";

/** The cards of every kind of round, without the content. */
export type Topics = Record<string, Topic[]>;

class QuestionsUnavailable extends Error {}

// Each "Build with an AI assistant" task comes twice under one title: the assistant edits the file, or it only talks.
const named = <T extends Topic>(kind: string, q: T): T =>
  kind === "ai-build" && q.id.startsWith("chat-") ? { ...q, title: `${q.title} (you write the code)` } : q;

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
  const topics: Topics = {}; // without the kinds that only the mobile app has
  for (const q of all) if (Object.hasOwn(starter, q.kind)) (topics[q.kind] ??= []).push(card(named(q.kind, q)));
  return topics;
});

export const getQuestion = cache(async (kind: string, id: string): Promise<Question | null> => {
  const q = hasBackend()
    ? await load<Question>(`/questions/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`)
    : Object.hasOwn(starter, kind) && starter[kind].find((x) => x.id === id);
  return q ? named(kind, q) : null;
});

/** Everything published, for the mobile app. null when there is no API, or an older one: phones keep the copy they have. */
export const getAll = async () => (hasBackend() ? load<{ questions: unknown[] }>("/questions/all") : null);

// Keep a missing exercise (null) distinct from a temporarily unreachable service.
export async function available<T>(request: Promise<T>): Promise<T | undefined> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof QuestionsUnavailable) return undefined;
    throw error;
  }
}

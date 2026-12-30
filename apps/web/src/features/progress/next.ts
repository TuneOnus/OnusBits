import type { Mode, RoundInfo, Topic } from "@/shared/types";
import type { Entry } from "./history";
import { due, pickNext, roomPath } from "./plan";

export type Step = { key: string; href: string; title: string; line: string; state: string; solved?: boolean };

const day = (at: string) => new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** What to do now, the first one first: what is due to be done again, then something new at the person's level. */
export function steps(history: Entry[], topics: Record<string, Topic[]>, rounds: Record<string, RoundInfo<any, any>>, now: number) {
  if (!history.length) return { due: 0, list: [] as Step[] };
  const of = (kind: string) => topics[kind] ?? [];
  const again = due(history, now).filter((e) => rounds[e.kind] && of(e.kind).some((t) => t.id === e.topicId)).slice(0, 4);
  const list: Step[] = again.map((e) => ({
    key: e.id, href: roomPath("practice", e.kind, e.topicId), title: e.title,
    line: `${rounds[e.kind].name}, last done ${day(e.at)}`, state: e.solved ? "Solved" : "Not solved yet", solved: e.solved,
  }));
  const last = history[0];
  // More of the same kind, or the first kind with something else to do: "Your resume" has only one round.
  const kind = [last.kind, ...Object.keys(rounds)].find((k) => rounds[k] && of(k).some((t) => t.id !== last.topicId));
  if (kind !== undefined) {
    const topic = pickNext(kind, of(kind), history, last.topicId);
    const mode: Mode = last.mode;
    list.push({ key: "next", href: roomPath(mode, kind, topic.id), title: topic.title, line: `New ${rounds[kind].name.toLowerCase()} round at your level`, state: topic.level });
  }
  return { due: again.length, list };
}

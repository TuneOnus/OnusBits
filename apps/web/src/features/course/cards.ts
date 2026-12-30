import { inTrack, tracksOf } from "./tracks";
import type { Course } from "./types";

/** What a course's card shows, one for each track. */
export const cardsOf = (course: Course) =>
  tracksOf(course).map((t) => {
    const { stages } = inTrack(course, t);
    return { id: t.id, title: t.title, stages: stages.map((s) => s.name), lessons: stages.flatMap((s) => s.lessons.map((l) => l.id)) };
  });

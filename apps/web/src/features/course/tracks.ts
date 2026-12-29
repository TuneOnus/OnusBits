import type { Course } from "./types";

export type Track = NonNullable<Course["tracks"]>[number];

/** The course cut down to one track's stages, in the track's order. */
export const inTrack = (course: Course, track: Track): Course =>
  ({ ...course, title: track.title, general: [], stages: track.stages.flatMap((n) => course.stages.filter((s) => s.n === n)) });

/** The tracks that have at least one lesson to show. */
export const tracksOf = (course: Course) => (course.tracks ?? []).filter((t) => inTrack(course, t).stages.some((s) => s.lessons.length > 0));

/** The track that a lesson or note is in. */
export const trackOf = (course: Course, id: string) =>
  tracksOf(course).find((t) => inTrack(course, t).stages.some((s) => [...s.lessons, ...s.notes].some((l) => l.id === id)));

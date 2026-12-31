import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
import { cache } from "react";
import { hasBackend } from "@/shared/server/backend";
import { patient } from "@/shared/server/patient";
import type { Course, CoursePage } from "./types";

// The course is not part of this repository. It comes from the API, or on a developer's machine from
// private/course.json (git ignores it), written by scripts/handbook.mjs.
const local = cache(async (): Promise<(Course & { pages: Record<string, CoursePage> }) | null> => {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), "private", "course.json"), "utf8"));
  } catch {
    return null;
  }
});

export const getCourse = cache(async (): Promise<Course | null> => {
  await connection();
  const file = await local();
  if (file) {
    const { pages: _, ...course } = file;
    return course;
  }
  // No course (null) is not the same as a server that is still starting: that waits, and then throws.
  return hasBackend() ? patient<Course>("/pages/course") : null;
});

export const getPage = cache(async (id: string): Promise<CoursePage | null> => {
  const course = await getCourse();
  // Only the ids the course lists are ever asked for.
  if (!course || ![...course.general, ...course.stages.flatMap((s) => [...s.lessons, ...s.notes])].some((l) => l.id === id)) return null;
  return (await local())?.pages[id] ?? (hasBackend() ? patient<CoursePage>(`/pages/course-${id}`) : null);
});

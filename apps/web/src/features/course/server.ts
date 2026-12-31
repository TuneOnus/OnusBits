import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
import { cache } from "react";
import { hasBackend, read } from "@/shared/server/backend";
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

/** The page from the API: null when there is none, undefined when the server could not be asked. */
async function ask<T>(name: string): Promise<T | null | undefined> {
  if (!hasBackend()) return null;
  const res = await read(`/pages/${name}`);
  if (res?.status === 404) return null;
  if (res?.ok) return res.json().catch(() => undefined);
}

export const getCourse = cache(async (): Promise<Course | null | undefined> => {
  await connection();
  const file = await local();
  if (file) {
    const { pages: _, ...course } = file;
    return course;
  }
  return ask<Course>("course");
});

export const getPage = cache(async (id: string): Promise<CoursePage | null | undefined> => {
  const course = await getCourse();
  if (!course) return course;
  // Only the ids the course lists are ever asked for.
  if (![...course.general, ...course.stages.flatMap((s) => [...s.lessons, ...s.notes])].some((l) => l.id === id)) return null;
  return (await local())?.pages[id] ?? ask<CoursePage>(`course-${id}`);
});

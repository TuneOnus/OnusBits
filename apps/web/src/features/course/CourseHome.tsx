"use client";
import Link from "next/link";
import { CourseCards } from "./CourseCards";
import { LessonSearch } from "./LessonSearch";
import { useDone } from "./useDone";

type Props = Parameters<typeof CourseCards>[0] & { lessons: { id: string; title: string }[] };

/** The Courses page: where to go on, a search over every lesson, and the courses as cards. */
export function CourseHome({ lessons, ...cards }: Props) {
  const { done, last } = useDone();
  const reading = lessons.find((l) => l.id === last);
  const finished = lessons.filter((l) => done.includes(l.id)).length;
  return (
    <>
      <div className="course-hero">
        <h1>Courses</h1>
        <p>{cards.tracks.length} courses · {lessons.length} lessons · English + தமிழ் · read at your own pace</p>
        {finished > 0 && <p>You have finished {finished} {finished === 1 ? "lesson" : "lessons"}.</p>}
        {reading && <Link className="button main" href={`${cards.base}/${reading.id}`}>Continue: {reading.title} →</Link>}
      </div>
      <LessonSearch base={cards.base} lessons={lessons} label="Find a lesson in any course">
        <CourseCards {...cards} />
      </LessonSearch>
    </>
  );
}

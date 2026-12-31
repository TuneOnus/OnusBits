import type { Metadata } from "next";
import Link from "next/link";
import { cardsOf, CourseHome } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";

export const metadata: Metadata = { title: "Courses" };

export default async function Page() {
  const course = await available(getCourse());
  if (course === undefined) return <><h1>Courses</h1><QuestionNotice what="The courses" /></>;
  if (course)
    return (
      <CourseHome
        base={`/courses/${course.id}`}
        tracks={cardsOf(course)}
        every={{ title: course.title, modules: course.stages.length, lessons: course.stages.reduce((n, s) => n + s.lessons.length, 0) }}
        lessons={course.stages.flatMap((s) => s.lessons)}
      />
    );
  return (
    <>
      <div>
        <h1>Courses</h1>
        <p>Read at your own pace. No videos.</p>
      </div>
      <section>
        <h2>Courses are coming soon</h2>
        <p>Until then, learn a pattern in the study guide or try an exercise.</p>
        <div className="bar">
          <Link className="button main" href="/learn">Open the study guide</Link>
          <Link className="button quiet" href="/practice">Choose an exercise</Link>
        </div>
      </section>
    </>
  );
}

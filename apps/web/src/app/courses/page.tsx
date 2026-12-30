import type { Metadata } from "next";
import Link from "next/link";
import { CourseCards, inTrack, tracksOf } from "@/features/course";
import { getCourse } from "@/features/course/server";

export const metadata: Metadata = { title: "Courses" };

export default async function Page() {
  const course = await getCourse();
  const lessons = (n: number) => `${n} lesson${n === 1 ? "" : "s"}`;
  const tracks = course ? tracksOf(course).map((t) => ({ id: t.id, title: t.title, stages: inTrack(course, t).stages.map((s) => s.name), lessons: inTrack(course, t).stages.flatMap((s) => s.lessons.map((l) => l.id)) })) : [];
  return (
    <>
      <div>
        <h1>Courses</h1>
        <p>Read at your own pace. No videos.</p>
      </div>
      {course ? (
        <>
          <CourseCards base={`/courses/${course.id}`} tracks={tracks} />
          <ul className="list">
            <li><Link href={`/courses/${course.id}`}><span><strong>{tracks.length > 0 ? `${course.title}: every stage` : course.title}</strong><br /><span className="muted">{course.stages.length} stages · {lessons(course.stages.reduce((n, s) => n + s.lessons.length, 0))}</span></span></Link></li>
          </ul>
        </>
      ) : (
        <section>
          <h2>Courses are coming soon</h2>
          <p>Until then, learn a pattern in the study guide or try an exercise.</p>
          <div className="bar">
            <Link className="button main" href="/learn">Open the study guide</Link>
            <Link className="button quiet" href="/practice">Choose an exercise</Link>
          </div>
        </section>
      )}
    </>
  );
}

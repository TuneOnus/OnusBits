import type { Metadata } from "next";
import Link from "next/link";
import { getCourse } from "@/features/course/server";

export const metadata: Metadata = { title: "Courses" };

export default async function Page() {
  const course = await getCourse();
  return (
    <>
      <div>
        <h1>Courses</h1>
        <p>Read at your own pace. No videos.</p>
      </div>
      {course ? (
        <ul className="list">
          <li><Link href={`/courses/${course.id}`}><span><strong>{course.title}</strong><br /><span className="muted">{course.stages.length} stages · {course.stages.reduce((n, s) => n + s.lessons.length, 0)} lessons</span></span></Link></li>
        </ul>
      ) : <p className="muted">Courses are coming soon.</p>}
    </>
  );
}

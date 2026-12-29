import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Outline } from "@/features/course";
import { getCourse } from "@/features/course/server";

export const metadata: Metadata = { title: "AI Engineering" };

export default async function Page() {
  const course = await getCourse();
  if (!course) notFound();
  return (
    <>
      <div>
        <Link className="back" href="/courses">← Courses</Link>
        <h1>{course.title}</h1>
        <p>Read the lesson first. Practise when you are ready.</p>
      </div>
      <Outline course={course} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Outline } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { LoadNotice } from "@/app/QuestionNotice";

export const metadata: Metadata = { title: "AI Engineering" };

export default async function Page() {
  const course = await getCourse();
  if (course === undefined) return <LoadNotice what="courses" />;
  if (!course) notFound();
  return <Outline course={course} />;
}

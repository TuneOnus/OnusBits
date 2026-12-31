import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Outline } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";

export const metadata: Metadata = { title: "AI Engineering" };

export default async function Page() {
  const course = await available(getCourse());
  if (course === undefined) return <QuestionNotice what="This course" />;
  if (!course) notFound();
  return <Outline course={course} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Outline } from "@/features/course";
import { getCourse } from "@/features/course/server";

export const metadata: Metadata = { title: "AI Engineering" };

export default async function Page() {
  const course = await getCourse();
  if (!course) notFound();
  return <Outline course={course} />;
}

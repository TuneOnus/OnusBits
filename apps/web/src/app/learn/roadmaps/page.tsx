import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { roadmaps, Roadmaps } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "Job roadmaps" };

export default async function Page() {
  const course = await available(getCourse());
  if (course === undefined) return <QuestionNotice what="The lessons" />;
  if (!course) notFound();
  const roads = roadmaps.map((road) => ({
    ...road,
    stages: road.stages.flatMap((n) => course.stages.filter((s) => s.n === n && s.lessons.length))
      .map((s) => ({ n: s.n, name: s.name, lessons: s.lessons.map((l) => l.id) })),
  })).filter((road) => road.stages.length);
  return (
    <>
      <Intro title="Job roadmaps">Pick the job you want. Read the stages in order and build the project after each one.</Intro>
      <Roadmaps base={`/courses/${course.id}`} roads={roads} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { inTrack, StudyPlan, tracksOf } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "My study plan" };

export default async function Page() {
  const course = await available(getCourse());
  if (course === undefined) return <QuestionNotice what="The lessons" />;
  if (!course) notFound();
  const listed = tracksOf(course);
  const tracks = (listed.length ? listed : [{ id: course.id, title: course.title, stages: course.stages.map((s) => s.n) }])
    .map((t) => ({ id: t.id, title: t.title, lessons: inTrack(course, t).stages.flatMap((s) => s.lessons) }));
  return (
    <>
      <Intro title="My study plan">Pick a course and your time. Each day shows what to read next. The plan stays in this browser.</Intro>
      <StudyPlan base={`/courses/${course.id}`} tracks={tracks} />
    </>
  );
}

import { notFound } from "next/navigation";
import { inTrack, LessonView, trackOf } from "@/features/course";
import { getCourse, getPage } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";

type Props = { params: Promise<{ lesson: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: (await available(getPage((await params).lesson)))?.title });

export default async function Page({ params }: Props) {
  const { lesson } = await params;
  const found = await available(Promise.all([getCourse(), getPage(lesson)]));
  if (!found) return <QuestionNotice what="This lesson" />;
  const [course, page] = found;
  if (!course || !page) notFound();
  // The contents, previous and next stay inside the lesson's own course.
  const track = trackOf(course, lesson);
  const back = track ? { href: `/courses/${course.id}/track/${track.id}`, title: track.title } : { href: `/courses/${course.id}`, title: course.title };
  return <LessonView key={lesson} course={track ? inTrack(course, track) : course} back={back} id={lesson} page={page} />;
}

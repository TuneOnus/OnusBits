import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { inTrack, Outline, tracksOf } from "@/features/course";
import { getCourse } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";

type Props = { params: Promise<{ track: string }> };
const find = async (id: string) => {
  const course = await available(getCourse());
  if (course === undefined) return undefined;
  const track = course && tracksOf(course).find((t) => t.id === id);
  return course && track ? inTrack(course, track) : null;
};
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: (await find((await params).track))?.title });

export default async function Page({ params }: Props) {
  const course = await find((await params).track);
  if (course === undefined) return <QuestionNotice what="This course" />;
  if (!course) notFound();
  return <Outline course={course} />;
}

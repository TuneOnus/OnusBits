import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inTrack, Outline, tracksOf } from "@/features/course";
import { getCourse } from "@/features/course/server";

type Props = { params: Promise<{ track: string }> };
const find = async (id: string) => {
  const course = await getCourse();
  const track = course && tracksOf(course).find((t) => t.id === id);
  return course && track ? inTrack(course, track) : null;
};
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: (await find((await params).track))?.title });

export default async function Page({ params }: Props) {
  const course = await find((await params).track);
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

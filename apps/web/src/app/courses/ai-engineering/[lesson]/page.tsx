import Link from "next/link";
import { notFound } from "next/navigation";
import { inTrack, Lesson, trackOf } from "@/features/course";
import { getCourse, getPage } from "@/features/course/server";

type Props = { params: Promise<{ lesson: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: (await getPage((await params).lesson))?.title });

export default async function Page({ params }: Props) {
  const { lesson } = await params;
  const [course, page] = await Promise.all([getCourse(), getPage(lesson)]);
  if (!course || !page) notFound();
  // Back, previous and next stay inside the lesson's own course.
  const track = trackOf(course, lesson);
  const order = (track ? inTrack(course, track) : course).stages.flatMap((s) => s.lessons);
  const at = order.findIndex((l) => l.id === lesson);
  const before = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 ? order[at + 1] : undefined;
  return (
    <>
      <div>
        <Link className="back" href={track ? `/courses/${course.id}/track/${track.id}` : `/courses/${course.id}`}>← {track?.title ?? course.title}</Link>
        <h1>{page.title}</h1>
      </div>
      <Lesson key={lesson} page={page} />
      <nav className="turn" aria-label="Lessons">
        {before ? <Link className="button quiet" href={`/courses/${course.id}/${before.id}`}>← {before.title}</Link> : <span />}
        {next && <Link className="button main" href={`/courses/${course.id}/${next.id}`}>{next.title} →</Link>}
      </nav>
    </>
  );
}

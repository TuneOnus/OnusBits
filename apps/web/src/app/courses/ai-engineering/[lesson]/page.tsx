import Link from "next/link";
import { notFound } from "next/navigation";
import { Lesson } from "@/features/course";
import { getCourse, getPage } from "@/features/course/server";

type Props = { params: Promise<{ lesson: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: (await getPage((await params).lesson))?.title });

export default async function Page({ params }: Props) {
  const { lesson } = await params;
  const [course, page] = await Promise.all([getCourse(), getPage(lesson)]);
  if (!course || !page) notFound();
  const order = course.stages.flatMap((s) => s.lessons);
  const at = order.findIndex((l) => l.id === lesson);
  const before = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 ? order[at + 1] : undefined;
  return (
    <>
      <div>
        <Link className="back" href={`/courses/${course.id}`}>← {course.title}</Link>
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

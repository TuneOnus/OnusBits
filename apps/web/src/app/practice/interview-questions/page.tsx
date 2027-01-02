import Link from "next/link";
import { notFound } from "next/navigation";
import { inTrack, LessonQuestions, trackOf, tracksOf } from "@/features/course";
import { getCourse, getPage } from "@/features/course/server";
import { available } from "@/shared/server/patient";
import { QuestionNotice } from "@/app/QuestionNotice";

export const metadata = { title: "Interview questions" };
const here = "/practice/interview-questions";

/** The interview questions of the course lessons, to practise without reading the lesson again. */
export default async function Page({ searchParams }: { searchParams: Promise<{ course?: string; lesson?: string }> }) {
  const { course: picked, lesson } = await searchParams;
  const found = await available(getCourse());
  if (found === undefined) return <QuestionNotice what="The lessons" />;
  if (!found) notFound();
  const tracks = tracksOf(found);
  const track = lesson ? trackOf(found, lesson) : tracks.find((t) => t.id === picked);
  const inside = track ? inTrack(found, track) : found;
  const lessons = inside.stages.flatMap((s) => s.lessons);
  const at = lessons.findIndex((l) => l.id === lesson);
  const page = lesson ? await available(getPage(lesson)) : undefined;
  if (lesson && page === null) notFound();
  const link = (id: string) => `${here}?lesson=${encodeURIComponent(id)}`;

  return (
    <main className="page">
      <p><Link href={track && lesson ? `${here}?course=${track.id}` : track ? here : "/practice"}>← {track && lesson ? track.title : track ? "All courses" : "Practice"}</Link></p>
      <h1>{page ? page.title : track ? track.title : "Interview questions"}</h1>
      {lesson ? (
        <>
          {page ? <LessonQuestions key={lesson} page={page} /> : <QuestionNotice what="This lesson" />}
          <nav className="turn" aria-label="Lessons">
            {at > 0 ? <Link className="button quiet" href={link(lessons[at - 1]!.id)}>← {lessons[at - 1]!.title}</Link> : <span />}
            {at >= 0 && lessons[at + 1] ? <Link className="button main" href={link(lessons[at + 1]!.id)}>{lessons[at + 1]!.title} →</Link> : <span />}
          </nav>
          <p><Link href={`/courses/${found.id}/${lesson}`}>Read the lesson</Link></p>
        </>
      ) : track || !tracks.length ? (
        inside.stages.filter((s) => s.lessons.length).map((s) => (
          <details key={s.n}>
            <summary>{s.name} <small>({s.lessons.length})</small></summary>
            <ul className="list">
              {s.lessons.map((l) => <li key={l.id}><Link href={link(l.id)}><span>{l.title}</span></Link></li>)}
            </ul>
          </details>
        ))
      ) : (
        <ul className="list">
          {tracks.map((t) => <li key={t.id}><Link href={`${here}?course=${t.id}`}><strong>{t.title}</strong></Link></li>)}
        </ul>
      )}
    </main>
  );
}

import { notFound } from "next/navigation";
import { Sheet } from "@/features/learn";
import { getLearn } from "@/features/learn/server";
import { Mark } from "@/features/marks";
import { Coding } from "../../Coding";
import { Intro } from "../../Intro";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getLearn()).patterns.find((p) => p.slug === slug);
export const generateMetadata = async ({ params }: Props) => ({ title: (await find((await params).slug))?.name });

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const pattern = await find(slug);
  if (!pattern) notFound();
  return (
    <>
      <Intro title={pattern.name}>{pattern.topic}</Intro>
      <Mark key={slug} href={`/learn/patterns/${slug}`} title={`${pattern.name} (pattern)`} />
      <Coding>{(questions) => <Sheet pattern={pattern} questions={questions} />}</Coding>
    </>
  );
}

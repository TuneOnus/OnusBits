import type { Metadata } from "next";
import { Paths } from "@/features/learn";
import { getLearn } from "@/features/learn/server";
import { Coding } from "../Coding";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "Level paths" };

export default async function Page() {
  const { paths } = await getLearn();
  return (
    <>
      <Intro title="Level paths">Pick a level and work down the list.</Intro>
      <Coding>{(questions) => <Paths paths={paths} questions={questions} />}</Coding>
    </>
  );
}

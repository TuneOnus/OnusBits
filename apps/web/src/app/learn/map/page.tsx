import type { Metadata } from "next";
import { MindMap } from "@/features/learn";
import { getLearn } from "@/features/learn/server";
import { Coding } from "../Coding";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "Mind map" };

export default async function Page() {
  const { patterns } = await getLearn();
  return (
    <>
      <Intro title="Mind map">Open a topic, then a pattern, then a question.</Intro>
      <Coding>{(questions) => <MindMap patterns={patterns} questions={questions} />}</Coding>
    </>
  );
}

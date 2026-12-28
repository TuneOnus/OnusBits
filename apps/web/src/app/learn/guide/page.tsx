import type { Metadata } from "next";
import { Guide } from "@/features/learn";
import { getLearn } from "@/features/learn/server";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "Find your level" };

export default async function Page() {
  const { guide, paths } = await getLearn();
  return (
    <>
      <Intro title="Find your level">Answer honestly. Nothing is sent anywhere.</Intro>
      <Guide guide={guide} names={Object.fromEntries(paths.map((p) => [p.id, p.name]))} />
    </>
  );
}

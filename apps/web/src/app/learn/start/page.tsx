import type { Metadata } from "next";
import { Before } from "@/features/learn";
import { getLearn } from "@/features/learn/server";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "Before you start" };

export default async function Page() {
  const { before } = await getLearn();
  return (
    <>
      <Intro title="Before you start">Tick what you already know. The links open other people’s free lessons.</Intro>
      <Before items={before} />
    </>
  );
}

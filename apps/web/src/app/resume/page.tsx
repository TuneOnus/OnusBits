import type { Metadata } from "next";
import { Studio } from "@/features/resume";
import { Header } from "@/shared/Header";

export const metadata: Metadata = { title: "Resume" };
export default function Page() {
  return (
    <>
      <Header current="resume" />
      <Studio />
    </>
  );
}

import type { Metadata } from "next";
import { connection } from "next/server";
import { Studio } from "@/features/resume";
import { hasBackend } from "@/shared/server/backend";
import { Header } from "@/shared/Header";

export const metadata: Metadata = { title: "Resume" };
export default async function Page() {
  await connection();
  return (
    <>
      <Header current="resume" />
      <Studio accounts={hasBackend()} />
    </>
  );
}

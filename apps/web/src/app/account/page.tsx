import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Account } from "@/features/account";
import { hasBackend } from "@/shared/server/backend";

export const metadata: Metadata = { title: "Your account" };
export default async function Page() {
  await connection();
  if (!hasBackend()) notFound();
  return (
    <>
      <Account />
    </>
  );
}

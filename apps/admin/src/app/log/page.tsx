import type { Metadata } from "next";
import { ChangeLog } from "@/features/change-log";

export const metadata: Metadata = { title: "Change log" };
export default function Page() {
  return <ChangeLog />;
}

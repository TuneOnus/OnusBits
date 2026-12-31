import type { Metadata } from "next";
import { SitePage } from "@/features/home-page";

export const metadata: Metadata = { title: "Practice pages" };
export default function Page() {
  return <SitePage />;
}

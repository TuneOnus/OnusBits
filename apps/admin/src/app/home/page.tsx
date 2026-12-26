import type { Metadata } from "next";
import { HomePage } from "@/features/home-page";

export const metadata: Metadata = { title: "Home page" };
export default function Page() {
  return <HomePage />;
}

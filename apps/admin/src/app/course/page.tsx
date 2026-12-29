import type { Metadata } from "next";
import { CourseList } from "@/features/course";

export const metadata: Metadata = { title: "Course" };
export default function Page() {
  return <CourseList />;
}

import type { Metadata } from "next";
import { SavedList } from "@/features/marks";
import { Intro } from "../Intro";

export const metadata: Metadata = { title: "Saved and notes" };

export default function Page() {
  return (
    <>
      <Intro title="Saved and notes">Kept in this browser only.</Intro>
      <SavedList />
    </>
  );
}

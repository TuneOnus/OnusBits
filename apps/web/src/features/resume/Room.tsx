"use client";
import Link from "next/link";
import { useResumeOwner } from "./useResumeOwner";
import { Talk, type TalkWork } from "@/features/talk";
import { Header } from "@/shared/Header";
import type { RoomProps } from "@/shared/types";
import { getInterview } from "./interview";

export function Room({ question, mode, onFinish }: RoomProps<TalkWork>) {
  const { owner, failed } = useResumeOwner();
  if (owner === null) return <main className="page">{failed ? "Could not verify your account. Reload to retry." : "Checking your account…"}</main>;
  const plan = getInterview();
  if (plan) return <Talk key={owner} kind="resume" question={question} mode={mode} onFinish={onFinish} stories {...plan} />;
  return (
    <>
      <Header />
      <main className="page">
        <h1>First, a resume and a job</h1>
        <p>Open your resume, paste a job description, and press "Interview me on this".</p>
        <Link className="button main" href="/resume">Open Resume</Link>
      </main>
    </>
  );
}

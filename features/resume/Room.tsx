"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Talk, type TalkWork } from "@/features/talk";
import { Header } from "@/shared/Header";
import type { RoomProps } from "@/shared/types";
import { getInterview } from "./interview";

export function Room({ id, mode, onFinish }: RoomProps<TalkWork>) {
  const [plan, setPlan] = useState<ReturnType<typeof getInterview> | undefined>(undefined);
  useEffect(() => setPlan(getInterview()), []);
  if (plan === undefined) return null;
  if (plan) return <Talk kind="resume" topicId={id} title="Your resume and the job" mode={mode} onFinish={onFinish} stories {...plan} />;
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

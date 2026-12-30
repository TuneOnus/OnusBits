"use client";
import { Header } from "@/shared/Header";

export default function Failed({ reset }: { reset: () => void }) {
  return (
    <>
      <Header />
      <main className="page">
        <h1>This page didn't load</h1>
        <p>The questions couldn't be fetched just now. Wait a minute and try again.</p>
        <button className="button main" onClick={reset}>Try again</button>
      </main>
    </>
  );
}

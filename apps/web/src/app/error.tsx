"use client";

export default function Failed({ reset }: { reset: () => void }) {
  return (
    <main className="page">
      <h1>This page didn't load</h1>
      <p>Something went wrong while fetching it. Wait a minute and try again.</p>
      <button className="button main" onClick={reset}>Try again</button>
    </main>
  );
}

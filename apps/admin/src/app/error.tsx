"use client";

export default function Failed({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="card stack" role="alert">
      <h1>This page stopped working</h1>
      <p>Nothing more was sent. Check your last change before you make it again.</p>
      <div><button type="button" className="button" onClick={reset}>Try again</button></div>
    </section>
  );
}

"use client";
import { useEffect, useState } from "react";

/** While a page is being made: the shape of what is coming, and a word about why when it takes long. */
export function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main className="page loading">
      <p role="status">{slow ? "Still loading. The server is waking up, which can take about a minute." : "Loading…"}</p>
      <div className="skeleton" aria-hidden="true"><i /><i /><i /><i /></div>
    </main>
  );
}

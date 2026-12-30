import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/shared/Header";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="page">
        <div>
          <h1>We can't find this page</h1>
          <p>The link may be old, or the exercise may have been taken down.</p>
        </div>
        <div className="bar">
          <Link className="button main" href="/practice">Choose an exercise</Link>
          <Link className="button quiet" href="/">Go to the home page</Link>
        </div>
      </main>
    </>
  );
}

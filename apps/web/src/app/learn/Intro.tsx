import Link from "next/link";

export const Intro = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <Link className="back" href="/learn">← Study guide</Link>
    <h1>{title}</h1>
    <p>{children}</p>
  </div>
);

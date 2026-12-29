import Link from "next/link";
import { brand } from "@/config/brand";
import { AccountLink } from "./AccountLink";
import type { Mode } from "./types";

type Props = { children?: React.ReactNode; current?: Mode | "home" | "resume" | "learn" | "courses" };

export function Header({ children, current }: Props) {
  const logo = <Link className="brand" href="/"><b aria-hidden="true">&lt;/&gt;</b>{brand.name}</Link>;
  if (children) return <header className="top">{logo}{children}</header>;
  return (
    <header className="masthead" id="top">
      <div>
        {logo}
        <nav aria-label="Main">
          <Link href="/" aria-current={current === "home" ? "page" : undefined}>Home</Link>
          <Link href="/#paths">Learning paths</Link>
          <Link href="/courses" aria-current={current === "courses" ? "page" : undefined}>Courses</Link>
          <Link href="/learn" aria-current={current === "learn" ? "page" : undefined}>Study guide</Link>
          <Link href="/practice" aria-current={current === "practice" ? "page" : undefined}>Practice</Link>
          <Link href="/interview" aria-current={current === "interview" ? "page" : undefined}>Interviews</Link>
          <AccountLink />
        </nav>
        <Link className="resume-link" href="/resume" aria-current={current === "resume" ? "page" : undefined}>
          Resume builder <span aria-hidden="true">→</span>
        </Link>
      </div>
    </header>
  );
}

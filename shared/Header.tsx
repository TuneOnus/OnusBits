import Link from "next/link";
import { brand } from "@/config/brand";

/** The top bar. A room puts its own controls in place of the menu. */
export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="top">
      <Link href="/" className="brand">{brand.name}</Link>
      {children || (
        <nav className="menu">
          <Link href="/interview">Interview</Link>
          <Link href="/practice">Practice</Link>
          <Link href="/resume">Resume</Link>
        </nav>
      )}
    </header>
  );
}

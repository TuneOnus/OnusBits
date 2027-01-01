"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/config/brand";
import { AccountLink } from "./AccountLink";
import { TabIcon } from "./TabIcon";
import { ThemeSwitch } from "./Theme";

const Logo = () => <Link className="brand" href="/"><b aria-hidden="true">&lt;/&gt;</b>{brand.name}</Link>;

const pages = [
  ["/practice", "Practice", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"],
  ["/interview", "Interviews", "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"],
  ["/learn", "Study guide", "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"],
  ["/courses", "Courses", "M12 7Q8 4 2 5v14q6-1 10 2 4-3 10-2V5q-6-1-10 2v14"],
];

/**
 * The menu. Only the root layout shows it, so that it stays in place while the page below it changes.
 * A room hides it (globals.css) and shows its own RoomHeader.
 * On a phone the links are a bar of tabs at the bottom, as in the mobile app.
 */
export function SiteHeader({ accounts, language }: { accounts: boolean; language?: React.ReactNode }) {
  const path = usePathname();
  const here = (href: string) => (path === href || (href !== "/" && path.startsWith(`${href}/`)) ? "page" : undefined);
  // Only where there are words to read in either language. The other pages are in English.
  const bilingual = pages.some(([href]) => here(href));
  // Loaded ahead in full: the default stops at the loading screen for a page that the server makes.
  return (
    <header className="masthead" id="top">
      <div>
        <Logo />
        <nav aria-label="Main">
          {/* Hidden on a phone, where the logo leads home. */}
          <Link className="home" href="/" prefetch aria-current={here("/")}>Home</Link>
          {pages.map(([href, name, icon]) => <Link key={href} href={href} prefetch aria-current={here(href)}><TabIcon d={icon} />{name}</Link>)}
          <AccountLink expected={accounts} here={here("/account")} />
        </nav>
        <div className="masthead-end">
          {bilingual && language}
          <ThemeSwitch />
          <Link className="resume-link" href="/resume" prefetch aria-current={here("/resume")} aria-label="Resume builder">
            Resume<span className="wide"> builder </span><span className="wide" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export const RoomHeader = ({ children }: { children: React.ReactNode }) => <header className="top"><Logo />{children}</header>;

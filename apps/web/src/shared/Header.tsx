"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/config/brand";
import { AccountLink } from "./AccountLink";

const Logo = () => <Link className="brand" href="/"><b aria-hidden="true">&lt;/&gt;</b>{brand.name}</Link>;

const pages = [["/practice", "Practice"], ["/interview", "Interviews"], ["/learn", "Study guide"], ["/courses", "Courses"]];

/**
 * The menu. Only the root layout shows it, so that it stays in place while the page below it changes.
 * A room hides it (globals.css) and shows its own RoomHeader.
 */
export function SiteHeader({ accounts }: { accounts: boolean }) {
  const path = usePathname();
  const here = (href: string) => (path === href || (href !== "/" && path.startsWith(`${href}/`)) ? "page" : undefined);
  // Loaded ahead in full: the default stops at the loading screen for a page that the server makes.
  return (
    <header className="masthead" id="top">
      <div>
        <Logo />
        <nav aria-label="Main">
          {/* Hidden on a phone, where the logo leads home and the row has no room to spare. */}
          <Link className="home" href="/" prefetch aria-current={here("/")}>Home</Link>
          {pages.map(([href, name]) => <Link key={href} href={href} prefetch aria-current={here(href)}>{name}</Link>)}
          <AccountLink expected={accounts} />
        </nav>
        <Link className="resume-link" href="/resume" prefetch aria-current={here("/resume")}>
          Resume builder <span aria-hidden="true">→</span>
        </Link>
      </div>
    </header>
  );
}

export const RoomHeader = ({ children }: { children: React.ReactNode }) => <header className="top"><Logo />{children}</header>;

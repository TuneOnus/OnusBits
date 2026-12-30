"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { currentTarget } from "@/config/target";
import { AccessGate, useSession } from "@/features/session";
import { ConfirmDialog } from "@/shared/ui";

const PAGES = [["/", "Dashboard"], ["/questions", "Questions"], ["/home", "Home page"], ["/practice-pages", "Practice pages"], ["/study-guide", "Study guide"], ["/course", "Course"], ["/users", "Users"], ["/ai", "AI usage & limits"], ["/payments", "Payments"], ["/log", "Change log"], ["/settings", "Settings"]];

/** The frame of every page: a sidebar on a computer, a menu on a phone. */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { state, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  useEffect(() => { if (open) menu.current?.querySelector("a")?.focus(); }, [open]);
  function close() {
    if (!open) return;
    setOpen(false);
    opener.current?.focus();
  }
  if (state.is !== "in" && state.is !== "expired") return null;
  const { user } = state;
  const logo = (
    <Link className="logo" href="/" onClick={close}><b aria-hidden="true">&lt;/&gt;</b>{brand.name} <em>Admin</em></Link>
  );
  return (
    <div className="shell">
      <a className="skip" href="#content">Skip to the content</a>
      <header className="topbar" inert={open}>
        <button ref={opener} type="button" className="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)}>Menu</button>
        {logo}
      </header>
      <aside id="menu" ref={menu} className="sidebar" data-open={open} aria-label={`${brand.name} admin`} onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
        {logo}
        <p className="env" data-env={currentTarget()?.env}>{currentTarget()?.env} server</p>
        <nav aria-label="Main">
          {PAGES.map(([href, name]) => (
            <Link key={href} href={href} onClick={close} aria-current={(href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined}>{name}</Link>
          ))}
        </nav>
        <div className="who">
          <strong>{user.name}</strong>
          <span className="muted">{user.role}</span>
          <button type="button" className="button" onClick={() => setLeaving(true)}>Sign out</button>
          <button type="button" className="button only-phone" onClick={close}>Close menu</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={close} />}
      <main id="content" className="content" tabIndex={-1} inert={open}>
        <AccessGate>{children}</AccessGate>
      </main>
      <ConfirmDialog
        open={leaving} title="Sign out?" confirmLabel="Sign out"
        message={`This also ends your ${brand.parent} Central Admin session in this browser. Changes you did not save are lost.`}
        onCancel={() => setLeaving(false)} onConfirm={() => void signOut()}
      />
    </div>
  );
}
